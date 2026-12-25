"use client";

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  ShoppingCart, 
  Receipt, 
  Landmark, 
  TrendingUp, 
  Target, 
  Users, 
  Package, 
  Truck, 
  ShieldCheck, 
  ClipboardList, 
  LayoutGrid,
  BarChart3,
  PieChart,
  Search,
  Download,
  Printer,
  ChevronRight,
  ArrowLeft,
  Filter,
  X,
  PlusCircle,
  Zap,
  MoreVertical,
  ChevronDown
} from 'lucide-react';
import { BillingRecord, Order, ProductMaster, SystemUser, Vendor, Customer } from '@/lib/types';
import { cn } from '@/lib/utils';
import { REPORT_REGISTRY, ReportDefinition } from './report-registry';
import { calculateAgingBucket } from './aging-utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ReportCenterProps {
  billing: BillingRecord[];
  orders: Order[];
  products: ProductMaster[];
  users: SystemUser[];
  vendors: Vendor[];
  customers: Customer[];
}

export function ReportCenter({ billing, orders, products, vendors, customers }: ReportCenterProps) {
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCats, setExpandedCats] = useState<string[]>(['Sales', 'Purchase', 'Other', 'GST']);

  const intelligenceKPIs = useMemo(() => {
    const totalSales = billing.filter(r => r.type === 'invoice').reduce((acc, r) => acc + (r.amount || 0), 0);
    const totalPurchases = billing.filter(r => r.type === 'purchase_invoice').reduce((acc, r) => acc + (r.amount || 0), 0);
    const receivables = billing.filter(r => r.type === 'invoice' && r.status !== 'Paid').reduce((acc, r) => acc + (r.amount || 0), 0);
    const payables = billing.filter(r => r.type === 'purchase_invoice' && r.status !== 'Paid').reduce((acc, r) => acc + (r.amount || 0), 0);
    
    // Profitability
    const totalCost = orders.reduce((acc, o) => acc + (parseFloat(o.amountSpent?.replace(/[^\d.-]/g, '') || '0') || 0), 0);
    const grossProfit = totalSales - totalCost;

    return [
      { id: 'profitability', label: 'PROFITABILITY', val: `₹ ${(grossProfit / 100000).toFixed(1)}L`, status: 'NOMINAL', icon: TrendingUp },
      { id: 'manufacturing', label: 'MANUFACTURING', val: orders.length, status: 'ACTIVE', icon: Target },
      { id: 'receivables', label: 'RECEIVABLES', val: `₹ ${(receivables / 100000).toFixed(1)}L`, status: 'STABLE', icon: Landmark },
      { id: 'payables', label: 'PAYABLES', val: `₹ ${(payables / 100000).toFixed(1)}L`, status: 'NOMINAL', icon: Truck },
      { id: 'accounting', label: 'ACCOUNTING', val: billing.length, status: 'SYNCED', icon: ClipboardList },
    ];
  }, [billing, orders]);

  const priorityReports = useMemo(() => {
    return REPORT_REGISTRY.filter(r => r.priority).sort((a, b) => (a.priority || 0) - (b.priority || 0));
  }, []);

  const toggleCat = (cat: string) => {
    setExpandedCats(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  if (activeReportId) {
    return (
      <ReportViewer 
        report={REPORT_REGISTRY.find(r => r.id === activeReportId)!} 
        data={{ billing, orders, products, vendors, customers }} 
        onBack={() => setActiveReportId(null)} 
      />
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      {/* MANAGEMENT INTELLIGENCE SECTION */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
          <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Management Intelligence</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
           {intelligenceKPIs.map(kpi => (
             <Card key={kpi.id} className="p-6 bg-white border-slate-200 shadow-sm flex flex-col justify-between group hover:border-primary transition-all">
                <div className="flex justify-between items-start mb-4">
                   <p className="text-[7px] font-black uppercase text-slate-400 tracking-widest">{kpi.label}</p>
                   <div className="p-1.5 rounded-lg bg-slate-50 text-slate-400 group-hover:text-primary transition-colors"><kpi.icon className="h-3 w-3" /></div>
                </div>
                <div className="space-y-1">
                   <p className="text-xl font-display font-black text-[#001F3D]">{kpi.val}</p>
                   <div className="flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{kpi.status}</span>
                   </div>
                </div>
                <Button variant="ghost" className="h-7 mt-4 p-0 text-[8px] font-black uppercase tracking-widest text-primary gap-2 hover:bg-transparent" onClick={() => setActiveReportId(priorityReports.find(pr => pr.id.includes(kpi.id))?.id || null)}>
                  VIEW DETAILS <ChevronRight className="h-2 w-2" />
                </Button>
             </Card>
           ))}
        </div>
      </section>

      {/* PRIORITY REPORTS QUICK ACCESS */}
      <section className="space-y-6">
         <div className="flex items-center gap-3 border-l-4 border-accent pl-4">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Top Governance Reports</h3>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {priorityReports.map(report => (
              <Card key={report.id} className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2rem] flex flex-col justify-between group cursor-pointer hover:scale-[1.02] transition-all relative overflow-hidden" onClick={() => setActiveReportId(report.id)}>
                 <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '40px 40px' }} />
                 <div className="flex justify-between items-start relative z-10">
                    <div className="space-y-2">
                       <Badge className="bg-primary text-slate-900 border-none font-black text-[7px] px-2 rounded-none">PRIORITY_{report.priority}</Badge>
                       <h4 className="text-lg font-display font-black uppercase leading-tight">{report.label.split('. ')[1]}</h4>
                    </div>
                    <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20"><report.icon className="h-6 w-6 text-primary" /></div>
                 </div>
                 <p className="text-[10px] text-white/40 mt-10 leading-relaxed font-medium group-hover:text-white/60 transition-colors relative z-10">{report.description}</p>
                 <div className="mt-8 flex justify-end relative z-10">
                    <div className="h-10 w-10 bg-white text-[#001F3D] rounded-full flex items-center justify-center shadow-2xl transition-transform group-hover:translate-x-2"><ChevronRight className="h-5 w-5" /></div>
                 </div>
              </Card>
            ))}
         </div>
      </section>

      {/* REPORT CATEGORIES */}
      <section className="space-y-8">
         <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Report Categories</h3>
         </div>
         <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
               {['Sales', 'Purchase', 'Other', 'GST'].map(cat => (
                 <Card key={cat} className="overflow-hidden border-slate-200 bg-white shadow-sm rounded-3xl">
                    <button onClick={() => toggleCat(cat)} className="w-full p-6 flex justify-between items-center bg-slate-50/50 hover:bg-slate-50 transition-colors">
                       <div className="flex items-center gap-4">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                          <h4 className="text-sm font-black uppercase text-slate-900 tracking-widest">{cat} REPORTS</h4>
                       </div>
                       <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform duration-300", expandedCats.includes(cat) ? "rotate-180" : "")} />
                    </button>
                    {expandedCats.includes(cat) && (
                      <div className="p-2 grid grid-cols-1 md:grid-cols-2 gap-2 animate-in slide-in-from-top-2 duration-300">
                         {REPORT_REGISTRY.filter(r => r.category === cat).map(report => (
                           <button key={report.id} onClick={() => setActiveReportId(report.id)} className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 group text-left transition-all">
                              <div className="flex items-center gap-4">
                                 <div className="p-2 rounded-lg bg-slate-100 text-slate-400 group-hover:bg-[#001F3D] group-hover:text-white transition-all"><report.icon className="h-4 w-4" /></div>
                                 <span className="text-[11px] font-bold text-slate-700 uppercase">{report.label}</span>
                              </div>
                              <ChevronRight className="h-3 w-3 text-slate-200 group-hover:text-primary transition-all" />
                           </button>
                         ))}
                      </div>
                    )}
                 </Card>
               ))}
            </div>
            <div className="lg:col-span-4 space-y-6">
               <Card className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2.5rem] relative overflow-hidden">
                  <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '40px 40px' }} />
                  <div className="relative z-10 space-y-6">
                     <h4 className="text-sm font-black uppercase tracking-widest">Filter Context</h4>
                     <p className="text-[10px] text-white/40 leading-relaxed font-medium">Select a report node from the ledger to initialize specific data filters and analytical parameters.</p>
                     <div className="pt-6 border-t border-white/5 space-y-4">
                        <div className="flex justify-between items-center"><span className="text-[9px] font-bold text-white/20 uppercase">Primary Region</span><Badge className="bg-primary/20 text-primary border-none text-[8px] font-black uppercase">ALL_NODES</Badge></div>
                        <div className="flex justify-between items-center"><span className="text-[9px] font-bold text-white/20 uppercase">Reporting Currency</span><Badge className="bg-primary/20 text-primary border-none text-[8px] font-black uppercase">INR (₹)</Badge></div>
                     </div>
                  </div>
               </Card>
            </div>
         </div>
      </section>
    </div>
  );
}

