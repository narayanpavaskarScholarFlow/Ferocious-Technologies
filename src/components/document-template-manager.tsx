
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
  Maximize2,
  Settings2,
  Box,
  Building2,
  User,
  History,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Palette,
  Eye,
  EyeOff
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PrintLayout, LayoutElement, UISettings, ViewType } from '@/lib/types';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

const DOCUMENT_TYPES = [
  { id: 'quotation', label: 'Quotation' },
  { id: 'invoice', label: 'Sales Invoice' },
  { id: 'proforma', label: 'Proforma Invoice' },
  { id: 'delivery_challan', label: 'Delivery Challan' },
  { id: 'purchase_order', label: 'Purchase Order' },
  { id: 'purchase_invoice', label: 'Purchase Invoice' },
  { id: 'order', label: 'Work Order' },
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
  { id: 'revision', label: 'Revision Number' },
  { id: 'billTo', label: 'Customer Billing Details' },
  { id: 'shipTo', label: 'Shipping Details' },
  { id: 'productMatrix', label: 'Product / Service Matrix' },
  { id: 'billingDetails', label: 'Financial Summary' },
  { id: 'charges', label: 'Additional Charges' },
  { id: 'amountInWords', label: 'Amount in Words' },
  { id: 'terms', label: 'Terms & Conditions' },
  { id: 'bankDetails', label: 'Bank Details' },
  { id: 'signature', label: 'Authorized Digital Signature' },
  { id: 'watermark', label: 'Company Watermark' },
  { id: 'pageNumber', label: 'Page Number' },
  { id: 'footer', label: 'Footer' },
];

