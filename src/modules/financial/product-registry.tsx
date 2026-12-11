"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Plus, 
  Search, 
  Box, 
  Building2, 
  Ruler, 
  Factory, 
  DollarSign, 
  Target, 
  Truck, 
  Layers, 
  ShieldCheck, 
  ChevronRight, 
  X, 
  Check,
  TrendingUp,
  Settings2,
  ImageIcon,
  ChevronLeft,
  Trash2,
  ShieldAlert,
  Info,
  Upload,
  Cpu,
  Monitor,
  Hammer,
  ClipboardCheck,
  FileText,
  Zap,
  AlertCircle,
  Award,
  CalendarDays,
  MoreVertical,
  Eye,
  Edit2,
  ExternalLink,
  ClipboardList
} from 'lucide-react';
import Image from 'next/image';
import { ProductMaster, Vendor, Machine, SystemUser, PermissionLevel } from '@/lib/types';
import { cn } from '@/lib/utils';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';

const ONBOARDING_STEPS = [
  { id: 1, label: 'Business Unit', icon: Building2, desc: 'Identify Entity' },
  { id: 2, label: 'Product Info', icon: Box, desc: 'Classify Output' },
  { id: 3, label: 'Engineering', icon: Ruler, desc: 'Technical Specs' },
  { id: 4, label: 'Manufacturing', icon: Factory, desc: 'Process Timing' },
  { id: 5, label: 'Commercial', icon: DollarSign, desc: 'Cost & Price' },
  { id: 6, label: 'Market', icon: TrendingUp, desc: 'Intelligence' },
  { id: 7, label: 'Outsourcing', icon: Target, desc: 'Strategy' },
  { id: 8, label: 'Partners', icon: Truck, desc: 'Vendor Link' },
  { id: 9, label: 'BOM', icon: Layers, desc: 'Bill of Materials' },
  { id: 10, label: 'Review', icon: ShieldCheck, desc: 'Final Commit' },
];

