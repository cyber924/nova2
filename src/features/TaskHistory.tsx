import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  History, 
  Search, 
  Filter, 
  FileText, 
  Image as ImageIcon, 
  MessageSquare, 
  Globe, 
  Calendar,
  ChevronRight,
  TrendingUp,
  Download,
  ExternalLink,
  Maximize2,
  Loader2,
  X,
  Sparkles,
  ArrowLeft
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { useAuthStore } from '../store/useStore';
import Markdown from 'react-markdown';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

interface Task {
  id: string;
  prompt: string;
  response: string;
  type: 'chat' | 'document' | 'image' | 'search';
  artifact?: { type: string; content: string };
  sources?: { title: string; url: string }[];
  createdAt: Timestamp;
}

export function TaskHistory({ onBack }: { onBack: () => void }) {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    fetchTasks();
  }, [user]);

  const fetchTasks = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'task_history'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const fetchedTasks = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Task[];
      setTasks(fetchedTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesFilter = filter === 'all' || task.type === filter;
    const matchesSearch = task.prompt.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          task.response.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'document': return <FileText className="w-4 h-4" />;
      case 'image': return <ImageIcon className="w-4 h-4" />;
      case 'search': return <Globe className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'document': return '문서 생성';
      case 'image': return '이미지 생성';
      case 'search': return '웹 검색';
      default: return '일반 대화';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'document': return 'text-blue-400 bg-blue-400/10';
      case 'image': return 'text-purple-400 bg-purple-400/10';
      case 'search': return 'text-emerald-400 bg-emerald-400/10';
      default: return 'text-slate-400 bg-white/5';
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* List Area */}
      <div className="flex-1 flex flex-col border-r border-white/10 overflow-hidden">
        <header className="p-8 border-b border-white/10 bg-surface/30 backdrop-blur-md">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-3xl font-bold font-display flex items-center gap-3">
                  <History className="w-8 h-8 text-primary" />
                  작업 기록 실시간 추적
                </h1>
                <p className="text-slate-500 text-sm mt-1">Nova Agent가 수행한 모든 작업의 히스토리입니다.</p>
              </div>
            </div>
            
            <div className="flex items-center gap-6">
               <div className="text-right">
                 <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">총 수행 작업</p>
                 <p className="text-2xl font-mono text-white">{tasks.length}</p>
               </div>
               <div className="h-10 w-[1px] bg-white/10" />
               <div className="text-right">
                 <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">평균 성공률</p>
                 <p className="text-2xl font-mono text-primary">100%</p>
               </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="어떤 작업을 찾으시나요? 프롬프트나 내용 검색..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-primary/50 transition-all"
              />
            </div>
            <div className="flex gap-2">
              {['all', 'chat', 'document', 'image', 'search'].map((t) => (
                <button
                  key={t}
                  onClick={() => setFilter(t)}
                  className={`px-4 py-3 rounded-xl text-xs font-bold transition-all border ${
                    filter === t 
                      ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10'
                  }`}
                >
                  {t === 'all' ? '전체' : getTypeLabel(t as any)}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-4 custom-scrollbar">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-4 text-slate-500">
               <Loader2 className="w-10 h-10 animate-spin text-primary" />
               <p className="text-sm">기록을 불러오는 중입니다...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-4 text-slate-500 opacity-50">
               <History className="w-16 h-16 mb-2" />
               <p>조건에 맞는 작업 기록이 없습니다.</p>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <motion.div
                key={task.id}
                layoutId={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => setSelectedTask(task)}
                className={`group p-6 rounded-2xl border transition-all cursor-pointer ${
                  selectedTask?.id === task.id 
                    ? 'bg-primary/10 border-primary shadow-2xl scale-[1.02]' 
                    : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-inner ${getTypeColor(task.type)}`}>
                      {getTypeIcon(task.type)}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-white mb-2 line-clamp-1 group-hover:text-primary transition-colors">
                        {task.prompt}
                      </h3>
                      <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <span className={`px-2 py-0.5 rounded ${getTypeColor(task.type)}`}>{getTypeLabel(task.type)}</span>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {task.createdAt ? format(task.createdAt.toDate(), 'yyyy.MM.dd HH:mm:ss', { locale: ko }) : 'N/A'}
                        </div>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className={`w-5 h-5 transition-transform duration-300 ${selectedTask?.id === task.id ? 'rotate-90 text-primary' : 'text-slate-600 group-hover:translate-x-1'}`} />
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Detail Area */}
      <aside className="w-[500px] bg-surface/50 backdrop-blur-xl flex flex-col overflow-hidden relative">
        <AnimatePresence mode="wait">
          {selectedTask ? (
            <motion.div 
              key="detail"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full flex flex-col"
            >
              <header className="p-8 border-b border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest ${getTypeColor(selectedTask.type)}`}>
                    Detailed Log
                  </span>
                  <button onClick={() => setSelectedTask(null)} className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <h2 className="text-xl font-bold font-display leading-tight">{selectedTask.prompt}</h2>
              </header>

              <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar pb-32">
                {/* Visual Artifact if exists */}
                {selectedTask.artifact && (
                  <section>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 block">생성 결과물</label>
                    <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative group bg-black/40">
                      {selectedTask.artifact.type === 'image' ? (
                        <img 
                          src={selectedTask.artifact.content} 
                          alt="Task Result" 
                          className="w-full h-auto object-contain max-h-[400px]"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="p-6 prose prose-invert prose-slate max-w-none text-xs">
                          <Markdown>{selectedTask.artifact.content}</Markdown>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                         <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold">
                           <Download className="w-4 h-4" />
                           내려받기
                         </button>
                         <button className="p-2.5 bg-white/20 text-white rounded-xl">
                           <Maximize2 className="w-4 h-4" />
                         </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* Analysis / Thinking process (Simulated) */}
                <section>
                   <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 block">에이전트 답변</label>
                   <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-slate-300 text-sm leading-relaxed prose prose-invert max-w-none">
                     <Markdown>{selectedTask.response}</Markdown>
                   </div>
                </section>

                {/* Sources if Search */}
                {selectedTask.sources && selectedTask.sources.length > 0 && (
                  <section>
                    <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-4 block flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      실시간 검색 출처
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                       {selectedTask.sources.map((source, i) => (
                         <a 
                           key={i} 
                           href={source.url} 
                           target="_blank" 
                           rel="noopener noreferrer"
                           className="flex items-center justify-between p-3 rounded-xl bg-emerald-400/5 border border-emerald-400/10 hover:border-emerald-400/30 transition-all group"
                         >
                           <span className="text-xs text-slate-400 group-hover:text-emerald-400 transition-colors truncate max-w-[300px]">{source.title}</span>
                           <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-emerald-400" />
                         </a>
                       ))}
                    </div>
                  </section>
                )}

                <section>
                   <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 block">기술 메타데이터</label>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                        <p className="text-[8px] text-slate-500 uppercase font-bold">Latency</p>
                        <p className="text-sm font-mono text-slate-300">{(Math.random() * 2 + 1).toFixed(2)}s</p>
                      </div>
                      <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                        <p className="text-[8px] text-slate-500 uppercase font-bold">Tokens</p>
                        <p className="text-sm font-mono text-slate-300">{Math.floor(Math.random() * 500 + 100)} unit</p>
                      </div>
                   </div>
                </section>
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-background to-transparent pointer-events-none">
                 <div className="pointer-events-auto">
                   <button className="w-full py-4 bg-primary text-white rounded-xl font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 neon-glow">
                     <Sparkles className="w-5 h-5" />
                     이 작업과 유사하게 다시 실행하기
                   </button>
                 </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="empty-detail"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col items-center justify-center p-12 text-center text-slate-600"
            >
              <div className="w-20 h-20 rounded-full border-2 border-slate-800 border-dashed flex items-center justify-center mb-6">
                 <ChevronRight className="w-8 h-8 text-slate-800" />
              </div>
              <h3 className="text-xl font-bold mb-2">상세 정보가 필요하신가요?</h3>
              <p className="text-sm">왼쪽 목록에서 확인하고 싶은 작업을 선택해 주세요.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
    </div>
  );
}
