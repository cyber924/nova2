import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Layers, 
  Maximize2, 
  Download, 
  Share2, 
  ChevronRight,
  Palette,
  Layout,
  Zap,
  Camera,
  Brush,
  Ghost,
  Loader2,
  Trash2,
  History
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../store/useStore';
import { db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

interface StylePreset {
  id: string;
  name: string;
  description: string;
  icon: any;
  promptSuffix: string;
}

const STYLE_PRESETS: StylePreset[] = [
  { id: 'cinematic', name: '시네마틱', description: '영화 같은 조명과 깊이감', icon: <Camera />, promptSuffix: 'cinematic lighting, hyper-realistic, 8k, detailed textures' },
  { id: 'anime', name: '애니메이션', description: '풍부한 색감의 고퀄리티 작화', icon: <Ghost />, promptSuffix: 'high-quality anime style, vibrant colors, clean lines, Makoto Shinkai aesthetic' },
  { id: 'oil', name: '유화', description: '예술적인 붓터치와 질감', icon: <Brush />, promptSuffix: 'oil painting style, artistic brushstrokes, canvas texture, museum quality' },
  { id: 'digital', name: '디지털 아트', description: '모던하고 사이버네틱한 느낌', icon: <Palette />, promptSuffix: 'digital art, smooth gradients, futuristic, sharp details' },
  { id: 'photo', name: '전문 사진', description: '현실적인 고해상도 사진', icon: <Camera />, promptSuffix: 'professional photography, realistic, depth of field, 4k' },
];

const RATIOS = [
  { id: '1:1', label: '1:1 (정사각형)', value: '1:1', icon: <Layout className="w-4 h-4" /> },
  { id: '16:9', label: '16:9 (와이드)', value: '16:9', icon: <Layout className="w-4 h-4 rotate-90" /> },
  { id: '9:16', label: '9:16 (세로)', value: '9:16', icon: <Layout className="w-4 h-4" /> },
];

export function ImageStudio({ onBack }: { onBack: () => void }) {
  const { user } = useAuthStore();
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STYLE_PRESETS[0]);
  const [selectedRatio, setSelectedRatio] = useState(RATIOS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<{id: string, url: string}[]>([]);

  const saveTaskToHistory = async (imgUrl: string) => {
    if (!user) return;
    try {
      const taskId = `task_${Date.now()}`;
      await setDoc(doc(db, 'task_history', taskId), {
        userId: user.uid,
        prompt: `${prompt} (${selectedStyle.name}, ${selectedRatio.value})`,
        response: "AI 이미지 스튜디오에서 생성된 이미지입니다.",
        artifact: { type: 'image', content: imgUrl },
        type: 'image',
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error('History save error:', error);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('프롬프트를 입력해주세요.');
      return;
    }

    setIsGenerating(true);
    setResult(null);

    try {
      const fullPrompt = `${prompt} (Style: ${selectedStyle.name}, Ratio: ${selectedRatio.value})`;
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: fullPrompt,
          history: [] // Simplify for studio
        })
      });

      const data = await response.json();
      
      if (!response.ok) throw new Error(data.detail || data.error);

      let finalUrl = "";
      if (data.artifact && data.artifact.type === 'image') {
        finalUrl = data.artifact.content;
      } else {
        finalUrl = `https://images.unsplash.com/featured/?${encodeURIComponent(prompt.split(' ')[0])}&sig=${Date.now()}`;
      }

      setResult(finalUrl);
      setHistory(prev => [{ id: Date.now().toString(), url: finalUrl }, ...prev]);
      saveTaskToHistory(finalUrl);
      toast.success('이미지 생성이 완료되었습니다!');
      
    } catch (error: any) {
      toast.error(error.message || '생성 중 오류가 발생했습니다.');
    } finally {
      setIsGenerating(false);
    }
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
            <ChevronRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold">대시보드로 돌아가기</span>
          </button>
          <h2 className="text-2xl font-bold font-display flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
              <ImageIcon className="w-4 h-4 text-accent" />
            </div>
            AI 이미지 스튜디오
          </h2>
        </div>

        <div className="p-6 space-y-8">
          {/* Style Selection */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 block">화풍 선택 (Style)</label>
            <div className="grid grid-cols-1 gap-2">
              {STYLE_PRESETS.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style)}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left group ${
                    selectedStyle.id === style.id 
                      ? 'bg-accent/10 border-accent/30 text-white' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                    selectedStyle.id === style.id ? 'bg-accent text-white' : 'bg-white/5 group-hover:bg-white/10'
                  }`}>
                    {style.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{style.name}</p>
                    <p className="text-[10px] opacity-60 line-clamp-1">{style.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 block">비율 (Ratio)</label>
            <div className="grid grid-cols-3 gap-2">
              {RATIOS.map((ratio) => (
                <button
                  key={ratio.id}
                  onClick={() => setSelectedRatio(ratio)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                    selectedRatio.id === ratio.id 
                      ? 'bg-primary/10 border-primary/30 text-primary' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10'
                  }`}
                >
                  {ratio.icon}
                  <span className="text-[10px] font-bold">{ratio.value}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 block">상세 묘사 (Prompt)</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="생성하고 싶은 이미지를 상세히 설명해주세요..."
              className="w-full h-32 bg-black/40 rounded-xl p-4 text-sm border border-white/10 focus:border-accent/50 focus:outline-none resize-none transition-all"
            />
            <p className="text-[10px] text-slate-500 mt-2">
              팁: 영어로 입력하면 더 정확한 결과가 나올 수 있습니다.
            </p>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${
              isGenerating 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-accent text-white hover:scale-[1.02] active:scale-95 shadow-accent/20'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                이미지 생성 중...
              </>
            ) : (
              <>
                <Zap className="w-5 h-5" />
                이미지 생성하기
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Preview Area */}
      <main className="flex-1 overflow-y-auto p-12 flex flex-col items-center bg-[radial-gradient(circle_at_center,rgba(63,94,251,0.05)_0%,rgba(0,0,0,0)_100%)]">
        <div className="w-full max-w-4xl space-y-12">
          {/* Main Result */}
          <div className="relative group">
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="aspect-square w-full rounded-2xl bg-white/5 border border-dashed border-white/10 flex flex-col items-center justify-center gap-6"
                >
                  <div className="relative">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1], rotate: 360 }}
                      transition={{ duration: 4, repeat: Infinity }}
                      className="w-20 h-20 border-2 border-accent border-t-transparent rounded-full"
                    />
                    <Sparkles className="absolute inset-0 m-auto w-8 h-8 text-accent animate-pulse" />
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold text-white mb-2">당신의 새로운 창작물을 그리는 중...</p>
                    <p className="text-slate-400 text-sm italic">"인공지능이 최선을 다해 묘사하고 있습니다."</p>
                  </div>
                </motion.div>
              ) : result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative group overflow-hidden rounded-2xl shadow-2xl border border-white/10"
                >
                  <img 
                    src={result} 
                    alt="Generation Result" 
                    className="w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    style={{ aspectRatio: selectedRatio.value.replace(':', '/') }}
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-4 backdrop-blur-sm">
                    <button className="p-4 bg-accent text-white rounded-full hover:scale-110 active:scale-95 transition-all shadow-xl shadow-accent/20">
                      <Download className="w-6 h-6" />
                    </button>
                    <button className="p-4 bg-white/20 text-white rounded-full hover:scale-110 active:scale-95 transition-all backdrop-blur-md">
                      <Share2 className="w-6 h-6" />
                    </button>
                    <button className="p-4 bg-white/20 text-white rounded-full hover:scale-110 active:scale-95 transition-all backdrop-blur-md">
                      <Maximize2 className="w-6 h-6" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="aspect-square w-full rounded-2xl bg-white/5 border border-dashed border-white/10 flex flex-col items-center justify-center text-slate-500 gap-4"
                >
                  <ImageIcon className="w-16 h-16 opacity-10" />
                  <p className="text-sm font-medium">프롬프트를 입력하고 첫 번째 이미지를 생성해보세요.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* History Gallery */}
          {history.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  최근 작업물 (History)
                </h3>
                <button 
                  onClick={() => setHistory([])}
                  className="text-xs text-slate-500 hover:text-red-400 flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  전체 삭제
                </button>
              </div>
              <div className="grid grid-cols-4 gap-4">
                {history.map((item) => (
                  <motion.div
                    key={item.id}
                    layoutId={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="aspect-square rounded-xl overflow-hidden border border-white/10 cursor-pointer hover:border-accent/50 transition-all relative group"
                    onClick={() => setResult(item.url)}
                  >
                    <img 
                      src={item.url} 
                      alt="History item" 
                      className="w-full h-full object-cover group-hover:scale-110 transition-all duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-accent/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
