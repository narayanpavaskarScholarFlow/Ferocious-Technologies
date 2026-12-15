
"use client";

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ChevronLeft, 
  ChevronRight, 
  LayoutGrid,
  CheckCircle2,
  ChevronDown,
  ChevronRight as ChevronRightIcon,
  Calendar as CalendarIcon,
  X,
  CircleDot,
  Filter,
  FileDown,
  Printer
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Order, UISettings } from '@/lib/types';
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
  isValid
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

  const filteredOrders = useMemo(() => {
    const base = selectedOrderId === 'all' ? orders : orders.filter(o => o.id === selectedOrderId);
    return base;
  }, [orders, selectedOrderId]);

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

  const formatDateString = (isoStr?: string) => {
    if (!isoStr) return '---';
    const date = parseDate(isoStr);
    return isValid(date) ? format(date, 'dd/MM/yyyy') : isoStr;
  };

  const calculateDays = (start?: string, end?: string) => {
    const s = parseDate(start);
    const e = parseDate(end);
    if (!s || !e) return 0;
    return differenceInDays(e, s) + 1;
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

  const handleConvertPDF = async () => {
    if (selectedOrderId === 'all') {
      toast({
        variant: "destructive",
        title: "Protocol Interrupted",
        description: "Please select a Work Order before converting the timeline to PDF."
      });
      return;
    }

    const printNode = document.getElementById('timeline-print-node');
    if (!printNode) return;

    printNode.classList.remove('hidden');

    try {
      const pages = printNode.querySelectorAll('.timeline-pdf-page');
      const pdf = new jsPDF('l', 'mm', 'a4');

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as HTMLElement;
        const canvas = await html2canvas(page, {
          scale: 3, // Higher scale for professional output
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/png');
        if (i > 0) pdf.addPage('l', 'mm', 'a4');
        
        pdf.addImage(imgData, 'PNG', 0, 0, 297, 210);
      }

      pdf.save(`Production_Timeline_${selectedOrderId}.pdf`);
    } catch (error) {
      console.error('PDF Generation Error:', error);
      toast({
        variant: "destructive",
        title: "Conversion Failure",
        description: "Failed to generate Production Timeline document."
      });
    } finally {
      printNode.classList.add('hidden');
    }
  };

  const WorkOrderPrintTemplate = ({ order, uiSettings }: { order: Order; uiSettings: UISettings }) => {
    const getBarStylesForChunk = (opStartStr: string, opEndStr: string, chunk: Date[]) => {
      const opStart = parseDate(opStartStr);
      const opEnd = parseDate(opEndStr);
      if (!opStart || !opEnd) return null;

      const chunkStart = startOfDay(chunk[0]);
      const chunkEnd = startOfDay(chunk[chunk.length - 1]);

      if (opEnd < chunkStart || opStart > chunkEnd) return null;

      const visibleStart = opStart < chunkStart ? chunkStart : opStart;
      const visibleEnd = opEnd > chunkEnd ? chunkEnd : opEnd;

      const offsetDays = differenceInDays(visibleStart, chunkStart);
      const durationDays = differenceInDays(visibleEnd, visibleStart) + 1;

      return {
        left: `${(offsetDays / chunk.length) * 100}%`,
        width: `${(durationDays / chunk.length) * 100}%`,
      };
    };

    if (!uiSettings) return null;

    const startD = parseDate(order.startDate);
    const endD = parseDate(order.endDate);
    if (!startD || !endD) return null;

    const fullInterval = eachDayOfInterval({ start: startD, end: endD });
    const DAYS_PER_PAGE = 25; 
    const chunks: Date[][] = [];
    for (let i = 0; i < fullInterval.length; i += DAYS_PER_PAGE) {
      chunks.push(fullInterval.slice(i, i + DAYS_PER_PAGE));
    }

    return (
      <div id="timeline-print-node" className="hidden">
        {chunks.map((chunk, chunkIdx) => {
          // Calculate month groupings for the header to prevent overlaps
          const monthGroups: { month: string; year: string; span: number }[] = [];
          chunk.forEach(date => {
            const m = format(date, 'MMMM');
            const y = format(date, 'yyyy');
            const last = monthGroups[monthGroups.length - 1];
            if (last && last.month === m && last.year === y) {
              last.span += 1;
            } else {
              monthGroups.push({ month: m, year: y, span: 1 });
            }
          });

          return (
            <div 
              key={chunkIdx} 
              className="timeline-pdf-page bg-white text-black p-10 space-y-6 font-sans relative" 
              style={{ width: '297mm', height: '210mm', boxSizing: 'border-box', pageBreakAfter: 'always' }}
            >
              {/* Professional Document Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div className="w-1/2 flex gap-6">
                  {uiSettings.brandLogo && <img src={uiSettings.brandLogo} alt="Logo" className="w-20 h-20 object-contain" />}
                  <div className="space-y-0.5">
                    <h1 className="text-base font-black uppercase tracking-tight leading-none">{uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{uiSettings.erpTagline}</p>
                    <p className="text-[9px] text-slate-400 uppercase max-w-[240px] mt-2 leading-relaxed">{uiSettings.erpAddress}</p>
                  </div>
                </div>
                <div className="w-1/2 text-right space-y-1.5">
                  <h2 className="text-lg font-black uppercase text-[#001F3D]">Production Timeline</h2>
                  <div className="text-[10px] font-bold uppercase space-y-0.5">
                    <p><span className="text-slate-400">WO Identifier:</span> {order.id}</p>
                    <p><span className="text-slate-400">Account:</span> {order.customer}</p>
                    <p><span className="text-slate-400">Work Type:</span> {order.typeOfWork || 'GENERAL'}</p>
                  </div>
                </div>
              </div>

              {/* Execution Summary Strip */}
              <div className="flex gap-10 text-[9px] font-black uppercase text-slate-600 bg-slate-50 p-3 border border-slate-100">
                 <div className="flex gap-2"><span className="text-slate-400">Execution Period:</span> {order.startDate} — {order.endDate}</div>
                 <div className="flex gap-2"><span className="text-slate-400">Aggregate Yield:</span> {order.progress || 0}%</div>
                 <div className="flex gap-2"><span className="text-slate-400">Status Protocol:</span> {order.status}</div>
                 <div className="flex gap-2 ml-auto"><span className="text-slate-400">Timeline Node:</span> Page {chunkIdx + 1} of {chunks.length}</div>
              </div>

              {/* Gantt Chart Table Matrix */}
              <div className="border border-slate-300">
                {/* Fixed Three-Level Header Matrix */}
                <div className="flex bg-[#1E293B] text-white border-b border-slate-300">
                  <div className="w-[5%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">SR.</div>
                  <div className="w-[22%] p-2 border-r border-white/10 text-[8px] font-black uppercase flex items-center">TASK / OPERATION</div>
                  <div className="w-[8%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">DURATION</div>
                  <div className="w-[10%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">START DATE</div>
                  <div className="w-[10%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">END DATE</div>
                  
                  {/* Calendar Master Header */}
                  <div className="w-[45%] flex flex-col">
                    {/* Row 1: Month Groupings */}
                    <div className="flex border-b border-white/10 h-6">
                       {monthGroups.map((mg, midx) => (
                         <div key={midx} style={{ flex: mg.span }} className="border-r border-white/10 flex items-center justify-center text-[7px] font-black uppercase tracking-widest bg-white/5">
                           {mg.month} {mg.year}
                         </div>
                       ))}
                    </div>
                    {/* Row 2: Day Numbers */}
                    <div className="flex border-b border-white/10 h-6">
                       {chunk.map((date, idx) => (
                         <div key={idx} className="flex-1 border-r border-white/10 flex items-center justify-center text-[8px] font-black">
                            {format(date, 'd')}
                         </div>
                       ))}
                    </div>
                    {/* Row 3: Weekdays */}
                    <div className="flex h-5">
                       {chunk.map((date, idx) => (
                         <div key={idx} className="flex-1 border-r border-white/10 flex items-center justify-center text-[6px] font-bold opacity-60">
                            {format(date, 'EE').toUpperCase().charAt(0)}
                         </div>
                       ))}
                    </div>
                  </div>
                </div>

                {/* Sequential Operation Body */}
                <div className="divide-y divide-slate-200">
                  {order.routing?.map((op, opIdx) => {
                    const barStyle = getBarStylesForChunk(op.startDate, op.endDate, chunk);
                    const duration = calculateDays(op.startDate, op.endDate);
                    if (op.status === 'NA') return null;
                    
                    return (
                      <div key={op.id} className="flex min-h-[38px] hover:bg-slate-50 transition-colors">
                        <div className="w-[5%] p-2 border-r border-slate-200 text-[9px] font-black text-slate-300 text-center flex items-center justify-center">{opIdx + 1}</div>
                        <div className="w-[22%] p-2 border-r border-slate-200 text-[9px] font-bold uppercase text-[#001F3D] flex items-center leading-tight">{op.name}</div>
                        <div className="w-[8%] p-2 border-r border-slate-200 text-[8px] font-bold text-slate-400 text-center flex items-center justify-center">{duration} D</div>
                        <div className="w-[10%] p-2 border-r border-slate-200 text-[8px] font-code font-bold text-slate-400 text-center flex items-center justify-center">{formatDateString(op.startDate)}</div>
                        <div className="w-[10%] p-2 border-r border-slate-200 text-[8px] font-code font-bold text-primary text-center flex items-center justify-center">{formatDateString(op.endDate)}</div>
                        
                        {/* Timeline Visualization Cell */}
                        <div className="w-[45%] relative bg-white">
                          {/* Daily Grid Lines */}
                          <div className="absolute inset-0 flex pointer-events-none">
                            {chunk.map((_, i) => (
                              <div key={i} className="flex-1 border-r border-slate-100" />
                            ))}
                          </div>
                          {/* Centered Gantt Bar */}
                          {barStyle && (
                            <div className="absolute inset-y-0 flex items-center" style={barStyle}>
                               <div className={cn(
                                 "h-[50%] w-full shadow-sm border border-black/5 flex items-center px-1",
                                 getStatusColor(op.status)
                               )}>
                                  <span className="text-[5px] font-black text-white uppercase truncate">{op.progress || 0}%</span>
                               </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Authorized Footer (Only on Final Page per chunk logic) */}
              {chunkIdx === chunks.length - 1 && (
                <div className="absolute bottom-10 right-10 flex justify-end">
                   <div className="w-64 text-center space-y-4">
                      {uiSettings.signatorySignature && <img src={uiSettings.signatorySignature} className="h-10 mx-auto object-contain" alt="" />}
                      <div className="border-t border-slate-900 pt-1">
                         <p className="text-[9px] font-black uppercase text-[#001F3D] leading-none tracking-widest">Authorized Production Lead</p>
                         <p className="text-[7px] font-bold text-slate-400 uppercase mt-1">{uiSettings.signatoryName}</p>
                      </div>
                   </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/30 animate-in fade-in duration-500 overflow-hidden font-body">
      {/* Precision Command Header */}
      <header className="h-16 border-b border-slate-200/60 flex items-center justify-between px-6 shrink-0 z-40 bg-white/80 backdrop-blur-md no-print">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <LayoutGrid className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Production Timeline</h2>
          </div>

          <div className="h-6 w-px bg-slate-200 mx-2" />

          <Select value={selectedOrderId} onValueChange={setSelectedOrderId}>
            <SelectTrigger className="w-[200px] h-9 bg-white border-slate-200 text-[10px] font-bold uppercase rounded-xl focus:ring-primary/20">
              <SelectValue placeholder="Focus Order" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
              <SelectItem value="all" className="text-[10px] font-bold">ALL PROJECTS</SelectItem>
              {orders.map(order => (
                <SelectItem key={order.id} value={order.id} className="text-[10px] font-bold uppercase">
                  #{order.id} - {order.customer}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                className={cn(
                  "h-9 rounded-xl border-slate-200 text-[10px] font-bold uppercase gap-2 px-4 transition-all",
                  highlightRange ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/10" : "bg-white hover:bg-slate-50"
                )}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                {highlightRange?.from ? (
                  highlightRange.to ? (
                    <>{format(highlightRange.from, "MMM d")} - {format(highlightRange.to, "MMM d")}</>
                  ) : format(highlightRange.from, "MMM d")
                ) : "Focus Period"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 rounded-[1.5rem] shadow-2xl border-none animate-in zoom-in-95 duration-300 bg-white" align="start">
              <Calendar
                initialFocus
                mode="range"
                selected={highlightRange}
                onSelect={setHighlightRange}
                numberOfMonths={1}
                className="bg-white"
              />
              {highlightRange && (
                <div className="p-3 border-t border-slate-50 flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => setHighlightRange(undefined)} className="text-[10px] font-bold uppercase text-slate-400 hover:text-red-500">
                    Clear Range
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>

          <Button 
            className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase text-[9px] tracking-widest gap-2 px-6 shadow-sm"
            onClick={handleConvertPDF}
          >
            <FileDown className="h-3.5 w-3.5" />
            CONVERT PDF
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => setViewMode('month')}
              className={cn(
                "h-7 px-4 text-[9px] font-bold uppercase transition-all rounded-lg",
                viewMode === 'month' ? "bg-white text-primary shadow-sm" : "text-slate-500"
              )}
            >
              Month
            </button>
            <button 
              onClick={() => setViewMode('week')}
              className={cn(
                "h-7 px-4 text-[9px] font-bold uppercase transition-all rounded-lg",
                viewMode === 'week' ? "bg-white text-primary shadow-sm" : "text-slate-500"
              )}
            >
              Week
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={handlePrev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-[10px] font-bold text-slate-700 uppercase min-w-[120px] text-center tracking-widest">
              {viewMode === 'month' ? format(currentDate, 'MMMM yyyy') : `Week ${format(currentDate, 'w')}`}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={handleNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Timeline Viewport */}
      <div className="flex-1 flex overflow-hidden no-print">
        {/* Hierarchical Sidebar */}
        <div className="w-[300px] bg-white border-r border-slate-200/60 flex flex-col shrink-0 z-30 shadow-sm">
          <div className="h-10 border-b border-slate-100 flex items-center px-5 bg-slate-50/50">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Project Hierarchy</span>
          </div>
          <ScrollArea className="flex-1">
            <div className="py-2">
              {filteredOrders.map(order => (
                <div key={order.id}>
                  <div 
                    className={cn(
                      "h-11 flex items-center px-5 hover:bg-slate-50 cursor-pointer transition-colors border-b border-slate-50 group",
                      expandedOrders[order.id] && "bg-slate-50/50"
                    )}
                    onClick={() => toggleOrder(order.id)}
                  >
                    <div className="w-5 h-5 flex items-center justify-center mr-3">
                      {expandedOrders[order.id] ? <ChevronDown className="h-3.5 w-3.5 text-primary" /> : <ChevronRightIcon className="h-3.5 w-3.5 text-slate-300 group-hover:text-primary transition-colors" />}
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 truncate flex-1 uppercase">#{order.id} {order.customer}</span>
                    <Badge variant="outline" className="text-[8px] font-bold border-slate-200 text-slate-400">{order.progress || 0}%</Badge>
                  </div>

                  {expandedOrders[order.id] && order.routing?.map((op) => (
                    <div key={op.id}>
                      <div 
                        className={cn(
                          "h-10 flex items-center pl-12 pr-5 hover:bg-slate-50/80 cursor-pointer border-l-4 border-transparent border-b border-slate-50 transition-colors",
                          expandedOps[op.id] ? "border-primary bg-primary/5" : "hover:border-slate-200"
                        )}
                        onClick={() => toggleOp(op.id)}
                      >
                        <div className="w-4 h-4 flex items-center justify-center mr-2">
                          {op.subTasks?.length > 0 && (
                            expandedOps[op.id] ? <ChevronDown className="h-3 w-3 text-primary" /> : <ChevronRightIcon className="h-3 w-3 text-slate-300" />
                          )}
                        </div>
                        <span className="text-[10px] font-semibold text-slate-600 truncate flex-1 uppercase">{op.name}</span>
                      </div>

                      {expandedOps[op.id] && op.subTasks?.map((sub) => (
                        <div key={sub.id} className="h-9 flex items-center pl-20 pr-5 hover:bg-slate-50/50 border-b border-slate-50 transition-colors">
                          <CircleDot className="h-2 w-2 text-slate-200 mr-3" />
                          <span className="text-[9px] font-medium text-slate-400 truncate flex-1 uppercase">{sub.name}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Responsive Grid Canvas */}
        <div className="flex-1 flex flex-col relative bg-white overflow-hidden">
          {/* Calendar Header Matrix */}
          <div className="h-10 border-b border-slate-200/60 flex bg-slate-50/80 sticky top-0 z-30">
            {timelineInterval.map((day, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "flex-1 border-r border-slate-200/40 flex flex-col items-center justify-center min-w-0",
                  isToday(day) && "bg-primary/5 border-primary/20"
                )}
              >
                <span className="text-[7px] font-bold uppercase text-slate-400">{format(day, 'EE')}</span>
                <span className={cn(
                  "text-[10px] font-bold",
                  isToday(day) ? "text-primary" : "text-slate-600"
                )}>{format(day, 'd')}</span>
              </div>
            ))}
          </div>

          <ScrollArea className="flex-1">
            <div className="relative h-full min-h-full">
              {/* Grid Background Layer */}
              <div className="absolute inset-0 flex pointer-events-none">
                {timelineInterval.map((_, idx) => (
                  <div key={idx} className="flex-1 border-r border-slate-100/50" />
                ))}
              </div>

              {/* Range Focus Layer */}
              {highlightStyles && (
                <div className="absolute top-0 bottom-0 bg-primary/5 border-x border-primary/10 z-0 pointer-events-none animate-in fade-in duration-500" style={highlightStyles} />
              )}

              {/* Real-time Today Marker */}
              <div className="absolute top-0 bottom-0 w-px border-l-2 border-dashed border-primary z-20 pointer-events-none" style={todayMarkerStyle}>
                <div className="absolute top-0 -left-1.5 w-3 h-3 bg-primary rounded-full shadow-[0_0_12px_rgba(99,102,241,0.6)]" />
              </div>

              {/* Operational Bar Layer */}
              <div className="py-3">
                {filteredOrders.map(order => {
                  const orderBar = getBarStyles(order.startDate, order.endDate);
                  
                  return (
                    <div key={order.id}>
                      {/* Master Project Thread */}
                      <div className="h-11 flex items-center relative">
                        {orderBar && (
                          <div className="absolute flex items-center z-10" style={orderBar}>
                            <div className="h-7 w-full rounded-xl bg-slate-900 shadow-lg flex items-center px-3 cursor-pointer hover:scale-[1.01] transition-transform" onClick={() => onNavigateToOperations?.(order.id)}>
                              <span className="text-[9px] font-bold text-white uppercase truncate">WO #{order.id} - {order.customer}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Operational Nodes */}
                      {expandedOrders[order.id] && order.routing?.map((op) => {
                        const opBar = getBarStyles(op.startDate, op.endDate);
                        if (op.status === 'NA') return null;
                        
                        return (
                          <div key={op.id}>
                            <div className="h-10 flex items-center relative">
                              {opBar && (
                                <div className="absolute flex items-center z-10" style={opBar}>
                                  <div className={cn(
                                    "h-6 w-full rounded-lg shadow-sm flex items-center justify-center px-2 group/bar relative transition-all",
                                    getStatusColor(op.status)
                                  )}>
                                    <span className="text-[8px] font-bold text-white uppercase truncate">
                                      {op.name}
                                    </span>
                                    {/* Hover Tooltip */}
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-2 py-1 rounded text-[8px] opacity-0 group-hover/bar:opacity-100 pointer-events-none whitespace-nowrap z-50">
                                      {op.startDate} to {op.endDate}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Resource Tasks */}
                            {expandedOps[op.id] && op.subTasks?.map((sub) => {
                              const subBar = getBarStyles(sub.startDate, sub.endDate);
                              return (
                                <div key={sub.id} className="h-9 flex items-center relative">
                                  {subBar && (
                                    <div className="absolute flex items-center z-10" style={subBar}>
                                      <div className={cn(
                                        "h-4 w-full rounded-md border-2 shadow-inner transition-colors",
                                        sub.status === 'Completed' ? "bg-emerald-400 border-emerald-500" : "bg-slate-100 border-slate-200"
                                      )} />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* PROFESSIONAL GANTT PRINT TEMPLATE ENGINE */}
      {selectedOrderId !== 'all' && (
        <WorkOrderPrintTemplate 
          order={orders.find(o => o.id === selectedOrderId)!} 
          uiSettings={uiSettings!} 
        />
      )}
    </div>
  );
}

const WorkOrderPrintTemplate = ({ order, uiSettings }: { order: Order; uiSettings: UISettings }) => {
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

  const formatDateString = (isoStr?: string) => {
    if (!isoStr) return '---';
    const date = parseDate(isoStr);
    return isValid(date) ? format(date, 'dd/MM/yyyy') : isoStr;
  };

  const calculateDays = (start?: string, end?: string) => {
    const s = parseDate(start);
    const e = parseDate(end);
    if (!s || !e) return 0;
    return differenceInDays(e, s) + 1;
  };

  const getStatusColor = (status?: string) => {
    if (status === 'Completed') return 'bg-emerald-500';
    if (status === 'Hold' || status === 'Delayed') return 'bg-rose-500';
    if (status?.startsWith('Vendor')) return 'bg-purple-500';
    return 'bg-blue-600';
  };

  const getBarStylesForChunk = (opStartStr: string, opEndStr: string, chunk: Date[]) => {
    const opStart = parseDate(opStartStr);
    const opEnd = parseDate(opEndStr);
    if (!opStart || !opEnd) return null;

    const chunkStart = startOfDay(chunk[0]);
    const chunkEnd = startOfDay(chunk[chunk.length - 1]);

    if (opEnd < chunkStart || opStart > chunkEnd) return null;

    const visibleStart = opStart < chunkStart ? chunkStart : opStart;
    const visibleEnd = opEnd > chunkEnd ? chunkEnd : opEnd;

    const offsetDays = differenceInDays(visibleStart, chunkStart);
    const durationDays = differenceInDays(visibleEnd, visibleStart) + 1;

    return {
      left: `${(offsetDays / chunk.length) * 100}%`,
      width: `${(durationDays / chunk.length) * 100}%`,
    };
  };

  if (!uiSettings) return null;

  const startD = parseDate(order.startDate);
  const endD = parseDate(order.endDate);
  if (!startD || !endD) return null;

  const fullInterval = eachDayOfInterval({ start: startD, end: endD });
  const DAYS_PER_PAGE = 25; 
  const chunks: Date[][] = [];
  for (let i = 0; i < fullInterval.length; i += DAYS_PER_PAGE) {
    chunks.push(fullInterval.slice(i, i + DAYS_PER_PAGE));
  }

  return (
    <div id="timeline-print-node" className="hidden">
      {chunks.map((chunk, chunkIdx) => {
        // Advanced Month Grouping logic to prevent header overlaps
        const monthGroups: { label: string; span: number }[] = [];
        chunk.forEach(date => {
          const label = format(date, 'MMMM yyyy').toUpperCase();
          const last = monthGroups[monthGroups.length - 1];
          if (last && last.label === label) {
            last.span += 1;
          } else {
            monthGroups.push({ label, span: 1 });
          }
        });

        return (
          <div 
            key={chunkIdx} 
            className="timeline-pdf-page bg-white text-black p-10 space-y-6 font-sans relative" 
            style={{ width: '297mm', height: '210mm', boxSizing: 'border-box', pageBreakAfter: 'always' }}
          >
            {/* Professional Two-Column Header Hub */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
              <div className="flex gap-6 w-1/2">
                {uiSettings.brandLogo && <img src={uiSettings.brandLogo} alt="Logo" className="w-20 h-20 object-contain" />}
                <div className="space-y-0.5">
                  <h1 className="text-base font-black uppercase tracking-tight leading-none">{uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{uiSettings.erpTagline}</p>
                  <p className="text-[9px] text-slate-400 uppercase max-w-[240px] mt-2 leading-relaxed">{uiSettings.erpAddress}</p>
                </div>
              </div>
              <div className="w-1/2 text-right space-y-1.5">
                <h2 className="text-lg font-black uppercase text-[#001F3D]">Production Timeline</h2>
                <div className="text-[10px] font-bold uppercase space-y-0.5">
                  <p><span className="text-slate-400">WO Identifier:</span> {order.id}</p>
                  <p><span className="text-slate-400">Account:</span> {order.customer}</p>
                  <p><span className="text-slate-400">Work Type:</span> {order.typeOfWork || 'GENERAL'}</p>
                </div>
              </div>
            </div>

            {/* Compact Execution Summary Strip */}
            <div className="flex gap-10 text-[9px] font-black uppercase text-slate-600 bg-slate-50 p-3 border border-slate-100">
               <div className="flex gap-2"><span className="text-slate-400">Execution Period:</span> {order.startDate} — {order.endDate}</div>
               <div className="flex gap-2"><span className="text-slate-400">Aggregate Yield:</span> {order.progress || 0}%</div>
               <div className="flex gap-2"><span className="text-slate-400">Status Protocol:</span> {order.status}</div>
               <div className="flex gap-2 ml-auto"><span className="text-slate-400">Timeline Node:</span> Page {chunkIdx + 1} of {chunks.length}</div>
            </div>

            {/* Industrial Gantt Matrix Table */}
            <div className="border border-slate-300">
              {/* Three-Level Calendar Header Matrix */}
              <div className="flex bg-[#1E293B] text-white border-b border-slate-300">
                <div className="w-[5%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">SR.</div>
                <div className="w-[22%] p-2 border-r border-white/10 text-[8px] font-black uppercase flex items-center">TASK / OPERATION</div>
                <div className="w-[8%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">DURATION</div>
                <div className="w-[10%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">START DATE</div>
                <div className="w-[10%] p-2 border-r border-white/10 text-[7px] font-black uppercase text-center flex items-center justify-center">END DATE</div>
                
                {/* Visual Timeline Header */}
                <div className="w-[45%] flex flex-col">
                  {/* Row 1: Month/Year */}
                  <div className="flex border-b border-white/10 h-6">
                    {monthGroups.map((mg, midx) => (
                      <div key={midx} style={{ flex: mg.span }} className="flex items-center justify-center text-[7px] font-black uppercase tracking-widest border-r border-white/5 bg-white/5 truncate px-1">
                        {mg.label}
                      </div>
                    ))}
                  </div>
                  {/* Row 2: Day Numbers */}
                  <div className="flex border-b border-white/10 h-6">
                    {chunk.map((date, idx) => (
                      <div key={idx} className="flex-1 flex items-center justify-center text-[8px] font-black border-r border-white/5">
                        {format(date, 'd')}
                      </div>
                    ))}
                  </div>
                  {/* Row 3: Weekdays */}
                  <div className="flex h-5">
                    {chunk.map((date, idx) => (
                      <div key={idx} className="flex-1 flex items-center justify-center text-[6px] font-bold opacity-60 border-r border-white/5">
                        {format(date, 'EE').toUpperCase().charAt(0)}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sequential Matrix Body */}
              <div className="divide-y divide-slate-200 bg-white">
                {order.routing?.map((op, opIdx) => {
                  const barStyle = getBarStylesForChunk(op.startDate, op.endDate, chunk);
                  const duration = calculateDays(op.startDate, op.endDate);
                  if (op.status === 'NA') return null;
                  
                  return (
                    <div key={op.id} className="flex min-h-[38px] hover:bg-slate-50 transition-colors">
                      <div className="w-[5%] p-2 border-r border-slate-200 text-[9px] font-black text-slate-300 text-center flex items-center justify-center">{opIdx + 1}</div>
                      <div className="w-[22%] p-2 border-r border-slate-200 text-[9px] font-bold uppercase text-[#001F3D] flex items-center leading-tight truncate px-3">{op.name}</div>
                      <div className="w-[8%] p-2 border-r border-slate-200 text-[8px] font-bold text-slate-400 text-center flex items-center justify-center">{duration} D</div>
                      <div className="w-[10%] p-2 border-r border-slate-200 text-[8px] font-code font-bold text-slate-400 text-center flex items-center justify-center">{formatDateString(op.startDate)}</div>
                      <div className="w-[10%] p-2 border-r border-slate-200 text-[8px] font-code font-bold text-primary text-center flex items-center justify-center">{formatDateString(op.endDate)}</div>
                      
                      {/* Timeline Canvas Cell */}
                      <div className="w-[45%] relative bg-white">
                        {/* Daily Vertical Alignment Grid */}
                        <div className="absolute inset-0 flex pointer-events-none">
                          {chunk.map((_, i) => (
                            <div key={i} className="flex-1 border-r border-slate-100" />
                          ))}
                        </div>
                        {/* Aligned Gantt Bar */}
                        {barStyle && (
                          <div className="absolute inset-y-0 flex items-center" style={barStyle}>
                             <div className={cn(
                               "h-[50%] w-full shadow-sm border border-black/5 flex items-center px-1.5 relative group",
                               getStatusColor(op.status)
                             )}>
                                <span className="text-[5px] font-black text-white uppercase truncate">{op.progress || 0}%</span>
                             </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Validation & Authorization Footer */}
            {chunkIdx === chunks.length - 1 && (
              <div className="absolute bottom-10 right-10 flex justify-end">
                 <div className="w-64 text-center space-y-4">
                    {uiSettings.signatorySignature && <img src={uiSettings.signatorySignature} className="h-10 mx-auto object-contain opacity-80" alt="" />}
                    <div className="border-t border-slate-900 pt-1">
                       <p className="text-[9px] font-black uppercase text-[#001F3D] leading-none tracking-widest">Authorized Production Lead</p>
                       <p className="text-[7px] font-bold text-slate-400 uppercase mt-1">{uiSettings.signatoryName}</p>
                    </div>
                 </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
