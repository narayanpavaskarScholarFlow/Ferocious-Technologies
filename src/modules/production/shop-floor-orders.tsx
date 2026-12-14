"use client";

import { useState, useMemo, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Order, BillingRecord, WorkLogEntry, Machine, SystemUser, UISettings, Customer } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { 
  Search, 
  Plus, 
  Edit2, 
  TrendingUp, 
  Filter, 
  Receipt, 
  Cpu, 
  DollarSign, 
  ChevronRight, 
  Info, 
  Link2, 
  Archive, 
  CalendarDays, 
  User,
  MoreVertical,
  Eye,
  Printer,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Fingerprint,
  EyeOff,
  X,
  ShieldAlert
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useIsMobile } from '@/hooks/use-mobile';
import { OrderDetails } from './order-details';
import { OperationsStatus } from './operations-status';
import { useFirestore, deleteDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface ShopFloorOrdersProps {
  orders: Order[];
  onNavigateToOperations?: (orderId: string) => void;
  onNavigateToOrderDetails?: (orderId: string | null) => void;
  billing?: BillingRecord[];
  logs?: WorkLogEntry[];
  machines?: Machine[];
  initialSearch?: string;
  users?: SystemUser[];
  uiSettings?: UISettings;
  customers?: Customer[];
}

export function ShopFloorOrders({ 
  orders, 
  onNavigateToOperations, 
  onNavigateToOrderDetails, 
  billing = [], 
  logs = [], 
  machines = [],
  initialSearch = '',
  users = [],
  uiSettings,
  customers = []
}: ShopFloorOrdersProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [breakupOrderId, setBreakupOrderId] = useState<string | null>(null);
  
  const [viewOrderId, setViewOrderId] = useState<string | null>(null);
  const [readOnlyMatrixOrderId, setReadOnlyMatrixOrderId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1);
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<Order | null>(null);
  const [printOrderId, setPrintOrderId] = useState<string | null>(null);

  useEffect(() => {
    setSearchTerm(initialSearch);
  }, [initialSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = (order.id || '').includes(searchTerm) || 
                           (order.customer || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (order.poNumber || '').toLowerCase().includes(searchTerm.toLowerCase());
      const isTerminal = order.status === 'Delivered';
      return matchesSearch && !isTerminal;
    });
  }, [orders, searchTerm]);

  const selectedOrderForBreakup = useMemo(() => {
    return orders.find(o => o.id === breakupOrderId);
  }, [orders, breakupOrderId]);

  const expenseBreakup = useMemo(() => {
    if (!breakupOrderId) return { external: [], internal: [], totalExternal: 0, totalInternal: 0 };
    const external = billing.filter(r => r.type === 'inward' && r.orderId === breakupOrderId);
    const internalLogs = logs.filter(l => l.workOrderId === breakupOrderId);
    const internal = internalLogs.map(log => {
      const machine = machines.find(m => m.id === log.resourceId);
      const hours = parseFloat(log.duration.replace('h', '')) || 0;
      const rate = machine?.costPerHour || 0;
      return { id: log.id, resourceName: log.resourceName, operator: log.operator, hours, rate, cost: hours * rate, date: log.date };
    });
    const totalExternal = external.reduce((acc, r) => acc + (r.amount || 0), 0);
    const totalInternal = internal.reduce((acc, l) => acc + l.cost, 0);
    return { external, internal, totalExternal, totalInternal };
  }, [breakupOrderId, billing, logs, machines]);

  const getStatusStyles = (status: Order['status']) => {
    switch (status) {
      case 'Draft': return "bg-slate-100 text-slate-500 border-slate-200";
      case 'Planning': return "bg-blue-50 text-blue-600 border-blue-100";
      case 'Production': return "bg-amber-50 text-amber-700 border-amber-100 animate-pulse";
      case 'Inspection': return "bg-purple-50 text-purple-700 border-purple-100";
      case 'Dispatch': return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case 'Completed': return "bg-[#001F3D] text-white border-[#001F3D]";
      default: return "bg-slate-50 text-slate-400 border-slate-100";
    }
  };

  const handleOpenDelete = (order: Order) => {
    if (order.quotationId || order.jobWorkId) {
      toast({
        variant: "destructive",
        title: "Protocol Blocked",
        description: "Work Orders linked to Quotations or Job Work matrices cannot be purged to preserve industrial traceability."
      });
      return;
    }
    setRecordToDelete(order);
    setDeleteStep(1);
    setIsDeleteDialogOpen(true);
  };

  const handleFinalDelete = () => {
    if (!recordToDelete) return;
    deleteDocumentNonBlocking(doc(db, 'orders', recordToDelete.id));
    toast({ title: "Node Purged", variant: "destructive" });
    setIsDeleteDialogOpen(false);
    setRecordToDelete(null);
  };

  const handleEditClick = (id: string) => {
    // Timeout buffer allows DropdownMenu to cleanup body locks before parent unmounts
    setTimeout(() => {
      onNavigateToOrderDetails?.(id);
    }, 100);
  };

  const handleViewClick = (id: string) => {
    setTimeout(() => {
      setViewOrderId(id);
    }, 100);
  };

  const handlePrintClick = (id: string) => {
    setTimeout(() => {
      setPrintOrderId(id);
    }, 100);
  };

  const handleDeleteClick = (order: Order) => {
    setTimeout(() => {
      handleOpenDelete(order);
    }, 100);
  };

  const OrderCard = ({ order }: { order: Order }) => (
    <Card className="p-6 bg-white border-slate-200 rounded-3xl shadow-sm space-y-6">
      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <span 
            className="text-lg font-display font-black text-primary cursor-pointer hover:underline"
            onClick={() => setReadOnlyMatrixOrderId(order.id)}
          >
            #{order.id}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{order.typeOfWork || 'GENERAL'}</span>
        </div>
        <Badge className={cn("px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest border", getStatusStyles(order.status))}>
          {order.status}
        </Badge>
      </div>
      
      <div className="space-y-1">
        <p className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">{order.customer}</p>
        <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold uppercase">
          <User className="h-3 w-3" /> {order.owner || 'UNSET'}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-[9px] font-bold uppercase tracking-widest text-slate-400">
          <span>Production Yield</span>
          <span>{order.progress || 0}%</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <Progress value={order.progress || 0} className="h-full rounded-full transition-all duration-1000" />
        </div>
      </div>

      <div className="flex justify-between items-center pt-2">
        <div className="flex flex-col">
          <span className="text-[8px] font-bold text-slate-400 uppercase">Target Delivery</span>
          <span className="text-[10px] font-code font-bold text-primary">{order.endDate}</span>
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10 bg-slate-50 rounded-xl">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
              <DropdownMenuItem onSelect={() => handleViewClick(order.id)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"><Eye className="h-3.5 w-3.5" /> View Work Order</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => handleEditClick(order.id)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /> Edit Work Order</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => handlePrintClick(order.id)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"><Printer className="h-3.5 w-3.5" /> Print Work Order</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => handleDeleteClick(order)} className="text-[10px] font-bold uppercase py-3 gap-3 text-red-600 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete Work Order</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Card>
  );

  const WorkOrderPrintTemplate = ({ order }: { order: Order }) => {
    if (!uiSettings) return null;
    return (
      <div id={`print-wo-${order.id}`} className="bg-white text-black p-10 space-y-10 font-sans print-matrix" style={{ width: '210mm', minHeight: '297mm' }}>
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-8">
           <div className="flex gap-8">
              {uiSettings.brandLogo && <img src={uiSettings.brandLogo} alt="" className="w-24 h-24 object-contain" />}
              <div className="space-y-1">
                 <h1 className="text-xl font-black uppercase leading-none">{uiSettings.erpCompanyName}</h1>
                 <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{uiSettings.erpTagline}</p>
                 <p className="text-[10px] text-slate-600 uppercase max-w-sm mt-2">{uiSettings.erpAddress}</p>
              </div>
           </div>
           <div className="text-right space-y-2">
              <h2 className="text-2xl font-black uppercase text-[#001F3D]">Work Order</h2>
              <div className="text-[11px] font-bold uppercase">
                 <p><span className="text-slate-400">Node ID:</span> {order.id}</p>
                 <p><span className="text-slate-400">Sync Date:</span> {new Date().toLocaleDateString('en-GB')}</p>
              </div>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-10">
           <div className="space-y-4">
              <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest border-b pb-1">Customer / Account Details</h3>
              <p className="text-sm font-black uppercase text-[#001F3D]">{order.customer}</p>
              <p className="text-[10px] font-bold text-slate-500 uppercase">PO Ref: {order.poNumber || 'NA'}</p>
           </div>
           <div className="space-y-4">
              <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest border-b pb-1">Operational Timeline</h3>
              <div className="grid grid-cols-2 gap-4 text-[10px] font-bold uppercase">
                 <div><span className="text-slate-400 block text-[7px] mb-0.5">Start Date</span>{order.startDate}</div>
                 <div><span className="text-slate-400 block text-[7px] mb-0.5">Promise Date</span>{order.endDate}</div>
              </div>
           </div>
        </div>

        <div className="space-y-4">
           <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest border-b pb-1">Technical Yield Matrix</h3>
           <div className="border border-slate-200">
              <Table>
                 <TableHeader className="bg-slate-50">
                    <TableRow>
                       <TableHead className="py-3 px-4 text-[8px] font-black text-[#001F3D]">Identity Protocol</TableHead>
                       <TableHead className="text-center text-[8px] font-black text-[#001F3D]">Qty</TableHead>
                       <TableHead className="text-center text-[8px] font-black text-[#001F3D]">UOM</TableHead>
                    </TableRow>
                 </TableHeader>
                 <TableBody>
                    {order.items?.map((item, idx) => (
                      <TableRow key={idx}>
                         <TableCell className="py-4 px-6 text-[10px] font-bold uppercase text-[#001F3D]">{item.description}</TableCell>
                         <TableCell className="text-center font-black text-[11px]">{item.qty}</TableCell>
                         <TableCell className="text-center font-bold text-slate-400 uppercase text-[9px]">{item.unit}</TableCell>
                      </TableRow>
                    ))}
                 </TableBody>
              </Table>
           </div>
        </div>

        {order.routing && order.routing.length > 0 && (
          <div className="space-y-4">
             <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest border-b pb-1">Routing & Sequence Planning</h3>
             <div className="grid grid-cols-1 gap-2">
                {order.routing.map((op, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 px-4 bg-slate-50 border border-slate-100">
                     <span className="text-[10px] font-black uppercase text-[#001F3D]">{idx + 1}. {op.name}</span>
                     <span className="text-[9px] font-bold text-slate-400 uppercase">{op.responsiblePersonName || 'Unassigned'}</span>
                  </div>
                ))}
             </div>
          </div>
        )}

        <div className="mt-auto pt-20 flex justify-end">
           <div className="w-48 text-center space-y-8">
              {uiSettings.signatorySignature && <img src={uiSettings.signatorySignature} className="h-12 mx-auto" alt="" />}
              <div className="border-t border-slate-900 pt-1">
                 <p className="text-[9px] font-black uppercase">Authorized Signatory</p>
              </div>
           </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 md:gap-10 animate-in fade-in duration-1000">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 px-2 no-print">
        <div className="relative flex-1 w-full sm:w-80 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Search active orders..." 
            className="pl-12 h-12 rounded-2xl bg-white border-none shadow-xl shadow-blue-900/5 text-xs font-bold uppercase tracking-widest focus-visible:ring-2 focus-visible:ring-primary/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <Button 
          className="w-full sm:w-auto h-12 px-8 gap-3 bg-[#001F3D] hover:bg-black text-white font-bold uppercase text-[10px] tracking-widest shadow-2xl shadow-primary/20 rounded-2xl transition-all"
          onClick={() => onNavigateToOrderDetails?.(null)}
        >
          <Plus className="h-4 w-4" />
          Initialize Order
        </Button>
      </div>

      {isMobile ? (
        <div className="grid grid-cols-1 gap-6 px-2 no-print">
          {filteredOrders.length > 0 ? filteredOrders.map(order => (
            <OrderCard key={order.id} order={order} />
          )) : (
            <div className="py-20 text-center opacity-30">
               <Archive className="h-16 w-16 mx-auto mb-4" />
               <p className="text-xs font-bold uppercase tracking-widest">No Active Threads</p>
            </div>
          )}
        </div>
      ) : (
        <Card className="overflow-hidden border-none shadow-2xl rounded-[2rem] bg-white no-print">
          <div className="bg-slate-50/50 p-8 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#001F3D] rounded-lg text-white shadow-lg"><Filter className="h-4 w-4" /></div>
              <span className="text-[10px] font-bold text-[#001F3D] uppercase tracking-[0.2em]">Master Ledger</span>
            </div>
            <Badge variant="outline" className="bg-white border-slate-200 text-slate-400 font-bold text-[9px] h-8 px-4 uppercase tracking-widest">
              {filteredOrders.length} Execution Threads
            </Badge>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-white">
                <TableRow className="hover:bg-transparent border-b border-slate-100">
                  <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-6 px-10">WO Node</TableHead>
                  <TableHead className="font-bold text-[10px] uppercase text-slate-400">Customer</TableHead>
                  <TableHead className="font-bold text-[10px] uppercase text-slate-400 hidden xl:table-cell">Linked PO</TableHead>
                  <TableHead className="font-bold text-[10px] uppercase text-center w-32 hidden md:table-cell">Timeline</TableHead>
                  <TableHead className="font-bold text-[10px] uppercase text-slate-400 min-w-[160px]">Velocity</TableHead>
                  <TableHead className="font-bold text-[10px] uppercase text-center w-32 hidden xl:table-cell">Expenses</TableHead>
                  <TableHead className="font-bold text-[10px] uppercase text-center w-32">Status</TableHead>
                  <TableHead className="text-right px-10 w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id} className="hover:bg-slate-50/50 h-24 border-slate-50 group transition-colors">
                    <TableCell 
                      className="px-10 font-display font-bold text-lg text-primary cursor-pointer hover:underline"
                      onClick={() => setReadOnlyMatrixOrderId(order.id)}
                    >
                      #{order.id}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-[#001F3D] uppercase tracking-tight">{order.customer}</span>
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1 hidden sm:inline">Lead: {order.owner || 'UNSET'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <span className="text-[10px] font-bold text-slate-500 font-code uppercase">{order.poNumber || 'MANUAL'}</span>
                    </TableCell>
                    <TableCell className="text-center hidden md:table-cell">
                       <span className="text-[9px] font-code text-primary font-bold">{order.endDate}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-3 cursor-pointer" onClick={() => onNavigateToOperations?.(order.id)}>
                        <div className="flex justify-between items-end">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yield: {order.progress || 0}%</span>
                        </div>
                        <div className="h-1 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                          <Progress value={order.progress || 0} className="h-full rounded-full transition-all duration-1000" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center hidden xl:table-cell">
                      <button onClick={() => setBreakupOrderId(order.id)} className="text-xs font-display font-bold text-[#001F3D] hover:scale-110 transition-transform">
                        {order.amountSpent || "₹ 0.00"}
                      </button>
                    </TableCell>
                    <TableCell className="text-center">
                       <Badge className={cn("inline-flex px-4 py-1.5 rounded-full text-[9px] font-bold justify-center uppercase tracking-widest border shadow-lg transition-all", getStatusStyles(order.status))}>
                         {order.status}
                       </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-10">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-200 hover:text-primary rounded-xl transition-all">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                          <DropdownMenuItem onSelect={() => handleViewClick(order.id)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"><Eye className="h-3.5 w-3.5" /> View Work Order</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleEditClick(order.id)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /> Edit Work Order</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handlePrintClick(order.id)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"><Printer className="h-3.5 w-3.5" /> Print Work Order</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => handleDeleteClick(order)} className="text-[10px] font-bold uppercase py-3 gap-3 text-red-600 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete Work Order</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* VIEW DIALOG */}
      <Dialog open={!!viewOrderId} onOpenChange={(open) => !open && setViewOrderId(null)}>
        <DialogContent className="max-w-[95vw] w-[1400px] h-[95vh] bg-white border-none shadow-2xl rounded-none p-0 overflow-hidden flex flex-col">
           <DialogHeader className="sr-only">
             <DialogTitle>View Work Order</DialogTitle>
             <DialogDescription>Read-only view of Work Order identification and commercial metadata.</DialogDescription>
           </DialogHeader>
           <div className="flex-1 overflow-y-auto">
              <OrderDetails 
                readOnly 
                orderId={viewOrderId} 
                orders={orders} 
                customers={customers || []} 
                staff={users} 
                billing={billing} 
                uiSettings={uiSettings!} 
                onBack={() => setViewOrderId(null)} 
                onSave={() => {}} 
              />
           </div>
        </DialogContent>
      </Dialog>

      {/* READ-ONLY MATRIX DIALOG */}
      <Dialog open={!!readOnlyMatrixOrderId} onOpenChange={(open) => !open && setReadOnlyMatrixOrderId(null)}>
        <DialogContent className="max-w-[95vw] w-[1500px] h-[95vh] bg-white border-none shadow-2xl rounded-[2rem] p-0 overflow-hidden flex flex-col">
           <DialogHeader className="sr-only">
             <DialogTitle>Execution Control Matrix</DialogTitle>
             <DialogDescription>Protected view of manufacturing sequence and real-time operational status.</DialogDescription>
           </DialogHeader>
           <div className="flex-1 overflow-y-auto p-10 bg-slate-50">
              <OperationsStatus 
                readOnly
                key={readOnlyMatrixOrderId || 'matrix'}
                initialOrderId={readOnlyMatrixOrderId} 
                orders={orders} 
                users={users} 
                machines={machines}
                onBack={() => setReadOnlyMatrixOrderId(null)}
              />
           </div>
           <DialogFooter className="p-6 border-t border-slate-100 bg-white shrink-0">
              <Button className="h-12 px-10 bg-[#001F3D] text-white rounded-xl font-bold uppercase text-[10px]" onClick={() => setReadOnlyMatrixOrderId(null)}>Close View</Button>
           </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PRINT DIALOG */}
      <Dialog open={!!printOrderId} onOpenChange={(open) => !open && setPrintOrderId(null)}>
        <DialogContent className="max-w-4xl bg-white border-none shadow-2xl rounded-none p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="p-8 bg-slate-900 text-white flex flex-row items-center justify-between shrink-0 no-print rounded-none">
            <div className="flex items-center gap-4">
              <Printer className="h-6 w-6 text-primary" />
              <DialogTitle className="text-xl font-display font-black uppercase">Work Order Print Preview</DialogTitle>
            </div>
            <div className="flex gap-4">
              <Button onClick={() => window.print()} className="bg-primary text-slate-900 rounded-none h-10 px-8 font-black uppercase text-[10px]">Print Matrix</Button>
              <Button variant="ghost" onClick={() => setPrintOrderId(null)} className="text-white rounded-none"><X className="h-4 w-4" /></Button>
            </div>
          </DialogHeader>
          <ScrollArea className="flex-1 bg-slate-100 p-10 flex justify-center">
            {printOrderId && <WorkOrderPrintTemplate order={orders.find(o => o.id === printOrderId)!} />}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* SECURE DELETE DIALOG */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
        setIsDeleteDialogOpen(open);
        if (!open) {
          setRecordToDelete(null);
          setDeleteStep(1);
          setPasswordAttempt('');
          setShowDeletePassword(false);
        }
      }}>
        <DialogContent className="max-w-md bg-white p-0 rounded-none overflow-hidden border-none shadow-2xl animate-in zoom-in-95">
           <DialogHeader className={cn("p-10 text-white flex flex-row items-center gap-6 rounded-none shrink-0", deleteStep === 3 ? "bg-red-600" : "bg-[#001F3D]")}>
              {deleteStep === 3 ? <AlertTriangle className="h-12 w-12" /> : <ShieldCheck className="h-12 w-12" />}
              <div><DialogTitle className="text-3xl font-display font-black uppercase tracking-tight">{deleteStep === 3 ? 'FINAL DESTRUCTION' : 'SECURITY VERIFICATION'}</DialogTitle><DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Institutional Data Protection Protocol</DialogDescription></div>
           </DialogHeader>
           <div className="p-10 space-y-10">
              {deleteStep === 1 && (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <div className="p-8 bg-slate-50 border border-slate-100 rounded-none space-y-4">
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Work Order ID</p>
                      <div className="space-y-2">
                        <h4 className="text-xl font-black text-[#001F3D] uppercase tracking-tight">#{recordToDelete?.id}</h4>
                        <p className="text-sm font-bold text-slate-600 uppercase">{recordToDelete?.customer}</p>
                      </div>
                   </div>
                   <p className="text-sm font-medium text-slate-600 leading-relaxed">You are attempting to delete an active manufacturing thread. Please verify your identity before continuing.</p>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 rounded-none h-14 font-black uppercase text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Abort</Button>
                      <Button className="flex-1 bg-[#001F3D] text-white rounded-none h-14 font-black uppercase text-[10px] shadow-xl" onClick={() => setDeleteStep(2)}>Execute Verification</Button>
                   </div>
                </div>
              )}
              {deleteStep === 2 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                   <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Identity Security Key (Password)</Label>
                      <div className="relative">
                        <Input 
                          type={showDeletePassword ? "text" : "password"} 
                          className="h-16 bg-slate-50 border-none rounded-none text-center text-xl font-bold tracking-[0.5em]" 
                          placeholder="••••••••" 
                          value={passwordAttempt} 
                          onChange={(e) => setPasswordAttempt(e.target.value)} 
                        />
                        <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-[#001F3D]">
                          {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 font-black uppercase text-[10px]" onClick={() => setDeleteStep(1)}>Protocol Back</Button>
                      <Button className="flex-1 bg-blue-600 text-white h-14 font-black uppercase text-[10px] shadow-xl" onClick={() => { if (passwordAttempt === 'admin123') setDeleteStep(3); else toast({ variant: "destructive", title: "Auth Fail" }); }}>Authenticate Node</Button>
                   </div>
                </div>
              )}
              {deleteStep === 3 && (
                <div className="space-y-10 text-center animate-in zoom-in-95 duration-500">
                   <p className="text-lg font-bold text-slate-900 uppercase tracking-tight leading-snug">Confirm permanent destruction of this Work Order thread?</p>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsDeleteDialogOpen(false)}>Cancel Deletion</Button>
                      <Button className="flex-1 bg-red-600 text-white h-14 font-black uppercase text-[10px] shadow-2xl shadow-red-600/30" onClick={handleFinalDelete}>Destroy Thread</Button>
                   </div>
                </div>
              )}
           </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!breakupOrderId} onOpenChange={(open) => !open && setBreakupOrderId(null)}>
        <DialogContent className="max-w-2xl bg-white border-none shadow-2xl rounded-[2rem] p-0 overflow-hidden no-print">
          <DialogHeader className="p-8 md:p-10 bg-slate-50/50 border-b border-slate-100 flex flex-row items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-primary font-bold text-[10px] uppercase tracking-[0.2em] mb-2">
                <DollarSign className="h-3.5 w-3.5" />
                Financial Breakup Protocol
              </div>
              <DialogTitle className="text-2xl font-display font-bold text-[#001F3D] uppercase tracking-tight">
                WO #{breakupOrderId}
              </DialogTitle>
              <DialogDescription className="sr-only">Detailed financial breakup of external procurement and resource yield for this work order.</DialogDescription>
            </div>
            <Badge className="bg-[#001F3D] text-white border-none px-4 py-1.5 rounded-full font-display text-lg">
              {selectedOrderForBreakup?.amountSpent || "₹ 0.00"}
            </Badge>
          </DialogHeader>

          <ScrollArea className="max-h-[500px]">
            <div className="p-6 md:p-10 space-y-10">
              <div className="space-y-6">
                <div className="flex items-center justify-between border-l-4 border-primary pl-4">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">External Procurement</h4>
                  <span className="text-xs font-bold text-[#001F3D]">₹ {expenseBreakup.totalExternal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="space-y-3">
                  {expenseBreakup.external.map(record => (
                    <div key={record.id} className="p-4 bg-slate-50/50 rounded-xl flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700 uppercase">{record.itemName || 'Supply'}</span>
                      <span className="text-xs font-bold text-slate-900">₹ {record.amount.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between border-l-4 border-accent pl-4">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Resource Yield</h4>
                  <span className="text-xs font-bold text-[#001F3D]">₹ {expenseBreakup.totalInternal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="space-y-3">
                  {expenseBreakup.internal.map(log => (
                    <div key={log.id} className="p-4 bg-slate-50/50 rounded-xl flex justify-between items-center">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-700 uppercase">{log.resourceName}</span>
                        <span className="text-[8px] text-slate-400 font-bold uppercase">{log.hours}h @ ₹{log.rate}/hr</span>
                      </div>
                      <span className="text-xs font-bold text-slate-900">₹ {log.cost.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="p-8 bg-slate-50/80 border-t border-slate-100">
            <Button className="w-full sm:w-auto bg-[#001F3D] text-white rounded-xl h-12 px-10 font-bold uppercase text-[10px]" onClick={() => setBreakupOrderId(null)}>Close Matrix</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
