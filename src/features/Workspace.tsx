import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Terminal, 
  Layout, 
  FileText, 
  Image as ImageIcon, 
  ArrowLeft,
  Sparkles,
  Zap,
  Activity,
  CheckCircle2,
  Circle,
  Loader2,
  Paperclip,
  Share2,
  Maximize2,
  Save,
  Download
} from 'lucide-react';
import Markdown from 'react-markdown';
import { useAuthStore } from '../store/useStore';
import { toast } from 'sonner';
import { db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources?: { title: string; url: string }[];
}

interface Artifact {
  type: 'document' | 'image';
  content: string;
}

interface TaskStep {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  icon: any;
}

export function Workspace({ onBack }: { onBack: () => void }) {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: '안녕하세요! Nova 자율 에이전트입니다. 무엇을 실행할까요?' }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'output'>('chat');
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  
  const [steps, setSteps] = useState<TaskStep[]>([
    { id: '1', label: '의도 분석', status: 'completed', icon: <Circle className="w-4 h-4" /> },
    { id: '2', label: '작업 계획 수립', status: 'pending', icon: <Circle className="w-4 h-4" /> },
    { id: '3', label: '도구 및 데이터 수집', status: 'pending', icon: <Circle className="w-4 h-4" /> },
    { id: '4', label: '최종 실행 및 생성', status: 'pending', icon: <Circle className="w-4 h-4" /> },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isProcessing]);

  const handleSend = async () => {
    if (!input.trim() || isProcessing) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsProcessing(true);

    try {
      // Reset steps for new request
      setSteps(prev => prev.map((s, idx) => ({ ...s, status: idx === 0 ? 'completed' : 'pending' })));

      const updateStep = (id: string, status: any) => {
        setSteps(prev => prev.map(s => s.id === id ? { ...s, status } : s));
      };

      updateStep('2', 'running');
      await new Promise(r => setTimeout(r, 600));
      updateStep('2', 'completed');
      
      updateStep('3', 'running');
      await new Promise(r => setTimeout(r, 800));
      updateStep('3', 'completed');

      updateStep('4', 'running');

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

      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [...messages, userMessage],
          profile // Pass profile to API
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        // Handle 429 and other errors by showing the detailed message
        throw new Error(data.detail || data.error || '서버 응답 오류가 발생했습니다.');
      }

      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: 'assistant', 
        content: data.content,
        sources: data.sources
      }]);
      
      // Save to comprehensive task history
      if (user) {
        saveTaskToHistory(input, data.content, data.artifact, data.sources);
      }

      if (data.artifact) {
        setArtifact(data.artifact);
        // Automatically switch to output tab if an artifact is generated
        setActiveTab('output');
        toast.success(data.artifact.type === 'image' ? '이미지가 생성되었습니다.' : '문서가 생성되었습니다.');
        
        // Auto-save if it's a document
        if (data.artifact.type === 'document') {
          await saveToDatabase(data.artifact.content);
        }
      }

      updateStep('4', 'completed');
    } catch (error: any) {
      toast.error(error.message || 'AI 에이전트 실행 중 오류가 발생했습니다.');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const saveTaskToHistory = async (prompt: string, response: string, artifact: any, sources: any) => {
    if (!user) return;
    try {
      const taskId = `task_${Date.now()}`;
      await setDoc(doc(db, 'task_history', taskId), {
        userId: user.uid,
        prompt,
        response,
        artifact,
        sources,
        type: artifact ? artifact.type : (sources?.length > 0 ? 'search' : 'chat'),
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error('History save error:', error);
    }
  };

  const saveToDatabase = async (content: string) => {
    if (!user) return;
    try {
      const docId = `doc_${Date.now()}`;
      await setDoc(doc(db, 'documents', docId), {
        userId: user.uid,
        content,
        title: content.split('\n')[0].replace(/[#*]/g, '').trim() || 'AI Generated Document',
        type: 'markdown',
        createdAt: serverTimestamp()
      });
      console.log('Document saved automatically');
    } catch (error) {
      console.error('Save error:', error);
    }
  };

  const handleSaveDocument = async () => {
    if (!artifact || artifact.type !== 'document') return;
    
    const loadingToast = toast.loading('데이터베이스에 저장 중...');
    try {
      await saveToDatabase(artifact.content);
      toast.success('데이터베이스에 성공적으로 저장되었습니다.', { id: loadingToast });
    } catch (error) {
      toast.error('저장에 실패했습니다.', { id: loadingToast });
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent opacity-50" />
      
      {/* Sidebar (Workflow / Timeline) */}
      <aside className="w-80 border-r border-white/10 flex flex-col bg-surface/30 backdrop-blur-md">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary animate-pulse" />
            <span className="text-sm font-bold opacity-70">에이전트 가동 중</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6">실시간 실행 로그</h3>
          <div className="space-y-6">
            {steps.map((step, idx) => (
              <div key={step.id} className="relative pl-8 pb-2">
                {idx !== steps.length - 1 && (
                  <div className={`absolute left-3 top-6 w-[2px] h-full ${step.status === 'completed' ? 'bg-primary' : 'bg-white/10'}`} />
                )}
                <div className={`absolute left-0 top-1 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                  step.status === 'completed' ? 'bg-primary border-primary' : 
                  step.status === 'running' ? 'border-primary animate-pulse' : 'border-white/10'
                }`}>
                  {step.status === 'completed' ? <CheckCircle2 className="w-3 h-3 text-white" /> : 
                   step.status === 'running' ? <Sparkles className="w-3 h-3 text-primary" /> : 
                   <Circle className="w-3 h-3 text-white/20" />}
                </div>
                <div className="flex flex-col">
                  <span className={`text-sm font-bold ${step.status === 'running' ? 'text-primary' : 'text-slate-400'}`}>
                    {step.label}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {step.status === 'completed' ? '실행 완료' : step.status === 'running' ? '진행 중...' : '대기 중'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 border-t border-white/10 space-y-4">
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
            <p className="text-xs font-bold text-primary mb-2 flex items-center gap-2">
              <Zap className="w-3 h-3" />
              에이전트 컨텍스트
            </p>
            <p className="text-[10px] text-slate-400">
              모델: Gemini 3.0 Flash<br />
              모드: 자율 실행 (Autonomous)<br />
              도구: 검색, 문서화, 이미지
            </p>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col relative h-full">
        <header className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-surface/50 backdrop-blur-md z-10">
          <div className="flex gap-1 p-1 bg-white/5 rounded-xl border border-white/10">
            <button 
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'chat' ? 'bg-primary text-white shadow-lg' : 'text-slate-400'}`}
            >
              AI 상호작용
            </button>
            <button 
              onClick={() => setActiveTab('output')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'output' ? 'bg-primary text-white shadow-lg' : 'text-slate-400'}`}
            >
              결과물
            </button>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="text-slate-500 hover:text-white transition-colors">
              <Share2 className="w-5 h-5" />
            </button>
            <button className="text-slate-500 hover:text-white transition-colors">
              <Maximize2 className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === 'chat' ? (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute inset-0 flex flex-col"
              >
                <div ref={scrollRef} className="flex-1 space-y-8 overflow-y-auto pt-8 pb-40 px-12 scroll-smooth custom-scrollbar">
                  {messages.map((m) => (
                    <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] p-5 rounded-2xl ${
                        m.role === 'user' ? 'bg-primary text-white shadow-xl' : 'glass-card text-slate-200'
                      }`}>
                        <div className="markdown-body text-[15px] prose prose-invert max-w-none leading-relaxed">
                          <Markdown>{m.content}</Markdown>
                        </div>

                        {m.sources && m.sources.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-white/10">
                            <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-2 flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              참고 자료 및 출처
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {m.sources.map((source, idx) => (
                                <a 
                                  key={idx} 
                                  href={source.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-[11px] bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/5 text-slate-400 hover:text-white transition-colors truncate max-w-[200px]"
                                >
                                  {source.title}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isProcessing && (
                    <div className="flex justify-start">
                      <div className="glass-card p-4 rounded-2xl flex items-center gap-3">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span className="text-xs font-bold animate-pulse text-primary/80">에이전트가 생각 중입니다...</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Area */}
                <div className="absolute bottom-8 left-0 right-0 px-8 z-20">
                  <div className="max-w-4xl mx-auto flex items-end gap-3 p-2 bg-surface/90 border border-white/15 rounded-2xl glass backdrop-blur-2xl focus-within:border-primary/50 transition-all shadow-[0_-20px_50px_-10px_rgba(0,0,0,0.5)]">
                    <button className="p-3 text-slate-400 hover:text-primary transition-colors">
                      <Paperclip className="w-5 h-5" />
                    </button>
                    <textarea 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                      placeholder="무엇을 도와드릴까요? (Shift+Enter로 줄바꿈)"
                      className="flex-1 bg-transparent border-none focus:ring-0 py-3 text-[15px] resize-none max-h-40 overflow-y-auto"
                      rows={1}
                    />
                    <button 
                      onClick={handleSend}
                      disabled={!input.trim() || isProcessing}
                      className="p-3 bg-primary text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 transition-all neon-glow flex-shrink-0"
                    >
                      {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="output"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="h-full p-8"
              >
                <div className="flex flex-col gap-8 h-full pb-20 overflow-y-auto custom-scrollbar">
                  {/* Document View */}
                  <div className="glass-card p-6 flex flex-col gap-4 min-h-[500px] border-white/5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                          <FileText className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-bold">생성된 문서</span>
                      </div>
                      <div className="flex items-center gap-2">
                         <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-bold uppercase tracking-wider">Markdown</span>
                         {artifact?.type === 'document' && (
                           <button 
                             onClick={() => handleSaveDocument()}
                             className="flex items-center gap-2 px-3 py-1.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-lg text-xs font-bold transition-all border border-primary/20"
                           >
                             <CheckCircle2 className="w-3.5 h-3.5" />
                             데이터베이스 저장
                           </button>
                         )}
                         <button className="p-1.5 hover:bg-white/5 rounded-lg text-slate-400 transition-colors">
                           <Share2 className="w-4 h-4" />
                         </button>
                      </div>
                    </div>
                    <div className="flex-1 bg-black/40 rounded-2xl p-8 overflow-y-auto border border-white/5">
                      {artifact?.type === 'document' ? (
                        <div className="markdown-body prose prose-invert prose-slate max-w-none">
                          <Markdown>{artifact.content}</Markdown>
                        </div>
                      ) : (
                        <div className="h-full py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
                           <FileText className="w-12 h-12 opacity-10" />
                           <p className="text-sm italic">현재 생성된 문서가 없습니다.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Image View */}
                  <div className="glass-card p-6 flex flex-col gap-4 border-white/5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
                          <ImageIcon className="w-4 h-4 text-accent" />
                        </div>
                        <span className="font-bold">에셋 갤러리</span>
                      </div>
                      <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded font-bold uppercase tracking-wider">AI Generation</span>
                    </div>
                    <div className="bg-black/40 rounded-2xl p-6 border border-white/5">
                      {artifact?.type === 'image' ? (
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="group relative aspect-square bg-white/5 rounded-xl overflow-hidden border border-white/10 shadow-2xl">
                             <img 
                               src={artifact.content} 
                               alt="Generated AI Asset" 
                               className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                               referrerPolicy="no-referrer"
                             />
                             <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                               <button className="p-3 bg-primary text-white rounded-full hover:scale-110 transition-transform">
                                 <Maximize2 className="w-5 h-5" />
                               </button>
                               <button className="p-3 bg-white/20 backdrop-blur-md text-white rounded-full hover:scale-110 transition-transform">
                                 <Share2 className="w-5 h-5" />
                               </button>
                             </div>
                           </div>
                           <div className="flex flex-col justify-center gap-4">
                             <div className="p-6 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                                <div>
                                  <p className="text-xs font-bold text-slate-400 mb-1">메타데이터</p>
                                  <p className="text-[10px] text-slate-500 font-mono">ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
                                  <p className="text-[10px] text-slate-500 font-mono">Format: WEBP / 1024x1024</p>
                                </div>
                                <div className="pt-4 border-t border-white/5">
                                  <p className="text-xs font-bold text-slate-400 mb-2">프롬프트 정보</p>
                                  <p className="text-[11px] text-slate-500 leading-relaxed italic">
                                    "사용자의 요청을 바탕으로 AI가 시각적으로 재구성한 제주도 여행 컨셉 이미지입니다."
                                  </p>
                                </div>
                                <button className="w-full py-3 bg-accent text-white rounded-xl font-bold text-sm hover:scale-105 transition-all shadow-lg shadow-accent/20">
                                  고화질 다운로드
                                </button>
                             </div>
                           </div>
                         </div>
                      ) : (
                        <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="aspect-square bg-white/5 rounded-xl border border-dashed border-white/10 flex items-center justify-center">
                                <ImageIcon className="w-8 h-8 text-white/5" />
                              </div>
                            ))}
                          </div>
                          <p className="text-sm italic mt-4">이미지 생성을 요청하면 여기에 표시됩니다.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
