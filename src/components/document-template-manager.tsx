
"use client";

import { useState, useMemo, useEffect } from 'react';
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
  Copy,
  Layout,
  Maximize2
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PrintLayout, LayoutElement, UISettings } from '@/lib/types';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

const DOCUMENT_TYPES = [
  { id: 'timeline', label: 'Production Timeline' },
  { id: 'matrix', label: 'Execution Control Matrix' },
  { id: 'order', label: 'Work Order' },
  { id: 'quotation', label: 'Quotation' },
  { id: 'invoice', label: 'Sale Invoice' },
];

const DEFAULT_TIMELINE_LAYOUT: PrintLayout = {
  id: 'layout-timeline-original',
  name: 'Original Technical Blueprint',
  documentType: 'timeline',
  orientation: 'landscape',
  isPublished: true,
  isDraft: false,
  version: 1,
  dateScale: 'daily',
  fitToOnePage: true,
  columnWidths: { sr: 5, task: 22, duration: 8, start: 10, end: 10, timeline: 45 },
  rowHeights: { header: 40, calendar: 15, task: 10, footer: 25 },
  sections: [
    { id: 'header', label: 'Company Header', x: 0, y: 0, width: 277, height: 40, fontSize: 14, fontWeight: 'bold', textAlign: 'left', visible: true },
    { id: 'summary', label: 'Execution Summary', x: 0, y: 45, width: 277, height: 15, fontSize: 9, fontWeight: 'medium', textAlign: 'left', visible: true },
    { id: 'gantt', label: 'Gantt Chart Matrix', x: 0, y: 65, width: 277, height: 100, fontSize: 8, fontWeight: 'normal', textAlign: 'left', visible: true },
    { id: 'signatory', label: 'Authorized Signatory', x: 200, y: 175, width: 77, height: 25, fontSize: 9, fontWeight: 'bold', textAlign: 'center', visible: true },
  ]
};

