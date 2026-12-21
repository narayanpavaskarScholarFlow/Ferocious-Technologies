
"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Trash2, 
  Save, 
  ChevronRight, 
  CheckCircle2, 
  ZoomIn, 
  ZoomOut,
  X,
  RotateCcw,
  Layers,
  Layout,
  Settings2,
  Box,
  History,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Eye,
  Lock,
  Unlock,
  Move,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  AlertTriangle,
  Undo,
  Redo,
  TableProperties,
  Palette,
  ShieldCheck,
  Send,
  FileCheck,
  FileBadge
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PrintLayout, LayoutElement, UISettings, TemplateStatus } from '@/lib/types';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';

const DOCUMENT_TYPES = [
  { id: 'quotation', label: 'Quotation' },
  { id: 'invoice', label: 'Sales Invoice' },
  { id: 'proforma', label: 'Proforma Invoice' },
  { id: 'delivery_challan', label: 'Delivery Challan' },
  { id: 'purchase_order', label: 'Purchase Order' },
  { id: 'purchase_invoice', label: 'Purchase Invoice' },
  { id: 'order', label: 'Work Order' },
  { id: 'timeline', label: 'Production Timeline' },
];

const FONT_FAMILIES = [
  { name: 'Standard Sans', value: 'Inter' },
  { name: 'Space Grotesk', value: 'Space Grotesk' },
  { name: 'Source Code', value: 'Source Code Pro' },
  { name: 'Serif', value: 'serif' },
];

const SECTION_LIBRARY = [
  { id: 'logo', label: 'Company Logo' },
  { id: 'companyInfo', label: 'Company Information' },
  { id: 'title', label: 'Document Title' },
  { id: 'docNumber', label: 'Document Number' },
  { id: 'docDate', label: 'Document Date' },
  { id: 'validityDate', label: 'Validity Date' },
  { id: 'billTo', label: 'Bill To Details' },
  { id: 'shipTo', label: 'Ship To Details' },
  { id: 'productMatrix', label: 'Product Matrix' },
  { id: 'billingDetails', label: 'Financial Summary' },
  { id: 'signature', label: 'Authorized Signature' },
  { id: 'watermark', label: 'Company Watermark' },
  { id: 'footer', label: 'Footer' },
];

const DEFAULT_ELEMENTS: LayoutElement[] = [
  { id: 'logo', label: 'Company Logo', x: 10, y: 10, width: 40, height: 40, fontSize: 12, fontWeight: 'normal', textAlign: 'left', visible: true, locked: false },
  { id: 'companyInfo', label: 'Company Information', x: 55, y: 10, width: 80, height: 40, fontSize: 9, fontWeight: 'normal', textAlign: 'left', visible: true, locked: false },
  { id: 'title', label: 'Document Title', x: 150, y: 10, width: 50, height: 10, fontSize: 18, fontWeight: 'bold', textAlign: 'right', visible: true, locked: false },
];

