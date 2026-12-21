
"use client";

import { useState, useMemo, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  MousePointer2, 
  Layout, 
  Type, 
  LayoutGrid, 
  History, 
  ShieldCheck, 
  Eye, 
  Lock, 
  Unlock,
  Save, 
  RotateCcw, 
  ChevronRight, 
  Settings, 
  Settings2,
  Users, 
  ShoppingCart, 
  Factory, 
  ShieldAlert, 
  Search,
  Monitor,
  Tablet,
  Smartphone,
  Printer,
  X,
  AlertTriangle,
  FileText,
  Building2,
  Package,
  Layers,
  ArrowUp,
  ArrowDown,
  Truck,
  FileBarChart,
  PlusCircle,
  Zap,
  FileSignature
} from 'lucide-react';
import { SystemUser, PrintLayout, UISettings, AuditLog, PermissionLevel } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { DocumentTemplateManager } from '@/components/document-template-manager';
import { useFirestore, useCollection, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';

const MODULE_NODES = [
  { id: 'customers', label: 'Customers', icon: Building2 },
  { id: 'vendors', label: 'Vendors', icon: Truck },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'quotations', label: 'Quotations', icon: FileText },
  { id: 'orders', label: 'Work Orders', icon: ShoppingCart },
  { id: 'production', label: 'Production', icon: Factory },
  { id: 'quality', label: 'Quality', icon: ShieldCheck },
  { id: 'hr', label: 'HR', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
  { id: 'settings', label: 'Configuration', icon: Settings },
];

const VIEWPORT_MODES = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'tablet', label: 'Tablet', icon: Tablet },
  { id: 'mobile', label: 'Mobile', icon: Smartphone },
  { id: 'print', label: 'Print', icon: Printer },
];