const DEFAULT_ELEMENTS: LayoutElement[] = [
  { id: 'logo', label: 'Company Logo', x: 10, y: 10, width: 40, height: 40, fontSize: 12, fontWeight: 'normal', textAlign: 'left', visible: true },
  { id: 'companyInfo', label: 'Company Information', x: 55, y: 10, width: 80, height: 40, fontSize: 9, fontWeight: 'normal', textAlign: 'left', visible: true },
  { id: 'title', label: 'Document Title', x: 150, y: 10, width: 50, height: 10, fontSize: 18, fontWeight: 'bold', textAlign: 'right', visible: true },
  { id: 'docNumber', label: 'Document Number', x: 150, y: 22, width: 50, height: 8, fontSize: 10, fontWeight: 'bold', textAlign: 'right', visible: true },
  { id: 'productMatrix', label: 'Product / Service Matrix', x: 10, y: 80, width: 190, height: 120, fontSize: 9, fontWeight: 'normal', textAlign: 'left', visible: true },
  { id: 'billingDetails', label: 'Financial Summary', x: 130, y: 210, width: 70, height: 50, fontSize: 9, fontWeight: 'bold', textAlign: 'right', visible: true },
  { id: 'signature', label: 'Authorized Digital Signature', x: 140, y: 270, width: 60, height: 20, fontSize: 9, fontWeight: 'bold', textAlign: 'center', visible: true },
];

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
  const [selectedDocType, setSelectedDocType] = useState('quotation');
  const [zoom, setZoom] = useState(0.5);
  const [activeLayoutId, setActiveLayoutId] = useState<string | null>(null);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  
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
    version: 1
  });

  useEffect(() => {
    const published = docLayouts.find(l => l.isPublished) || docLayouts[0];
    if (published) {
      setLocalLayout(published);
      setActiveLayoutId(published.id);
    } else {
      const newId = `layout-${selectedDocType}-${Date.now()}`;
      setLocalLayout({
        id: newId,
        name: `Original ${selectedDocType.toUpperCase()} Matrix`,
        documentType: selectedDocType,
        orientation: 'portrait',
        sections: DEFAULT_ELEMENTS,
        isPublished: false,
        isDraft: true,
        version: 1
      });
      setActiveLayoutId(newId);
    }
  }, [selectedDocType, docLayouts]);

  const activeElement = useMemo(() => 
    localLayout.sections.find(s => s.id === activeElementId),
    [localLayout, activeElementId]
  );

  const handleCreateNew = () => {
    const newId = `layout-${selectedDocType}-${Date.now()}`;
    const newLayout: PrintLayout = {
      id: newId,
      name: `New ${selectedDocType.toUpperCase()} Layout`,
      documentType: selectedDocType,
      orientation: 'portrait',
      sections: DEFAULT_ELEMENTS,
      isPublished: false,
      isDraft: true,
      version: 1
    };
    setLocalLayout(newLayout);
    setActiveLayoutId(newId);
    toast({ title: "New Draft Initialized" });
  };

  const handleUpdateElement = (field: keyof LayoutElement, value: any) => {
    if (!activeElementId) return;
    setLocalLayout(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === activeElementId ? { ...s, [field]: value } : s)
    }));
  };

  const handleAddSection = (sectionId: string) => {
    if (localLayout.sections.some(s => s.id === sectionId)) {
      toast({ variant: "destructive", title: "Node Already Exists", description: "This section is already present in the current matrix." });
      return;
    }
    const libItem = SECTION_LIBRARY.find(l => l.id === sectionId);
    if (!libItem) return;

    const newSec: LayoutElement = {
      id: sectionId,
      label: libItem.label,
      x: 10,
      y: 10,
      width: 50,
      height: 20,
      fontSize: 10,
      fontWeight: 'normal',
      textAlign: 'left',
      visible: true
    };
    setLocalLayout(prev => ({ ...prev, sections: [...prev.sections, newSec] }));
    setActiveElementId(sectionId);
  };

  return (
    <div className="flex h-full bg-slate-100 border border-slate-200 rounded-[2.5rem] overflow-hidden font-body shadow-inner">
      {/* Designer Toolkit */}
      <aside className="w-[360px] bg-white border-r border-slate-200 flex flex-col shrink-0">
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
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Master Templates</Label>
              <div className="flex gap-2">
                <Select value={activeLayoutId || ''} onValueChange={(id) => {
                  const found = docLayouts.find(l => l.id === id);
                  if (found) { setLocalLayout(found); setActiveLayoutId(id); }
                }}>
                  <SelectTrigger className="flex-1 h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase shadow-inner">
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
        </div>

        <ScrollArea className="flex-1 p-8">
           {activeElement ? (
             <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                   <h3 className="text-sm font-black uppercase text-[#001F3D]">{activeElement.label}</h3>
                   <Button variant="ghost" size="icon" onClick={() => setActiveElementId(null)} className="h-8 w-8 text-slate-300 hover:text-red-500"><X className="h-4 w-4" /></Button>
                </div>

                <div className="space-y-6">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <Label className="text-[9px] font-bold text-slate-400 uppercase">X Position (mm)</Label>
                         <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.x} onChange={(e) => handleUpdateElement('x', Number(e.target.value))} />
                      </div>
                      <div className="space-y-2">
                         <Label className="text-[9px] font-bold text-slate-400 uppercase">Y Position (mm)</Label>
                         <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.y} onChange={(e) => handleUpdateElement('y', Number(e.target.value))} />
                      </div>
                      <div className="space-y-2">
                         <Label className="text-[9px] font-bold text-slate-400 uppercase">Width (mm)</Label>
                         <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.width} onChange={(e) => handleUpdateElement('width', Number(e.target.value))} />
                      </div>
                      <div className="space-y-2">
                         <Label className="text-[9px] font-bold text-slate-400 uppercase">Height (mm)</Label>
                         <Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.height} onChange={(e) => handleUpdateElement('height', Number(e.target.value))} />
                      </div>
                   </div>

                   <div className="space-y-4 pt-4 border-t border-slate-50">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Typography Matrix</Label>
                      <div className="grid grid-cols-1 gap-4">
                         <Select value={activeElement.fontWeight} onValueChange={(v) => handleUpdateElement('fontWeight', v)}>
                            <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase"><SelectValue placeholder="Font Weight" /></SelectTrigger>
                            <SelectContent className="rounded-xl"><SelectItem value="normal">Normal</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="bold">Bold</SelectItem><SelectItem value="black">Black</SelectItem></SelectContent>
                         </Select>
                         <div className="flex bg-slate-50 p-1 rounded-xl">
                            <button onClick={() => handleUpdateElement('textAlign', 'left')} className={cn("flex-1 h-8 rounded-lg flex items-center justify-center transition-all", activeElement.textAlign === 'left' ? "bg-white shadow-sm text-primary" : "text-slate-400")}><AlignLeft className="h-4 w-4" /></button>
                            <button onClick={() => handleUpdateElement('textAlign', 'center')} className={cn("flex-1 h-8 rounded-lg flex items-center justify-center transition-all", activeElement.textAlign === 'center' ? "bg-white shadow-sm text-primary" : "text-slate-400")}><AlignCenter className="h-4 w-4" /></button>
                            <button onClick={() => handleUpdateElement('textAlign', 'right')} className={cn("flex-1 h-8 rounded-lg flex items-center justify-center transition-all", activeElement.textAlign === 'right' ? "bg-white shadow-sm text-primary" : "text-slate-400")}><AlignRight className="h-4 w-4" /></button>
                         </div>
                         <div className="flex items-center justify-between bg-slate-50 px-4 py-2 rounded-xl">
                            <span className="text-[9px] font-bold text-slate-400 uppercase">Font Size</span>
                            <Input type="number" className="h-8 w-16 bg-white border-none rounded-lg text-center font-bold" value={activeElement.fontSize} onChange={(e) => handleUpdateElement('fontSize', Number(e.target.value))} />
                         </div>
                      </div>
                   </div>

                   <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Visibility</Label>
                      <Switch checked={activeElement.visible} onCheckedChange={(v) => handleUpdateElement('visible', v)} />
                   </div>

                   <Button variant="outline" className="w-full h-10 border-red-100 text-red-500 hover:bg-red-50 rounded-xl font-bold uppercase text-[9px] tracking-widest gap-2" onClick={() => {
                     setLocalLayout(prev => ({ ...prev, sections: prev.sections.filter(s => s.id !== activeElementId) }));
                     setActiveElementId(null);
                   }}>
                      <Trash2 className="h-3.5 w-3.5" /> Purge Node
                   </Button>
                </div>
             </div>
           ) : (
             <div className="space-y-10">
                <div className="space-y-4">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Node Registry</p>
                   <div className="grid grid-cols-1 gap-2">
                      {SECTION_LIBRARY.map(item => {
                        const exists = localLayout.sections.some(s => s.id === item.id);
                        return (
                          <button 
                             key={item.id}
                             onClick={() => handleAddSection(item.id)}
                             disabled={exists}
                             className={cn(
                               "w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all group",
                               exists ? "bg-slate-50 border-slate-50 opacity-40 grayscale" : "bg-white border-slate-50 hover:border-primary/20"
                             )}
                          >
                             <div className="flex items-center gap-3">
                                <div className={cn("p-2 rounded-xl transition-colors", exists ? "bg-slate-100" : "bg-primary/5 group-hover:bg-primary/10")}><Box className="h-3.5 w-3.5 text-slate-400" /></div>
                                <span className="text-[11px] font-bold uppercase text-slate-600 tracking-tight">{item.label}</span>
                             </div>
                             {exists ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Plus className="h-4 w-4 text-slate-200 group-hover:text-primary" />}
                          </button>
                        );
                      })}
                   </div>
                </div>

                <div className="space-y-4">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Matrix Hierarchy</p>
                   <div className="space-y-2">
                      {localLayout.sections.map(sec => (
                        <div 
                           key={sec.id}
                           onClick={() => setActiveElementId(sec.id)}
                           className="flex items-center justify-between p-4 bg-slate-50/50 rounded-xl border border-transparent hover:border-primary/20 cursor-pointer group"
                        >
                           <div className="flex items-center gap-3">
                              <Layers className="h-3.5 w-3.5 text-slate-300 group-hover:text-primary" />
                              <span className="text-[10px] font-bold uppercase text-slate-500">{sec.label}</span>
                           </div>
                           <ChevronRight className="h-3 w-3 text-slate-200" />
                        </div>
                      ))}
                   </div>
                </div>
             </div>
           )}
        </ScrollArea>

        <div className="p-8 border-t border-slate-50 space-y-4 bg-slate-50/50">
           <div className="grid grid-cols-2 gap-3">
             <Button variant="outline" className="rounded-xl h-12 text-[10px] font-black uppercase tracking-widest gap-2 bg-white" onClick={() => onSaveLayout(localLayout)}><Save className="h-4 w-4" /> Save Draft</Button>
             <Button variant="outline" className="rounded-xl h-12 text-[10px] font-black uppercase tracking-widest gap-2 bg-white" onClick={() => setActiveTab('history')}><History className="h-4 w-4" /> History</Button>
           </div>
           <Button className="w-full h-12 bg-slate-900 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={() => onPublishLayout(localLayout)}>
              <CheckCircle2 className="h-4 w-4" /> Publish Architecture
           </Button>
        </div>
      </aside>

      {/* Designer Workspace */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-200/40">
         <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-10 shrink-0 z-20">
            <div className="flex items-center gap-6">
               <div className="flex bg-slate-100 p-1 rounded-xl border">
                  <button onClick={() => setZoom(Math.max(0.3, zoom - 0.1))} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg transition-colors"><ZoomOut className="h-4 w-4" /></button>
                  <div className="w-16 flex items-center justify-center text-[10px] font-black font-code text-slate-500">{Math.round(zoom * 100)}%</div>
                  <button onClick={() => setZoom(Math.min(1.2, zoom + 0.1))} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg transition-colors"><ZoomIn className="h-4 w-4" /></button>
               </div>
               <div className="flex gap-2">
                  <Button variant={localLayout.orientation === 'portrait' ? 'default' : 'outline'} size="sm" className="h-8 px-4 text-[9px] font-black uppercase rounded-lg" onClick={() => setLocalLayout({...localLayout, orientation: 'portrait'})}>Portrait</Button>
                  <Button variant={localLayout.orientation === 'landscape' ? 'default' : 'outline'} size="sm" className="h-8 px-4 text-[9px] font-black uppercase rounded-lg" onClick={() => setLocalLayout({...localLayout, orientation: 'landscape'})}>Landscape</Button>
               </div>
            </div>
            
            <div className="flex items-center gap-4">
               <Badge className="bg-emerald-50 text-emerald-700 border-none px-4 py-1.5 rounded-full font-black text-[9px] uppercase tracking-widest">A4_Portrait_Matrix</Badge>
            </div>
         </header>

         <div className="flex-1 overflow-auto p-20 scrollbar-hide relative group">
            <div 
              className={cn(
                "bg-white shadow-[0_40px_80px_-20px_rgba(0,0,0,0.15)] mx-auto relative origin-top transition-all duration-700 border border-slate-300",
                localLayout.orientation === 'landscape' ? "w-[297mm] h-[210mm]" : "w-[210mm] h-[297mm]"
              )}
              style={{ transform: `scale(${zoom})` }}
            >
               {/* Grid Visual Guide */}
               <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-0" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '10mm 10mm' }} />
               
               {/* Elements Layer */}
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
                     textAlign: section.textAlign,
                     fontSize: `${section.fontSize}pt`,
                     fontWeight: section.fontWeight
                   }}
                 >
                    <div className="absolute top-1 left-1 flex items-center gap-1.5 no-print">
                       <Badge className="bg-slate-900 text-white rounded-none text-[6px] font-black uppercase tracking-tighter h-3 px-1">{section.label}</Badge>
                    </div>

                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-4 opacity-30">
                       <div className="h-0.5 w-full bg-slate-200 rounded" />
                       <div className="h-0.5 w-3/4 bg-slate-200 rounded" />
                    </div>
                 </div>
               ))}
               
               {/* Ruler System */}
               <div className="absolute top-0 left-0 w-full h-[3mm] bg-slate-900 text-white flex items-end px-2 overflow-hidden pointer-events-none">
                  {[...Array(30)].map((_, i) => <div key={i} className="flex-1 border-l border-white/20 h-1.5 text-[4px] pl-0.5">{i*10}</div>)}
               </div>
               <div className="absolute top-0 left-0 h-full w-[3mm] bg-slate-900 text-white flex flex-col items-end py-2 overflow-hidden pointer-events-none">
                  {[...Array(30)].map((_, i) => <div key={i} className="flex-1 border-t border-white/20 w-1.5 text-[4px] pt-0.5 transform -rotate-90">{i*10}</div>)}
               </div>
            </div>
         </div>
      </main>
    </div>
  );
}
