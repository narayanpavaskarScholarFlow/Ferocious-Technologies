"use client";

import { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  Cpu, 
  BrainCircuit, 
  Bell, 
  UserCheck, 
  ShoppingCart,
  Factory,
  Receipt,
  Landmark,
  Zap,
  Ruler,
  Maximize,
  Clock,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Order, Machine, QualityReport, WorkLogEntry, InventoryItem, BillingRecord, PermissionLevel } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ShopFloorOverviewProps {
  orders: Order[];
  reports: QualityReport[];
  logs: WorkLogEntry[];
  machines: Machine[];
  inventory: InventoryItem[];
  billing: BillingRecord[];
  permissions: Record<string, PermissionLevel>;
  isMasterAdmin?: boolean;
}

export function ShopFloorOverview({ orders, machines, billing, permissions, isMasterAdmin }: ShopFloorOverviewProps) {
  
  const metrics = useMemo(() => {
    const invoices = billing.filter(r => r.type === 'invoice');
    const monthlyBilling = invoices.reduce((acc, r) => acc + (r.amount || 0), 0);

    const poValue = billing.filter(r => r.type === 'purchase_order').reduce((acc, r) => acc + (r.amount || 0), 0);

    const totalInvoiced = billing.filter(r => r.type === 'invoice').reduce((acc, r) => acc + (r.amount || 0), 0);
    const totalPayments = billing.filter(r => r.type === 'inward_payment').reduce((acc, r) => acc + (r.amount || 0), 0);
    const outstanding = totalInvoiced - totalPayments;

    const pendingInvoices = billing.filter(r => r.type === 'invoice' && r.status === 'Pending').length;

    const prodAchievement = orders.length > 0 
      ? Math.round(orders.reduce((acc, o) => acc + (o.progress || 0), 0) / orders.length)
      : 0;

    const machineUtil = machines.length > 0
      ? Math.round(machines.reduce((acc, m) => acc + (m.load || 0), 0) / machines.length)
      : 0;

    return { 
      monthlyBilling, 
      customerPOValue: poValue, 
      outstanding, 
      prodAchievement,
      machineUtil,
      pendingInvoices,
    };
  }, [orders, billing, machines]);

  const machineStatuses = useMemo(() => {
    return machines.slice(0, 6).map(m => ({
      id: m.mcNumber || m.id,
      name: m.name,
      status: m.status,
      yield: m.load,
      color: m.status === 'Running' || m.status === 'active' ? 'text-emerald-600' : 'text-amber-600'
    }));
  }, [machines]);

  const getPerm = (nodeId: string): PermissionLevel => {
    if (isMasterAdmin) return 'full';
    return permissions[nodeId] || 'none';
  };

  const WatermarkCAD = () => (
    <div className="absolute top-0 right-0 w-[400px] h-[400px] opacity-[0.05] pointer-events-none z-0 translate-x-20 -translate-y-20 rotate-12 text-[#64748B] hidden lg:block">
      <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M200 50L350 125V275L200 350L50 275V125L200 50Z" stroke="currentColor" strokeWidth="1"/>
        <path d="M200 50V350" stroke="currentColor" strokeWidth="1"/>
        <path d="M50 125L200 200L350 125" stroke="currentColor" strokeWidth="1"/>
        <path d="M125 87.5L275 162.5" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4"/>
        <path d="M125 312.5L275 237.5" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4"/>
        <circle cx="200" cy="200" r="100" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
        <line x1="0" y1="200" x2="400" y2="200" stroke="currentColor" strokeWidth="0.5" strokeDasharray="10 10" />
        <line x1="200" y1="0" x2="200" y2="400" stroke="currentColor" strokeWidth="0.5" strokeDasharray="10 10" />
      </svg>
    </div>
  );

  const KPICard = ({ label, value, icon: Icon, colorClass, permId }: any) => {
    if (getPerm(permId) === 'none') return null;
    return (
      <Card className="p-8 bg-white border-t-2 border-slate-200 shadow-sm flex flex-col justify-between group hover:border-primary transition-all relative overflow-hidden">
        {/* RED DATUM SQUARE */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#E10600] z-20" />
        
        <div className="flex justify-between items-start mb-4 relative z-10">
           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
           <div className={cn("p-2 rounded-lg bg-slate-50", colorClass)}><Icon className="h-4 w-4" /></div>
        </div>
        <span className={cn("text-3xl font-display font-black relative z-10", colorClass.includes('red') ? 'text-rose-600' : 'text-slate-900')}>{value}</span>
      </Card>
    );
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-700 font-body relative min-h-screen">
      <WatermarkCAD />
      
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 px-2 relative z-10">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest">
            Command Center Hub
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 uppercase leading-none">
              Master <span className="text-blue-600">Dashboard</span>
            </h2>
            <div className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest opacity-60">
              <Ruler className="h-3 w-3" />
              <span>From Reference to Reality • Precision in Motion • Powered by Truth</span>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        <KPICard 
          label="Customer PO Value" 
          value={`₹ ${(metrics.customerPOValue / 100000).toFixed(1)}L`}
          icon={ShoppingCart}
          colorClass="text-blue-600"
          permId="dash-po"
        />
        <KPICard 
          label="Outstanding" 
          value={`₹ ${(metrics.outstanding / 100000).toFixed(1)}L`}
          icon={Landmark}
          colorClass="text-red-600"
          permId="dash-outstanding"
        />
        <KPICard 
          label="Pending Invoices" 
          value={metrics.pendingInvoices}
          icon={Receipt}
          colorClass="text-amber-600"
          permId="dash-billing"
        />
        <KPICard 
          label="Production Velocity" 
          value={`${metrics.prodAchievement}%`}
          icon={Factory}
          colorClass="text-emerald-600"
          permId="dash-production"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        <div className="lg:col-span-8">
          {getPerm('dash-machine') !== 'none' && (
            <Card className="p-8 bg-white border-slate-200 shadow-sm rounded-3xl overflow-hidden relative">
              <div className="flex items-center gap-4 mb-10">
                <div className="p-3 bg-blue-50 rounded-xl text-blue-600"><Cpu className="h-6 w-6" /></div>
                <h3 className="text-lg font-bold text-slate-900 uppercase tracking-tight">Operational Asset Summary</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 {machineStatuses.length > 0 ? machineStatuses.map(m => (
                   <div key={m.id} className="p-6 rounded-3xl border border-slate-100 bg-slate-50/50 group relative overflow-hidden transition-all hover:border-primary/20">
                      <div className="flex justify-between items-start mb-6">
                         <span className="text-10px font-bold text-slate-400 uppercase font-code">{m.id}</span>
                         <div className={cn("h-2 w-2 rounded-full", m.status === 'active' || m.status === 'Running' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 'bg-slate-300')} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-700 uppercase truncate relative z-10">{m.name}</h4>
                      
                      {/* MICRO-GRAPHIC MACHINE ICON */}
                      <div className="absolute bottom-2 right-2 text-slate-300/40 group-hover:text-primary/20 transition-colors">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                          <circle cx="12" cy="12" r="4" />
                        </svg>
                      </div>
                   </div>
                 )) : (
                   <p className="col-span-3 text-center text-[10px] font-bold uppercase text-slate-300 py-10">No assets registered</p>
                 )}
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-4 space-y-8">
          {getPerm('dash-ai') !== 'none' && (
            <Card className="p-8 bg-white border-slate-200 shadow-sm rounded-3xl space-y-8 flex flex-col items-center justify-center text-center overflow-hidden">
               <div className="w-full flex items-center gap-3 mb-4">
                  <BrainCircuit className="h-5 w-5 text-blue-600" />
                  <h3 className="text-xs font-bold uppercase text-slate-900 tracking-widest">AI Intelligence</h3>
               </div>
               
               <div className="space-y-6 flex flex-col items-center">
                  {/* ISOMETRIC AI ILLUSTRATION */}
                  <div className="text-blue-900/10">
                    <svg width="120" height="120" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M50 10L90 30V70L50 90L10 70V30L50 10Z" stroke="#0B3B73" strokeWidth="1" strokeDasharray="2 2"/>
                      <path d="M50 10V90M10 30L90 70M90 30L10 70" stroke="#0B3B73" strokeWidth="0.5" opacity="0.5"/>
                      <circle cx="50" cy="50" r="4" fill="#E10600" className="animate-pulse" />
                      <circle cx="90" cy="30" r="2" fill="#0B3B73" />
                      <circle cx="10" cy="70" r="2" fill="#0B3B73" />
                      <circle cx="50" cy="10" r="2" fill="#0B3B73" />
                      <path d="M30 40L50 30L70 40V60L50 70L30 60V40Z" fill="#0B3B73" fillOpacity="0.05" stroke="#0B3B73" strokeWidth="0.5"/>
                    </svg>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Awaiting Data Matrix Synchronization</p>
               </div>
            </Card>
          )}

          {getPerm('dash-approvals') !== 'none' && (
            <Card className="p-8 bg-white border-slate-200 shadow-sm rounded-3xl space-y-8 flex flex-col items-center justify-center text-center overflow-hidden">
               <div className="w-full flex items-center gap-3 mb-8">
                  <UserCheck className="h-5 w-5 text-blue-600" />
                  <h3 className="text-xs font-bold uppercase text-slate-900 tracking-widest">Certification Gateway</h3>
               </div>
               
               <div className="space-y-6 flex flex-col items-center">
                  {/* CALIPER & SEAL ILLUSTRATION */}
                  <div className="text-slate-400/20">
                    <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
                      <circle cx="12" cy="10" r="3" />
                      <path d="M10 13l4 4m0-4l-4 4" />
                      <path d="M2 2h4v20H2z" opacity="0.2" />
                    </svg>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">No Pending Certifications</p>
               </div>
            </Card>
          )}
        </div>
      </div>

      {/* QUICK ACCESS TILES */}
      <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-10 gap-3 px-1 pb-4 relative z-10">
        {[
          { label: 'SALES', icon: ShoppingCart },
          { label: 'PURCHASE', icon: Box },
          { label: 'INVENTORY', icon: Box },
          { label: 'PRODUCTION', icon: Factory },
          { label: 'QUALITY', icon: ShieldCheck },
          { label: 'FINANCE', icon: Landmark },
          { label: 'HR', icon: Users },
          { label: 'ADMIN', icon: Settings },
          { label: 'REPORTS', icon: FileText },
          { label: 'USERS', icon: UserCheck },
        ].map(tile => (
          <Card 
            key={tile.label} 
            className="p-3 bg-white border-slate-200 hover:border-primary/50 cursor-pointer transition-all flex flex-col items-center justify-center gap-3 group shadow-sm"
          >
            <div className="p-2 rounded-xl bg-slate-50 group-hover:bg-primary/10 transition-colors text-slate-400 group-hover:text-primary">
               <tile.icon className="h-4 w-4" />
            </div>
            <span className="text-[8px] font-black text-slate-400 group-hover:text-slate-900 uppercase tracking-[0.2em] transition-colors">{tile.label}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
