/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import { useAuthStore } from './store/useStore';
import { LandingPage } from './features/LandingPage';
import { Dashboard } from './features/Dashboard';
import { Workspace } from './features/Workspace';
import { ImageStudio } from './features/ImageStudio';
import { DocumentStudio } from './features/DocumentStudio';
import { TaskHistory } from './features/TaskHistory';
import { Settings } from './features/Settings';
import { Toaster } from 'sonner';

export default function App() {
  const { user, setUser, loading, setLoading } = useAuthStore();
  const [currentPage, setCurrentPage] = useState<'landing' | 'dashboard' | 'workspace' | 'image-studio' | 'document-studio' | 'task-history' | 'settings'>('landing');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
      if (user) {
        setCurrentPage('dashboard');
      } else {
        setCurrentPage('landing');
      }
    });
    return () => unsubscribe();
  }, [setUser, setLoading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const renderPage = () => {
    if (!user || currentPage === 'landing') return <LandingPage onStart={() => setCurrentPage(user ? 'dashboard' : 'landing')} />;
    if (currentPage === 'dashboard') return <Dashboard onNavigate={(page: any) => setCurrentPage(page)} />;
    if (currentPage === 'workspace') return <Workspace onBack={() => setCurrentPage('dashboard')} />;
    if (currentPage === 'image-studio') return <ImageStudio onBack={() => setCurrentPage('dashboard')} />;
    if (currentPage === 'document-studio') return <DocumentStudio onBack={() => setCurrentPage('dashboard')} />;
    if (currentPage === 'task-history') return <TaskHistory onBack={() => setCurrentPage('dashboard')} />;
    if (currentPage === 'settings') return <Settings onBack={() => setCurrentPage('dashboard')} />;
    return <Dashboard onNavigate={(page: any) => setCurrentPage(page)} />;
  };

  return (
    <>
      <Toaster position="top-center" theme="dark" />
      {renderPage()}
    </>
  );
}