export function ProductRegistry({ 
  products, 
  vendors, 
  machines, 
  users, 
  onSaveProduct 
}: { 
  products: ProductMaster[], 
  vendors: Vendor[], 
  machines: Machine[], 
  users: SystemUser[],
  onSaveProduct: (p: ProductMaster) => void 
}) {
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<ProductMaster | null>(null);

  const [formData, setFormData] = useState<Partial<ProductMaster>>({
    id: '', code: '', name: '', description: '', hsn: '', gstRate: 18, uom: 'Nos', saleRate: 0, purchaseRate: 0,
    status: 'Active', businessUnit: 'Manufacturing', category: 'Component', subCategory: '', type: 'Finished Product',
    drawingNumber: '', revisionNumber: '00', customerPartNumber: '', internalPartNumber: '', material: '', materialGrade: '',
    weight: '', tolerance: '', surfaceFinish: '', application: '', industry: '', machinesRequired: [], cycleTimeSec: 0,
    setupTimeMin: 0, inspectionTimeMin: 0, assemblyTimeMin: 0, materialCost: 0, machiningCost: 0, toolingCost: 0,
    inspectionCost: 0, assemblyCost: 0, packagingCost: 0, standardCost: 0, sellingPrice: 0, marketPrice: 0,
    marginPercent: 0, annualRequirement: 0, targetIndustry: '', competitorProducts: '', competitorPrice: 0,
    forecastGrowth: '', outsourcedPercent: 0, annualOutsourcingValue: 0, outsourcingReason: [], bom: [], imageUrls: []
  });

  const filteredProducts = useMemo(() => {
    return (products || []).filter(p => (p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || p.code?.toLowerCase().includes(searchTerm.toLowerCase())));
  }, [products, searchTerm]);

  const selectedProductData = useMemo(() => {
    if (!selectedProductId) return null;
    return products.find(p => p.id === selectedProductId) || null;
  }, [selectedProductId, products]);

  const handleOpenWizard = () => {
    setEditingProductId(null);
    setFormData({
      id: '', code: '', name: '', description: '', hsn: '', gstRate: 18, uom: 'Nos', saleRate: 0, purchaseRate: 0,
      status: 'Active', businessUnit: 'Manufacturing', category: 'Component', subCategory: '', type: 'Finished Product',
      drawingNumber: '', revisionNumber: '00', customerPartNumber: '', internalPartNumber: '', material: '', materialGrade: '',
      weight: '', tolerance: '', surfaceFinish: '', application: '', industry: '', machinesRequired: [], cycleTimeSec: 0,
      setupTimeMin: 0, inspectionTimeMin: 0, assemblyTimeMin: 0, materialCost: 0, machiningCost: 0, toolingCost: 0,
      inspectionCost: 0, assemblyCost: 0, packagingCost: 0, standardCost: 0, sellingPrice: 0, marketPrice: 0,
      marginPercent: 0, annualRequirement: 0, targetIndustry: '', competitorProducts: '', competitorPrice: 0,
      forecastGrowth: '', outsourcedPercent: 0, annualOutsourcingValue: 0, outsourcingReason: [], bom: [], imageUrls: []
    });
    setWizardStep(1);
    setIsWizardOpen(true);
  };

  const handleEditProduct = (product: ProductMaster) => {
    setSelectedProductId(null);
    setEditingProductId(product.id);
    setFormData({ ...product });
    setWizardStep(1);
    setTimeout(() => setIsWizardOpen(true), 10);
  };

  const handleOpenDelete = (product: ProductMaster) => {
    setProductToDelete(product);
    setTimeout(() => setIsDeleteDialogOpen(true), 10);
  };

  const handleFinalDelete = () => {
    if (productToDelete) {
      deleteDocumentNonBlocking(doc(db, 'products', productToDelete.id));
      toast({ title: "Product Purged", variant: "destructive" });
    }
    setIsDeleteDialogOpen(false);
    setProductToDelete(null);
  };

  const handleUpdateField = (field: keyof ProductMaster, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      if (['materialCost', 'machiningCost', 'toolingCost', 'inspectionCost', 'assemblyCost', 'packagingCost'].includes(field as string)) {
        updated.standardCost = (Number(updated.materialCost) || 0) + (Number(updated.machiningCost) || 0) + (Number(updated.toolingCost) || 0) + (Number(updated.inspectionCost) || 0) + (Number(updated.assemblyCost) || 0) + (Number(updated.packagingCost) || 0);
        if (updated.sellingPrice && updated.sellingPrice > 0) updated.marginPercent = Math.round(((updated.sellingPrice - (updated.standardCost || 0)) / updated.sellingPrice) * 100);
      }
      if (field === 'sellingPrice' && updated.standardCost) updated.marginPercent = Math.round(((Number(value) - (updated.standardCost || 0)) / Number(value)) * 100);
      return updated;
    });
  };

  const handleFinishWizard = () => {
    if (!formData.name || !formData.code) { toast({ variant: "destructive", title: "Protocol Refused" }); return; }
    const finalProduct = { ...formData, id: formData.id || `PROD-${Date.now()}`, updatedAt: new Date().toISOString() } as ProductMaster;
    onSaveProduct(finalProduct);
    setIsWizardOpen(false);
  };

  const renderStepContent = () => {
    switch (wizardStep) {
      case 1:
        return (
          <div className="space-y-10 animate-in slide-in-from-right-4 duration-500">
            <RadioGroup value={formData.businessUnit ?? 'Manufacturing'} onValueChange={(v: any) => handleUpdateField('businessUnit', v)} className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {[
                { id: 'Manufacturing', label: 'Manufacturing', icon: Factory },
                { id: 'Electricals', label: 'Electricals', icon: Zap }
              ].map(bu => (
                <Label key={bu.id} className={cn("p-12 rounded-none border-2 transition-all cursor-pointer flex flex-col items-center gap-6 text-center group", formData.businessUnit === bu.id ? "border-[#001F3D] bg-blue-50/30" : "border-slate-100 bg-white")}>
                  <RadioGroupItem value={bu.id} className="sr-only" />
                  <bu.icon className="h-14 w-14" />
                  <span className="text-lg font-display font-black uppercase tracking-tight text-[#001F3D]">{bu.label}</span>
                </Label>
              ))}
            </RadioGroup>
          </div>
        );
      case 2:
        return (
          <div className="space-y-12 animate-in slide-in-from-right-4 duration-500 max-w-4xl mx-auto">
            <Card className="p-10 border-slate-200/60 shadow-xl bg-white space-y-10">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                 <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500">Product Code *</Label><Input className="h-14 bg-slate-50 border-none rounded-none font-black font-code" value={formData.code ?? ''} onChange={(e) => handleUpdateField('code', e.target.value)} /></div>
                 <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500">Product Name *</Label><Input className="h-14 bg-slate-50 border-none rounded-none font-black uppercase" value={formData.name ?? ''} onChange={(e) => handleUpdateField('name', e.target.value)} /></div>
               </div>
               <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-400">Description</Label><Textarea className="min-h-[140px] bg-slate-50/30 border-none rounded-none text-xs" value={formData.description ?? ''} onChange={(e) => handleUpdateField('description', e.target.value)} /></div>
            </Card>
          </div>
        );
      case 5:
        return (
          <div className="space-y-12 animate-in slide-in-from-right-4 duration-500 max-w-5xl mx-auto">
             <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
               <Card className="lg:col-span-7 p-10 bg-white border-slate-200 shadow-2xl rounded-none space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {[
                      { label: 'Material Cost', field: 'materialCost' },
                      { label: 'Machining Cost', field: 'machiningCost' },
                    ].map(cost => (
                      <div key={cost.field} className="space-y-3 p-5 bg-slate-50 rounded-none border border-slate-100">
                        <Label className="text-[10px] font-black uppercase text-slate-400">{cost.label}</Label>
                        <Input type="number" className="h-10 bg-transparent border-none text-lg font-display font-black" value={(formData as any)[cost.field] ?? ''} onChange={(e) => handleUpdateField(cost.field as any, e.target.value)} />
                      </div>
                    ))}
                  </div>
               </Card>
               <Card className="lg:col-span-5 p-10 bg-[#001F3D] text-white border-none shadow-2xl rounded-none">
                  <p className="text-[10px] font-black text-white/30 uppercase mb-2">Standard Cost</p>
                  <h4 className="text-6xl font-display font-black text-primary tracking-tighter">₹ {(formData.standardCost || 0).toLocaleString()}</h4>
               </Card>
             </div>
          </div>
        );
      case 10:
        return (
          <div className="space-y-12 animate-in zoom-in-95 duration-700 max-w-4xl mx-auto">
            <Card className="p-12 bg-[#001F3D] text-white border-none shadow-2xl rounded-none space-y-12">
               <h2 className="text-5xl font-display font-black tracking-tighter uppercase">{formData.name}</h2>
               <div className="p-12 bg-white text-[#001F3D] rounded-none flex items-center justify-between">
                  <span className="text-7xl font-display font-black tracking-tighter">₹ {(formData.standardCost || 0).toLocaleString()}</span>
                  <p className={cn("text-6xl font-display font-black", (formData.marginPercent ?? 0) >= 20 ? "text-emerald-500" : "text-amber-500")}>{formData.marginPercent ?? 0}%</p>
               </div>
            </Card>
          </div>
        );
      default: return <div className="text-center py-20 opacity-20"><p className="text-sm font-bold uppercase">Matrix Section Under Review</p></div>;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 font-body overflow-x-hidden">
      <header className="flex flex-col lg:flex-row justify-between items-center gap-6 px-2">
        <div className="flex flex-col gap-2">
          <h2 className="text-4xl font-display font-black text-[#001F3D] uppercase tracking-tight">Product Intelligence</h2>
        </div>
        <Button className="h-12 bg-[#001F3D] hover:bg-black text-white rounded-none px-10 font-black uppercase text-[10px] tracking-widest shadow-2xl" onClick={handleOpenWizard}>
          Initialize Product Node
        </Button>
      </header>

      <Card className="overflow-hidden border-none bg-white shadow-xl rounded-none">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-6">
          <Input placeholder="Search matrix identity..." className="h-12 w-96 bg-white border-slate-200 rounded-none text-[11px] font-black uppercase" value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} />
          <Badge variant="outline" className="bg-white border-slate-200 text-slate-400 font-bold text-[9px] h-11 px-8 uppercase rounded-none">{(products || []).length} Product Nodes Sync'd</Badge>
        </div>
        <Table className="rounded-none">
          <TableHeader className="bg-white border-b border-slate-100">
            <TableRow>
              <TableHead className="px-10 py-8 font-black text-[10px] uppercase text-slate-400">Identity Code</TableHead>
              <TableHead className="font-black text-[10px] uppercase text-slate-400">Product Identity</TableHead>
              <TableHead className="text-right font-black text-[10px] uppercase text-slate-400">Standard Cost</TableHead>
              <TableHead className="text-center font-black text-[10px] uppercase text-slate-400">State</TableHead>
              <TableHead className="text-right px-10 w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.map(p => (
              <TableRow key={p.id} className="h-28 border-b border-slate-50 hover:bg-slate-50 group">
                <TableCell className="px-10 font-code font-black text-[13px] text-primary">{p.code}</TableCell>
                <TableCell>
                   <div className="flex flex-col gap-1.5">
                      <span className="text-[15px] font-black text-[#001F3D] uppercase tracking-tight">{p.name}</span>
                      <span className="text-[9px] font-bold text-slate-300 uppercase">{p.type} • {p.businessUnit}</span>
                   </div>
                </TableCell>
                <TableCell className="text-right"><span className="font-display font-black text-xl text-[#001F3D]">₹ {p.standardCost?.toLocaleString()}</span></TableCell>
                <TableCell className="text-center"><Badge className={cn("text-[9px] font-black uppercase px-6 py-2 rounded-none", p.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400')}>{p.status}</Badge></TableCell>
                <TableCell className="text-right px-10">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-10 w-10 rounded-none"><MoreVertical className="h-5 w-5" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                      <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setTimeout(() => setSelectedProductId(p.id), 0); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Eye className="h-4 w-4" /> Profile</DropdownMenuItem>
                      <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleEditProduct(p); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit2 className="h-4 w-4" /> Edit Node</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleOpenDelete(p); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 focus:bg-red-50 focus:text-red-700 cursor-pointer"><Trash2 className="h-4 w-4" /> Delete Node</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Sheet open={!!selectedProductId} onOpenChange={(open) => !open && setSelectedProductId(null)}>
        <SheetContent className="sm:max-w-[800px] p-0 border-none shadow-2xl bg-white flex flex-col h-screen font-body overflow-hidden">
          {selectedProductData && (
            <>
              <SheetHeader className="p-10 bg-[#001F3D] text-white flex flex-row justify-between items-center shrink-0">
                 <div className="flex items-center gap-6">
                    <div className="h-20 w-20 rounded-none bg-white/10 flex items-center justify-center border-2 border-white/20">
                       <Box className="h-10 w-10 text-primary" />
                    </div>
                    <div>
                       <SheetTitle className="text-3xl font-display font-black uppercase text-white leading-none mb-2">{selectedProductData.name}</SheetTitle>
                       <SheetDescription className="text-[10px] font-bold uppercase text-white/40">Product Identity: {selectedProductData.code}</SheetDescription>
                    </div>
                 </div>
                 <Badge className="bg-emerald-500 text-white text-xl font-display font-black py-2 px-6 rounded-none">{selectedProductData.status}</Badge>
              </SheetHeader>
              <ScrollArea className="flex-1 p-10 space-y-12">
                 <div className="grid grid-cols-2 gap-8">
                    <Card className="p-8 bg-slate-50 border-none shadow-inner rounded-none space-y-6">
                       <p className="text-[9px] font-bold text-slate-400 uppercase">Standard Cost</p>
                       <p className="text-2xl font-display font-bold text-slate-900">₹ {selectedProductData.standardCost?.toLocaleString()}</p>
                    </Card>
                 </div>
                 <div className="space-y-6 bg-slate-50 p-8 rounded-none">
                    {[
                      { label: 'HSN/SAC Protocol', val: selectedProductData.hsn },
                      { label: 'Category Node', val: selectedProductData.category },
                      { label: 'Description', val: selectedProductData.description }
                    ].map(info => (
                      <div key={info.label} className="flex flex-col gap-1 border-b border-slate-200 pb-4 last:border-0">
                         <span className="text-[9px] font-bold text-slate-400 uppercase">{info.label}</span>
                         <span className="text-sm font-black uppercase text-[#001F3D]">{info.val}</span>
                      </div>
                    ))}
                 </div>
              </ScrollArea>
              <div className="p-8 border-t border-slate-100 flex justify-end gap-4 bg-white/80 backdrop-blur-md">
                 <Button variant="ghost" className="h-12 px-8 rounded-none font-bold uppercase text-[9px]" onClick={() => setSelectedProductId(null)}>Exit Matrix</Button>
                 <Button className="h-12 px-10 bg-[#001F3D] text-white rounded-none font-bold uppercase text-[9px]" onClick={() => { handleEditProduct(selectedProductData); }}>Edit Node</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
        setIsDeleteDialogOpen(open);
        if (!open) setProductToDelete(null);
      }}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 overflow-hidden rounded-none">
           <DialogHeader className="p-8 bg-red-600 text-white flex flex-row items-center gap-4 rounded-none">
              <Trash2 className="h-8 w-8" />
              <DialogTitle className="text-2xl font-display font-black uppercase">Secure Purge Protocol</DialogTitle>
           </DialogHeader>
           <div className="p-10 space-y-8 text-center">
              <p className="text-sm font-bold text-slate-700">Confirm permanent destruction of this product node from the institutional registry?</p>
              <div className="p-6 bg-slate-50 rounded-none border border-slate-100">
                 <h4 className="text-xl font-black text-red-600 uppercase leading-tight">{productToDelete?.name}</h4>
              </div>
              <div className="flex gap-4">
                 <Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Abort</Button>
                 <Button className="flex-1 bg-red-600 text-white rounded-none h-12 uppercase font-black text-[10px]" onClick={handleFinalDelete}>Delete Permanently</Button>
              </div>
           </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isWizardOpen} onOpenChange={(open) => {
        setIsWizardOpen(open);
        if (!open) setEditingProductId(null);
      }}>
        <DialogContent className="max-w-7xl h-[92vh] bg-white border-none shadow-2xl rounded-none p-0 overflow-hidden flex flex-col">
          <DialogHeader className="sr-only"><DialogTitle>Product Wizard</DialogTitle></DialogHeader>
          <div className="flex-1 flex overflow-hidden">
            <div className="w-[340px] bg-slate-900 p-12 border-r border-slate-800 flex flex-col justify-between shrink-0 relative overflow-hidden rounded-none">
              <div className="space-y-12 relative z-10">
                <div className="p-5 bg-primary rounded-none w-fit shadow-xl"><Box className="h-10 w-10 text-[#001F3D]" /></div>
                <div className="space-y-5">
                  {ONBOARDING_STEPS.map((s) => (
                    <div key={s.id} className="flex items-center gap-6 group cursor-pointer relative" onClick={() => setWizardStep(s.id)}>
                      <div className={cn("h-9 w-9 rounded-none flex items-center justify-center text-[11px] font-black border-2 transition-all duration-700 z-10", wizardStep === s.id ? "bg-white border-white text-slate-900" : wizardStep > s.id ? "bg-emerald-500 border-emerald-500 text-white" : "bg-slate-800 border-slate-700 text-slate-500")}>{wizardStep > s.id ? <Check className="h-4 w-4" /> : s.id}</div>
                      <div className="flex flex-col"><span className={cn("text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-700", wizardStep === s.id ? "text-white" : "text-slate-500")}>{s.label}</span></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex-1 flex flex-col bg-white overflow-hidden rounded-none">
              <header className="p-12 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/30">
                <h3 className="text-4xl font-display font-black text-[#001F3D] uppercase tracking-tighter">{ONBOARDING_STEPS[wizardStep - 1].label}</h3>
                <Button variant="ghost" size="icon" onClick={() => setIsWizardOpen(false)} className="rounded-none h-14 w-14 text-slate-300 hover:text-red-500 transition-all"><X className="h-10 w-10" /></Button>
              </header>
              <ScrollArea className="flex-1 p-12 lg:p-24">{renderStepContent()}</ScrollArea>
              <footer className="p-10 border-t border-slate-100 flex justify-between bg-slate-50/50 backdrop-blur-xl shrink-0">
                <Button variant="ghost" disabled={wizardStep === 1} className="rounded-none h-16 px-12 font-black uppercase text-[11px]" onClick={() => setWizardStep(s => s - 1)}><ChevronLeft className="mr-3 h-6 w-6" /> Protocol Prev</Button>
                <div className="flex gap-6">
                  <Button variant="ghost" className="rounded-none h-16 px-12 font-black uppercase text-[11px]" onClick={() => setIsWizardOpen(false)}>Abort</Button>
                  <Button className="h-16 bg-[#001F3D] text-white rounded-none px-20 font-black uppercase text-[11px] shadow-2xl" onClick={() => wizardStep === 10 ? handleFinishWizard() : setWizardStep(s => s + 1)}>
                    {wizardStep === 10 ? 'Synchronize Identity Matrix' : 'Next Node Authorization'} <ChevronRight className="h-6 w-6" />
                  </Button>
                </div>
              </footer>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

