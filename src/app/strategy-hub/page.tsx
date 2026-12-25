
"use client";

import { LoanProjectHub } from '@/components/loan-project-hub';
import { FirebaseClientProvider, useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { collection } from 'firebase/firestore';
import { SystemUser } from '@/lib/types';
import { useMemo } from 'react';
import placeholderImages from '@/app/lib/placeholder-images.json';

function StrategyHubInternal() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  
  const usersQuery = useMemoFirebase(() => collection(db, 'users'), [db]);
  const { data: usersData, isLoading: isUsersLoading } = useCollection<SystemUser>(usersQuery);

  const currentUserData = useMemo(() => {
    if (!user || !usersData) return null;
    
    // 1. Auth UID Match
    const authMatch = usersData.find(u => u.id === user.uid);
    if (authMatch) return authMatch;

    // 2. Legacy Session Token Fallback
    const erpId = localStorage.getItem('jayasimha_user');
    if (erpId) {
      return usersData.find(u => u.id === erpId);
    }
    return null;
  }, [user, usersData]);

  const masterAdmin = useMemo(() => {
    return usersData?.find(u => u.role === 'Master Admin' || u.name?.toLowerCase() === 'master admin');
  }, [usersData]);

  const brandLogo = useMemo(() => {
    return masterAdmin?.uiSettings?.brandLogo || placeholderImages.placeholderImages.find(i => i.id === 'brand-logo')?.imageUrl || '';
  }, [masterAdmin]);

  // AUTH GATEKEEPER: Neutral Initialization State
  if (isUserLoading || (user && isUsersLoading)) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50">
        <RefreshCw className="h-8 w-8 text-primary animate-spin mb-4" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Synchronizing Identity Matrix...</p>
      </div>
    );
  }

  // AUTH GATEKEEPER: Identity Authentication Required
  if (!user || !currentUserData) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#001F3D] text-white">
        <ShieldAlert className="h-16 w-16 text-primary mb-6" />
        <h1 className="text-2xl font-display font-bold uppercase tracking-tight">Identity Authentication Required</h1>
        <p className="text-xs text-white/40 mt-2 uppercase tracking-widest">Access Strategy Hub at the primary command gateway.</p>
        <a href="/" className="mt-10 px-8 py-3 bg-white text-[#001F3D] rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl">Return to Gateway</a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <LoanProjectHub brandLogo={brandLogo} />
      </div>
    </div>
  );
}

export default function StrategyHub() {
  return (
    <FirebaseClientProvider>
      <StrategyHubInternal />
    </FirebaseClientProvider>
  );
}
