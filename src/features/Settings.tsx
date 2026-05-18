import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  User, 
  Settings as SettingsIcon, 
  Bell, 
  Shield, 
  Palette, 
  Save, 
  ArrowLeft,
  Briefcase,
  Target,
  MessageSquare,
  Sparkles,
  Loader2
} from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';

interface UserProfile {
  name: string;
  job: string;
  expertise: string;
  interests: string;
  tone: string;
}

export function Settings({ onBack }: { onBack: () => void }) {
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    job: '',
    expertise: '',
    interests: '',
    tone: 'professional'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    if (!auth.currentUser) return;
    try {
      const docRef = doc(db, 'profiles', auth.currentUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        // Default from auth if profile doesn't exist
        setProfile(prev => ({ ...prev, name: auth.currentUser?.displayName || '' }));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'profiles', auth.currentUser.uid), profile);
      toast.success('프로필 정보가 업데이트되었습니다. 이제 Nova Agent가 당신을 더 잘 이해합니다!');
    } catch (error) {
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <header className="p-8 border-b border-white/10 bg-surface/30 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold font-display flex items-center gap-3">
                <SettingsIcon className="w-8 h-8 text-slate-400" />
                시스템 설정
              </h1>
              <p className="text-slate-500 text-sm mt-1">에이전트 개인화 및 계정 환경설정을 관리하세요.</p>
            </div>
          </div>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-bold hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            설정 저장하기
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-[radial-gradient(ellipse_at_bottom_left,rgba(63,94,251,0.05)_0%,rgba(0,0,0,0)_50%)]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Navigation Tabs (Simulated) */}
          <nav className="md:col-span-3 space-y-2">
            <button className="w-full flex items-center gap-3 p-4 rounded-xl bg-primary/10 border border-primary/30 text-white font-bold text-left">
              <User className="w-4 h-4 text-primary" />
              AI 페르소나 프로필
            </button>
            <button className="w-full flex items-center gap-3 p-4 rounded-xl hover:bg-white/5 text-slate-400 text-left transition-all">
              <Bell className="w-4 h-4" />
              알림 설정
            </button>
            <button className="w-full flex items-center gap-3 p-4 rounded-xl hover:bg-white/5 text-slate-400 text-left transition-all">
              <Shield className="w-4 h-4" />
              보안 및 개인정보
            </button>
            <button className="w-full flex items-center gap-3 p-4 rounded-xl hover:bg-white/5 text-slate-400 text-left transition-all">
              <Palette className="w-4 h-4" />
              테마 및 디자인
            </button>
          </nav>

          {/* Settings Content */}
          <div className="md:col-span-9 space-y-8">
            <section className="glass-card p-8 space-y-8">
              <div className="flex items-center gap-3 text-primary mb-2">
                <Sparkles className="w-5 h-5" />
                <h2 className="text-xl font-bold font-display">AI 개인화 정보</h2>
              </div>
              <p className="text-sm text-slate-400">여기에 입력된 정보는 Nova Agent가 답변을 생성할 때 참고하게 됩니다. 구체적으로 적을수록 더 정확한 도움을 받을 수 있습니다.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <User className="w-3 h-3" /> 사용자 이름
                  </label>
                  <input 
                    type="text" 
                    value={profile.name}
                    onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm focus:border-primary/50 focus:outline-none"
                    placeholder="홍길동"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <Briefcase className="w-3 h-3" /> 현재 직무 (Role)
                  </label>
                  <input 
                    type="text" 
                    value={profile.job}
                    onChange={(e) => setProfile(prev => ({ ...prev, job: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm focus:border-primary/50 focus:outline-none"
                    placeholder="소프트웨어 엔지니어, 마케팅 팀장 등"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <Target className="w-3 h-3" /> 주요 관심사 및 전문 분야
                </label>
                <textarea 
                  value={profile.expertise}
                  onChange={(e) => setProfile(prev => ({ ...prev, expertise: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm focus:border-primary/50 focus:outline-none h-24 resize-none"
                  placeholder="예: 인공지능 트렌드, 웹3 기술 리서치, 스타트업 비즈니스 전략..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <MessageSquare className="w-3 h-3" /> 대화 및 답변 스타일 선호도
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { id: 'professional', label: '전문적인', icon: '👔' },
                    { id: 'friendly', label: '친근한', icon: '🤝' },
                    { id: 'concise', label: '간결한', icon: '⚡' },
                    { id: 'creative', label: '창의적인', icon: '🎨' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setProfile(prev => ({ ...prev, tone: t.id }))}
                      className={`p-4 rounded-xl border text-center transition-all ${
                        profile.tone === t.id 
                          ? 'bg-primary/10 border-primary text-white' 
                          : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/10'
                      }`}
                    >
                      <div className="text-xl mb-1">{t.icon}</div>
                      <div className="text-[10px] font-bold">{t.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="glass-card p-8 bg-red-400/5 border-red-400/10">
               <h3 className="text-red-400 font-bold mb-4 flex items-center gap-2">
                 <Shield className="w-4 h-4" /> 위험 요소 관리
               </h3>
               <p className="text-sm text-slate-400 mb-6">계정이나 저장된 모든 데이터를 영구적으로 삭제할 수 있습니다. 이 작업은 되돌릴 수 없습니다.</p>
               <button className="px-6 py-3 border border-red-400/20 text-red-400 hover:bg-red-400/10 rounded-xl font-bold text-xs transition-all">
                 계정 및 모든 데이터 삭제
               </button>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
