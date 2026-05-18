import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const generateImageTool: FunctionDeclaration = {
  name: "generate_image",
  description: "사용자의 요청에 따라 상세한 묘사를 기반으로 고화질 이미지를 생성합니다. 구체적인 스타일, 조명, 구도 등을 반영하세요.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      prompt: {
        type: Type.STRING,
        description: "생성할 이미지에 대한 영어 묘사. (예: 'A futuristic city at night, neon lights, cinematic lighting, 8k')",
      },
      aspect_ratio: {
        type: Type.STRING,
        enum: ["1:1", "16:9", "9:16"],
        description: "이미지 가로세로 비율",
      }
    },
    required: ["prompt"],
  },
};

// API Routes
app.post("/api/agent/chat", async (req, res) => {
  try {
    const { messages, message, history, profile } = req.body;
    
    let finalMessages = messages;
    if (!messages && message) {
      finalMessages = [
        ...(history || []).map((h: any) => ({ 
          role: h.role === 'model' ? 'assistant' : 'user', 
          content: h.url ? `Generated image: ${h.url}` : (h.content || h.text || "") 
        })),
        { role: 'user', content: message }
      ];
    }

    if (!finalMessages || !Array.isArray(finalMessages)) {
      return res.status(400).json({ error: "메시지 데이터가 올바르지 않습니다." });
    }
    
    const chatHistory = finalMessages
      .filter((m: any, idx: number) => !(idx === 0 && m.role === 'assistant'))
      .map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));

    if (chatHistory.length === 0) {
      return res.status(400).json({ error: "질문 내용이 없습니다." });
    }

    // Individual personalization based on profile
    let personalizationInfo = "";
    if (profile) {
      personalizationInfo = `
[사용자 프로필 정보 - 이 내용을 바탕으로 개인화된 답변을 제공하세요]
- 이름: ${profile.name || "사용자"}
- 직무/역할: ${profile.job || "정보 없음"}
- 전문 분야/관심사: ${profile.expertise || "정보 없음"}
- 선호하는 답변 스타일: ${profile.tone || "표준"}
`;
    }

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: chatHistory,
      config: {
        systemInstruction: `당신은 Nova Agent라는 자율형 AI 워크스페이스 어시스턴트입니다.${personalizationInfo}

        [도구 사용 지침 - 반드시 준수]
        1. 이미지 생성 요청: 사용자가 "그려줘", "이미지 만들어줘", "사진 보여줘" 등 시각적 자료를 요청하면 **무조건** 'generate_image' 도구를 호출해야 합니다. 텍스트로만 설명하는 것은 금지됩니다.
        2. 실시간 정보 요청: "오늘 날씨", "최신 뉴스", "현재 가격" 등 최신 정보가 필요할 때는 **무조건** 'googleSearch' 도구를 사용하여 실제 웹 데이터를 확인하세요.
        3. 문서 작성: 보고서나 기사 등 긴 글은 제목(#)과 소제목(##)을 포함한 마크다운 형식을 사용하세요.

        답변은 항상 한국어로 친절하게 작성하며, 도구 사용 시 그 결과를 바탕으로 설명해 주세요.`,
        temperature: 0.7,
        topP: 0.95,
        tools: [
          { googleSearch: {} },
          { functionDeclarations: [generateImageTool] }
        ],
        toolConfig: { includeServerSideToolInvocations: true }
      }
    });

    const response = result;
    let content = "";
    try {
      content = response.text || "";
    } catch (e) {
      // No text part
    }
    
    let artifact = null;
    let sources = [];

    // Search results (Grounding)
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      sources = response.candidates[0].groundingMetadata.groundingChunks
        .filter((chunk: any) => chunk.web)
        .map((chunk: any) => ({ title: chunk.web.title, url: chunk.web.uri }));
    }

    // Tools (Image Generation)
    const functionCalls = response.functionCalls;
    if (functionCalls && functionCalls.length > 0) {
      const imgCall = functionCalls.find(c => c.name === "generate_image");
      if (imgCall) {
        const { prompt: imgPrompt } = imgCall.args as any;
        // Use more of the prompt for unsplash
        const searchTerms = imgPrompt.split(',').slice(0, 3).join(',').trim();
        artifact = { 
          type: 'image', 
          content: `https://images.unsplash.com/featured/?${encodeURIComponent(searchTerms)}&sig=${Date.now()}`
        };
        if (!content) content = "🎨 요청하신 이미지를 생성했습니다. '결과물' 탭을 확인해 보세요.";
      }
    }

    // Document heuristic
    if (!artifact && content.length > 300 && (content.includes('# ') || content.includes('## '))) {
      artifact = { type: 'document', content: content };
    }

    res.json({ content: content.trim(), artifact, sources });
  } catch (error: any) {
    console.error("Agent error:", error);
    if (error.status === 429 || error.message?.includes('429')) {
      return res.status(429).json({ 
        error: "할당량 초과", 
        detail: "API 사용량이 일시적으로 초과되었습니다. 잠시 후 상단 '새 작업 시작'을 누르고 다시 시도해 주세요." 
      });
    }
    res.status(500).json({ error: "에이전트 오류", detail: error.message });
  }
});

// Tool endpoints (Mock for now, will connect to real logic)
app.post("/api/tools/search", async (req, res) => {
  const { query } = req.body;
  // Mock search result - in real app would use Google Search API
  res.json({ results: [`Search results for "${query}"...`] });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
