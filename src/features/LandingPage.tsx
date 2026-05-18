import { motion } from 'motion/react';
import { Sparkles, ArrowRight, Activity, Zap, FileText, Layers, Mail, Phone, MapPin, Globe, Github, Instagram } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { toast } from 'sonner';
import { useAuthStore } from '../store/useStore';

export function LandingPage({ onStart }: { onStart: () => void }) {
  const { user } = useAuthStore();
  
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      onStart();
    } catch (error) {
      toast.error('로그인에 실패했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-hidden selection:bg-primary/30 text-slate-200">
      {/* Background Orbs */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/20 rounded-full blur-[120px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center neon-glow">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <span className="text-2xl font-bold font-display tracking-tight text-white">Nova Agent</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-bold text-white">{user.displayName}</span>
                <span className="text-[10px] text-slate-500">{user.email}</span>
              </div>
              <button 
                onClick={onStart}
                className="px-6 py-2 bg-primary text-white rounded-full font-bold transition-all hover:scale-105 neon-glow text-sm"
              >
                대시보드
              </button>
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-full glass border border-white/10 transition-all font-bold text-sm"
            >
              로그인
            </button>
          )}
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-20 pb-32">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              <span>자율형 AI 워크스페이스</span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold font-display leading-[1.2] mb-6 text-white">
              AI가 직접 행동하는 <br />
              <span className="ai-gradient-text">Nova Agent</span>
            </h1>
            <p className="text-xl text-slate-400 mb-10 max-w-lg leading-relaxed">
              검색, 문서 생성, 이미지 제작, 업무 자동화까지.<br />
              Nova Agent가 스스로 생각하고 실행합니다.
            </p>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={user ? onStart : handleLogin}
                className="group px-8 py-4 bg-primary text-white rounded-2xl font-bold flex items-center gap-2 transition-all hover:scale-105 neon-glow"
              >
                {user ? '워크스페이스 열기' : '무료로 시작하기'}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button className="px-8 py-4 bg-surface rounded-2xl font-bold glass-card flex items-center gap-2 border-white/10">
                데모 보기
              </button>
            </div>
          </motion.div>

          {/* Hero Mockup */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="relative"
          >
            <div className="glass-card aspect-[4/3] p-4 relative overflow-hidden group border-white/10">
              <div className="absolute top-0 left-0 w-full h-8 bg-white/5 border-b border-white/10 flex items-center px-4 gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500/50" />
                <div className="w-2 h-2 rounded-full bg-yellow-500/50" />
                <div className="w-2 h-2 rounded-full bg-green-500/50" />
              </div>
              <div className="mt-8 grid grid-cols-3 gap-4 h-full">
                <div className="col-span-1 space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-12 bg-white/5 rounded-xl animate-pulse" />
                  ))}
                </div>
                <div className="col-span-2 space-y-4 pt-2">
                  <div className="h-40 bg-primary/5 border border-primary/20 rounded-2xl flex items-center justify-center">
                    <Activity className="w-12 h-12 text-primary/30 animate-pulse" />
                  </div>
                  <div className="h-4 w-1/2 bg-white/10 rounded-full" />
                  <div className="space-y-2">
                    <div className="h-2 w-full bg-white/5 rounded-full" />
                    <div className="h-2 w-full bg-white/5 rounded-full" />
                    <div className="h-2 w-3/4 bg-white/5 rounded-full" />
                  </div>
                </div>
              </div>
              
              {/* Floating Cards */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute top-20 right-[-20px] glass-card p-4 w-48 border-accent/20"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-accent" />
                  <span className="text-xs font-bold text-white">리서치 중...</span>
                </div>
                <div className="h-1 bg-accent/20 rounded-full overflow-hidden">
                  <div className="h-full bg-accent w-2/3" />
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-8 mt-40">
          <FeatureCard 
            icon={<Activity className="w-6 h-6 text-primary" />}
            title="자율적 행동"
            description="AI가 스스로 계획을 세우고 실제 도구(검색, 코드, 이미지)를 실행합니다."
          />
          <FeatureCard 
            icon={<FileText className="w-6 h-6 text-accent" />}
            title="스마트 워크스페이스"
            description="문서 생성부터 프로젝트 관리까지 통합된 올인원 AI 작업 공간입니다."
          />
          <FeatureCard 
            icon={<Layers className="w-6 h-6 text-purple-400" />}
            title="멀티 에이전트 시스템"
            description="플래너, 리서처, 디자이너 등 역할별 에이전트가 협업하여 최상의 결과를 냅니다."
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-surface/30 backdrop-blur-xl pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-1">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Sparkles className="text-white w-4 h-4" />
              </div>
              <span className="text-xl font-bold font-display text-white">Nova Agent</span>
            </div>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              AI가 단순한 답변을 넘어 직접 행동하고 결과를 만들어내는 자율형 AI 기반 워크스페이스 솔루션입니다.
            </p>
            <div className="flex gap-4">
              <Github className="w-5 h-5 text-slate-500 hover:text-primary cursor-pointer transition-colors" />
              <Instagram className="w-5 h-5 text-slate-500 hover:text-primary cursor-pointer transition-colors" />
              <Globe className="w-5 h-5 text-slate-500 hover:text-primary cursor-pointer transition-colors" />
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">제품</h4>
            <ul className="space-y-4 text-sm text-slate-400">
              <li className="hover:text-primary cursor-pointer transition-colors">기능 소개</li>
              <li className="hover:text-primary cursor-pointer transition-colors">자동화 도구</li>
              <li className="hover:text-primary cursor-pointer transition-colors">API 연동</li>
              <li className="hover:text-primary cursor-pointer transition-colors">가격 정책</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">고객 지원</h4>
            <ul className="space-y-4 text-sm text-slate-400">
              <li className="hover:text-primary cursor-pointer transition-colors">사용 가이드</li>
              <li className="hover:text-primary cursor-pointer transition-colors">공지사항</li>
              <li className="hover:text-primary cursor-pointer transition-colors">Q&A</li>
              <li className="hover:text-primary cursor-pointer transition-colors">문의하기</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">연락처</h4>
            <ul className="space-y-4 text-sm text-slate-400">
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-primary" />
                contact@found.ai
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-primary" />
                02-1234-5678
              </li>
              <li className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-primary" />
                서울특별시 강남구 테헤란로
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-xs text-slate-500 space-y-1">
            <p>© 2026 Found Inc. All rights reserved.</p>
            <p>상호명: 파운드 | 대표자: 윤지윤 | 사업자등록번호: 123-45-67890</p>
            <p>통신판매업신고: 제 2026-서울강남-0000호</p>
          </div>
          <div className="flex gap-6 text-xs text-slate-500">
            <span className="hover:text-slate-300 cursor-pointer">이용약관</span>
            <span className="hover:text-slate-300 cursor-pointer text-white font-medium">개인정보처리방침</span>
            <span className="hover:text-slate-300 cursor-pointer">쿠키 정책</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FeatureCard({ icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <div className="p-8 glass-card border-white/5 hover:border-white/20 transition-all hover:-translate-y-2 group">
      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3 text-white">{title}</h3>
      <p className="text-slate-400 leading-relaxed text-sm">{description}</p>
    </div>
  );
}
