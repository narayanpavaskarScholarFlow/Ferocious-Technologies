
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
    return 'bg-primary';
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
      const canvas = await html2canvas(printNode, {
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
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

  const selectedOrder = useMemo(() => 
    orders.find(o => o.id === selectedOrderId), 
    [orders, selectedOrderId]
  );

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

      {/* HIDDEN PRINT TEMPLATE FOR PDF */}
      <div id="timeline-print-node" className="hidden fixed left-0 top-0 bg-white text-black font-sans p-0 m-0" style={{ width: '297mm', minHeight: '210mm' }}>
         {selectedOrder && (
           <div className="p-12 space-y-10">
              {/* PDF Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-8">
                 <div className="flex gap-10">
                    {uiSettings?.brandLogo && <img src={uiSettings.brandLogo} alt="Logo" className="w-32 h-32 object-contain" />}
                    <div className="space-y-1">
                       <h1 className="text-2xl font-black uppercase leading-none">{uiSettings?.erpCompanyName || 'DATUM AXIS'}</h1>
                       <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{uiSettings?.erpTagline}</p>
                       <p className="text-xs text-slate-600 uppercase max-w-sm mt-3 leading-relaxed">{uiSettings?.erpAddress}</p>
                    </div>
                 </div>
                 <div className="text-right space-y-4">
                    <div className="space-y-1">
                       <h2 className="text-3xl font-black uppercase text-[#001F3D]">Production Timeline</h2>
                       <p className="text-sm font-bold text-slate-400 font-code uppercase">WO #{selectedOrder.id}</p>
                    </div>
                    <div className="space-y-1 text-[10px] font-bold uppercase text-slate-500">
                       <p>Target Account: <span className="text-slate-900">{selectedOrder.customer}</span></p>
                       <p>Work Type: <span className="text-slate-900">{selectedOrder.typeOfWork || 'GENERAL'}</span></p>
                       <p>Sync Date: <span className="text-slate-900">{new Date().toLocaleDateString('en-GB')}</span></p>
                    </div>
                 </div>
              </div>

              {/* Timeline Info Row */}
              <div className="grid grid-cols-2 gap-10">
                 <div className="p-6 bg-slate-50 border border-slate-100 rounded-none space-y-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Execution Period</span>
                    <p className="text-sm font-bold uppercase text-slate-900">{selectedOrder.startDate} — {selectedOrder.endDate}</p>
                 </div>
                 <div className="p-6 bg-slate-50 border border-slate-100 rounded-none space-y-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Current Yield</span>
                    <div className="flex items-center gap-4">
                       <span className="text-sm font-bold text-primary">{selectedOrder.progress || 0}% Complete</span>
                       <div className="flex-1 h-1.5 bg-slate-200 rounded-none overflow-hidden">
                          <div className="h-full bg-primary" style={{ width: `${selectedOrder.progress || 0}%` }} />
                       </div>
                    </div>
                 </div>
              </div>

              {/* Visual Gantt Matrix for PDF */}
              <div className="border-2 border-slate-900 overflow-hidden">
                 <div className="bg-slate-50 border-b-2 border-slate-200 flex">
                    <div className="w-[200px] p-3 border-r-2 border-slate-200 text-[9px] font-black uppercase text-slate-400">Operation Identity</div>
                    <div className="flex-1 flex">
                       {timelineInterval.map((day, idx) => (
                         <div key={idx} className="flex-1 border-r border-slate-200 text-center py-2 flex flex-col items-center">
                            <span className="text-[6px] font-bold uppercase text-slate-400">{format(day, 'EE')}</span>
                            <span className="text-[9px] font-black text-slate-700">{format(day, 'd')}</span>
                         </div>
                       ))}
                    </div>
                 </div>
                 
                 <div className="divide-y divide-slate-100">
                    {selectedOrder.routing?.map((op, idx) => {
                      const opBar = getBarStyles(op.startDate, op.endDate);
                      if (op.status === 'NA') return null;
                      
                      return (
                        <div key={op.id} className="flex h-12">
                           <div className="w-[200px] p-3 border-r-2 border-slate-200 flex flex-col justify-center">
                              <span className="text-[9px] font-black uppercase text-[#001F3D] truncate">{idx + 1}. {op.name}</span>
                              <span className="text-[7px] font-bold text-slate-400 uppercase">{op.status}</span>
                           </div>
                           <div className="flex-1 relative bg-white">
                              {/* Background Grid */}
                              <div className="absolute inset-0 flex pointer-events-none">
                                {timelineInterval.map((_, i) => (
                                  <div key={i} className="flex-1 border-r border-slate-50" />
                                ))}
                              </div>
                              {/* Gantt Bar */}
                              {opBar && (
                                <div className="absolute top-1/2 -translate-y-1/2 flex items-center" style={opBar}>
                                   <div className={cn("h-6 w-full shadow-sm rounded-none border border-black/5 flex items-center justify-center px-1", getStatusColor(op.status))}>
                                      <span className="text-[6px] font-black text-white uppercase truncate">{op.startDate}</span>
                                   </div>
                                </div>
                              )}
                           </div>
                        </div>
                      );
                    })}
                 </div>
              </div>

              <div className="pt-20 flex justify-end">
                 <div className="w-64 text-center space-y-6">
                    {uiSettings?.signatorySignature && <img src={uiSettings.signatorySignature} alt="Signature" className="h-16 mx-auto object-contain" />}
                    <div className="border-t-2 border-slate-900 pt-2">
                       <p className="text-[10px] font-black uppercase text-[#001F3D] leading-none">Authorized Signatory</p>
                    </div>
                 </div>
              </div>
           </div>
         )}
      </div>
    </div>
  );
}
