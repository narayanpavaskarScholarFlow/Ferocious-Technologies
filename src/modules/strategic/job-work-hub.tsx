"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Plus, 
  Search, 
  Target, 
  ChevronRight, 
  Eye, 
  ArrowLeft,
  FileText,
  CheckCircle2,
  AlertCircle,
  Archive,
  Filter
} from 'lucide-react';
import { JobWork, Order, BillingRecord } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface JobWorkHubProps {
  jobWorks: JobWork[];
  orders: Order[];
  onNavigateToOrder: (data: any) => void;
  onBack: () => void;
  initialSelectedId?: string | null;
}

export function JobWorkHub({ jobWorks, orders, onNavigateToOrder, onBack, initialSelectedId }: JobWorkHubProps) {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuotation, setSelectedQuotation] = useState<JobWork | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      const found = jobWorks.find(jw => jw.id === initialSelectedId);
      if (found) setSelectedQuotation(found);
    }
  }, [initialSelectedId, jobWorks]);

  const filteredJW = useMemo(() => {
    return jobWorks.filter(jw => 
      (jw.quotationNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (jw.customerName || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [jobWorks, searchTerm]);

  const handleInitializeOrder = (jw: JobWork) => {
    // FIDELITY CHECK: Verify whether a valid active Work Order currently exists in the ledger
    const existingWO = orders.find(o => o.jobWorkId === jw.id || o.quotationNumber === jw.quotationNumber);
    if (existingWO) {
      toast({
        variant: "destructive",
        title: "Protocol Interrupted",
        description: `An existing Work Order (#${existingWO.id}) is already active for this node. Traceability prevents duplicate creation.`
      });
      return;
    }

    onNavigateToOrder({
      customer: jw.customerName,
      customerId: jw.customerId,
      quotationId: jw.quotationId,
      quotationNumber: jw.quotationNumber,
      jobWorkId: jw.id,
      items: jw.items,
      targetBudget: (jw.amount || 0).toString()
    });
    
    toast({
      title: "Sequence Initialized",
      description: "Mapping Job Work metadata to master production record."
    });
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-1000 px-4">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 px-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 text-primary font-bold text-xs uppercase tracking-[0.2em]">
            <Target className="h-4 w-4" />
            Manufacturing Matrix Hub
          </div>
          <h2 className="text-4xl font-display font-bold tracking-tight text-[#001F3D] uppercase">
            Job Work <span className="text-slate-400 font-medium">Ledger</span>
          </h2>
          <p className="text-muted-foreground font-medium uppercase text-[10px] tracking-widest">Intermediate node for quotation-to-production synchronization.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search source node..." 
              className="pl-10 h-11 bg-white border-slate-200 text-xs font-bold uppercase"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="ghost" onClick={onBack} className="h-11 px-8 rounded-xl font-bold uppercase text-[10px] tracking-widest gap-2">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Matrix
          </Button>
        </div>
      </header>

      <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2.5rem]">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg shadow-blue-900/20"><Archive className="h-6 w-6" /></div>
              <div>
                 <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Active Job Matrix</h3>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">Authorized Transfers: {filteredJW.length}</p>
              </div>
           </div>
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-[#DC2626]" /><span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Order Pending</span></div>
              <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-[#16A34A]" /><span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Order Created</span></div>
           </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-white">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-6 px-10">Job Ref</TableHead>
                <TableHead className="font-bold text-[10px] uppercase text-slate-400">Source Quotation</TableHead>
                <TableHead className="font-bold text-[10px] uppercase text-slate-400">Identity Account</TableHead>
                <TableHead className="font-bold text-[10px] uppercase text-center w-32">Status</TableHead>
                <TableHead className="font-bold text-[10px] uppercase text-center w-40">Work Order Status</TableHead>
                <TableHead className="text-right px-10 w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredJW.map((jw) => {
                // FIDELITY CHECK: Verify order existence in the live 'orders' collection
                const isOrdered = !!jw.orderId && orders.some(o => o.id === jw.orderId);
                return (
                  <TableRow key={jw.id} className="hover:bg-slate-50/50 h-24 border-slate-50 group">
                    <TableCell className="px-10">
                       <span className="text-[10px] font-code font-bold text-slate-400 uppercase">{jw.id}</span>
                    </TableCell>
                    <TableCell>
                       <span className="text-sm font-bold text-primary font-code">{jw.quotationNumber}</span>
                    </TableCell>
                    <TableCell>
                       <span className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{jw.customerName}</span>
                    </TableCell>
                    <TableCell className="text-center">
                       <Badge variant="outline" className="text-[8px] font-bold uppercase border-slate-200 text-slate-400">{jw.status}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                       <div className="flex justify-center">
                          <div className={cn(
                            "px-4 py-1.5 rounded-full border shadow-sm flex items-center justify-center gap-2 w-fit",
                            isOrdered ? "bg-emerald-50 text-[#16A34A] border-emerald-100" : "bg-red-50 text-[#DC2626] border-red-100"
                          )}>
                             <div className={cn("h-1.5 w-1.5 rounded-full", isOrdered ? "bg-[#16A34A]" : "bg-[#DC2626] animate-pulse")} />
                             <span className="text-[9px] font-bold uppercase tracking-widest">ORDER</span>
                          </div>
                       </div>
                    </TableCell>
                    <TableCell className="text-right px-10">
                       <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-slate-400 hover:text-primary rounded-xl"
                            onClick={() => setSelectedQuotation(jw)}
                          >
                             <Eye className="h-5 w-5" />
                          </Button>
                          {!isOrdered && (
                            <Button 
                              className="h-10 px-6 bg-[#001F3D] hover:bg-black text-white font-bold uppercase text-[9px] tracking-widest rounded-xl shadow-xl flex gap-2"
                              onClick={() => handleInitializeOrder(jw)}
                            >
                               Initialize Order <ChevronRight className="h-4 w-4" />
                            </Button>
                          )}
                       </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredJW.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-96 text-center">
                     <div className="flex flex-col items-center justify-center opacity-30 py-10">
                        <Target className="h-20 w-20 text-slate-300 mb-6" />
                        <p className="text-xl font-display font-bold uppercase text-[#001F3D]">No Transfers Active</p>
                        <p className="text-xs font-bold uppercase text-slate-400 mt-2">Initialize a Work Order from the Quotation Registry to populate this matrix.</p>
                     </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* READ-ONLY QUOTATION VIEWER */}
      <Dialog open={!!selectedQuotation} onOpenChange={(open) => !open && setSelectedQuotation(null)}>
        <DialogContent className="max-w-5xl h-[90vh] bg-white border-none shadow-2xl rounded-[2.5rem] p-0 overflow-hidden flex flex-col">
          {selectedQuotation && (
            <>
              <DialogHeader className="p-10 bg-[#001F3D] text-white flex flex-row justify-between items-center shrink-0">
                 <div className="flex items-center gap-6">
                    <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl"><FileText className="h-8 w-8 text-white" /></div>
                    <div>
                       <DialogTitle className="text-3xl font-display font-black uppercase tracking-tight leading-none mb-1">Source Proposal</DialogTitle>
                       <DialogDescription className="text-[10px] text-white/40 font-bold uppercase tracking-[0.4em]">Read-Only Matrix Visibility</DialogDescription>
                    </div>
                 </div>
                 <div className="text-right">
                    <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-1">Quote Identifier</p>
                    <span className="text-xl font-display font-black text-primary font-code">{selectedQuotation.quotationNumber}</span>
                 </div>
              </DialogHeader>

              <ScrollArea className="flex-1 p-10 bg-slate-50">
                 <div className="max-w-4xl mx-auto space-y-12 pb-20">
                    <Card className="p-8 bg-white border-slate-200 rounded-3xl shadow-sm space-y-8">
                       <div className="grid grid-cols-2 gap-10">
                          <div className="space-y-1">
                             <span className="text-[9px] font-bold text-slate-400 uppercase">Customer / Account</span>
                             <p className="text-sm font-black uppercase text-[#001F3D]">{selectedQuotation.customerName}</p>
                          </div>
                          <div className="space-y-1">
                             <span className="text-[9px] font-bold text-slate-400 uppercase">Commercial Value</span>
                             <p className="text-sm font-display font-black text-[#001F3D]">₹ {(selectedQuotation.amount || 0).toLocaleString()}</p>
                          </div>
                       </div>
                    </Card>

                    <div className="space-y-6">
                       <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-l-4 border-primary pl-4">Technical Product Matrix</h3>
                       <Card className="overflow-hidden border-slate-200 rounded-3xl shadow-sm">
                          <Table>
                             <TableHeader className="bg-slate-900 text-white">
                                <TableRow><TableHead className="text-white py-4 px-6 text-[8px] uppercase">Identity</TableHead><TableHead className="text-white text-center text-[8px] uppercase">HSN</TableHead><TableHead className="text-white text-center text-[8px] uppercase">Qty</TableHead><TableHead className="text-white text-center text-[8px] uppercase">UOM</TableHead></TableRow>
                             </TableHeader>
                             <TableBody>
                                {(selectedQuotation.items || []).map((item, idx) => (
                                  <TableRow key={idx}>
                                     <TableCell className="px-6 font-bold text-xs uppercase text-[#001F3D] py-5">{item.description}</TableCell>
                                     <TableCell className="text-center font-code text-[10px]">{item.hsn}</TableCell>
                                     <TableCell className="text-center font-bold text-primary">{item.qty}</TableCell>
                                     <TableCell className="text-center font-bold text-slate-400 uppercase">{item.unit}</TableCell>
                                  </TableRow>
                                ))}
                             </TableBody>
                          </Table>
                       </Card>
                    </div>

                    <div className="p-8 bg-amber-50 border border-amber-100 rounded-3xl flex items-start gap-4">
                       <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-1" />
                       <p className="text-[11px] text-amber-700 font-medium leading-relaxed">
                          This is a <b>READ-ONLY</b> terminal node. Commercial modifications must be authorized at the source Quotation Registry. Production yield will be tracked upon successful Order Initialization.
                       </p>
                    </div>
                 </div>
              </ScrollArea>
              
              <footer className="p-8 border-t border-slate-100 flex justify-end gap-4 bg-white/80 backdrop-blur-md">
                 <Button variant="ghost" className="h-12 px-10 rounded-xl font-bold uppercase text-[9px] text-slate-400" onClick={() => setSelectedQuotation(null)}>Close Viewer</Button>
                 {!selectedQuotation.orderId && <Button className="h-12 px-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold uppercase text-[9px] shadow-xl flex gap-3" onClick={() => { const jw = selectedQuotation; setSelectedQuotation(null); handleInitializeOrder(jw); }}><Plus className="h-4 w-4" /> Initialize Order Node</Button>}
              </footer>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
