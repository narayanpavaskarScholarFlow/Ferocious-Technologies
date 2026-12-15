"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ShieldCheck, 
  Search, 
  ChevronRight, 
  ArrowLeft,
  Plus,
  Activity,
  Clock,
  FileText,
  Trash2,
  User,
  ClipboardCheck,
  FileBadge,
  Unlock,
  ShieldAlert,
  Archive,
  Edit2,
  Upload,
  ImageIcon,
  Maximize2,
  X,
  Calendar,
  Send,
  Play,
  CheckCircle2,
  AlertTriangle,
  Package
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  ResponsiveContainer, 
  Cell, 
} from 'recharts';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Order, RoutingOperation, SystemUser, Vendor, QualityReport, DimensionRecord, PermissionLevel, BillingRecord } from '@/lib/types';
import { useFirestore, setDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { parseISO, isAfter, isValid, startOfToday } from 'date-fns';

type QualityStep = 'list' | 'upload' | 'checklist' | 'report' | 'review' | 'approval';
type CheckStatus = 'OK' | 'NOT OK' | 'NA' | 'Pending';

const MACHINING_OPS = [
  "VMC Milling - Dimensions Verification",
  "CNC Turning - Surface Finish Ra < 0.8",
  "1st Grinding - Parallelism Check",
  "Heat Treatment - Hardness Rockwell C",
  "2nd Grinding - Tolerance ±0.005mm",
  "Hard Part Milling - Wire Cut Profile Check",
  "Assembly - Fit & Function Test"
];

const INSTRUMENTS = ["Vernier", "CMM", "Hight gauge", "Micro meter"];

const STATUS_OPTIONS = ["Pending", "Yet to start", "Hold", "Completed", "WIP", "In Progress"];

const INITIAL_DIMENSIONS: DimensionRecord[] = [
  { id: '1', balloonNo: 'BL-01', typeOfDim: 'Normal Dim', instrument: 'Vernier', target: '', tolerance: '±', upperLimit: '0.000', lowerLimit: '0.000', actual: '', status: 'Pending', remark: '' },
];

const IMAGE_SIZE_LIMIT = 200000;

export function QualityManagement({ orders, users = [], vendors = [], permissions }: { orders: Order[], users?: SystemUser[], vendors?: Vendor[], permissions?: Record<string, PermissionLevel> }) {
  const db = useFirestore();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<QualityStep>('list');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOp, setSelectedOp] = useState<RoutingOperation | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  
  const [manualComponentName, setManualComponentName] = useState('');
  const [isDrawingDialogOpen, setIsDrawingDialogOpen] = useState(false);
  const [isZoomDialogOpen, setIsZoomDialogOpen] = useState(false);
  const [pendingDrawingFile, setPendingDrawingFile] = useState<string | undefined>();
  
  const [checks, setChecks] = useState<Record<string, CheckStatus>>({});
  const [dimensions, setDimensions] = useState<DimensionRecord[]>(INITIAL_DIMENSIONS);
  const [searchTerm, setSearchTerm] = useState('');

  const allReportsQuery = useMemoFirebase(() => collection(db, 'quality_reports'), [db]);
  const { data: allReportsData } = useCollection<QualityReport>(allReportsQuery);
  const allReports = allReportsData || [];

  const billingQuery = useMemoFirebase(() => collection(db, 'billing'), [db]);
  const { data: allBillingData } = useCollection<BillingRecord>(billingQuery);
  const allBilling = allBillingData || [];

  // IDENTITY HUB: Resolve logged-in user profile
  const currentUserProfile = useMemo(() => {
    return users.find(u => u.id === authUser?.uid || u.email === authUser?.email);
  }, [users, authUser]);

  const isQCAdmin = useMemo(() => {
    return currentUserProfile?.role === 'Master Admin' || currentUserProfile?.role === 'Quality Manager';
  }, [currentUserProfile]);

  const reviewPendingReports = useMemo(() => {
    return allReports.filter(r => r.status === 'Review Pending');
  }, [allReports]);

  const orderReports = useMemo(() => {
    if (!selectedOrder) return [];
    return allReports.filter(r => r.workOrderId === selectedOrder.id);
  }, [allReports, selectedOrder?.id]);

  const activePreviewReport = useMemo(() => {
    if (!activeReportId) return null;
    return allReports.find(r => r.id === activeReportId) || null;
  }, [allReports, activeReportId]);

  // PIPELINE HUB: Filter operations assigned to Quality department or current user
  const qcEntries = useMemo(() => {
    const results: { order: Order; operation: RoutingOperation }[] = [];
    orders.forEach(o => {
      // Find operations assigned to current user or where name contains QC
      const qcOps = o.routing?.filter(op => {
        const isQCOp = op.name?.toUpperCase().includes('QC') || op.name?.toUpperCase().includes('QUALITY');
        const isAssignedToMe = op.responsiblePersonId === currentUserProfile?.id;
        
        // Admins see all QC named ops, Users see their assignments
        if (isQCAdmin) return isQCOp;
        return isAssignedToMe;
      }) || [];

      qcOps.forEach(op => {
        const searchStr = (o.id + o.customer).toLowerCase();
        if (searchStr.includes(searchTerm.toLowerCase())) {
          results.push({ order: o, operation: op });
        }
      });
    });
    return results;
  }, [orders, searchTerm, currentUserProfile, isQCAdmin]);

  const getResourceName = (op: RoutingOperation) => {
    if (op.responsiblePersonName) return op.responsiblePersonName;
    const user = users.find(u => u.id === op.responsiblePersonId);
    if (user) return user.name;
    return 'Unassigned';
  };

  const getProductContext = (order: Order) => {
    if (order.items && order.items.length > 0) return order.items[0].description;
    return order.typeOfWork || 'General Component';
  };

  const statsData = useMemo(() => {
    const pendingCount = qcEntries.filter(e => 
      ['Yet to start', 'Yet To Start', 'WIP', 'Pending'].includes(e.operation.status || '')
    ).length;
    const inReviewCount = reviewPendingReports.length;
    return [
      { name: 'Pending Pipeline', count: pendingCount, color: '#f59e0b' },
      { name: 'Compliance Review', count: inReviewCount, color: '#ef4444' },
    ];
  }, [qcEntries, reviewPendingReports]);

  const isQCReadyForCompletion = (order: Order, op: RoutingOperation, newlyReleasedReportId?: string) => {
    const orderReports = allReports.filter(r => r.workOrderId === order.id);
    const subTasks = op.subTasks || [];
    
    if (subTasks.length === 0) return true;

    return subTasks.every(st => {
      const report = orderReports.find(r => r.drawingName === st.name);
      const isReleased = (report && report.status === 'Released') || (report && report.id === newlyReleasedReportId);
      return isReleased;
    });
  };

  const handleStatusUpdate = (order: Order, opId: string, newStatus: string) => {
    const updatedRouting = order.routing?.map(op => 
      op.id === opId ? { ...op, status: newStatus as any } : op
    ) || [];

    let totalTasks = 0;
    let completedTasks = 0;
    updatedRouting.forEach(op => {
      if (op.status === 'NA') return;
      if (op.subTasks && op.subTasks.length > 0) {
        totalTasks += op.subTasks.length;
        completedTasks += op.subTasks.filter(s => s.status === 'Completed' || s.isCompleted).length;
      } else {
        totalTasks += 1;
        if (op.status === 'Completed') completedTasks += 1;
        else if (op.status === 'WIP' || op.status === 'In Progress') completedTasks += 0.5;
      }
    });

    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    let orderStatus = order.status;

    if (progress === 100) {
      const orderReports = allReports.filter(r => r.workOrderId === order.id);
      const qualityReleased = orderReports.length > 0 && orderReports.every(r => r.status === 'Released');
      const orderBilling = allBilling.filter(b => b.orderId === order.id && b.type === 'invoice');
      const billingPaid = orderBilling.length > 0 && orderBilling.every(b => b.status === 'Paid');
      
      if (qualityReleased && billingPaid) orderStatus = 'Ready for Delivery';
      else orderStatus = 'Completed';
    } else if (progress > 0 && (orderStatus === 'Pending' || orderStatus === 'Yet to start' || orderStatus === 'Planning')) {
      orderStatus = 'Production';
    }

    updateDocumentNonBlocking(doc(db, 'orders', order.id), {
      routing: updatedRouting,
      progress: progress,
      status: orderStatus
    });

    toast({
      title: "Protocol Synchronized",
      description: `Task status for Order #${order.id} updated to ${newStatus}.`
    });
  };

  const handleSelectTask = (order: Order, op: RoutingOperation) => {
    setSelectedOrder(order);
    setSelectedOp(op);
    
    // Automatically set to In Progress if it's currently Yet to Start
    if (op.status === 'Yet To Start' || op.status === 'Yet to start' || op.status === 'Pending') {
      handleStatusUpdate(order, op.id, 'In Progress');
    }

    setDimensions(INITIAL_DIMENSIONS);
    setActiveReportId(null);
    setManualComponentName('');
    setPendingDrawingFile(undefined);
    const initial: Record<string, CheckStatus> = {};
    MACHINING_OPS.forEach(o => initial[o] = 'Pending');
    setChecks(initial);
    setCurrentStep('upload');
  };

  const handleOpenReportForReview = (report: QualityReport) => {
    const order = orders.find(o => o.id === report.workOrderId);
    if (!order) return;
    setSelectedOrder(order);
    setActiveReportId(report.id);
    setManualComponentName(report.drawingName);
    setDimensions(report.dimensions);
    setChecks(report.checks as any);
    setPendingDrawingFile(report.drawingFile);
    const qcOp = order.routing?.find(op => op.name === 'QC' || op.id.includes('QC'));
    if (qcOp) setSelectedOp(qcOp);
    setCurrentStep('review');
  };

  const handleEditReport = (report: QualityReport) => {
    const order = orders.find(o => o.id === report.workOrderId);
    if (!order) return;
    setSelectedOrder(order);
    setActiveReportId(report.id);
    setManualComponentName(report.drawingName);
    setDimensions(report.dimensions);
    setChecks(report.checks as any);
    setPendingDrawingFile(report.drawingFile);
    const qcOp = order.routing?.find(op => op.name === 'QC');
    if (qcOp) setSelectedOp(qcOp);
    setCurrentStep('checklist');
  };

  const handleDeleteReport = (reportId: string) => {
    deleteDocumentNonBlocking(doc(db, 'quality_reports', reportId));
    toast({
      title: "Report Deleted",
      description: "The inspection record has been purged from the archive.",
      variant: "destructive"
    });
  };

  const handleUpdateDimension = (id: string, field: keyof DimensionRecord, value: string) => {
    setDimensions(prev => prev.map(dim => {
      if (dim.id !== id) return dim;
      
      let updatedDim = { ...dim, [field]: value };
      
      if (field === 'target' || field === 'tolerance') {
        const targetNum = parseFloat(updatedDim.target);
        if (!isNaN(targetNum)) {
          let upperOffset = 0;
          let lowerOffset = 0;
          const tol = updatedDim.tolerance.trim();

          const pmMatch = tol.match(/[±](\d+\.?\d*)/);
          const plusMatch = tol.match(/\+(\d+\.?\d*)/);
          const minusMatch = tol.match(/-(\d+\.?\d*)/);

          if (pmMatch) {
            const val = parseFloat(pmMatch[1]);
            upperOffset = val;
            lowerOffset = -val;
          } else if (plusMatch || minusMatch) {
            if (plusMatch) upperOffset = parseFloat(plusMatch[1]);
            if (minusMatch) lowerOffset = -parseFloat(minusMatch[1]);
          } else if (!isNaN(parseFloat(tol))) {
            const val = parseFloat(tol);
            upperOffset = val;
            lowerOffset = -val;
          }
          
          updatedDim.upperLimit = (targetNum + upperOffset).toFixed(3);
          updatedDim.lowerLimit = (targetNum + lowerOffset).toFixed(3);
        }
      }

      const actualNum = parseFloat(updatedDim.actual);
      const upperNum = parseFloat(updatedDim.upperLimit);
      const lowerNum = parseFloat(updatedDim.lowerLimit);

      if (updatedDim.actual === '') {
        updatedDim.status = 'Pending';
      } else if (!isNaN(actualNum) && !isNaN(upperNum) && !isNaN(lowerNum)) {
        updatedDim.status = (actualNum >= lowerNum && actualNum <= upperNum) ? 'OK' : 'NOT OK';
      } else {
        updatedDim.status = 'NOT OK';
      }
      
      return updatedDim;
    }));
  };

  const handleAddDimension = () => {
    const nextSeq = dimensions.length + 1;
    const balloonNo = `BL-${nextSeq.toString().padStart(2, '0')}`;
    const newDim: DimensionRecord = {
      id: Math.random().toString(36).substr(2, 9),
      balloonNo: balloonNo,
      typeOfDim: 'Normal Dim',
      instrument: 'Vernier',
      target: '',
      tolerance: '±',
      upperLimit: '0.000',
      lowerLimit: '0.000',
      actual: '',
      status: 'Pending',
      remark: ''
    };
    setDimensions(prev => [...prev, newDim]);
    return newDim.id;
  };

  const handleKeyDown = (e: React.KeyboardEvent, field: string, idx: number, dimId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      let nextField = '';
      let nextId = dimId;

      if (field === 'target') {
        nextField = 'tolerance';
      } else if (field === 'tolerance') {
        nextField = 'actual';
      } else if (field === 'actual') {
        nextField = 'remark';
      } else if (field === 'remark') {
        nextField = 'target';
        const isLast = idx === dimensions.length - 1;
        if (isLast) {
          const newId = handleAddDimension();
          nextId = newId;
        } else {
          nextId = dimensions[idx + 1].id;
        }
      }

      if (nextField) {
        setTimeout(() => {
          const el = document.getElementById(`${nextField}-${nextId}`);
          el?.focus();
        }, 50);
      }
    }
  };

  const handleDrawingUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Matrix Overflow", description: "Blueprint size exceeds institutional limits (200KB)." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPendingDrawingFile(reader.result as string);
        toast({ title: "Drawing Matrix Cached", description: "Blueprints initialized for protocol embed." });
      };
      reader.readAsDataURL(file);
    }
  };

  const commitReportToLedger = (drawingFile?: string) => {
    if (!selectedOrder || !manualComponentName) return;
    
    const reportId = activeReportId || `QR-${Date.now()}`;
    const report: QualityReport = {
      id: reportId,
      workOrderId: selectedOrder.id,
      drawingId: 'manual',
      drawingName: manualComponentName,
      drawingFile: drawingFile || pendingDrawingFile,
      dimensions: dimensions,
      checks: checks,
      status: 'Draft',
      verdict: dimensions.some(d => d.status === 'NOT OK') ? 'Fail' : 'Pass',
      inspector: currentUserProfile?.name || 'Inspector',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setDocumentNonBlocking(doc(db, 'quality_reports', reportId), report, { merge: true });
    setActiveReportId(reportId);
    setCurrentStep('report');
    setIsDrawingDialogOpen(false);
  };

  const saveReportDraft = () => {
    if (!selectedOrder || !manualComponentName) {
      toast({ variant: "destructive", title: "Identity Required", description: "Please enter a component name for manual entry." });
      return;
    }
    if (!pendingDrawingFile) {
      setIsDrawingDialogOpen(true);
    } else {
      commitReportToLedger();
    }
  };

  const submitForReview = () => {
    if (!activeReportId) return;
    updateDocumentNonBlocking(doc(db, 'quality_reports', activeReportId), {
      status: 'Review Pending',
      updatedAt: new Date().toISOString()
    });
    setCurrentStep('list'); 
    setActiveReportId(null);
    if (selectedOrder && selectedOp) handleStatusUpdate(selectedOrder, selectedOp.id, 'In Progress');
  };

  const finalApproval = () => {
    if (!activeReportId) return;
    
    updateDocumentNonBlocking(doc(db, 'quality_reports', activeReportId), {
      status: 'Released',
      releasedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    if (selectedOrder && selectedOp) {
      const isReady = isQCReadyForCompletion(selectedOrder, selectedOp, activeReportId);
      if (isReady) {
        handleStatusUpdate(selectedOrder, selectedOp.id, 'Completed');
        toast({
          title: "QC Protocol Completed",
          description: `All components for Order #${selectedOrder.id} released. Master status updated to Completed.`
        });
      } else {
        handleStatusUpdate(selectedOrder, selectedOp.id, 'In Progress');
      }
    }

    setCurrentStep('list'); 
    setActiveReportId(null);
  };

  const handlePrint = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.focus();
      window.print();
    }
  }, []);

  const hasFailures = useMemo(() => dimensions.some(d => d.status === 'NOT OK'), [dimensions]);

  const isTaskOverdue = (endDateStr?: string) => {
    if (!endDateStr) return false;
    const endDate = parseISO(endDateStr);
    const today = startOfToday();
    return isValid(endDate) && isAfter(today, endDate);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-1000 print:space-y-0 print:p-0">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 print:hidden px-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 text-primary font-bold text-xs uppercase tracking-[0.2em]">
            <ShieldCheck className="h-4 w-4" />
            Quality Control Hub
          </div>
          <h2 className="text-4xl font-display font-bold tracking-tight text-[#001F3D]">
            {currentStep === 'list' && 'Assigned QC Tasks'}
            {currentStep === 'upload' && 'Technical Matrix Registry'}
            {currentStep === 'checklist' && 'Dimensional Matrix Entry'}
            {currentStep === 'report' && 'Compliance Report Preview'}
            {currentStep === 'review' && 'Final Review & Approval'}
          </h2>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest mt-1">
            {currentStep === 'list' ? 'Personal inspection pipeline and compliance tracking.' : `Order Hub: ${selectedOrder?.id}`}
          </p>
        </div>
        {currentStep !== 'list' && (
          <Button variant="ghost" onClick={() => setCurrentStep('list')} className="rounded-full gap-2 text-slate-400 hover:text-slate-900 transition-all">
            <ArrowLeft className="h-4 w-4" /> Back to Hub
          </Button>
        )}
      </header>

      {currentStep === 'list' && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2rem] flex flex-col justify-between group hover:border-primary transition-all">
              <div className="flex justify-between items-start mb-6">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Active Pipeline</p>
                <div className="p-3 bg-blue-50 rounded-2xl text-blue-600"><ClipboardCheck className="h-6 w-6" /></div>
              </div>
              <h3 className="text-4xl font-display font-black text-[#001F3D]">{qcEntries.length}</h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-4">Assigned Tasks</p>
            </Card>

            <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2rem] flex flex-col justify-between group hover:border-amber-500 transition-all">
              <div className="flex justify-between items-start mb-6">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Pending Review</p>
                <div className="p-3 bg-amber-50 rounded-2xl text-amber-600"><Clock className="h-6 w-6" /></div>
              </div>
              <h3 className="text-4xl font-display font-black text-amber-600">{reviewPendingReports.length}</h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-4">Awaiting Manager Release</p>
            </Card>

            <Card className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2rem] flex flex-col justify-between relative overflow-hidden group">
               <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 0)', backgroundSize: '30px 30px' }} />
               <div className="relative z-10">
                  <p className="text-[10px] font-black uppercase text-white/40 tracking-widest mb-6">Quality Score</p>
                  <div className="flex items-center justify-between">
                     <h3 className="text-5xl font-display font-black text-primary tracking-tighter">98.4%</h3>
                     <ShieldCheck className="h-10 w-10 text-primary animate-pulse" />
                  </div>
               </div>
            </Card>
          </div>

          <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2rem]">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="relative w-full md:w-96 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter by Order or Customer..." 
                  className="pl-12 h-12 rounded-2xl bg-white border-none shadow-xl shadow-blue-900/5 text-xs font-bold uppercase tracking-widest focus-visible:ring-2 focus-visible:ring-primary/20"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-4">
                 <Button variant="outline" className="h-11 rounded-xl font-bold uppercase text-[9px] tracking-widest gap-2">
                    <Filter className="h-4 w-4" /> Filter Matrix
                 </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-white border-b border-slate-100">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-6 px-10">Order Identity</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase text-slate-400">Customer & Product</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase text-center w-32">Task Period</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase text-center w-40">Status Node</TableHead>
                    <TableHead className="text-right px-10 w-48">Execution</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {qcEntries.map(({ order, operation }) => {
                    const overdue = isTaskOverdue(operation.endDate);
                    return (
                      <TableRow key={operation.id} className="hover:bg-slate-50/50 h-24 border-slate-50 group">
                        <TableCell className="px-10">
                           <div className="flex flex-col">
                              <span className="text-lg font-display font-black text-primary">#{order.id}</span>
                              <Badge variant="outline" className="mt-1 w-fit text-[7px] font-black border-slate-100 text-slate-400 uppercase">{operation.name}</Badge>
                           </div>
                        </TableCell>
                        <TableCell>
                           <div className="flex flex-col gap-1">
                              <span className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{order.customer}</span>
                              <div className="flex items-center gap-2 text-slate-400">
                                 <Package className="h-3 w-3" />
                                 <span className="text-[10px] font-bold uppercase truncate max-w-[250px]">{getProductContext(order)}</span>
                              </div>
                           </div>
                        </TableCell>
                        <TableCell className="text-center">
                           <div className="flex flex-col items-center gap-1">
                              <span className="text-[9px] font-code font-bold text-slate-400 uppercase">{operation.startDate}</span>
                              <span className={cn("text-[10px] font-code font-black uppercase", overdue ? "text-red-500" : "text-primary")}>
                                 {operation.endDate}
                                 {overdue && <AlertTriangle className="inline h-2.5 w-2.5 ml-1" />}
                              </span>
                           </div>
                        </TableCell>
                        <TableCell className="text-center">
                           <Badge className={cn(
                             "px-5 py-2 rounded-full text-[9px] font-bold justify-center uppercase tracking-widest border shadow-sm",
                             operation.status === 'Completed' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                             operation.status === 'In Progress' || operation.status === 'WIP' ? "bg-blue-50 text-blue-700 border-blue-100" :
                             "bg-slate-50 text-slate-400 border-slate-100"
                           )}>
                             {operation.status || 'Yet to start'}
                           </Badge>
                        </TableCell>
                        <TableCell className="text-right px-10">
                           <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all">
                              {operation.status !== 'Completed' ? (
                                <Button 
                                  className="h-11 px-8 bg-[#001F3D] hover:bg-black text-white rounded-xl font-bold uppercase text-[9px] tracking-widest shadow-xl flex gap-2"
                                  onClick={() => handleSelectTask(order, operation)}
                                >
                                   {operation.status === 'In Progress' || operation.status === 'WIP' ? 'Open Matrix' : 'Start Task'}
                                   <Play className="h-3.5 w-3.5" />
                                </Button>
                              ) : (
                                <Button variant="outline" className="h-11 px-8 rounded-xl border-slate-200 text-slate-400 font-bold uppercase text-[9px] tracking-widest" onClick={() => handleSelectTask(order, operation)}>
                                   View Ledger
                                </Button>
                              )}
                           </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {qcEntries.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-96 text-center">
                        <div className="flex flex-col items-center justify-center opacity-30 py-10">
                          <div className="p-10 bg-slate-50 rounded-[3rem] mb-8">
                             <Archive className="h-20 w-20 text-slate-300" />
                          </div>
                          <p className="text-[#001F3D] font-headline font-bold text-2xl uppercase tracking-tight">Pipeline Null</p>
                          <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto font-medium leading-relaxed">No Quality Control tasks have been assigned to your identity node in the master production matrix.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      )}

      {currentStep === 'upload' && selectedOrder && (
        <Card className="p-8 bg-white border-slate-200 shadow-2xl rounded-[3rem] relative overflow-hidden min-h-[600px] flex flex-col">
          <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px' }} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 flex-grow relative z-10">
            <div className="lg:col-span-4 space-y-8 flex flex-col">
              <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-8 shadow-inner">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#001F3D] rounded-xl text-white shadow-lg shadow-blue-900/20"><Plus className="h-4 w-4" /></div>
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">New Inspection Node</h4>
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Component Selection</Label>
                    <Select 
                      value={manualComponentName} 
                      onValueChange={setManualComponentName}
                    >
                      <SelectTrigger className="h-14 bg-white border-slate-200 rounded-2xl text-xs font-bold uppercase shadow-sm">
                        <SelectValue placeholder="Identify component..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                        {qcSubTasks.length > 0 ? (
                          qcSubTasks.map(st => (
                            <SelectItem key={st.id} value={st.name} className="text-xs font-bold uppercase py-3">{st.name}</SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none" disabled className="text-[10px] font-bold uppercase">No Sub-nodes found</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                      <ImageIcon className="h-3.5 w-3.5 text-primary" /> Technical Blueprint
                    </Label>
                    <div className="relative">
                      <input 
                        type="file" 
                        id="qc-drawing-upload" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleDrawingUpload}
                      />
                      <label 
                        htmlFor="qc-drawing-upload"
                        className={cn(
                          "h-32 w-full flex flex-col items-center justify-center gap-3 px-4 rounded-3xl text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all border-2 border-dashed",
                          pendingDrawingFile ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-white border-slate-200 text-slate-400 hover:border-primary/50"
                        )}
                      >
                        {pendingDrawingFile ? (
                          <>
                            <CheckCircle2 className="h-6 w-6" />
                            Drawing Cached
                          </>
                        ) : (
                          <>
                            <Upload className="h-6 w-6" />
                            Attach Blueprint
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>

                <Button 
                  disabled={!manualComponentName}
                  className="w-full h-16 bg-[#001F3D] hover:bg-black text-white rounded-2xl font-bold uppercase tracking-[0.2em] text-[10px] shadow-2xl flex gap-3 group"
                  onClick={() => setCurrentStep('checklist')}
                >
                  Enter Dimensional Hub <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col min-h-0">
              <Card className="flex-1 bg-slate-50/50 border border-slate-200 rounded-[2.5rem] overflow-hidden flex flex-col shadow-inner">
                <div className="p-8 border-b border-slate-100 bg-white flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-primary/10 rounded-xl text-primary"><FileBadge className="h-5 w-5" /></div>
                    <h3 className="text-sm font-bold text-[#001F3D] uppercase tracking-widest">Released Compliance Reports</h3>
                  </div>
                  <Badge className="bg-slate-900 text-white border-none font-code text-[10px] px-4 py-1.5 rounded-full uppercase">ORDER_#{selectedOrder.id}</Badge>
                </div>
                <ScrollArea className="flex-1 p-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {orderReports.map((report) => (
                      <Card key={report.id} className="bg-white border-slate-200 p-8 rounded-3xl shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-3">
                           <Badge className={cn(
                             "text-[8px] font-black uppercase px-3 py-1 rounded-full",
                             report.status === 'Released' ? "bg-emerald-50 text-emerald-700" : "bg-blue-500 text-white shadow-lg shadow-blue-500/30"
                           )}>{report.status}</Badge>
                        </div>
                        <div className="flex flex-col gap-6">
                          <div className="flex items-center gap-5">
                            <div className="h-14 w-14 rounded-2xl flex items-center justify-center bg-slate-50 text-[#001F3D] border border-slate-100 shadow-inner"><FileText className="h-7 w-7" /></div>
                            <div className="min-w-0 flex-1">
                               <p className="text-sm font-black text-[#001F3D] uppercase truncate leading-tight">{report.drawingName}</p>
                               <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1.5">{report.id}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                            <Badge className={cn("text-[9px] font-black uppercase px-4 py-1 rounded-full", report.verdict === 'Pass' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700')}>VERDICT: {report.verdict === 'Pass' ? 'OK' : 'FAIL'}</Badge>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-primary rounded-xl transition-all" onClick={() => handleEditReport(report)}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" className="h-10 rounded-xl text-[9px] font-black uppercase tracking-widest bg-[#001F3D] hover:bg-black text-white border-none shadow-lg shadow-blue-900/20" onClick={() => handleOpenReportForReview(report)}>
                                View Details
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                    {orderReports.length === 0 && (
                      <div className="col-span-2 py-32 flex flex-col items-center justify-center opacity-30 text-center">
                        <ShieldAlert className="h-16 w-16 mb-6 text-slate-300" />
                        <p className="text-xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Ledger Node Null</p>
                        <p className="text-xs text-slate-400 mt-2 max-w-xs mx-auto font-medium">No technical inspection protocols have been released for this Work Order thread.</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </Card>
            </div>
          </div>
        </Card>
      )}

      {currentStep === 'checklist' && selectedOrder && (
        <Card className="p-10 bg-white border-slate-200 shadow-2xl rounded-[3rem] flex flex-col overflow-hidden min-h-[800px] relative">
           <div className="absolute inset-0 opacity-[0.01] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#001F3D 1px, transparent 0)', backgroundSize: '40px 40px' }} />
           <div className="flex justify-between items-center mb-10 shrink-0 relative z-10">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-primary rounded-3xl text-white shadow-xl shadow-primary/20"><ClipboardCheck className="h-8 w-8" /></div>
                <div>
                  <h3 className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Dimensional Hub Matrix</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1">Manual protocol entry for {manualComponentName}</p>
                </div>
              </div>
              <Badge variant="outline" className="h-10 px-6 border-slate-200 text-slate-400 font-code text-[11px] font-bold rounded-xl uppercase shadow-sm">Matrix_Entry_v2.4_Active</Badge>
           </div>

           <div className="flex-1 flex flex-col overflow-hidden relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 flex-1 overflow-hidden">
                 <div className="lg:col-span-3 flex flex-col min-h-0">
                    <ScrollArea className="flex-1 border border-slate-100 rounded-[2rem] bg-slate-50/30 shadow-inner">
                       <Table className="min-w-[1000px]">
                          <TableHeader className="bg-[#1E293B] sticky top-0 z-20">
                             <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="text-[9px] font-black uppercase text-white/50 py-5 px-6 w-[120px]">Balloon No.</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-white/50 text-center w-[120px]">Target (mm)</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-white/50 text-center w-[120px]">Tolerance</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-white/50 text-center w-[150px]">Limits</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-primary text-center w-[140px]">Actual</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-white/50 text-center w-[100px]">Status</TableHead>
                                <TableHead className="text-[9px] font-black uppercase text-white/50 pl-8">Technical Remarks</TableHead>
                                <TableHead className="w-16"></TableHead>
                             </TableRow>
                          </TableHeader>
                          <TableBody className="bg-white">
                             {dimensions.map((dim, idx) => (
                               <TableRow key={dim.id} className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                  <TableCell className="px-6">
                                     <Input id={`balloon-${dim.id}`} className="h-12 bg-slate-50/50 border-none font-black text-xs text-center rounded-xl focus-visible:ring-primary/20" value={dim.balloonNo} onChange={(e) => handleUpdateDimension(dim.id, 'balloonNo', e.target.value)} />
                                  </TableCell>
                                  <TableCell className="text-center">
                                     <Input id={`target-${dim.id}`} className="h-12 bg-white border-2 border-primary/10 text-center font-display font-bold text-sm rounded-xl" value={dim.target} onChange={(e) => handleUpdateDimension(dim.id, 'target', e.target.value)} onKeyDown={(e) => handleKeyDown(e, 'target', idx, dim.id)} />
                                  </TableCell>
                                  <TableCell className="text-center">
                                     <Input id={`tolerance-${dim.id}`} className="h-12 bg-white border-2 border-primary/10 text-center font-display font-bold text-sm rounded-xl" value={dim.tolerance} onChange={(e) => handleUpdateDimension(dim.id, 'tolerance', e.target.value)} onKeyDown={(e) => handleKeyDown(e, 'tolerance', idx, dim.id)} />
                                  </TableCell>
                                  <TableCell className="text-center">
                                     <div className="flex flex-col items-center"><span className="text-[11px] font-code font-black text-slate-700">{dim.upperLimit} / {dim.lowerLimit}</span><span className="text-[8px] font-bold text-slate-300 uppercase tracking-tighter mt-1">Limits Matrix</span></div>
                                  </TableCell>
                                  <TableCell className="text-center">
                                     <Input id={`actual-${dim.id}`} className={cn("h-12 bg-white border-2 text-center font-display font-black text-base rounded-xl shadow-lg transition-all", dim.status === 'OK' ? "border-emerald-400 text-emerald-700 shadow-emerald-500/10" : dim.status === 'NOT OK' ? "border-red-400 text-red-700 shadow-red-500/10" : "border-primary/20")} value={dim.actual} onChange={(e) => handleUpdateDimension(dim.id, 'actual', e.target.value)} onKeyDown={(e) => handleKeyDown(e, 'actual', idx, dim.id)} />
                                  </TableCell>
                                  <TableCell className="text-center">
                                     <Badge className={cn("text-[8px] font-black uppercase w-20 justify-center h-7 rounded-full border shadow-sm", dim.status === 'OK' ? "bg-emerald-50 text-emerald-700 border-emerald-200" : dim.status === 'NOT OK' ? "bg-red-50 text-red-700 border-red-200" : "bg-slate-50 text-slate-400 border-slate-100")}>{dim.status}</Badge>
                                  </TableCell>
                                  <TableCell className="pl-8">
                                     <Input id={`remark-${dim.id}`} placeholder="Protocol observations..." className="h-12 bg-slate-50/50 border-none text-[11px] font-medium rounded-xl" value={dim.remark} onChange={(e) => handleUpdateDimension(dim.id, 'remark', e.target.value)} onKeyDown={(e) => handleKeyDown(e, 'remark', idx, dim.id)} />
                                  </TableCell>
                                  <TableCell className="px-4"><Button variant="ghost" size="icon" className="h-10 w-10 text-slate-200 hover:text-red-500 transition-all" onClick={() => setDimensions(dimensions.filter(d => d.id !== dim.id))}><Trash2 className="h-4.5 w-4.5" /></Button></TableCell>
                               </TableRow>
                             ))}
                          </TableBody>
                       </Table>
                    </ScrollArea>
                    <div className="py-4 flex justify-between items-center px-4 bg-slate-900 text-white rounded-b-[2rem] shadow-2xl">
                       <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Technical Control: Enter to Advance Field Protocol</span>
                       <Button variant="ghost" onClick={handleAddDimension} className="text-[10px] font-black uppercase gap-2 text-primary hover:bg-white/5 rounded-none px-6"><Plus className="h-4 w-4" /> Append Matrix Node</Button>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div className="bg-slate-900 p-8 rounded-[2rem] border border-white/5 space-y-8 shadow-2xl">
                       <div className="flex items-center gap-3"><Monitor className="h-5 w-5 text-primary" /><h4 className="text-[10px] font-black uppercase text-white/40 tracking-[0.3em]">Blueprint Reference</h4></div>
                       {pendingDrawingFile ? (
                         <div className="relative group cursor-zoom-in" onClick={() => setIsZoomDialogOpen(true)}>
                            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border-2 border-white/10 bg-white/5 p-2 shadow-inner"><img src={pendingDrawingFile} className="w-full h-full object-contain grayscale hover:grayscale-0 transition-all duration-700" alt="Blueprint" /></div>
                            <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"><Maximize2 className="h-8 w-8 text-white drop-shadow-2xl" /></div>
                         </div>
                       ) : (
                         <div className="aspect-[4/3] flex flex-col items-center justify-center bg-white/5 border-2 border-dashed border-white/10 rounded-2xl text-white/20 gap-4"><ImageIcon className="h-10 w-10" /><p className="text-[8px] font-bold uppercase tracking-widest">No Context Node</p></div>
                       )}
                       <Button variant="outline" className="w-full h-12 bg-white/5 border-white/10 text-white/40 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-widest" onClick={() => setIsDrawingDialogOpen(true)}><Upload className="h-4 w-4 mr-2" /> Replace Context</Button>
                    </div>

                    <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2rem] space-y-6">
                       <div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-emerald-600" /><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Procedural Check</h4></div>
                       <div className="space-y-3">
                          {MACHINING_OPS.slice(0, 4).map(op => (
                            <div key={op} className="flex justify-between items-center group">
                               <span className="text-[10px] font-bold text-slate-600 uppercase group-hover:text-primary transition-colors truncate max-w-[150px]">{op}</span>
                               <Checkbox className="rounded-md border-2 border-slate-200 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500" />
                            </div>
                          ))}
                       </div>
                    </Card>
                 </div>
              </div>
           </div>

           <div className="mt-10 pt-10 border-t border-slate-100 flex justify-between items-center shrink-0 relative z-10">
              <div className="flex items-center gap-10">
                 <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Measured Node Intensity</span><div className="flex items-center gap-4 mt-1"><span className="text-2xl font-display font-black text-[#001F3D]">{dimensions.filter(d=>d.status==='OK').length} / {dimensions.length}</span><Badge className="bg-emerald-50 text-emerald-700 text-[8px] font-black border-none px-3">OK_MATRIX</Badge></div></div>
                 <div className="h-10 w-px bg-slate-100" />
                 <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Process Compliance</span><span className={cn("text-xl font-display font-black mt-1", hasFailures ? "text-red-600" : "text-emerald-600")}>{hasFailures ? 'FAIL' : 'PASS'}</span></div>
              </div>
              <div className="flex gap-4">
                 <Button variant="ghost" className="h-16 px-10 rounded-2xl font-black uppercase text-[10px] text-slate-400" onClick={() => setCurrentStep('list')}>Discard Entry</Button>
                 <Button className="h-16 bg-[#001F3D] hover:bg-black text-white rounded-2xl font-bold uppercase text-[11px] tracking-[0.2em] shadow-2xl px-20 flex gap-4 transition-all" onClick={saveReportDraft}>Generate Inspection Protocol <ChevronRight className="h-5 w-5" /></Button>
              </div>
           </div>
        </Card>
      )}

      {(currentStep === 'report' || currentStep === 'review') && selectedOrder && (
        <div className="space-y-10 pb-20 max-w-[850px] mx-auto animate-in zoom-in-95 duration-500 print:max-w-full">
           <div className="flex justify-between items-center px-4 print:hidden">
              <Button variant="ghost" onClick={() => setCurrentStep('checklist')} className="rounded-xl gap-3 h-12 font-bold uppercase text-[10px] tracking-widest text-slate-400 hover:text-slate-900 transition-all"><ArrowLeft className="h-4 w-4" /> Return to Entry Matrix</Button>
              <div className="flex gap-4">
                <Button variant="outline" onClick={handlePrint} className="rounded-xl h-12 px-10 font-bold uppercase text-[10px] tracking-widest border-slate-200 shadow-sm gap-3"><Printer className="h-4 w-4" /> Print Document</Button>
              </div>
           </div>
           <Card className={cn("bg-white border border-slate-200 shadow-2xl p-16 space-y-16 transition-all duration-700 print:shadow-none print:border-none print:p-0", hasFailures ? "border-red-200 ring-8 ring-red-500/5" : "border-slate-100")}>
              <div className="flex justify-between items-start border-b-4 border-[#001F3D] pb-12">
                 <div className="space-y-6">
                    <h1 className="text-4xl font-display font-black tracking-tighter uppercase leading-none">FEROCIOUS<span className="text-primary">TECH</span></h1>
                    <div className="space-y-1">
                       <p className="text-[11px] font-black uppercase text-slate-400 tracking-[0.3em]">Quality Assurance Matrix</p>
                       <p className="text-[10px] font-bold text-slate-900 uppercase">Document Node Identifier: {activeReportId}</p>
                    </div>
                 </div>
                 <div className="text-right space-y-3">
                    <h2 className="text-5xl font-display font-black text-[#001F3D] uppercase tracking-tighter leading-none">Inspection</h2>
                    <Badge className={cn("text-xl font-display font-black py-2 px-8 rounded-none border-none", hasFailures ? "bg-red-600 text-white" : "bg-emerald-600 text-white")}>{hasFailures ? 'REJECTED' : 'CERTIFIED'}</Badge>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-20">
                 <div className="space-y-8">
                    <div className="space-y-4">
                       <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-1">Order Identity</h3>
                       <div className="space-y-1"><p className="text-[9px] font-bold text-slate-400 uppercase">Work Order</p><p className="text-sm font-black text-[#001F3D]">#{selectedOrder.id}</p></div>
                       <div className="space-y-1"><p className="text-[9px] font-bold text-slate-400 uppercase">Customer Node</p><p className="text-sm font-black text-[#001F3D] uppercase">{selectedOrder.customer}</p></div>
                    </div>
                    <div className="space-y-4">
                       <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-1">Component Node</h3>
                       <div className="space-y-1"><p className="text-[9px] font-bold text-slate-400 uppercase">Identification</p><p className="text-sm font-black text-[#001F3D] uppercase">{manualComponentName}</p></div>
                       <div className="space-y-1"><p className="text-[9px] font-bold text-slate-400 uppercase">Operation Seq</p><p className="text-sm font-black text-[#001F3D] uppercase">{selectedOp?.name}</p></div>
                    </div>
                 </div>
                 <div className="space-y-8">
                   <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-1">Technical Reference</h3>
                      {activePreviewReport?.drawingFile ? (
                        <div className="aspect-[16/10] bg-slate-50 border border-slate-100 p-2 rounded-xl"><img src={activePreviewReport.drawingFile} className="w-full h-full object-contain" alt="" /></div>
                      ) : (
                        <div className="aspect-[16/10] bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center"><ImageIcon className="h-10 w-10 text-slate-200" /></div>
                      )}
                   </div>
                 </div>
              </div>

              <div className="space-y-8">
                 <h3 className="text-[11px] font-black uppercase text-slate-400 tracking-widest border-b-2 border-slate-900 pb-2">Measurement Matrix Protocol</h3>
                 <div className="border-2 border-slate-900">
                    <Table>
                       <TableHeader className="bg-slate-900 text-white">
                          <TableRow className="hover:bg-transparent border-none">
                             <TableHead className="text-white text-[8px] font-black uppercase py-4 px-6 border-r border-white/10">ID</TableHead>
                             <TableHead className="text-white text-[8px] font-black uppercase py-4 px-6 text-center border-r border-white/10">Target (MM)</TableHead>
                             <TableHead className="text-white text-[8px] font-black uppercase py-4 px-6 text-center border-r border-white/10">Actual</TableHead>
                             <TableHead className="text-white text-[8px] font-black uppercase py-4 px-6 text-center">Verdict</TableHead>
                          </TableRow>
                       </TableHeader>
                       <TableBody>
                          {dimensions.map((dim, idx) => (
                            <TableRow key={dim.id} className="border-b border-slate-200">
                               <TableCell className="py-4 px-6 font-black text-[11px] uppercase border-r border-slate-200">{dim.balloonNo}</TableCell>
                               <TableCell className="text-center font-code text-[11px] font-bold border-r border-slate-200">{dim.target}</TableCell>
                               <TableCell className="text-center font-code text-[12px] font-black text-primary border-r border-slate-200">{dim.actual}</TableCell>
                               <TableCell className="text-center font-black text-[9px] uppercase">{dim.status}</TableCell>
                            </TableRow>
                          ))}
                       </TableBody>
                    </Table>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-40 pt-20">
                 <div className="text-center space-y-6">
                    <div className="h-[1px] bg-slate-900 w-full" />
                    <div className="space-y-1">
                       <p className="text-[10px] font-black uppercase text-slate-900 leading-none">Inspector Node</p>
                       <p className="text-[9px] font-bold text-slate-400 uppercase">{currentUserProfile?.name || 'Authorized Resource'}</p>
                    </div>
                 </div>
                 <div className="text-center space-y-6">
                    <div className="h-[1px] bg-slate-900 w-full" />
                    <div className="space-y-1">
                       <p className="text-[10px] font-black uppercase text-slate-900 leading-none">Authorized Certification</p>
                       <p className="text-[9px] font-bold text-slate-400 uppercase">Quality Lead Node</p>
                    </div>
                 </div>
              </div>
           </Card>

           <div className="pt-16 flex justify-center gap-8 print:hidden">
              <Button variant="ghost" className="h-16 px-12 rounded-2xl font-black uppercase text-[11px] text-slate-400" onClick={() => setCurrentStep('list')}>Cancel Authorization</Button>
              {currentStep === 'report' ? (
                <Button className="h-16 px-20 bg-[#001F3D] hover:bg-black text-white rounded-2xl font-bold uppercase tracking-[0.2em] text-[11px] shadow-2xl flex gap-4" onClick={submitForReview}><Send className="h-5 w-5" /> Transmit for Review</Button>
              ) : (
                <Button className={cn("h-16 px-20 text-white rounded-2xl font-bold uppercase tracking-[0.2em] text-[11px] shadow-2xl flex gap-4", hasFailures ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700")} onClick={finalApproval}><CheckCircle2 className="h-5 w-5" /> {hasFailures ? 'Force Authorized Release' : 'Complete Certification'}</Button>
              )}
           </div>
        </div>
      )}

      {/* DRAWING CONTEXT MODAL */}
      <Dialog open={isDrawingDialogOpen} onOpenChange={setIsDrawingDialogOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2.5rem] p-10 font-body">
           <DialogHeader className="mb-10">
              <div className="p-4 bg-primary/10 rounded-2xl w-fit mb-6"><ImageIcon className="h-8 w-8 text-primary" /></div>
              <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Technical Reference</DialogTitle>
              <DialogDescription className="text-xs text-slate-400 font-bold uppercase mt-1">Initialize visual metadata for this inspection protocol.</DialogDescription>
           </DialogHeader>
           <div className="space-y-10">
              <div className="space-y-4">
                 <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Blueprint Matrix</Label>
                 <div className="relative group">
                    <input type="file" id="final-drawing-onboard" className="hidden" accept="image/*" onChange={handleDrawingUpload} />
                    <label htmlFor="final-drawing-onboard" className={cn("h-32 w-full flex flex-col items-center justify-center gap-3 px-4 rounded-3xl text-[11px] font-black uppercase tracking-widest cursor-pointer transition-all border-2 border-dashed", pendingDrawingFile ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-slate-50 border-slate-200 text-slate-400 hover:border-primary")}>
                       {pendingDrawingFile ? <><CheckCircle2 className="h-7 w-7" /> Matrix Cached</> : <><Upload className="h-7 w-7" /> Attach Drawing Context</>}
                    </label>
                 </div>
              </div>
              <div className="flex gap-4">
                 <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase text-[10px] text-slate-400" onClick={() => commitReportToLedger()}>Skip Context</Button>
                 <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-2xl font-black uppercase text-[10px] shadow-xl" onClick={() => commitReportToLedger()}>Initialize Protocol</Button>
              </div>
           </div>
        </DialogContent>
      </Dialog>

      {/* FULL SCALE VIEWER */}
      <Dialog open={isZoomDialogOpen} onOpenChange={setIsZoomDialogOpen}>
        <DialogContent className="max-w-[95vw] h-[95vh] m-0 p-0 border-none bg-black/95 rounded-none overflow-hidden flex flex-col">
           <div className="p-4 flex justify-end shrink-0"><Button variant="ghost" size="icon" onClick={() => setIsZoomDialogOpen(false)} className="h-12 w-12 text-white/40 hover:text-white rounded-full"><X className="h-8 w-8" /></Button></div>
           <div className="flex-1 flex items-center justify-center p-10"><img src={pendingDrawingFile} className="max-w-full max-h-full object-contain" alt="" /></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