export function DocumentTemplateManager({ 
  uiSettings, 
  onSaveLayout, 
  onDeleteLayout,
  onPublishLayout,
  onActivateLayout
}: { 
  uiSettings: UISettings, 
  onSaveLayout: (layout: PrintLayout) => void,
  onDeleteLayout: (id: string) => void,
  onPublishLayout: (layout: PrintLayout) => void,
  onActivateLayout?: (layout: PrintLayout) => void
}) {
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  
  const [selectedDocType, setSelectedDocType] = useState('quotation');
  const [zoom, setZoom] = useState(0.6);
  const [activeLayoutId, setActiveLayoutId] = useState<string | null>(null);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  
  // Undo/Redo Stack
  const [history, setHistory] = useState<PrintLayout[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const docLayouts = useMemo(() => {
    return uiSettings.allLayouts?.filter(l => l.documentType === selectedDocType) || [];
  }, [uiSettings.allLayouts, selectedDocType]);

  const [localLayout, setLocalLayout] = useState<PrintLayout>({
    id: 'temp',
    name: 'New Template',
    documentType: 'quotation',
    orientation: 'portrait',
    sections: DEFAULT_ELEMENTS,
    isPublished: false,
    isDraft: true,
    status: 'Draft',
    version: 1,
    margins: { top: 10, right: 10, bottom: 10, left: 10 }
  });

  const pushToHistory = useCallback((layout: PrintLayout) => {
    const newHistory = history.slice(0, historyIndex + 1);
    if (newHistory.length >= 50) newHistory.shift();
    newHistory.push(JSON.parse(JSON.stringify(layout)));
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setLocalLayout(JSON.parse(JSON.stringify(prev)));
      setHistoryIndex(historyIndex - 1);
      toast({ title: "Undo executed" });
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setLocalLayout(JSON.parse(JSON.stringify(next)));
      setHistoryIndex(historyIndex + 1);
      toast({ title: "Redo executed" });
    }
  };

  useEffect(() => {
    const active = docLayouts.find(l => l.status === 'Active') || docLayouts.find(l => l.isPublished) || docLayouts[0];
    if (active) {
      const layout = { ...active, margins: active.margins || { top: 10, right: 10, bottom: 10, left: 10 } };
      setLocalLayout(layout);
      setActiveLayoutId(active.id);
      setHistory([JSON.parse(JSON.stringify(layout))]);
      setHistoryIndex(0);
    } else {
      const newId = `layout-${selectedDocType}-${Date.now()}`;
      const layout: PrintLayout = {
        id: newId,
        name: `Original ${selectedDocType.toUpperCase()} Matrix`,
        documentType: selectedDocType,
        orientation: 'portrait',
        sections: DEFAULT_ELEMENTS,
        isPublished: false,
        isDraft: true,
        status: 'Draft',
        version: 1,
        margins: { top: 10, right: 10, bottom: 10, left: 10 }
      };
      setLocalLayout(layout);
      setActiveLayoutId(newId);
      setHistory([JSON.parse(JSON.stringify(layout))]);
      setHistoryIndex(0);
    }
  }, [selectedDocType, docLayouts]);

  const activeElement = useMemo(() => 
    localLayout.sections.find(s => s.id === activeElementId),
    [localLayout, activeElementId]
  );

  const handleUpdateLayout = (updates: Partial<PrintLayout>) => {
    const newLayout = { ...localLayout, ...updates };
    setLocalLayout(newLayout);
    pushToHistory(newLayout);
  };

  const handleUpdateElement = (id: string, updates: Partial<LayoutElement>) => {
    const section = localLayout.sections.find(s => s.id === id);
    if (section?.locked && (updates.x !== undefined || updates.y !== undefined || updates.width !== undefined || updates.height !== undefined)) {
      return;
    }
    const newLayout = {
      ...localLayout,
      sections: localLayout.sections.map(s => s.id === id ? { ...s, ...updates } : s)
    };
    setLocalLayout(newLayout);
  };

  const handleUpdateElementFinal = (id: string, updates: Partial<LayoutElement>) => {
    const newLayout = {
      ...localLayout,
      sections: localLayout.sections.map(s => s.id === id ? { ...s, ...updates } : s)
    };
    setLocalLayout(newLayout);
    pushToHistory(newLayout);
  };

  // Drag and Resize State
  const [isInteracting, setIsInteracting] = useState<{ type: 'drag' | 'resize'; id: string; startX: number; startY: number; startValX: number; startValY: number; startW: number; startH: number } | null>(null);

  const onMouseDown = (e: React.MouseEvent, id: string, type: 'drag' | 'resize') => {
    e.stopPropagation();
    const section = localLayout.sections.find(s => s.id === id);
    if (section?.locked) return;

    setActiveElementId(id);
    setIsInteracting({
      type,
      id,
      startX: e.clientX,
      startY: e.clientY,
      startValX: section?.x || 0,
      startValY: section?.y || 0,
      startW: section?.width || 0,
      startH: section?.height || 0
    });
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!isInteracting) return;
    const { type, id, startX, startY, startValX, startValY, startW, startH } = isInteracting;
    
    // Calculate movement in mm (approx 3.78px per mm, but we use zoom factor)
    const mmPerPx = 1 / (3.78 * zoom);
    const dx = (e.clientX - startX) * mmPerPx;
    const dy = (e.clientY - startY) * mmPerPx;

    const snap = 2; // 2mm snap
    const roundToSnap = (val: number) => Math.round(val / snap) * snap;

    if (type === 'drag') {
      handleUpdateElement(id, { 
        x: roundToSnap(startValX + dx), 
        y: roundToSnap(startValY + dy) 
      });
    } else if (type === 'resize') {
      handleUpdateElement(id, { 
        width: Math.max(10, roundToSnap(startW + dx)), 
        height: Math.max(5, roundToSnap(startH + dy)) 
      });
    }
  };

  const onMouseUp = () => {
    if (isInteracting) {
      pushToHistory(localLayout);
      setIsInteracting(null);
    }
  };

  useEffect(() => {
    if (isInteracting) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isInteracting, localLayout]);

  // Overflow Detection
  const overflowAlerts = useMemo(() => {
    const pageWidth = localLayout.orientation === 'portrait' ? 210 : 297;
    const pageHeight = localLayout.orientation === 'portrait' ? 297 : 210;
    const { top, right, bottom, left } = localLayout.margins || { top: 10, right: 10, bottom: 10, left: 10 };
    
    return localLayout.sections.filter(s => s.visible).some(s => {
      const outside = s.x < left || s.y < top || (s.x + s.width) > (pageWidth - right) || (s.y + (s.height || 0)) > (pageHeight - bottom);
      return outside;
    });
  }, [localLayout]);

  const handleAddSection = (sectionId: string) => {
    if (localLayout.sections.some(s => s.id === sectionId)) return;
    const libItem = SECTION_LIBRARY.find(l => l.id === sectionId);
    if (!libItem) return;

    const newSec: LayoutElement = {
      id: sectionId, label: libItem.label, x: 20, y: 20, width: 60, height: 20,
      fontSize: 10, fontWeight: 'normal', textAlign: 'left', visible: true, locked: false
    };
    const newLayout = { ...localLayout, sections: [...localLayout.sections, newSec] };
    setLocalLayout(newLayout);
    pushToHistory(newLayout);
    setActiveElementId(sectionId);
  };

  const getStatusColor = (status: TemplateStatus = 'Draft') => {
    switch (status) {
      case 'Active': return 'bg-emerald-500 text-white';
      case 'Published': return 'bg-blue-500 text-white';
      case 'Archived': return 'bg-slate-400 text-white';
      default: return 'bg-amber-500 text-white';
    }
  };

  return (
    <div className="flex h-full bg-slate-50 border border-slate-200 rounded-[2.5rem] overflow-hidden font-body shadow-inner relative">
      {/* Sidebar Controls */}
      <aside className="w-[400px] bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-50 space-y-6">
           <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Document Node</Label>
              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                 <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue /></SelectTrigger>
                 <SelectContent className="rounded-xl shadow-2xl">{DOCUMENT_TYPES.map(doc => <SelectItem key={doc.id} value={doc.id} className="text-xs font-bold uppercase">{doc.label}</SelectItem>)}</SelectContent>
              </Select>
           </div>
           
           <div className="flex items-center justify-between gap-2">
             <Button variant="outline" size="sm" onClick={undo} disabled={historyIndex <= 0} className="h-9 px-4 rounded-xl text-[10px] font-bold uppercase gap-2">
               <Undo className="h-3.5 w-3.5" /> Undo
             </Button>
             <Button variant="outline" size="sm" onClick={redo} disabled={historyIndex >= history.length - 1} className="h-9 px-4 rounded-xl text-[10px] font-bold uppercase gap-2">
               Redo <Redo className="h-3.5 w-3.5" />
             </Button>
           </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-8 space-y-10">
            {activeElement ? (
              <div className="space-y-8 animate-in slide-in-from-left-2 duration-300">
                <header className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary"><Settings2 className="h-4 w-4" /></div>
                    <h3 className="text-xs font-black uppercase text-slate-900">{activeElement.label}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-lg", activeElement.locked ? "text-red-500 bg-red-50" : "text-slate-300")} onClick={() => handleUpdateElementFinal(activeElement.id, { locked: !activeElement.locked })}>
                      {activeElement.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setActiveElementId(null)} className="h-8 w-8 text-slate-300"><X className="h-4 w-4" /></Button>
                  </div>
                </header>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Position X (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.x} onChange={(e) => handleUpdateElementFinal(activeElement.id, { x: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Position Y (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.y} onChange={(e) => handleUpdateElementFinal(activeElement.id, { y: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Width (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.width} onChange={(e) => handleUpdateElementFinal(activeElement.id, { width: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Height (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.height || 0} onChange={(e) => handleUpdateElementFinal(activeElement.id, { height: Number(e.target.value) })} />
                    </div>
                  </div>

                  <div className="space-y-4 pt-6 border-t">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Typography Matrix</Label>
                    <Select value={activeElement.fontSize.toString()} onValueChange={(v) => handleUpdateElementFinal(activeElement.id, { fontSize: Number(v) })}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold"><SelectValue placeholder="Font Size" /></SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {[8, 9, 10, 11, 12, 14, 16, 18, 24].map(s => <SelectItem key={s} value={s.toString()}>{s}pt</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <div className="flex bg-slate-50 p-1 rounded-xl">
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { textAlign: 'left' })} className={cn("flex-1 h-8 rounded-lg flex items-center justify-center transition-all", activeElement.textAlign === 'left' ? "bg-white shadow-sm text-primary" : "text-slate-400")}><AlignLeft className="h-3.5 w-3.5" /></button>
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { textAlign: 'center' })} className={cn("flex-1 h-8 rounded-lg flex items-center justify-center transition-all", activeElement.textAlign === 'center' ? "bg-white shadow-sm text-primary" : "text-slate-400")}><AlignCenter className="h-3.5 w-3.5" /></button>
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { textAlign: 'right' })} className={cn("flex-1 h-8 rounded-lg flex items-center justify-center transition-all", activeElement.textAlign === 'right' ? "bg-white shadow-sm text-primary" : "text-slate-400")}><AlignRight className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>

                  <div className="space-y-4 pt-6 border-t">
                    <div className="flex justify-between items-center"><Label className="text-[9px] font-black uppercase text-slate-400">Opacity Control</Label><span className="text-[10px] font-bold text-slate-600">{Math.round((activeElement.opacity || 1) * 100)}%</span></div>
                    <Slider value={[(activeElement.opacity || 1) * 100]} onValueChange={([v]) => handleUpdateElement(activeElement.id, { opacity: v / 100 })} onValueCommit={([v]) => handleUpdateElementFinal(activeElement.id, { opacity: v / 100 })} max={100} step={5} />
                  </div>

                  <Button variant="ghost" className="w-full text-red-500 hover:bg-red-50 rounded-xl h-12 font-black uppercase text-[10px] tracking-widest gap-2" onClick={() => {
                    const newLayout = { ...localLayout, sections: localLayout.sections.filter(s => s.id !== activeElementId) };
                    setLocalLayout(newLayout);
                    pushToHistory(newLayout);
                    setActiveElementId(null);
                  }}><Trash2 className="h-4 w-4" /> Purge node</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                <div className="space-y-6">
                   <div className="flex items-center gap-3 mb-2">
                     <FileBadge className="h-4 w-4 text-primary" />
                     <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.4em]">Protocol Status</h4>
                   </div>
                   <Card className="p-6 bg-slate-50 border-none rounded-3xl space-y-4">
                      <div className="flex justify-between items-center">
                         <span className="text-[9px] font-bold text-slate-400 uppercase">Current State</span>
                         <Badge className={cn("rounded-none text-[8px] font-black uppercase tracking-widest px-3 py-1", getStatusColor(localLayout.status))}>
                           {localLayout.status || 'Draft'}
                         </Badge>
                      </div>
                      <div className="flex justify-between items-center">
                         <span className="text-[9px] font-bold text-slate-400 uppercase">Version Node</span>
                         <span className="text-sm font-black text-[#001F3D]">v{localLayout.version || 1}</span>
                      </div>
                   </Card>
                </div>

                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Section Library</p>
                  <div className="grid grid-cols-1 gap-2">
                    {SECTION_LIBRARY.map(item => {
                      const exists = localLayout.sections.some(s => s.id === item.id);
                      return (
                        <button key={item.id} disabled={exists} onClick={() => handleAddSection(item.id)} className={cn("w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all group", exists ? "bg-slate-50 border-slate-50 opacity-40 grayscale" : "bg-white border-slate-50 hover:border-primary/20")}>
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-xl transition-all", exists ? "bg-slate-100" : "bg-primary/5")}><Plus className="h-3.5 w-3.5 text-slate-400" /></div>
                            <span className="text-[11px] font-bold uppercase text-slate-600">{item.label}</span>
                          </div>
                          {exists && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 pt-10 border-t border-slate-50">
                  <div className="flex items-center gap-3 mb-2">
                    <History className="h-4 w-4 text-primary" />
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Version Hub</h4>
                  </div>
                  <div className="space-y-2">
                    {docLayouts.sort((a,b) => b.version - a.version).map(layout => (
                      <button 
                        key={layout.id} 
                        onClick={() => {
                          setLocalLayout(layout);
                          setActiveLayoutId(layout.id);
                          pushToHistory(layout);
                        }}
                        className={cn(
                          "w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left group",
                          activeLayoutId === layout.id ? "bg-slate-900 border-slate-900 text-white shadow-lg" : "bg-white border-slate-100 hover:border-primary/20"
                        )}
                      >
                         <div>
                            <div className="flex items-center gap-2">
                               <span className={cn("text-[11px] font-black", activeLayoutId === layout.id ? "text-white" : "text-slate-700")}>v{layout.version}</span>
                               <Badge className={cn("text-[6px] font-black uppercase px-1.5 h-3", activeLayoutId === layout.id ? "bg-white/10 text-white" : "bg-slate-100 text-slate-400")}>{layout.status}</Badge>
                            </div>
                            <p className={cn("text-[8px] font-bold uppercase mt-1", activeLayoutId === layout.id ? "text-white/40" : "text-slate-400")}>{layout.publishedDate ? layout.publishedDate.split('T')[0] : 'In Sandbox'}</p>
                         </div>
                         <ChevronRight className={cn("h-3 w-3", activeLayoutId === layout.id ? "text-primary" : "text-slate-200 group-hover:text-primary")} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-8 border-t border-slate-50 bg-slate-50/50 space-y-4">
          <div className="grid grid-cols-2 gap-3">
             <Button 
               variant="outline" 
               className="h-12 bg-white rounded-xl font-black uppercase text-[10px] tracking-widest gap-2" 
               onClick={() => onSaveLayout(localLayout)}
             >
               <Save className="h-4 w-4" /> Draft
             </Button>
             <Button 
               className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3" 
               onClick={() => onPublishLayout(localLayout)}
             >
                <FileCheck className="h-4 w-4" /> Publish
             </Button>
          </div>
          {localLayout.status === 'Published' && (
            <Button 
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black uppercase text-[10px] tracking-[0.2em] shadow-2xl flex gap-3 group"
              onClick={() => onActivateLayout?.(localLayout)}
            >
               <ShieldCheck className="h-5 w-5 animate-pulse" /> Activate Primary Protocol
            </Button>
          )}
          {localLayout.status === 'Active' && (
            <div className="w-full h-12 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center gap-3 text-emerald-700">
               <ShieldCheck className="h-4 w-4" />
               <span className="text-[10px] font-black uppercase tracking-widest">Active Primary Node</span>
            </div>
          )}
        </div>
      </aside>

      {/* Workspace Canvas */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-200/50">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-10 shrink-0 z-20">
          <div className="flex items-center gap-6">
             <div className="flex bg-slate-100 p-1 rounded-xl border">
                <button onClick={() => setZoom(Math.max(0.2, zoom - 0.1))} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg transition-all"><ZoomOut className="h-4 w-4" /></button>
                <div className="w-16 flex items-center justify-center text-[10px] font-black font-code text-slate-500">{Math.round(zoom * 100)}%</div>
                <button onClick={() => setZoom(Math.min(1.5, zoom + 0.1))} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg transition-all"><ZoomIn className="h-4 w-4" /></button>
             </div>
             {overflowAlerts && (
               <div className="flex items-center gap-2 text-red-500 bg-red-50 px-4 h-9 rounded-xl border border-red-100 animate-pulse">
                 <AlertTriangle className="h-4 w-4" />
                 <span className="text-[9px] font-black uppercase tracking-widest">Bounds Overflow Detected</span>
               </div>
             )}
          </div>
          <div className="flex items-center gap-4">
             <Badge className="bg-slate-900 text-white border-none px-4 py-1.5 rounded-full font-black text-[9px] uppercase tracking-widest">A4_MATRIX_SANDBOX</Badge>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-20 scrollbar-hide relative flex justify-center">
          <div 
            ref={canvasRef}
            className={cn(
              "bg-white shadow-[0_50px_100px_-20px_rgba(0,0,0,0.2)] relative origin-top transition-all duration-700 border border-slate-300",
              localLayout.orientation === 'landscape' ? "w-[297mm] h-[210mm]" : "w-[210mm] h-[297mm]"
            )}
            style={{ transform: `scale(${zoom})` }}
          >
             {/* Grid and Margins */}
             <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-0" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '10mm 10mm' }} />
             <div className="absolute inset-[10mm] border border-dashed border-primary/20 pointer-events-none z-0" />

             {localLayout.sections.map(section => (
               <div 
                 key={section.id}
                 onMouseDown={(e) => onMouseDown(e, section.id, 'drag')}
                 className={cn(
                   "absolute border-2 transition-all flex items-center justify-center overflow-hidden select-none",
                   section.visible ? (activeElementId === section.id ? "border-primary ring-8 ring-primary/5 bg-primary/5 z-40" : "border-slate-100 hover:border-primary/40 bg-white") : "opacity-20 bg-slate-50 border-transparent",
                   section.locked && "cursor-not-allowed opacity-80" || "cursor-move"
                 )}
                 style={{ 
                   left: `${section.x}mm`, 
                   top: `${section.y}mm`, 
                   width: `${section.width}mm`, 
                   height: `${section.height || 10}mm`,
                   textAlign: section.textAlign,
                   fontSize: `${section.fontSize}pt`,
                   fontWeight: section.fontWeight,
                   opacity: section.opacity ?? 1
                 }}
               >
                  {!section.locked && activeElementId === section.id && (
                    <div 
                      onMouseDown={(e) => onMouseDown(e, section.id, 'resize')}
                      className="absolute bottom-0 right-0 h-4 w-4 bg-primary cursor-nwse-resize flex items-center justify-center text-white"
                    >
                      <div className="w-1.5 h-1.5 border-b border-r border-white" />
                    </div>
                  )}

                  <div className="absolute top-1 left-1 flex items-center gap-1.5">
                     <Badge className={cn("rounded-none text-[7px] font-black uppercase tracking-tighter h-3.5 px-1", activeElementId === section.id ? "bg-primary text-white" : "bg-slate-900 text-white")}>{section.label}</Badge>
                     {section.locked && <Lock className="h-2.5 w-2.5 text-red-500" />}
                  </div>

                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 px-4 opacity-20 pointer-events-none">
                     <div className="h-1 w-full bg-slate-400 rounded-full" />
                     <div className="h-1 w-3/4 bg-slate-300 rounded-full" />
                  </div>
               </div>
             ))}
          </div>
        </div>
      </main>
    </div>
  );
}
