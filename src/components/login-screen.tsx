"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Lock, 
  User, 
  ShieldCheck, 
  ChevronRight,
  RefreshCw,
  Eye,
  EyeOff,
  Fingerprint,
  Cpu,
  Settings,
  Shield,
  CircleCheck
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SystemUser } from '@/lib/types';
import { cn } from '@/lib/utils';

interface LoginScreenProps {
  onLogin: (erpId: string) => void;
  users: SystemUser[];
  brandLogo?: string;
}

export function LoginScreen({ onLogin, users, brandLogo = '' }: LoginScreenProps) {
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    return () => setIsLoading(false);
  }, []);

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!username.trim() || !password.trim()) {
      toast({ 
        variant: "destructive", 
        title: "Node Access Denied", 
        description: "Identification credentials required for gateway entry." 
      });
      return;
    }
    
    setIsLoading(true);
    
    // Industrial Simulation Gateway Protocol
    setTimeout(() => {
      const foundUser = users.find(u => 
        (u.username && u.username.toLowerCase() === username.toLowerCase()) ||
        u.name.toLowerCase() === username.toLowerCase() || 
        u.email.toLowerCase() === username.toLowerCase() ||
        u.id.toLowerCase() === username.toLowerCase()
      );
      
      const isMasterAdmin = (username.toLowerCase() === 'master admin' || username.toLowerCase() === 'admin') && password === 'admin123';
      const isSuperMasterAdmin = username.toLowerCase() === 'super master admin' && password === 'superadmin123';
      const isUserMatch = foundUser && (foundUser.password === password || (!foundUser.password && password === 'user123'));

      if (isMasterAdmin || isSuperMasterAdmin || isUserMatch) {
        let identityToken = foundUser ? foundUser.id : 'admin-master-node';
        onLogin(identityToken);
      } else {
        setIsLoading(false);
        toast({ 
          variant: "destructive", 
          title: "Authentication Failed", 
          description: "Secure gateway rejected identity credentials. Integrity check failed." 
        });
      }
    }, 800);
  };

  const capabilities = [
    "Tool & Mold Design",
    "CNC & EDM Manufacturing",
    "Mold Flow Analysis",
    "Defense | Medical | Automotive"
  ];

  return (
    <div className="min-h-screen w-full flex bg-white font-body overflow-hidden">
      
      {/* LEFT PANEL: HERO & BRANDING (55%) */}
      <div className="hidden lg:flex lg:w-[55%] bg-[#0F2A4A] relative overflow-hidden flex-col p-16 justify-between border-r border-white/5">
        
        {/* Technical CAD Grid Overlay */}
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ 
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '40px 40px' 
        }} />
        
        {/* Signal Red Accent Stripe */}
        <div className="absolute top-0 right-0 w-32 h-full bg-[#E10600] opacity-10 -mr-16 transform skew-x-[-15deg] pointer-events-none" />

        {/* Top Branding Block */}
        <div className="relative z-10 flex items-center gap-4 animate-in slide-in-from-left duration-700">
           <div className="h-24 w-24 bg-white p-3 rounded-xl shadow-2xl flex items-center justify-center shrink-0">
              <Image 
                src={brandLogo || "https://picsum.photos/seed/datum-axis-v3/200/200"} 
                alt="Datum Axis" 
                width={96} 
                height={96} 
                className="object-contain" 
              />
           </div>
           <div className="space-y-0.5">
              <h2 className="text-xl font-display font-black text-white uppercase tracking-tighter leading-none">
                DATUM AXIS <span className="text-[#E10600]">TECHNOLOGIES</span>
              </h2>
              <h3 className="text-[10px] text-white/40 font-bold uppercase tracking-[0.4em]">Enterprise Manufacturing Node</h3>
           </div>
        </div>

        {/* Center Content: Headline & Vision */}
        <div className="relative z-10 max-w-xl animate-in slide-in-from-bottom duration-1000">
           <div className="h-1 w-12 bg-[#E10600] mb-8 rounded-full" />
           <h1 className="text-6xl font-display font-black text-white uppercase tracking-tighter leading-[0.9] mb-4">
             From Reference <br />
             <span className="text-white/20">To</span> Reality.
           </h1>
           <p className="text-xl text-white/60 font-medium tracking-tight mb-12">
             Powering Innovation with Precision.
           </p>

           <div className="grid grid-cols-2 gap-4">
             {capabilities.map((cap) => (
               <div key={cap} className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-3 rounded-xl backdrop-blur-md">
                 <CircleCheck className="h-3.5 w-3.5 text-[#E10600]" />
                 <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none">{cap}</span>
               </div>
             ))}
           </div>
        </div>

        {/* Footer Note */}
        <div className="relative z-10 flex items-center justify-between text-[10px] font-bold text-white/20 uppercase tracking-[0.4em]">
           <span>Bangalore, India</span>
           <span>ERP v2.4 Control Node</span>
        </div>
      </div>

      {/* RIGHT PANEL: LOGIN WORKSPACE (45%) */}
      <div className="w-full lg:w-[45%] flex flex-col items-center justify-center p-8 md:p-20 bg-white relative">
        
        {/* Mobile Logo Fallback */}
        <div className="lg:hidden absolute top-10 left-10 flex items-center gap-4">
          <div className="h-10 w-10 bg-white p-1 rounded-lg border border-slate-100 shadow-xl">
             <Image src={brandLogo || "https://picsum.photos/seed/datum-axis-v3/100/100"} alt="Logo" width={40} height={40} className="object-contain" />
          </div>
          <span className="font-display font-black text-slate-900 text-sm tracking-tighter">DATUM AXIS</span>
        </div>

        <div className="w-full max-w-[400px] space-y-12 animate-in fade-in zoom-in-95 duration-700">
          
          <div className="space-y-3">
             <h3 className="text-4xl font-display font-black text-[#0F2A4A] tracking-tighter uppercase leading-none">
               DATUM <span className="text-[#E10600]">AXIS</span>
             </h3>
             <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sign in to your ERP Workspace</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-8">
            <div className="space-y-6">
              <div className="space-y-2.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] ml-1">Identity Identifier</Label>
                <div className="relative group">
                  <Input 
                    placeholder="Enter Network ID" 
                    className="h-14 bg-slate-50 border-slate-200 text-slate-900 text-sm font-bold rounded-xl pl-12 focus-visible:ring-[#0F2A4A]/20 focus-visible:border-[#0F2A4A] transition-all"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-[#0F2A4A] transition-colors" />
                </div>
              </div>

              <div className="space-y-2.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] ml-1">Security Key</Label>
                <div className="relative group">
                  <Input 
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••" 
                    className="h-14 bg-slate-50 border-slate-200 text-slate-900 text-sm font-bold rounded-xl pl-12 pr-14 focus-visible:ring-[#0F2A4A]/20 focus-visible:border-[#0F2A4A] transition-all"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-[#0F2A4A] transition-colors" />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)} 
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-[#0F2A4A] transition-colors p-1"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <div className="flex justify-end pt-1">
                  <button type="button" className="text-[12px] font-bold text-[#0B3B73] hover:underline transition-all">
                    Forgot Password?
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <Button 
                type="submit"
                disabled={isLoading}
                className="w-full h-14 bg-[#0F2A4A] hover:bg-[#0b1b36] text-white rounded-xl font-bold uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-[#0F2A4A]/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
              >
                {isLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <>SIGN IN TO ERP <ChevronRight className="h-4 w-4" /></>
                )}
              </Button>

              <div className="text-center">
                <p className="text-[12px] text-slate-500 font-medium">
                  Don't have an account? <button type="button" className="text-[#0B3B73] font-bold hover:underline ml-1">Sign Up</button>
                </p>
              </div>
            </div>
          </form>

          <div className="flex items-center justify-center gap-10 opacity-30 text-slate-400 pt-8 border-t border-slate-100">
             <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-[9px] font-black uppercase tracking-widest">Secure SSL Matrix</span>
             </div>
             <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4" />
                <span className="text-[9px] font-black uppercase tracking-widest">Fidelity Verification</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
