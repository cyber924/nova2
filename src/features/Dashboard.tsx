import { motion } from 'motion/react';
import { 
  Plus, 
  Search, 
  Settings as SettingsIcon, 
  LogOut, 
  Layout, 
  Clock, 
  MoreVertical,
  Layers,
  Sparkles,
  Image as ImageIcon,
  FileText
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { useAuthStore } from '../store/useStore';
import { useState } from 'react';

export function Dashboard({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { user } = useAuthStore();
  
  const handleLogout = () => signOut(auth);

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 flex flex-col glass">
        <div className="p-6 border-b border-white/10">
          <button 
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Sparkles className="text-white w-5 h-5" />
            </div>
            <span className="font-bold font-display">Nova Agent</span>
          </button>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <NavItem active icon={<Layout className="w-4 h-4" />} label="대시보드" />
          <NavItem icon={<Layers className="w-4 h-4" />} label="워크스페이스" onClick={() => onNavigate('workspace')} />
          <NavItem icon={<Clock className="w-4 h-4" />} label="작업 기록" onClick={() => onNavigate('task-history')} />
          <NavItem icon={<FileText className="w-4 h-4" />} label="문서 스튜디오" onClick={() => onNavigate('document-studio')} />
          <NavItem icon={<ImageIcon className="w-4 h-4" />} label="이미지 스튜디오" onClick={() => onNavigate('image-studio')} />
          <NavItem icon={<SettingsIcon className="w-4 h-4" />} label="설정" onClick={() => onNavigate('settings')} />
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold ring-2 ring-primary/20">
              {user?.email?.[0].toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold truncate">{user?.displayName || '사용자'}</p>
              <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
            </div>
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-bold font-display mb-1">반가워요, {user?.displayName?.split(' ')[0] || '에이전트'}님</h2>
            <p className="text-slate-400">자율형 에이전트의 작업과 워크스페이스를 관리하세요.</p>
          </div>
          <button 
            onClick={() => onNavigate('workspace')}
            className="px-6 py-3 bg-primary text-white rounded-xl font-bold flex items-center gap-2 hover:scale-105 transition-all neon-glow"
          >
            <Plus className="w-5 h-5" />
            새 작업 시작
          </button>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-6 mb-12">
          <StatCard label="활성 작업" value="3" change="+12%" />
          <StatCard label="총 프로젝트" value="8" change="0%" />
          <StatCard label="사용된 크레딧" value="1.2k" change="+5%" />
          <StatCard label="가동 시간" value="99.9%" change="stable" />
        </div>

        {/* Projects Grid */}
        <section>
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" />
              최근 워크스페이스
            </h3>
            <button className="text-sm text-primary hover:underline">전체 보기</button>
          </div>
          <div className="grid grid-cols-3 gap-6">
            <ProjectCard title="AI 시장 분석 리포트" updated="2시간 전" tasks={12} progress={65} />
            <ProjectCard title="웹3 기술 리서치" updated="5시간 전" tasks={5} progress={100} />
            <ProjectCard title="콘텐츠 전략 수립" updated="1일 전" tasks={24} progress={20} />
          </div>
        </section>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active ? 'bg-primary/20 text-primary border border-primary/20' : 'text-slate-400 hover:bg-white/5'
      }`}
    >
      {icon}
      <span className="text-sm font-bold">{label}</span>
    </button>
  );
}

function StatCard({ label, value, change }: { label: string, value: string, change: string }) {
  return (
    <div className="glass-card p-6 border-white/5">
      <p className="text-xs text-slate-500 font-bold mb-2 uppercase tracking-wider">{label}</p>
      <div className="flex items-end justify-between">
        <h4 className="text-3xl font-bold font-display">{value}</h4>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
          change === 'stable' ? 'bg-white/5 text-slate-400' : 'bg-green-500/10 text-green-400'
        }`}>
          {change}
        </span>
      </div>
    </div>
  );
}

function ProjectCard({ title, updated, tasks, progress }: { title: string, updated: string, tasks: number, progress: number }) {
  return (
    <div className="glass-card p-6 border-white/5 hover:border-primary/30 transition-all cursor-pointer group">
      <div className="flex justify-between items-start mb-6">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <Layout className="w-6 h-6" />
        </div>
        <button className="text-slate-500 hover:text-white">
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>
      <h4 className="text-lg font-bold mb-1 group-hover:text-primary transition-colors">{title}</h4>
      <p className="text-xs text-slate-500 mb-6 flex items-center gap-1">
        <Clock className="w-3 h-3" />
        업데이트: {updated}
      </p>
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="font-bold">{tasks}개 작업</span>
        <span>{progress}%</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full bg-primary transition-all duration-1000" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
