import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  BookOpen, 
  Newspaper, 
  FileSearch, 
  ClipboardCheck,
  ChevronRight,
  ArrowLeft,
  Zap,
  Loader2,
  Copy,
  Download,
  Share2,
  Sparkles,
  History,
  Trash2,
  Save,
  PenTool,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';
import Markdown from 'react-markdown';
import { useAuthStore } from '../store/useStore';
import { db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';

interface DocType {
  id: string;
  name: string;
  description: string;
  icon: any;
  promptGuidance: string;
}

const DOC_TYPES: DocType[] = [
  { 
    id: 'report', 
    name: '비즈니스 리포트', 
    description: '구조화된 데이터와 분석 중심의 보고서', 
    icon: <ClipboardCheck />, 
    promptGuidance: '전문적인 비즈니스 리포트 형식으로 작성해줘. 개요, 현황 분석, 전략적 제언, 결론 순서로 구성하고 표나 리스트를 활용해.'
  },
  { 
    id: 'article', 
    name: '뉴스 기사', 
    description: '객관적인 사실 중심의 정보 전달', 
    icon: <Newspaper />, 
    promptGuidance: '보도자료 또는 뉴스 기사 스타일로 작성해줘. 헤드라인을 강조하고 역피라미드 구조로 핵심 내용을 상단에 배치해.' 
  },
  { 
    id: 'blog', 
    name: '블로그 포스팅', 
    description: '독자의 흥미를 끄는 스토리텔링형 글', 
    icon: <PenTool />, 
    promptGuidance: '친근한 어조의 블로그 포스팅으로 작성해줘. 소제목을 자주 사용하고 독자의 공감을 이끌어내는 서론과 요약된 결론을 포함해.' 
  },
  { 
    id: 'research', 
    name: '기술 리서치', 
    description: '심도 있는 전문 지식 중심의 연구 서적', 
    icon: <FileSearch />, 
    promptGuidance: '심도 있는 학술적/기술적 리서치 보고서로 작성해줘. 관련 기술 동향, 아키텍처 분석, 장단점 비교 등을 상세히 다뤄.' 
  },
  { 
    id: 'proposal', 
    name: '프로젝트 제안서', 
    description: '설득력 있는 목표와 계획 중심의 제안', 
    icon: <BookOpen />, 
    promptGuidance: '설득력 있는 프로젝트 제안서를 작성해줘. 문제 정의, 해결 방안, 기대 효과, 타임라인을 명확하게 제시해.' 
  },
];

const TONES = [
  { id: 'professional', name: '전문적인', icon: '👔' },
  { id: 'friendly', name: '친근한', icon: '🤝' },
  { id: 'analytical', name: '분석적인', icon: '📊' },
  { id: 'creative', name: '창의적인', icon: '🎨' },
];

export function DocumentStudio({ onBack }: { onBack: () => void }) {
  const { user } = useAuthStore();
  const [topic, setTopic] = useState('');
  const [selectedType, setSelectedType] = useState(DOC_TYPES[0]);
  const [selectedTone, setSelectedTone] = useState(TONES[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<{id: string, title: string, content: string}[]>([]);

  const saveTaskToHistory = async (content: string) => {
    if (!user) return;
    try {
      const taskId = `task_${Date.now()}`;
      await setDoc(doc(db, 'task_history', taskId), {
        userId: user.uid,
        prompt: `[${selectedType.name}] ${topic}`,
        response: content,
        type: 'document',
        artifact: { type: 'document', content },
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error('History save error:', error);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast.error('주제를 입력해주세요.');
      return;
    }

    setIsGenerating(true);
    setResult(null);

    try {
      // Fetch user profile for personalization
      let profile = null;
      if (user) {
        try {
          const profileSnap = await getDoc(doc(db, 'profiles', user.uid));
          if (profileSnap.exists()) {
            profile = profileSnap.data();
          }
        } catch (e) {
          console.error("Profile fetch error:", e);
        }
      }

      const fullPrompt = `Topic: ${topic}\nDocument Type: ${selectedType.name}\nTone: ${selectedTone.name}\nGuidance: ${selectedType.promptGuidance}\n\n위의 정보를 바탕으로 전문적인 마크다운 문서를 작성해줘.`;
      
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: fullPrompt,
          history: [],
          profile // Pass profile to API
        })
      });

      const data = await response.json();
      
      if (!response.ok) throw new Error(data.detail || data.error);

      const content = data.content;
      setResult(content);
      const title = content.split('\n')[0].replace(/[#*]/g, '').trim() || topic;
      setHistory(prev => [{ id: Date.now().toString(), title, content }, ...prev]);
      saveTaskToHistory(content);
      toast.success('문서 생성이 완료되었습니다!');
      
    } catch (error: any) {
      toast.error(error.message || '생성 중 오류가 발생했습니다.');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('클립보드에 복사되었습니다.');
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Configuration Sidebar */}
      <aside className="w-80 border-r border-white/10 flex flex-col glass overflow-y-auto custom-scrollbar">
        <div className="p-6 border-b border-white/10">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-4 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold">대시보드로 돌아가기</span>
          </button>
          <h2 className="text-2xl font-bold font-display flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            AI 문서 스튜디오
          </h2>
        </div>

        <div className="p-6 space-y-8">
          {/* Document Type Selection */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 block">문서 형식 (Format)</label>
            <div className="grid grid-cols-1 gap-2">
              {DOC_TYPES.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type)}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left group ${
                    selectedType.id === type.id 
                      ? 'bg-primary/10 border-primary/30 text-white' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                    selectedType.id === type.id ? 'bg-primary text-white' : 'bg-white/5 group-hover:bg-white/10'
                  }`}>
                    {type.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{type.name}</p>
                    <p className="text-[10px] opacity-60 line-clamp-1">{type.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Tone Selection */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 block">어조 (Tone)</label>
            <div className="grid grid-cols-2 gap-2">
              {TONES.map((tone) => (
                <button
                  key={tone.id}
                  onClick={() => setSelectedTone(tone)}
                  className={`flex items-center gap-2 p-3 rounded-xl border transition-all ${
                    selectedTone.id === tone.id 
                      ? 'bg-emerald-400/10 border-emerald-400/30 text-emerald-400' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10'
                  }`}
                >
                  <span className="text-lg">{tone.icon}</span>
                  <span className="text-[10px] font-bold">{tone.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Topic Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 block">주제 및 개요 (Topic)</label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="작성하고 싶은 문서의 핵심 주제를 입력하세요..."
              className="w-full h-32 bg-black/40 rounded-xl p-4 text-sm border border-white/10 focus:border-primary/50 focus:outline-none resize-none transition-all"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${
              isGenerating 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-primary text-white hover:scale-[1.02] active:scale-95 shadow-primary/20 neon-glow'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                문서 작성 중...
              </>
            ) : (
              <>
                <Zap className="w-5 h-5" />
                문서 생성하기
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Content Area */}
      <main className="flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top_right,rgba(63,94,251,0.03)_0%,rgba(0,0,0,0)_100%)] flex flex-col">
        <header className="p-8 pb-0 flex items-center justify-between">
           <div>
             <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Editor Preview</h3>
             <p className="text-2xl font-bold">{result ? "생성된 문서 확인" : "새로운 문서 대기중"}</p>
           </div>
           {result && (
             <div className="flex items-center gap-3">
                <button 
                  onClick={() => copyToClipboard(result)}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold transition-all border border-white/5"
                >
                  <Copy className="w-4 h-4" />
                  복사
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/20">
                  <Download className="w-4 h-4" />
                  내려받기
                </button>
             </div>
           )}
        </header>

        <div className="flex-1 p-8">
           <AnimatePresence mode="wait">
             {isGenerating ? (
               <motion.div
                 key="generating"
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 className="h-full rounded-2xl bg-white/5 border border-dashed border-white/10 flex flex-col items-center justify-center gap-6"
               >
                 <div className="flex gap-2">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ height: [20, 60, 20], opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                        className="w-2 bg-primary rounded-full"
                      />
                    ))}
                 </div>
                 <div className="text-center">
                    <p className="text-xl font-bold text-white mb-2">전문적인 내용을 구성하는 중입니다...</p>
                    <p className="text-slate-400 text-sm italic">"선택하신 어조와 형식에 맞춰 최적의 문장력을 발휘하고 있습니다."</p>
                 </div>
               </motion.div>
             ) : result ? (
               <motion.div
                 key="result"
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="max-w-4xl mx-auto w-full glass-card p-12 mb-20"
               >
                 <div className="markdown-body prose prose-invert prose-slate max-w-none">
                    <Markdown>{result}</Markdown>
                 </div>
               </motion.div>
             ) : (
               <motion.div
                 key="empty"
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 className="h-full flex flex-col items-center justify-center text-slate-500 opacity-30 gap-4"
               >
                 <BookOpen className="w-20 h-20" />
                 <p className="text-lg font-medium">왼쪽 설정창에서 주제를 입력하고 생성을 시작하세요.</p>
               </motion.div>
             )}
           </AnimatePresence>
        </div>

        {/* Floating Mini History */}
        {history.length > 0 && (
          <div className="fixed bottom-8 right-8">
            <div className="group relative">
               <button className="w-14 h-14 bg-accent text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-all">
                  <History className="w-6 h-6" />
               </button>
               <div className="absolute bottom-full right-0 mb-4 w-64 bg-surface/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all translate-y-4 group-hover:translate-y-0">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">최근 생성 문서</p>
                    <button onClick={() => setHistory([])} className="text-slate-600 hover:text-red-400">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                     {history.map((h) => (
                       <button
                         key={h.id}
                         onClick={() => setResult(h.content)}
                         className="w-full p-2 text-left hover:bg-white/5 rounded-lg border border-transparent hover:border-white/5 transition-all"
                       >
                         <p className="text-xs font-bold truncate">{h.title}</p>
                         <p className="text-[8px] text-slate-500">ID: {h.id.slice(-6)}</p>
                       </button>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