function ReportViewer({ report, data, onBack }: { report: ReportDefinition, data: any, onBack: () => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  const { billing, orders, products, vendors, customers } = data;

  const handleCSVExport = () => {
    const headers = ["Invoice Number", "Date", "Customer", "Amount"];
    const rows = billing.filter(r => r.type === 'invoice').map(r => [r.number, r.date, r.customerName, r.amount]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${report.id}_export.csv`;
    link.click();
  };

  return (
    <div className="space-y-8 animate-in zoom-in-95 duration-500">
      <div className="flex justify-between items-center bg-white p-6 rounded-[2rem] shadow-xl border border-slate-100 no-print">
         <div className="flex items-center gap-6">
            <button onClick={onBack} className="h-12 w-12 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#001F3D] hover:bg-slate-100 flex items-center justify-center transition-all"><ArrowLeft className="h-6 w-6" /></button>
            <div className="flex flex-col">
               <div className="flex items-center gap-2 mb-1">
                  <Badge className="bg-primary text-slate-900 border-none text-[8px] font-black uppercase px-2 tracking-widest rounded-none">REPORT_NODE_ACTIVE</Badge>
               </div>
               <h3 className="text-2xl font-display font-black text-[#001F3D] uppercase tracking-tight leading-none">{report.label}</h3>
            </div>
         </div>
         <div className="flex gap-4">
            <Button variant="outline" className="rounded-xl h-11 px-6 font-bold uppercase text-[9px] tracking-widest gap-2 bg-white border-slate-200" onClick={handleCSVExport}><Download className="h-3.5 w-3.5" /> Export Excel</Button>
            <Button variant="outline" className="rounded-xl h-11 px-6 font-bold uppercase text-[9px] tracking-widest gap-2 bg-white border-slate-200" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print PDF</Button>
         </div>
      </div>

      <Card className="p-8 bg-white border-slate-200 shadow-2xl rounded-[2.5rem] no-print">
         <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="flex-1 space-y-2">
               <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Live Matrix Search</Label>
               <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="Search records..." className="pl-12 h-12 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
            </div>
            <div className="space-y-2">
               <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Period Node</Label>
               <div className="flex gap-3"><Input type="date" className="h-12 w-40 bg-slate-50 border-none rounded-xl" /><Input type="date" className="h-12 w-40 bg-slate-50 border-none rounded-xl" /></div>
            </div>
            <Button className="h-12 px-10 bg-[#001F3D] text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3"><Filter className="h-4 w-4" /> Apply Filter</Button>
         </div>
      </Card>

      <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2.5rem]">
         <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center no-print">
            <div className="flex items-center gap-3"><div className="p-2 bg-[#001F3D] rounded-lg text-white"><report.icon className="h-4 w-4" /></div><span className="text-[10px] font-bold text-[#001F3D] uppercase tracking-[0.2em]">Live Analytical Ledger</span></div>
            <Badge variant="outline" className="bg-white border-slate-200 text-slate-400 font-bold text-[9px] h-9 px-6 uppercase tracking-widest">Protocol Verified</Badge>
         </div>
         <div className="overflow-x-auto">
            <Table>
               <TableHeader className="bg-slate-50">
                  <TableRow>
                     <TableHead className="px-8 py-6 font-black text-[9px] uppercase text-slate-400">Identification</TableHead>
                     <TableHead className="font-black text-[9px] uppercase text-slate-400">Identity Account</TableHead>
                     <TableHead className="text-right font-black text-[9px] uppercase text-slate-400">Total Value (₹)</TableHead>
                     <TableHead className="text-center font-black text-[9px] uppercase text-slate-400">Status</TableHead>
                     <TableHead className="text-center font-black text-[9px] uppercase text-slate-400">Aging</TableHead>
                     <TableHead className="text-right px-10 no-print"></TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {billing.filter(r => r.type === 'invoice').slice(0, 20).map((row, idx) => (
                    <TableRow key={idx} className="h-20 border-b border-slate-50 hover:bg-slate-50/30 transition-all">
                       <TableCell className="px-8 font-code font-bold text-sm text-primary uppercase">#{row.number}</TableCell>
                       <TableCell><div className="flex flex-col"><span className="text-sm font-black text-[#001F3D] uppercase truncate max-w-[200px]">{row.customerName}</span><span className="text-[8px] text-slate-400 font-bold uppercase">{row.date}</span></div></TableCell>
                       <TableCell className="text-right font-display font-black text-slate-900">₹ {row.amount?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</TableCell>
                       <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-bold uppercase">{row.status}</Badge></TableCell>
                       <TableCell className="text-center">
                          <Badge className={cn(
                            "text-[8px] font-bold uppercase px-3",
                            calculateAgingBucket(row.dueDate, row.amount) === 'Not Due' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                          )}>{calculateAgingBucket(row.dueDate, row.amount)}</Badge>
                       </TableCell>
                       <TableCell className="text-right px-10 no-print"><Button variant="ghost" size="icon" className="text-slate-300 hover:text-primary"><ChevronRight className="h-4 w-4" /></Button></TableCell>
                    </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </Card>
    </div>
  );
}