export function ExperienceStudio({ currentUser }: { currentUser: SystemUser | null }) {
  const db = useFirestore();
  const { toast } = useToast();
  const [activeStudioTab, setActiveStudioTab] = useState('print-designer');
  const [selectedModule, setSelectedModule] = useState('quotations');
  const [viewport, setViewport] = useState('desktop');
  const [isLocked, setIsLocked] = useState(false);
  
  // Activation Isolation Node
  const [activationLayout, setActivationLayout] = useState<PrintLayout | null>(null);

  // Identity Sync
  const usersQuery = useMemoFirebase(() => {
    if (!db) return null;
    return collection(db, 'users');
  }, [db]);
  const { data: usersData } = useCollection<SystemUser>(usersQuery);
  
  const masterAdmin = useMemo(() => 
    usersData?.find(u => u.role === 'Master Admin' || u.id === 'admin-master-node'),
    [usersData]
  );

  const localUI = useMemo(() => 
    masterAdmin?.uiSettings || {} as UISettings,
    [masterAdmin]
  );

  const isSystemOwner = currentUser?.role === 'Master Admin' || currentUser?.id === 'admin-master-node';

  const addAuditEntry = useCallback((action: string, details: string) => {
    const entryId = `AUDIT-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const entry: AuditLog = {
      id: entryId,
      timestamp: new Date().toISOString(),
      user: currentUser?.name || 'System',
      action,
      details
    };
    setDocumentNonBlocking(doc(db, 'audit_logs', entryId), entry, { merge: true });
  }, [db, currentUser]);

  const handleSaveLayout = (layout: PrintLayout) => {
    if (!isSystemOwner || !masterAdmin) return;
    const currentLayouts = localUI.allLayouts || [];
    const existsIdx = currentLayouts.findIndex(l => l.id === layout.id);
    let updated;
    if (existsIdx > -1) {
      updated = [...currentLayouts];
      updated[existsIdx] = layout;
    } else {
      updated = [...currentLayouts, layout];
    }
    
    setDocumentNonBlocking(doc(db, 'users', masterAdmin.id), {
      uiSettings: { ...localUI, allLayouts: updated }
    }, { merge: true });
    
    toast({ title: "Draft Matrix Synchronized" });
  };

  const handlePublishLayout = (layout: PrintLayout) => {
    if (!isSystemOwner || !masterAdmin) return;
    const published = { 
      ...layout, 
      isPublished: true, 
      isDraft: false, 
      status: 'Published' as const,
      version: (layout.version || 0) + 1,
      publishedBy: currentUser?.name || 'System Admin',
      publishedDate: new Date().toISOString()
    };
    handleSaveLayout(published);
    addAuditEntry('TEMPLATE_PUBLISH', `Approved layout v${published.version} for ${published.documentType}`);
    toast({ title: "Architecture Published", description: "Design protocol approved for A4 matrix production." });
  };

  const handleActivateLayout = (layout: PrintLayout) => {
    if (!isSystemOwner || !masterAdmin) return;
    
    const currentLayouts = localUI.allLayouts || [];
    const prevActive = currentLayouts.find(l => l.documentType === layout.documentType && l.status === 'Active');

    const updated = currentLayouts.map(l => {
      if (l.documentType === layout.documentType) {
        if (l.id === layout.id) {
          return { 
            ...l, 
            status: 'Active' as const, 
            activatedBy: currentUser?.name, 
            activatedDate: new Date().toISOString() 
          };
        }
        if (l.status === 'Active') {
          return { ...l, status: 'Published' as const };
        }
      }
      return l;
    });

    setDocumentNonBlocking(doc(db, 'users', masterAdmin.id), {
      uiSettings: { ...localUI, allLayouts: updated }
    }, { merge: true });
    
    addAuditEntry('TEMPLATE_ACTIVATE', `Transferred primary node for ${layout.documentType} from v${prevActive?.version || 'LEGACY'} to v${layout.version}`);
    setActivationLayout(null);
    toast({ title: "Activation Protocol Executed", description: "Identity node assigned as primary." });
  };

  const handleDeleteLayout = (id: string) => {
    if (!isSystemOwner || !masterAdmin) return;
    const target = (localUI.allLayouts || []).find(l => l.id === id);
    if (target?.status === 'Active') {
      toast({ variant: "destructive", title: "Archive Failure", description: "Active protocols cannot be purged. Deactivate first." });
      return;
    }
    const updated = (localUI.allLayouts || []).filter(l => l.id !== id);
    setDocumentNonBlocking(doc(db, 'users', masterAdmin.id), {
      uiSettings: { ...localUI, allLayouts: updated }
    }, { merge: true });
    toast({ title: "Layout Purged", variant: "destructive" });
  };

  // Mock State for Studio Controls
  const [sections, setSections] = useState([
    { id: 'header', label: 'Quotation Header', visible: true, width: 'full', order: 0 },
    { id: 'account', label: 'Account & Logistics', visible: true, width: 'full', order: 1 },
    { id: 'execution', label: 'Execution Matrix', visible: true, width: 'full', order: 2 },
    { id: 'commercial', label: 'Commercial footer', visible: true, width: 'full', order: 3 },
  ]);

  const moveSection = (idx: number, direction: 'up' | 'down') => {
    if (isLocked) return;
    const newSections = [...sections];
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    [newSections[idx], newSections[targetIdx]] = [newSections[targetIdx], newSections[idx]];
    setSections(newSections);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden shadow-2xl animate-in fade-in duration-700 font-body">
      {/* STUDIO HEADER */}
      <header className="h-20 bg-slate-900 text-white px-10 flex items-center justify-between shrink-0 z-50 no-print">
        <div className="flex items-center gap-6">
          <div className="p-3 bg-primary rounded-2xl shadow-xl shadow-primary/20">
            <MousePointer2 className="h-6 w-6 text-slate-900" />
          </div>
          <div>
            <h2 className="text-xl font-display font-black uppercase tracking-tight">ERP Experience Studio</h2>
            <p className="text-[10px] text-white/40 font-bold uppercase tracking-[0.3em] mt-1">Presentation Layer Governance v2.5</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
            {VIEWPORT_MODES.map(mode => (
              <button 
                key={mode.id}
                onClick={() => setViewport(mode.id)}
                className={cn(
                  "h-10 px-4 rounded-lg flex items-center gap-2 transition-all",
                  viewport === mode.id ? "bg-white text-slate-900 shadow-xl" : "text-white/40 hover:bg-white/5"
                )}
              >
                <mode.icon className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase">{mode.label}</span>
              </button>
            ))}
          </div>

          <div className="h-10 w-px bg-white/10" />

          <div className="flex gap-3">
             <Button 
               variant="ghost" 
               className={cn("h-11 px-6 font-black uppercase text-[10px] tracking-widest gap-2", isLocked ? "text-red-400" : "text-emerald-400")}
               onClick={() => isSystemOwner && setIsLocked(!isLocked)}
             >
               {isLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
               {isLocked ? 'MATRIX_LOCKED' : 'MATRIX_OPEN'}
             </Button>
             <Button className="h-11 px-8 bg-primary text-slate-900 hover:bg-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-2">
               <Save className="h-4 w-4" /> Commit Published
             </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* MODULE NAVIGATOR: Optimized for ES-09 15% Additional Width Increase */}
        <aside className="w-[200px] border-r border-slate-100 flex flex-col bg-slate-50/50 shrink-0 no-print">
           <div className="p-8"><h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Governance</h3></div>
           <ScrollArea className="flex-1 px-4">
              <div className="space-y-2 pb-10">
                 {MODULE_NODES.map(mod => (
                   <button 
                     key={mod.id}
                     onClick={() => setSelectedModule(mod.id)}
                     className={cn(
                       "w-full flex items-center gap-4 p-3 rounded-2xl transition-all group",
                       selectedModule === mod.id ? "bg-white shadow-xl ring-1 ring-slate-200" : "hover:bg-white/50"
                     )}
                   >
                      <div className={cn("p-2 rounded-xl transition-all", selectedModule === mod.id ? "bg-primary text-slate-900" : "bg-slate-100 text-slate-400 group-hover:bg-slate-200")}>
                        <mod.icon className="h-4 w-4" />
                      </div>
                      <span className={cn("text-[10px] font-black uppercase tracking-widest truncate", selectedModule === mod.id ? "text-slate-900" : "text-slate-500")}>{mod.label}</span>
                   </button>
                 ))}
              </div>
           </ScrollArea>
        </aside>

        {/* DESIGNER CANVAS: Optimized for ES-09 15% Additional Width Increase */}
        <div className="flex-1 flex flex-col bg-slate-100/50 p-2 overflow-hidden">
           <Tabs value={activeStudioTab} onValueChange={setActiveStudioTab} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex justify-center shrink-0 no-print">
                <TabsList className="bg-white p-1.5 rounded-full mb-6 h-14 inline-flex border border-slate-200 shadow-xl gap-2 w-fit">
                   <TabsTrigger value="print-designer" className="rounded-full px-6 md:px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                      <Printer className="h-4 w-4 mr-2" /> Print Layout Designer
                   </TabsTrigger>
                   <TabsTrigger value="layout" className="rounded-full px-6 md:px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                      <Layout className="h-4 w-4 mr-2" /> Screen Layouts
                   </TabsTrigger>
                   <TabsTrigger value="field" className="rounded-full px-6 md:px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                      <Type className="h-4 w-4 mr-2" /> Field Protocol
                   </TabsTrigger>
                   <TabsTrigger value="dashboard" className="rounded-full px-6 md:px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                      <LayoutGrid className="h-4 w-4 mr-2" /> Dash Matrix
                   </TabsTrigger>
                   <TabsTrigger value="history" className="rounded-full px-6 md:px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                      <History className="h-4 w-4 mr-2" /> Version Hub
                   </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden relative">
                 <TabsContent value="print-designer" className="m-0 h-full">
                    <DocumentTemplateManager 
                      activeModule={selectedModule}
                      uiSettings={localUI}
                      onSaveLayout={handleSaveLayout}
                      onDeleteLayout={handleDeleteLayout}
                      onPublishLayout={handlePublishLayout}
                      onActivateLayout={(layout) => setActivationLayout(layout)}
                    />
                 </TabsContent>

                 <TabsContent value="layout" className="m-0 h-full">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
                       <Card className="lg:col-span-8 bg-white border-slate-200 shadow-2xl rounded-[3rem] overflow-hidden flex flex-col">
                          <div className="p-8 border-b bg-slate-50/50 flex justify-between items-center no-print">
                             <div className="flex items-center gap-3">
                                <Monitor className="h-4 w-4 text-primary" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Sandbox Preview: {selectedModule}</span>
                             </div>
                             <Badge className="bg-emerald-50 text-emerald-700 border-none px-4 py-1.5 rounded-full font-bold uppercase text-[8px]">Active_Session</Badge>
                          </div>
                          <ScrollArea className="flex-1 p-10 bg-slate-50/30">
                             <div className={cn(
                               "mx-auto transition-all duration-700 bg-white border border-slate-100 shadow-2xl min-h-[1000px] p-8 space-y-6",
                               viewport === 'desktop' ? 'max-w-full' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-[375px]'
                             )}>
                                <div className="h-10 w-full border-b flex items-center justify-between px-4 mb-10"><div className="h-3 w-32 bg-slate-100 rounded" /><div className="h-3 w-32 bg-slate-100 rounded" /></div>
                                
                                {sections.map((section, idx) => (
                                  <div 
                                    key={section.id} 
                                    className={cn(
                                      "relative border-2 border-dashed group transition-all p-8 flex flex-col items-center justify-center gap-4",
                                      section.visible ? "border-slate-200 bg-white hover:border-primary/40" : "border-slate-100 opacity-20",
                                      idx === 0 && "min-h-[120px]",
                                      idx === 1 && "min-h-[160px]",
                                      idx === 2 && "min-h-[300px]",
                                      idx === 3 && "min-h-[200px]"
                                    )}
                                  >
                                     <div className="absolute top-4 left-4 flex items-center gap-3">
                                        <Badge className="bg-slate-900 text-white rounded-none text-[8px] font-black uppercase tracking-widest">{section.label}</Badge>
                                        <span className="text-[8px] font-bold text-slate-300 uppercase font-code">ID: {section.id}_NODE</span>
                                     </div>

                                     <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all no-print">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-slate-50" onClick={() => moveSection(idx, 'up')}><ArrowUp className="h-3.5 w-3.5" /></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-slate-50" onClick={() => moveSection(idx, 'down')}><ArrowDown className="h-3.5 w-3.5" /></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-slate-50 text-red-50" onClick={() => {
                                          const news = [...sections];
                                          news[idx].visible = !news[idx].visible;
                                          setSections(news);
                                        }}>{section.visible ? <Eye className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}</Button>
                                     </div>
                                     
                                     {/* Abstract Content */}
                                     <div className="space-y-4 w-full">
                                        <div className="flex gap-4"><div className="h-4 w-1/4 bg-slate-50 rounded" /><div className="h-4 w-2/4 bg-slate-50 rounded" /></div>
                                        <div className="h-1 w-full bg-slate-50 rounded" />
                                     </div>
                                  </div>
                                ))}
                             </div>
                          </ScrollArea>
                       </Card>

                       <div className="lg:col-span-4 space-y-6 no-print">
                          <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem] space-y-8">
                             <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                                <Settings2 className="h-5 w-5 text-primary" />
                                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-900">Control Parameters</h3>
                             </div>
                             <div className="space-y-6">
                                <div className="space-y-3">
                                   <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Selected Module</Label>
                                   <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                                      <span className="text-xs font-black uppercase text-slate-900">{selectedModule}</span>
                                      <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
                                   </div>
                                </div>

                                <div className="space-y-4 pt-6 border-t">
                                   <h4 className="text-[10px] font-black uppercase text-slate-900">Module Sections ({sections.length})</h4>
                                   <div className="space-y-2">
                                      {sections.map((s, i) => (
                                        <div key={s.id} className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex items-center justify-between group">
                                           <div className="flex items-center gap-3">
                                              <div className="h-2 w-2 rounded-full bg-primary" />
                                              <span className="text-11px font-bold uppercase text-slate-700">{s.label}</span>
                                           </div>
                                           <Switch checked={s.visible} onCheckedChange={(v) => {
                                             const news = [...sections];
                                             news[i].visible = v;
                                             setSections(news);
                                           }} className="scale-75" />
                                        </div>
                                      ))}
                                   </div>
                                </div>
                             </div>
                             <Button className="w-full h-14 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-2xl">Initialize Sandbox Protocol</Button>
                          </Card>

                          <Card className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2.5rem] space-y-6 relative overflow-hidden">
                             <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '40px 40px' }} />
                             <div className="relative z-10 space-y-4">
                                <div className="flex items-center gap-3">
                                   <ShieldCheck className="h-5 w-5 text-primary" />
                                   <h3 className="text-xs font-bold uppercase tracking-widest">Protocol Integrity</h3>
                                </div>
                                <p className="text-[10px] text-white/40 leading-relaxed font-medium">Layout modifications are strictly presentation-layer nodes. Data collection identifiers and financial calculation matrices remain isolated from Studio mutations.</p>
                             </div>
                          </Card>
                       </div>
                    </div>
                 </TabsContent>

                 <TabsContent value="field" className="m-0 h-full animate-in slide-in-from-bottom-2">
                    <Card className="h-full bg-white border-slate-200 shadow-2xl rounded-[3rem] overflow-hidden flex flex-col">
                       <div className="p-10 border-b bg-slate-50/50 flex justify-between items-center no-print">
                          <div>
                            <h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Field Protocol Matrix</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Entity: {selectedModule}</p>
                          </div>
                          <div className="relative w-80">
                             <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                             <Input placeholder="Search field node..." className="pl-12 h-12 bg-white border-slate-200 rounded-2xl text-[10px] font-bold uppercase" />
                          </div>
                       </div>
                       <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-white border-b">
                              <TableRow>
                                  <TableHead className="px-10 py-8 font-black text-[10px] uppercase text-slate-400">Database Node</TableHead>
                                  <TableHead className="font-black text-[10px] uppercase text-slate-400">Display Label Override</TableHead>
                                  <TableHead className="text-center font-black text-[10px] uppercase text-slate-400">Visible</TableHead>
                                  <TableHead className="text-center font-black text-[10px] uppercase text-slate-400">Required</TableHead>
                                  <TableHead className="text-center font-black text-[10px] uppercase text-slate-400">Read-Only</TableHead>
                                  <TableHead className="text-right px-10 no-print"></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {[
                                { id: 'customer_name', db: 'customerName', label: 'Customer / Account', visible: true, required: true, readonly: false },
                                { id: 'quotation_no', db: 'number', label: 'Document Identifier', visible: true, required: true, readonly: true },
                                { id: 'issue_date', db: 'date', label: 'Protocol Date', visible: true, required: true, readonly: false },
                                { id: 'validity', db: 'dueDate', label: 'Expiry Node', visible: true, required: false, readonly: false },
                              ].map(field => (
                                <TableRow key={field.id} className="h-20 border-b border-slate-50 hover:bg-slate-50/50">
                                    <TableCell className="px-10 font-code text-xs font-bold text-slate-400">{field.db}</TableCell>
                                    <TableCell><Input className="h-10 bg-slate-50 border-none rounded-xl font-bold uppercase text-[10px] w-64" defaultValue={field.label} /></TableCell>
                                    <TableCell className="text-center"><Checkbox checked={field.visible} /></TableCell>
                                    <TableCell className="text-center"><Checkbox checked={field.required} /></TableCell>
                                    <TableCell className="text-center"><Checkbox checked={field.readonly} /></TableCell>
                                    <TableCell className="text-right px-10 no-print"><Button variant="ghost" size="icon" className="text-slate-300 hover:text-primary"><PlusCircle className="h-4 w-4" /></Button></TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                        </Table>
                       </div>
                    </Card>
                 </TabsContent>

                 <TabsContent value="dashboard" className="m-0 h-full">
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 h-full">
                       <Card className="lg:col-span-3 bg-slate-200/50 border-none rounded-[3rem] p-10 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-center opacity-40">
                          <LayoutGrid className="h-20 w-20 text-slate-400 mb-6" />
                          <h4 className="text-xl font-display font-black uppercase text-slate-900 tracking-tight">Dashboard Grid Matrix</h4>
                          <p className="text-xs font-bold uppercase text-slate-400 mt-2">Identify and drag widget nodes from the registry.</p>
                       </Card>
                       <div className="space-y-6 no-print">
                          <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem] space-y-8">
                             <h3 className="text-xs font-black uppercase text-slate-500 tracking-[0.3em]">Widget Registry</h3>
                             <div className="space-y-4">
                                {['Billing KPI', 'Outstanding Node', 'Production Yield', 'Asset OEE', 'AI Intelligence', 'Alert Command'].map(w => (
                                  <div key={w} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-move hover:bg-white transition-all flex items-center justify-between group">
                                     <span className="text-[10px] font-black uppercase text-slate-600">{w}</span>
                                     <PlusCircle className="h-3 w-3 text-slate-300 group-hover:text-primary" />
                                  </div>
                                ))}
                             </div>
                          </Card>
                       </div>
                    </div>
                 </TabsContent>

                 <TabsContent value="history" className="m-0 h-full">
                    <Card className="bg-white border-slate-200 shadow-2xl rounded-[3rem] overflow-hidden flex flex-col">
                       <div className="p-10 border-b flex justify-between items-center bg-slate-50/50 no-print">
                          <h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Version Control Hub</h3>
                          <Button variant="outline" className="rounded-xl font-bold uppercase text-[9px] gap-2"><History className="h-4 w-4" /> Export Audit Trail</Button>
                       </div>
                       <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                              <TableRow>
                                  <TableHead className="px-10 py-8 font-black text-[10px] uppercase text-slate-400">Version Node</TableHead>
                                  <TableHead className="font-black text-[10px] uppercase text-slate-400">Protocol Mutation</TableHead>
                                  <TableHead className="font-black text-[10px] uppercase text-slate-400">Identity</TableHead>
                                  <TableHead className="text-center font-black text-[10px] uppercase text-slate-400">State</TableHead>
                                  <TableHead className="text-right px-10 no-print"></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {localUI.allLayouts?.filter(l => l.documentType === (selectedModule === 'quotations' ? 'quotation' : selectedModule === 'orders' ? 'order' : selectedModule)).sort((a,b) => (b.version || 0) - (a.version || 0)).map((log, idx) => (
                                <TableRow key={idx} className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-all">
                                    <TableCell className="px-10 font-code text-sm font-black text-primary">v{log.version}</TableCell>
                                    <TableCell><p className="text-[11px] font-bold text-slate-700 uppercase">{log.name}</p></TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-3">
                                          <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] font-black">{log.publishedBy ? log.publishedBy[0] : 'S'}</div>
                                          <div className="flex flex-col"><span className="text-[10px] font-bold text-slate-900">{log.publishedBy || 'System Admin'}</span><span className="text-[8px] font-bold text-slate-400 uppercase">{log.publishedDate ? format(parseISO(log.publishedDate), 'dd.MM.yyyy') : '---'}</span></div>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center"><Badge className={cn("text-[8px] font-black uppercase px-4 py-1 rounded-full", log.status === 'Active' ? "bg-emerald-50 text-emerald-700" : log.status === 'Published' ? "bg-blue-50 text-blue-700" : "bg-slate-50 text-slate-400")}>{log.status || 'Archived'}</Badge></TableCell>
                                    <TableCell className="text-right px-10 no-print">
                                      <div className="flex justify-end gap-3">
                                        <Button variant="ghost" size="sm" className="text-primary font-bold uppercase text-[9px] gap-2" onClick={() => handleSaveLayout({ ...log, isDraft: true, id: `layout-${log.documentType}-${Date.now()}` })}>
                                          Restore Draft <RotateCcw className="h-3 w-3" />
                                        </Button>
                                        {log.status !== 'Active' && log.status !== 'Archived' && (
                                          <Button size="sm" className="bg-[#001F3D] text-white font-bold uppercase text-[9px] gap-2 px-6 rounded-lg shadow-lg" onClick={() => setActivationLayout(log)}>
                                              <Zap className="h-3 w-3" /> Activate
                                          </Button>
                                        )}
                                      </div>
                                    </TableCell>
                                  </TableRow>
                              ))}
                              {(!localUI.allLayouts || localUI.allLayouts.filter(l => l.documentType === (selectedModule === 'quotations' ? 'quotation' : selectedModule === 'orders' ? 'order' : selectedModule)).length === 0) && (
                                <TableRow>
                                  <TableCell colSpan={5} className="h-48 text-center opacity-30">
                                    <History className="h-12 w-12 mx-auto mb-4" />
                                    <p className="text-[10px] font-black uppercase tracking-widest">No Version History Discovered</p>
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                        </Table>
                       </div>
                    </Card>
                 </TabsContent>
              </div>
           </Tabs>
        </div>
      </div>

      {/* Activation Confirmation Isolation Dialog */}
      <Dialog open={!!activationLayout} onOpenChange={() => setActivationLayout(null)}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2.5rem] p-10">
          <DialogHeader className="mb-8">
            <div className="p-4 bg-emerald-50 rounded-2xl w-fit mb-4">
              <ShieldCheck className="h-8 w-8 text-emerald-600" />
            </div>
            <DialogTitle className="text-2xl font-display font-black text-[#001F3D] uppercase tracking-tight">Activation Protocol</DialogTitle>
            <DialogDescription className="text-xs text-slate-400 font-medium">You are about to authorize a primary production node transition.</DialogDescription>
          </DialogHeader>

          {activationLayout && (
            <div className="space-y-8">
              <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Document Type</span>
                  <Badge variant="outline" className="text-[10px] font-black uppercase border-slate-200">{activationLayout.documentType}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Proposed Version</span>
                  <span className="text-sm font-black text-[#001F3D]">v{activationLayout.version} - {activationLayout.name}</span>
                </div>
                <div className="pt-4 border-t border-dashed flex justify-between items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Target State</span>
                  <Badge className="bg-emerald-500 text-white border-none text-[9px] font-black uppercase px-4">ACTIVE_PRIMARY</Badge>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-red-50 border border-red-100 rounded-xl">
                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <p className="text-[10px] text-red-700 font-bold uppercase leading-relaxed">
                  Confirmation will demote the current active template for this document type to 'Published' status. Existing documents will not be modified.
                </p>
              </div>

              <div className="flex gap-4 pt-6">
                <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase text-[10px]" onClick={() => setActivationLayout(null)}>Abort</Button>
                <Button className="flex-[2] h-14 bg-[#001F3D] hover:bg-black text-white rounded-2xl font-black uppercase text-[10px] shadow-2xl" onClick={() => handleActivateLayout(activationLayout)}>Confirm Activation</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
