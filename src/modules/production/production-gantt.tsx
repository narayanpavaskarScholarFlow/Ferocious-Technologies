
"use client";

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ChevronLeft, 
  ChevronRight, 
  LayoutGrid,
  ChevronDown,
  ChevronRight as ChevronRightIcon,
  Calendar as CalendarIcon,
  CircleDot,
  FileDown,
  X,
  Eye,
  Check,
  Palette
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Order, UISettings, PrintLayout } from '@/lib/types';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isToday, 
  differenceInDays,
  startOfDay,
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  isValid,
  eachWeekOfInterval,
  parseISO
} from 'date-fns';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { useToast } from '@/hooks/use-toast';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface ProductionGanttProps {
  orders: Order[];
  uiSettings?: UISettings;
  searchTerm?: string;
  onNavigateToSchedule?: () => void;
  onNavigateToOperations?: (orderId: string) => void;
}

type ViewMode = 'month' | 'week';

export function ProductionGantt({ orders, uiSettings, onNavigateToOperations }: ProductionGanttProps) {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(() => startOfMonth(new Date())); 
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('all');
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [expandedOps, setExpandedOps] = useState<Record<string, boolean>>({});
  
  const [highlightRange, setHighlightRange] = useState<DateRange | undefined>();
  const [isLayoutSelectOpen, setIsLayoutSelectOpen] = useState(false);
  const [previewLayoutId, setPreviewLayoutId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const base = selectedOrderId === 'all' ? orders : orders.filter(o => o.id === selectedOrderId);
    return base;
  }, [orders, selectedOrderId]);

  const publishedLayouts = useMemo(() => {
    return uiSettings?.allLayouts?.filter(l => l.documentType === 'timeline' && !l.isDraft) || [];
  }, [uiSettings?.allLayouts]);

  const timelineInterval = useMemo(() => {
    const start = viewMode === 'month' ? startOfMonth(currentDate) : startOfWeek(currentDate, { weekStartsOn: 1 });
    const end = viewMode === 'month' ? endOfMonth(currentDate) : endOfWeek(currentDate, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate, viewMode]);

  const toggleOrder = (id: string) => {
    setExpandedOrders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleOp = (id: string) => {
    setExpandedOps(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const parseDate = (dateStr?: string) => {
    if (!dateStr) return null;
    if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(dateStr)) {
      const [d, m, y] = dateStr.split('.').map(Number);
      return startOfDay(new Date(y, m - 1, d));
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      return startOfDay(new Date(y, m - 1, d));
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : startOfDay(d);
  };

  const getBarStyles = (startStr?: string, endStr?: string) => {
    const start = parseDate(startStr);
    const end = parseDate(endStr);
    if (!start || !end) return null;

    const timelineStart = startOfDay(timelineInterval[0]);
    const timelineEnd = startOfDay(timelineInterval[timelineInterval.length - 1]);

    if (end < timelineStart || start > timelineEnd) return null;

    const visibleStart = start < timelineStart ? timelineStart : start;
    const visibleEnd = end > timelineEnd ? timelineEnd : end;

    const offsetDays = differenceInDays(visibleStart, timelineStart);
    const durationDays = differenceInDays(visibleEnd, visibleStart) + 1;

    const totalDays = timelineInterval.length;

    return {
      left: `${(offsetDays / totalDays) * 100}%`,
      width: `${(durationDays / totalDays) * 100}%`,
    };
  };

  const highlightStyles = useMemo(() => {
    if (!highlightRange?.from || !highlightRange?.to) return null;
    
    const start = startOfDay(highlightRange.from);
    const end = startOfDay(highlightRange.to);
    
    const timelineStart = startOfDay(timelineInterval[0]);
    const timelineEnd = startOfDay(timelineInterval[timelineInterval.length - 1]);

    if (end < timelineStart || start > timelineEnd) return null;

    const visibleStart = start < timelineStart ? timelineStart : start;
    const visibleEnd = end > timelineEnd ? timelineEnd : end;

    const offsetDays = differenceInDays(visibleStart, timelineStart);
    const durationDays = differenceInDays(visibleEnd, visibleStart) + 1;

    return {
      left: `${(offsetDays / timelineInterval.length) * 100}%`,
      width: `${(durationDays / timelineInterval.length) * 100}%`,
    };
  }, [highlightRange, timelineInterval]);

  const todayMarkerStyle = useMemo(() => {
    const today = startOfDay(new Date());
    const timelineStart = startOfDay(timelineInterval[0]);
    const timelineEnd = startOfDay(timelineInterval[timelineInterval.length - 1]);

    if (today < timelineStart || today > timelineEnd) return { display: 'none' };

    const offsetDays = differenceInDays(today, timelineStart);
    const totalDays = timelineInterval.length;
    return {
      left: `${(offsetDays / totalDays) * 100}%`,
    };
  }, [timelineInterval]);

  const handlePrev = () => {
    setCurrentDate(prev => viewMode === 'month' ? subMonths(prev, 1) : subWeeks(prev, 1));
  };

  const handleNext = () => {
    setCurrentDate(prev => viewMode === 'month' ? addMonths(prev, 1) : addWeeks(prev, 1));
  };

  const getStatusColor = (status?: string) => {
    if (status === 'Completed') return 'bg-emerald-500';
    if (status === 'Hold' || status === 'Delayed') return 'bg-rose-500';
    if (status?.startsWith('Vendor')) return 'bg-purple-500';
    return 'bg-blue-600';
  };

  const handleConvertPDF = async (layoutId?: string) => {
    const layout = uiSettings?.allLayouts?.find(l => l.id === (layoutId || previewLayoutId)) || uiSettings?.publishedLayouts?.['timeline'];
    
    if (!layout) {
      toast({ variant: "destructive", title: "Layout Missing", description: "Please select or publish a layout protocol." });
      return;
    }

    const printNode = document.getElementById('timeline-print-node-dynamic');
    if (!printNode) return;

    printNode.classList.remove('hidden');

    try {
      const page = printNode.querySelector('.timeline-pdf-page') as HTMLElement;
      const pdf = new jsPDF(layout.orientation === 'landscape' ? 'l' : 'p', 'mm', 'a4');

      const canvas = await html2canvas(page, {
        scale: 4, 
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdfW = layout.orientation === 'landscape' ? 297 : 210;
      const pdfH = layout.orientation === 'landscape' ? 210 : 297;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
      pdf.save(`Production_Timeline_${selectedOrderId}.pdf`);
      setIsLayoutSelectOpen(false);
    } catch (error) {
      console.error('PDF Generation Error:', error);
      toast({ variant: "destructive", title: "Conversion Failure" });
    } finally {
      printNode.classList.add('hidden');
    }
  };

  const DynamicWorkOrderPrintTemplate = ({ order, uiSettings, layout }: { order: Order, uiSettings: UISettings, layout: PrintLayout }) => {
    const startD = parseDate(order.startDate);
    const endD = parseDate(order.endDate);
    if (!startD || !endD || !uiSettings || !layout) return null;

    const fullInterval = eachDayOfInterval({ start: startD, end: endD });
    const totalDays = fullInterval.length;
    
    const scale = layout.dateScale || (totalDays > 35 ? 'weekly' : 'daily');
    const timelineData = scale === 'weekly' 
      ? eachWeekOfInterval({ start: startD, end: endD }, { weekStartsOn: 1 })
      : fullInterval;

    const getBarStylesForLayout = (opStartStr: string, opEndStr: string) => {
      const opStart = parseDate(opStartStr);
      const opEnd = parseDate(opEndStr);
      if (!opStart || !opEnd) return null;
      const boundedStart = opStart < startD ? startD : opStart;
      const boundedEnd = opEnd > endD ? endD : opEnd;
      if (boundedEnd < startD || boundedStart > endD) return null;

      const offsetDays = differenceInDays(boundedStart, startD);
      const durationDays = differenceInDays(boundedEnd, boundedStart) + 1;
      return {
        left: `${(offsetDays / totalDays) * 100}%`,
        width: `${(durationDays / totalDays) * 100}%`,
      };
    };

    const getPos = (id: string) => {
      const sec = layout.sections.find(s => s.id === id);
      if (!sec) return {};
      return {
        left: `${sec.x}mm`,
        top: `${sec.y}mm`,
        width: `${sec.width}mm`,
        height: sec.height ? `${sec.height}mm` : 'auto',
        fontSize: `${sec.fontSize}px`,
        fontWeight: sec.fontWeight,
        textAlign: sec.textAlign as any,
        display: sec.visible ? 'block' : 'none',
        position: 'absolute' as any
      };
    };

    const monthGroups: { label: string; span: number }[] = [];
    fullInterval.forEach(date => {
      const label = format(date, 'MMMM yyyy').toUpperCase();
      const last = monthGroups[monthGroups.length - 1];
      if (last && last.label === label) last.span += 1;
      else monthGroups.push({ label, span: 1 });
    });

    return (
      <div id="timeline-print-node-dynamic" className="hidden">
        <div 
          className="timeline-pdf-page bg-white text-black font-sans relative" 
          style={{ 
            width: layout.orientation === 'landscape' ? '297mm' : '210mm', 
            height: layout.orientation === 'landscape' ? '210mm' : '297mm', 
            boxSizing: 'border-box' 
          }}
        >
          <div style={getPos('header')} className="flex justify-between items-start border-b border-slate-900 pb-2">
            <div className="flex gap-4">
              {uiSettings.brandLogo && <img src={uiSettings.brandLogo} alt="Logo" className="w-12 h-12 object-contain" />}
              <div className="space-y-0.5 text-left">
                <h1 className="font-black uppercase tracking-tight leading-none">{uiSettings.erpCompanyName}</h1>
                <p className="font-bold text-slate-500 uppercase tracking-widest" style={{ fontSize: '8px' }}>{uiSettings.erpTagline}</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="font-black uppercase text-[#001F3D]">Production Timeline</h2>
              <div className="font-bold uppercase space-y-0.5" style={{ fontSize: '8px' }}>
                <p>WO: {order.id} | Acc: {order.customer}</p>
              </div>
            </div>
          </div>

          <div style={getPos('summary')} className="flex gap-8 font-black uppercase text-slate-600 bg-slate-50 p-2 border border-slate-100">
             <div><span className="text-slate-400">Period:</span> {order.startDate} — {order.endDate}</div>
             <div><span className="text-slate-400">Yield:</span> {order.progress || 0}%</div>
             <div><span className="text-slate-400">State:</span> {order.status}</div>
          </div>

          <div style={getPos('gantt')} className="border border-slate-200">
            <div className="flex bg-[#1E293B] text-white border-b border-slate-200">
              <div className="w-[30px] p-1 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">SR.</div>
              <div className="flex-1 min-w-[120px] p-1 border-r border-white/10 text-[8px] font-black uppercase flex items-center px-2">TASK / OPERATION</div>
              <div className="w-[45%] flex flex-col">
                <div className="flex border-b border-white/10 h-4">
                  {monthGroups.map((mg, midx) => (
                    <div key={midx} style={{ width: `${(mg.span / totalDays) * 100}%` }} className="border-r border-white/5 flex items-center justify-center text-[6px] font-black uppercase tracking-tighter bg-white/5 truncate px-0.5">{mg.label}</div>
                  ))}
                </div>
                <div className="flex h-4">
                  {scale === 'daily' ? fullInterval.map((date, idx) => (
                    <div key={idx} className="flex-1 flex items-center justify-center text-[7px] font-bold border-r border-white/5">{format(date, 'd')}</div>
                  )) : timelineData.map((date, idx) => (
                    <div key={idx} className="flex-1 flex items-center justify-center text-[7px] font-bold border-r border-white/5">W{format(date, 'w')}</div>
                  ))}
                </div>
              </div>
            </div>
            <div className="divide-y divide-slate-100 bg-white">
              {order.routing?.map((op, opIdx) => {
                const barStyle = getBarStylesForLayout(op.startDate, op.endDate);
                if (op.status === 'NA') return null;
                return (
                  <div key={op.id} className="flex h-7">
                    <div className="w-[30px] border-r border-slate-200 text-[8px] font-black text-slate-300 text-center flex items-center justify-center">{opIdx + 1}</div>
                    <div className="flex-1 min-w-[120px] border-r border-slate-200 text-[8px] font-bold uppercase text-[#001F3D] flex items-center truncate px-2">{op.name}</div>
                    <div className="w-[45%] relative bg-white">
                      <div className="absolute inset-0 flex pointer-events-none">
                        {timelineData.map((_, i) => (<div key={i} className="flex-1 border-r border-slate-50" />))}
                      </div>
                      {barStyle && (
                        <div className="absolute inset-y-0 flex items-center" style={barStyle}>
                           <div className={cn("h-[40%] w-full shadow-sm border border-black/5 flex items-center px-1", getStatusColor(op.status))}>
                              <span className="text-[6px] font-black text-white uppercase truncate">{op.progress || 0}%</span>
                           </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={getPos('signatory')} className="flex flex-col items-center">
             {uiSettings.signatorySignature && <img src={uiSettings.signatorySignature} className="h-8 mb-1 object-contain" alt="" />}
             <div className="border-t border-slate-900 w-full pt-1">
                <p className="text-[7px] font-black uppercase tracking-widest text-[#001F3D]">AUTHORIZED SIGNATORY</p>
                <p className="text-[6px] font-bold text-slate-400 uppercase mt-0.5">{uiSettings.signatoryName}</p>
             </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/30 animate-in fade-in duration-500 overflow-hidden font-body">
      <header className="h-16 border-b border-slate-200/60 flex items-center justify-between px-6 shrink-0 z-40 bg-white/80 backdrop-blur-md no-print">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg"><LayoutGrid className="h-4 w-4 text-primary" /></div>
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Production Timeline</h2>
          </div>
          <div className="h-6 w-px bg-slate-200 mx-2" />
          <Select value={selectedOrderId} onValueChange={setSelectedOrderId}>
            <SelectTrigger className="w-[200px] h-9 bg-white border-slate-200 text-[10px] font-bold uppercase rounded-xl"><SelectValue placeholder="Focus Order" /></SelectTrigger>
            <SelectContent className="rounded-xl shadow-2xl">
              <SelectItem value="all" className="text-[10px] font-bold">ALL PROJECTS</SelectItem>
              {orders.map(order => (<SelectItem key={order.id} value={order.id} className="text-[10px] font-bold uppercase">#{order.id} - {order.customer}</SelectItem>))}
            </SelectContent>
          </Select>
          <Button 
            className="h-9 rounded-xl bg-[#001F3D] hover:bg-black text-white font-bold uppercase text-[9px] tracking-widest gap-2 px-6 shadow-sm"
            onClick={() => {
              if (selectedOrderId === 'all') {
                toast({ variant: "destructive", title: "Protocol Interrupted", description: "Please select a Work Order node first." });
                return;
              }
              setIsLayoutSelectOpen(true);
            }}
          >
            <FileDown className="h-3.5 w-3.5" /> CONVERT PDF
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setViewMode('month')} className={cn("h-7 px-4 text-[9px] font-bold uppercase rounded-lg", viewMode === 'month' ? "bg-white text-primary shadow-sm" : "text-slate-500")}>Month</button>
            <button onClick={() => setViewMode('week')} className={cn("h-7 px-4 text-[9px] font-bold uppercase rounded-lg", viewMode === 'week' ? "bg-white text-primary shadow-sm" : "text-slate-500")}>Week</button>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={handlePrev}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-[10px] font-bold text-slate-700 uppercase min-w-[120px] text-center tracking-widest">{viewMode === 'month' ? format(currentDate, 'MMMM yyyy') : `Week ${format(currentDate, 'w')}`}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={handleNext}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden no-print">
        <div className="w-[300px] bg-white border-r border-slate-200/60 flex flex-col shrink-0 z-30 shadow-sm">
          <div className="h-10 border-b border-slate-100 flex items-center px-5 bg-slate-50/50"><span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Project Hierarchy</span></div>
          <ScrollArea className="flex-1">
            <div className="py-2">
              {filteredOrders.map(order => (
                <div key={order.id}>
                  <div className={cn("h-11 flex items-center px-5 hover:bg-slate-50 cursor-pointer transition-colors border-b border-slate-50 group", expandedOrders[order.id] && "bg-slate-50/50")} onClick={() => toggleOrder(order.id)}>
                    <div className="w-5 h-5 flex items-center justify-center mr-3">{expandedOrders[order.id] ? <ChevronDown className="h-3.5 w-3.5 text-primary" /> : <ChevronRightIcon className="h-3.5 w-3.5 text-slate-300 group-hover:text-primary" />}</div>
                    <span className="text-[11px] font-bold text-slate-800 truncate flex-1 uppercase">#{order.id} {order.customer}</span>
                  </div>
                  {expandedOrders[order.id] && order.routing?.map((op) => (
                    <div key={op.id}>
                      <div className={cn("h-10 flex items-center pl-12 pr-5 hover:bg-slate-50/80 cursor-pointer border-l-4 border-transparent border-b border-slate-50 transition-colors", expandedOps[op.id] ? "border-primary bg-primary/5" : "")} onClick={() => toggleOp(op.id)}>
                        <div className="w-4 h-4 flex items-center justify-center mr-2">{op.subTasks?.length > 0 && (expandedOps[op.id] ? <ChevronDown className="h-3 w-3 text-primary" /> : <ChevronRightIcon className="h-3 w-3 text-slate-300" />)}</div>
                        <span className="text-[10px] font-semibold text-slate-600 truncate flex-1 uppercase">{op.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="flex-1 flex flex-col relative bg-white overflow-hidden">
          <div className="h-10 border-b border-slate-200/60 flex bg-slate-50/80 sticky top-0 z-30">
            {timelineInterval.map((day, idx) => (
              <div key={idx} className={cn("flex-1 border-r border-slate-200/40 flex flex-col items-center justify-center min-w-0", isToday(day) && "bg-primary/5 border-primary/20")}>
                <span className="text-[7px] font-bold uppercase text-slate-400">{format(day, 'EE')}</span>
                <span className={cn("text-[10px] font-bold", isToday(day) ? "text-primary" : "text-slate-600")}>{format(day, 'd')}</span>
              </div>
            ))}
          </div>
          <ScrollArea className="flex-1">
            <div className="relative h-full min-h-full">
              <div className="absolute inset-0 flex pointer-events-none">
                {timelineInterval.map((_, idx) => (<div key={idx} className="flex-1 border-r border-slate-100/50" />))}
              </div>
              <div className="absolute top-0 bottom-0 w-px border-l-2 border-dashed border-primary z-20 pointer-events-none" style={todayMarkerStyle} />
              <div className="py-3">
                {filteredOrders.map(order => {
                  const orderBar = getBarStyles(order.startDate, order.endDate);
                  return (
                    <div key={order.id}>
                      <div className="h-11 flex items-center relative">{orderBar && (<div className="absolute flex items-center z-10" style={orderBar}><div className="h-7 w-full rounded-xl bg-slate-900 shadow-lg flex items-center px-3 cursor-pointer" onClick={() => onNavigateToOperations?.(order.id)}><span className="text-[9px] font-bold text-white uppercase truncate">WO #{order.id} - {order.customer}</span></div></div>)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>

      <Dialog open={isLayoutSelectOpen} onOpenChange={setIsLayoutSelectOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2.5rem] p-10">
          <DialogHeader className="mb-8">
            <div className="p-4 bg-primary/10 rounded-2xl w-fit mb-4"><Palette className="h-8 w-8 text-primary" /></div>
            <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase">Select PDF Layout</DialogTitle>
            <DialogDescription className="text-xs text-slate-400 font-bold uppercase tracking-widest">Identify the blueprint node for document generation.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              {publishedLayouts.length > 0 ? publishedLayouts.map(layout => (
                <button 
                  key={layout.id}
                  onClick={() => setPreviewLayoutId(layout.id)}
                  className={cn(
                    "flex items-center justify-between p-6 rounded-2xl border-2 transition-all group",
                    previewLayoutId === layout.id ? "border-primary bg-primary/5" : "border-slate-100 hover:border-slate-200"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn("p-2 rounded-xl", previewLayoutId === layout.id ? "bg-primary text-white" : "bg-slate-50 text-slate-400")}>
                      <LayoutGrid className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                       <span className="text-sm font-black uppercase text-slate-900">{layout.name}</span>
                       <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{layout.orientation} • {layout.dateScale} Scale</p>
                    </div>
                  </div>
                  {previewLayoutId === layout.id && <Check className="h-5 w-5 text-primary" />}
                </button>
              )) : (
                <div className="py-10 text-center opacity-30 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <p className="text-[10px] font-bold uppercase tracking-widest">No Published Layouts Found</p>
                </div>
              )}
            </div>

            <div className="flex gap-4 pt-6">
              <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-bold uppercase text-[10px]" onClick={() => setIsLayoutSelectOpen(false)}>Abort</Button>
              <Button 
                disabled={!previewLayoutId}
                className="flex-[2] h-14 bg-[#001F3D] hover:bg-black text-white rounded-2xl font-bold uppercase text-[10px] shadow-xl flex gap-3"
                onClick={() => handleConvertPDF()}
              >
                <FileDown className="h-4 w-4" /> EXECUTE CONVERSION
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {selectedOrderId !== 'all' && previewLayoutId && (
        <DynamicWorkOrderPrintTemplate 
          order={orders.find(o => o.id === selectedOrderId)!} 
          uiSettings={uiSettings!} 
          layout={publishedLayouts.find(l => l.id === previewLayoutId)!}
        />
      )}
    </div>
  );
}
