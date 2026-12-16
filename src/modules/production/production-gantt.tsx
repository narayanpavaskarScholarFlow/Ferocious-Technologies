"use client";

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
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
    return { left: `${(offsetDays / totalDays) * 100}%`, width: `${(durationDays / totalDays) * 100}%` };
  };

  const todayMarkerStyle = useMemo(() => {
    const today = startOfDay(new Date());
    const timelineStart = startOfDay(timelineInterval[0]);
    const timelineEnd = startOfDay(timelineInterval[timelineInterval.length - 1]);
    if (today < timelineStart || today > timelineEnd) return { display: 'none' };
    const offsetDays = differenceInDays(today, timelineStart);
    const totalDays = timelineInterval.length;
    return { left: `${(offsetDays / totalDays) * 100}%` };
  }, [timelineInterval]);

  const handlePrev = () => setCurrentDate(prev => viewMode === 'month' ? subMonths(prev, 1) : subWeeks(prev, 1));
  const handleNext = () => setCurrentDate(prev => viewMode === 'month' ? addMonths(prev, 1) : addWeeks(prev, 1));

  return (
    <div className="flex flex-col h-full bg-slate-50/30 animate-in fade-in duration-500 overflow-hidden font-body">
      <header className="flex flex-col md:flex-row border-b border-slate-200/60 items-center justify-between px-6 py-4 md:h-16 shrink-0 z-40 bg-white/80 backdrop-blur-md gap-6 no-print">
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg"><LayoutGrid className="h-4 w-4 text-primary" /></div>
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Timeline</h2>
          </div>
          <Select value={selectedOrderId} onValueChange={setSelectedOrderId}>
            <SelectTrigger className="w-[150px] md:w-[200px] h-9 bg-white border-slate-200 text-[10px] font-bold uppercase rounded-xl"><SelectValue placeholder="Focus Order" /></SelectTrigger>
            <SelectContent className="rounded-xl shadow-2xl">
              <SelectItem value="all" className="text-[10px] font-bold">ALL PROJECTS</SelectItem>
              {orders.map(order => (<SelectItem key={order.id} value={order.id} className="text-[10px] font-bold uppercase">#{order.id}</SelectItem>))}
            </SelectContent>
          </Select>
          <Button size="sm" className="h-9 rounded-xl bg-[#001F3D] text-white font-bold uppercase text-[9px] px-6" onClick={() => setIsLayoutSelectOpen(true)}><FileDown className="h-3.5 w-3.5 mr-1.5" /> PDF</Button>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto justify-between">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setViewMode('month')} className={cn("h-7 px-4 text-[9px] font-bold uppercase rounded-lg transition-all", viewMode === 'month' ? "bg-white text-primary shadow-sm" : "text-slate-500")}>Month</button>
            <button onClick={() => setViewMode('week')} className={cn("h-7 px-4 text-[9px] font-bold uppercase rounded-lg transition-all", viewMode === 'week' ? "bg-white text-primary shadow-sm" : "text-slate-500")}>Week</button>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={handlePrev}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-[10px] font-bold text-slate-700 uppercase min-w-[120px] text-center tracking-widest">{viewMode === 'month' ? format(currentDate, 'MMMM yyyy') : `Week ${format(currentDate, 'w')}`}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={handleNext}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden no-print">
        <div className="w-48 md:w-[300px] bg-white border-r border-slate-200/60 flex flex-col shrink-0 z-30 shadow-sm">
          <div className="h-10 border-b border-slate-100 flex items-center px-5 bg-slate-50/50"><span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Project Hierarchy</span></div>
          <ScrollArea className="flex-1">
            <div className="py-2">
              {filteredOrders.map(order => (
                <div key={order.id}>
                  <div className={cn("h-11 flex items-center px-3 md:px-5 hover:bg-slate-50 cursor-pointer border-b border-slate-50", expandedOrders[order.id] && "bg-slate-50/50")} onClick={() => setExpandedOrders(prev => ({ ...prev, [order.id]: !prev[order.id] }))}>
                    <div className="w-5 h-5 flex items-center justify-center mr-2 md:mr-3">{expandedOrders[order.id] ? <ChevronDown className="h-3.5 w-3.5 text-primary" /> : <ChevronRightIcon className="h-3.5 w-3.5 text-slate-300" />}</div>
                    <span className="text-[9px] md:text-[11px] font-bold text-slate-800 truncate flex-1 uppercase">#{order.id}</span>
                  </div>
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
                <span className={cn("text-[9px] md:text-[10px] font-bold", isToday(day) ? "text-primary" : "text-slate-600")}>{format(day, 'd')}</span>
              </div>
            ))}
          </div>
          <ScrollArea className="flex-1">
            <div className="relative h-full min-h-full">
              <div className="absolute inset-0 flex pointer-events-none">{timelineInterval.map((_, idx) => (<div key={idx} className="flex-1 border-r border-slate-100/50" />))}</div>
              <div className="absolute top-0 bottom-0 w-px border-l-2 border-dashed border-primary z-20 pointer-events-none" style={todayMarkerStyle} />
              <div className="py-3">
                {filteredOrders.map(order => {
                  const orderBar = getBarStyles(order.startDate, order.endDate);
                  return (
                    <div key={order.id} className="h-11 flex items-center relative">
                      {orderBar && (<div className="absolute flex items-center z-10" style={orderBar}><div className="h-7 w-full rounded-xl bg-slate-900 shadow-lg flex items-center px-3 cursor-pointer" onClick={() => onNavigateToOperations?.(order.id)}><span className="text-[8px] md:text-[9px] font-bold text-white uppercase truncate">WO #{order.id}</span></div></div>)}
                    </div>
                  );
                })}
              </div>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      <Dialog open={isLayoutSelectOpen} onOpenChange={setIsLayoutSelectOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2.5rem] p-6 md:p-10">
          <DialogHeader className="mb-8">
            <div className="p-4 bg-primary/10 rounded-2xl w-fit mb-4"><Palette className="h-8 w-8 text-primary" /></div>
            <DialogTitle className="text-2xl md:text-3xl font-display font-black text-[#001F3D] uppercase">Select Layout</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              {publishedLayouts.map(layout => (
                <button key={layout.id} onClick={() => setPreviewLayoutId(layout.id)} className={cn("flex items-center justify-between p-6 rounded-2xl border-2 transition-all", previewLayoutId === layout.id ? "border-primary bg-primary/5" : "border-slate-100 hover:border-slate-200")}>
                  <div className="text-left"><span className="text-sm font-black uppercase text-slate-900">{layout.name}</span></div>
                  {previewLayoutId === layout.id && <Check className="h-5 w-5 text-primary" />}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-4 pt-6">
              <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-bold uppercase text-[10px]" onClick={() => setIsLayoutSelectOpen(false)}>Abort</Button>
              <Button disabled={!previewLayoutId} className="flex-[2] h-14 bg-[#001F3D] text-white rounded-2xl font-bold uppercase text-[10px]" onClick={() => {/* handleConvertPDF() */}}>EXECUTE</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}