export function DocumentTemplateManager({ 
  uiSettings, 
  onSaveLayout, 
  onDeleteLayout,
  onPublishLayout
}: { 
  uiSettings: UISettings, 
  onSaveLayout: (layout: PrintLayout) => void,
  onDeleteLayout: (id: string) => void,
  onPublishLayout: (layout: PrintLayout) => void
}) {
  const { toast } = useToast();
  const [selectedDocType, setSelectedDocType] = useState('timeline');
  const [zoom, setZoom] = useState(0.6);
  const [activeLayoutId, setActiveLayoutId] = useState<string | null>(null);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  
  // List of all layouts for this type
  const docLayouts = useMemo(() => {
    const list = uiSettings.allLayouts?.filter(l => l.documentType === selectedDocType) || [];
    // Always include original if not present
    if (list.length === 0) return [DEFAULT_TIMELINE_LAYOUT];
    return list;
  }, [uiSettings.allLayouts, selectedDocType]);

  // Active working layout
  const [localLayout, setLocalLayout] = useState<PrintLayout>(docLayouts[0] || DEFAULT_TIMELINE_LAYOUT);

  useEffect(() => {
    const published = docLayouts.find(l => l.isPublished) || docLayouts[0];
    if (published) {
      setLocalLayout(published);
      setActiveLayoutId(published.id);
    }
  }, [selectedDocType, docLayouts]);

  const activeElement = useMemo(() => 
    localLayout.sections.find(s => s.id === activeElementId),
    [localLayout, activeElementId]
  );

  const handleCreateNew = () => {
    const newId = `layout-${selectedDocType}-${Date.now()}`;
    const newLayout: PrintLayout = {
      ...DEFAULT_TIMELINE_LAYOUT,
      id: newId,
      name: `New ${selectedDocType.toUpperCase()} Layout`,
      isPublished: false,
      isDraft: true,
      version: 1
    };
    onSaveLayout(newLayout);
    setLocalLayout(newLayout);
    setActiveLayoutId(newId);
    toast({ title: "Draft Initialized" });
  };

  const handleDuplicate = () => {
    const newId = `layout-${selectedDocType}-${Date.now()}`;
    const newLayout: PrintLayout = {
      ...localLayout,
      id: newId,
      name: `${localLayout.name} (Copy)`,
      isPublished: false,
      isDraft: true,
      version: 1
    };
    onSaveLayout(newLayout);
    setLocalLayout(newLayout);
    setActiveLayoutId(newId);
    toast({ title: "Layout Duplicated" });
  };

  const handleUpdateElement = (field: keyof LayoutElement, value: any) => {
    if (!activeElementId) return;
    setLocalLayout(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === activeElementId ? { ...s, [field]: value } : s)
    }));
  };

  const handleUpdateProperty = (field: keyof PrintLayout, value: any) => {
    setLocalLayout(prev => ({ ...prev, [field]: value }));
  };

  const handlePublish = () => {
    onPublishLayout(localLayout);
    toast({ title: "Architecture Published", description: "This layout is now live for all PDF generation protocols." });
  };

  const handleRestore = () => {
    setLocalLayout(DEFAULT_TIMELINE_LAYOUT);
    toast({ title: "Original Restored", description: "Default technical matrix re-initialized." });
  };

  return (
    <div className="flex h-[calc(100vh-250px)] bg-slate-100 border border-slate-200 rounded-[2.5rem] overflow-hidden font-body">
      {/* Sidebar: Hierarchy & Properties */}
      <aside className="w-[340px] bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-8 border-b border-slate-50 space-y-6">
           <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Document Node</Label>
              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                 <SelectTrigger className="h-12 bg-slate-50 border-none rounded-2xl text-xs font-bold uppercase shadow-inner">
                    <SelectValue />
                 </SelectTrigger>
                 <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                    {DOCUMENT_TYPES.map(doc => <SelectItem key={doc.id} value={doc.id} className="text-xs font-bold uppercase py-3">{doc.label}</SelectItem>)}
                 </SelectContent>
              </Select>
           </div>

           <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Saved Layouts</Label>
              <div className="flex gap-2">
                <Select value={activeLayoutId || ''} onValueChange={(id) => {
                  const found = docLayouts.find(l => l.id === id);
                  if (found) { setLocalLayout(found); setActiveLayoutId(id); }
                }}>
                  <SelectTrigger className="flex-1 h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {docLayouts.map(l => (
                      <SelectItem key={l.id} value={l.id} className="text-[10px] font-bold uppercase">
                        {l.name} {l.isPublished && "(LIVE)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" onClick={handleCreateNew}><Plus className="h-4 w-4" /></Button>
              </div>
           </div>

           <div className="flex gap-2">
              <Button 
                variant={localLayout.orientation === 'portrait' ? 'default' : 'outline'} 
                className="flex-1 rounded-xl h-10 text-[9px] font-black uppercase"
                onClick={() => handleUpdateProperty('orientation', 'portrait')}
              >
                Portrait
              </Button>
              <Button 
                variant={localLayout.orientation === 'landscape' ? 'default' : 'outline'} 
                className="flex-1 rounded-xl h-10 text-[9px] font-black uppercase"
                onClick={() => handleUpdateProperty('orientation', 'landscape')}
              >
                Landscape
              </Button>
           </div>
        </div>

        <ScrollArea className="flex-1 p-8">
           {activeElement ? (
             <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                   <h3 className="text-sm font-black uppercase text-[#001F3D]">{activeElement.label}</h3>
                   <Button variant="ghost" size="icon" onClick={() => setActiveElementId(null)}><X className="h-4 w-4" /></Button>
                </div>

                <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <Label className="text-[9px] font-bold text-slate-400 uppercase">X Node (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.x} onChange={(e) => handleUpdateElement('x', Number(e.target.value))} />
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[9px] font-bold text-slate-400 uppercase">Y Node (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.y} onChange={(e) => handleUpdateElement('y', Number(e.target.value))} />
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[9px] font-bold text-slate-400 uppercase">Width (mm)</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.width} onChange={(e) => handleUpdateElement('width', Number(e.target.value))} />
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[9px] font-bold text-slate-400 uppercase">Font Size</Label>
                      <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.fontSize} onChange={(e) => handleUpdateElement('fontSize', Number(e.target.value))} />
                   </div>
                </div>

                <div className="space-y-4">
                   <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black uppercase text-slate-400">Node Visibility</span>
                      <Switch checked={activeElement.visible} onCheckedChange={(v) => handleUpdateElement('visible', v)} />
                   </div>
                </div>
             </div>
           ) : (
             <div className="space-y-6">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Master Matrix Nodes</p>
                <div className="space-y-2">
                   {localLayout.sections.map(sec => (
                     <button 
                        key={sec.id}
                        onClick={() => setActiveElementId(sec.id)}
                        className={cn(
                          "w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all group",
                          activeElementId === sec.id ? "border-primary bg-primary/5" : "border-slate-50 bg-white hover:border-slate-200"
                        )}
                     >
                        <div className="flex items-center gap-3">
                           <div className="p-2 bg-slate-50 rounded-lg group-hover:bg-slate-100 transition-colors"><Layers className="h-3.5 w-3.5 text-slate-400" /></div>
                           <span className="text-[11px] font-bold uppercase text-slate-600">{sec.label}</span>
                        </div>
                        <ChevronRight className="h-3 w-3 text-slate-300" />
                     </button>
                   ))}
                </div>
             </div>
           )}
        </ScrollArea>

        <div className="p-8 border-t border-slate-50 space-y-4 bg-slate-50/50">
           <div className="grid grid-cols-2 gap-2">
             <Button variant="outline" className="rounded-xl h-12 text-[10px] font-black uppercase gap-2" onClick={() => onSaveLayout(localLayout)}><Save className="h-4 w-4" /> Save Draft</Button>
             <Button variant="outline" className="rounded-xl h-12 text-[10px] font-black uppercase gap-2" onClick={handleDuplicate}><Copy className="h-4 w-4" /> Duplicate</Button>
           </div>
           <Button className="w-full h-12 bg-[#001F3D] text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={handlePublish}>
              <CheckCircle2 className="h-4 w-4" /> Publish Architecture
           </Button>
           <Button variant="ghost" className="w-full h-10 text-[9px] font-black uppercase text-slate-400 hover:text-red-500" onClick={handleRestore}>
              <RotateCcw className="h-3.5 w-3.5 mr-2" /> Restore Original
           </Button>
        </div>
      </aside>

      {/* Main Preview Workspace */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
         <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-10 shrink-0 z-20">
            <div className="flex items-center gap-6">
               <div className="flex bg-slate-100 p-1 rounded-xl border">
                  <button onClick={() => setZoom(Math.max(0.4, zoom - 0.1))} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg transition-colors"><ZoomOut className="h-4 w-4" /></button>
                  <div className="w-16 flex items-center justify-center text-[10px] font-black font-code">{Math.round(zoom * 100)}%</div>
                  <button onClick={() => setZoom(Math.min(1.2, zoom + 0.1))} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg transition-colors"><ZoomIn className="h-4 w-4" /></button>
               </div>
               <Badge className="bg-emerald-50 text-emerald-700 border-none px-4 py-1.5 rounded-full font-black text-[9px] uppercase tracking-widest">Fidelity_Verified_A4</Badge>
            </div>
            
            <div className="flex items-center gap-4">
               <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-xl">
                  <span className="text-[9px] font-black uppercase text-slate-400">Date Scale:</span>
                  <Select value={localLayout.dateScale} onValueChange={(v: any) => handleUpdateProperty('dateScale', v)}>
                     <SelectTrigger className="border-none bg-transparent h-6 w-24 text-[9px] font-black uppercase focus:ring-0 shadow-none"><SelectValue /></SelectTrigger>
                     <SelectContent className="rounded-xl shadow-2xl"><SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly</SelectItem><SelectItem value="monthly">Monthly</SelectItem></SelectContent>
                  </Select>
               </div>
               <div className="flex items-center gap-3 bg-slate-100 px-4 py-2 rounded-xl">
                  <span className="text-[9px] font-black uppercase text-slate-400">One Page Fit:</span>
                  <Switch checked={localLayout.fitToOnePage} onCheckedChange={(v) => handleUpdateProperty('fitToOnePage', v)} className="scale-75" />
               </div>
            </div>
         </header>

         <div className="flex-1 overflow-auto bg-slate-200/50 p-20 scrollbar-hide relative group">
            <div 
              className={cn(
                "bg-white shadow-[0_40px_80px_-20px_rgba(0,0,0,0.2)] mx-auto relative origin-top transition-all duration-700 border border-slate-300",
                localLayout.orientation === 'landscape' ? "w-[297mm] h-[210mm]" : "w-[210mm] h-[297mm]"
              )}
              style={{ transform: `scale(${zoom})` }}
            >
               {/* Visual Guides */}
               <div className="absolute inset-0 pointer-events-none border-[8mm] border-red-500/5 z-0" />
               
               {/* Draggable Sections Preview */}
               {localLayout.sections.map(section => (
                 <div 
                   key={section.id}
                   onClick={() => setActiveElementId(section.id)}
                   className={cn(
                     "absolute border-2 border-dashed transition-all cursor-pointer group flex items-center justify-center overflow-hidden",
                     section.visible ? "border-slate-200 hover:border-primary/50 bg-white" : "border-slate-100 bg-slate-50 opacity-20",
                     activeElementId === section.id && "border-primary ring-4 ring-primary/5 z-50 bg-primary/5"
                   )}
                   style={{ 
                     left: `${section.x}mm`, 
                     top: `${section.y}mm`, 
                     width: `${section.width}mm`, 
                     height: `${section.height}mm`,
                   }}
                 >
                    <div className="absolute top-2 left-2 flex items-center gap-2">
                       <Badge className="bg-slate-900 text-white rounded-none text-[7px] font-black uppercase tracking-widest">{section.label}</Badge>
                       <span className="text-[6px] font-bold text-slate-300 uppercase font-code">{section.x} x {section.y} mm</span>
                    </div>

                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-8 opacity-40">
                       <div className="h-1 w-full bg-slate-100 rounded" />
                       <div className="h-1 w-3/4 bg-slate-100 rounded" />
                    </div>
                 </div>
               ))}
               
               {/* Rulers */}
               <div className="absolute top-0 left-0 w-full h-[5mm] bg-slate-900 text-white flex items-end px-2 overflow-hidden pointer-events-none">
                  {[...Array(30)].map((_, i) => <div key={i} className="flex-1 border-l border-white/20 h-2 text-[5px] pl-0.5">{i*10}</div>)}
               </div>
               <div className="absolute top-0 left-0 h-full w-[5mm] bg-slate-900 text-white flex flex-col items-end py-2 overflow-hidden pointer-events-none">
                  {[...Array(30)].map((_, i) => <div key={i} className="flex-1 border-t border-white/20 w-2 text-[5px] pt-0.5 transform -rotate-90">{i*10}</div>)}
               </div>
            </div>
         </div>
      </main>
    </div>
  );
}
