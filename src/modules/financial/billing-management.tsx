
"use client";

import { useState, useMemo, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  ShoppingCart, 
  Truck, 
  Building2, 
  Receipt, 
  Plus,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  X,
  Trash2,
  Calendar,
  Save,
  Search,
  Filter,
  FileBarChart,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Clock,
  Briefcase,
  PlusCircle,
  Calculator,
  Landmark,
  ClipboardList,
  FileBadge,
  PackageSearch,
  Target,
  DollarSign,
  BrainCircuit,
  Printer,
  Copy,
  MoreVertical,
  MoreVertical as Dots,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  ArrowLeft,
  Upload,
  Download,
  Link2,
  Info,
  Package,
  Box,
  Zap,
  RotateCcw,
  Settings2,
  RefreshCw,
  Maximize2,
  Send,
  User,
  UserCheck,
  History,
  Contact,
  CreditCard,
  FileSpreadsheet,
  Users,
  ImageIcon,
  Image as LucideImage,
  Lock,
  History as RevisionIcon,
  Loader2,
  FileDown,
  AlignLeft,
  AlignCenter,
  Type,
  Columns,
  QrCode,
  Eye,
  EyeOff,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import { Customer, Vendor, BillingRecord, Order, SystemUser, PermissionLevel, UISettings, BillingLineItem, InventoryItem, ViewType, NumberSeries, ProductMaster, JobWork, BillingTemplate, AdditionalCharge } from '@/lib/types';
import { cn, getFinancialYear, formatDocNumber } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { DatePicker } from '@/components/ui/date-picker';
import { Textarea } from '@/components/ui/textarea';
import { 
  parseISO, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval, 
  format, 
  startOfToday, 
  getDaysInMonth,
  getDate,
  isValid,
  subMonths,
  isAfter
} from 'date-fns';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking, useFirebase } from '@/firebase';
import { doc, runTransaction, collection, query, where, getDocs } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Area, AreaChart, ResponsiveContainer, YAxis, CartesianGrid, Tooltip as ChartTooltip, BarChart, Bar } from 'recharts';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';

const DOCUMENT_TYPES = [
  { id: 'quotation', label: 'QUOTATION', icon: Box, prefix: 'QT' },
  { id: 'proforma', label: 'PROFORMA', icon: FileCheck, prefix: 'PFI' },
  { id: 'invoice', label: 'SALE INV', icon: FileText, prefix: 'INV' },
  { id: 'purchase_invoice', label: 'PUR INV', icon: ShoppingCart, prefix: 'PI' },
  { id: 'delivery_challan', label: 'CHALLAN', icon: Truck, prefix: 'DC' },
  { id: 'purchase_order', label: 'PUR ORDER', icon: FileBadge, prefix: 'PO' },
  { id: 'sale_order', label: 'SALE ORDER', icon: FileSpreadsheet, prefix: 'SO' },
  { id: 'credit_note', label: 'CR NOTE', icon: ArrowDownLeft, prefix: 'CN' },
  { id: 'debit_note', label: 'DB NOTE', icon: ArrowUpRight, prefix: 'DN' },
  { id: 'inward_payment', label: 'INWARD PAY', icon: ArrowDownLeft, prefix: 'REC' },
  { id: 'outward_payment', label: 'OUTWARD PAY', icon: ArrowUpRight, prefix: 'PAY' },
];

const DEFAULT_NUMBER_SERIES: NumberSeries = {
  prefix: '',
  startingNumber: 1,
  currentNumber: 0,
  length: 3,
  fyFormat: 'YY-YY',
  separator: '-',
  resetEveryFY: true,
  manualOverride: false,
};

function numberToWords(num: number): string {
  if (num === 0) return "ZERO RUPEES ONLY";
  const single = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const double = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  
  function convert(n: number): string {
    if (n < 20) return single[n];
    if (n < 100) return double[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + single[n % 10] : "");
    if (n < 1000) {
      const remainder = n % 100;
      return single[Math.floor(n / 100)] + " HUNDRED" + (remainder !== 0 ? " AND " + convert(remainder) : "");
    }
    if (n < 100000) {
      const remainder = n % 1000;
      return convert(Math.floor(n / 1000)) + " THOUSAND" + (remainder !== 0 ? " " + convert(remainder) : "");
    }
    if (n < 10000000) {
      const remainder = n % 100000;
      return convert(Math.floor(n / 100000)) + " LAKH" + (remainder !== 0 ? " " + convert(remainder) : "");
    }
    const remainder = n % 10000000;
    return convert(Math.floor(n / 10000000)) + " CRORE" + (remainder !== 0 ? " " + convert(remainder) : "");
  }
  
  return (convert(Math.floor(num)) + " RUPEES ONLY").trim().replace(/\s+/g, ' ');
}

const FullPageEditor = ({
  formData,
  setFormData,
  readOnly,
  isGeneratingPDF,
  handleExportPDF,
  handleSave,
  customers,
  products,
  uiSettings,
  activeTab,
  canApprove,
  setIsHistoryOpen,
  setHistoryBaseNumber,
  isSaving
}: {
  formData: Partial<BillingRecord>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<BillingRecord>>>;
  readOnly: boolean;
  isGeneratingPDF: boolean;
  handleExportPDF: () => void;
  handleSave: () => void;
  customers: Customer[];
  products: ProductMaster[];
  uiSettings: UISettings;
  activeTab: string;
  canApprove: boolean;
  setIsHistoryOpen: (b: boolean) => void;
  setHistoryBaseNumber: (n: string) => void;
  isSaving: boolean;
}) => {
  const { toast } = useToast();

  const isRevisionMode = useMemo(() => {
    return (formData.revisionNumber && parseInt(formData.revisionNumber) > 0) || formData.status === 'REVISION CHANGE';
  }, [formData.revisionNumber, formData.status]);

  const totalQuotationVal = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0);
  }, [formData.items]);

  const totalTax = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total * (i.gstRate/100)), 0);
  }, [formData.items]);

  const totalAdditionalChargesValue = useMemo(() => {
    return (formData.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0);
  }, [formData.additionalChargesList]);

  const grandTotal = useMemo(() => {
    let total = totalQuotationVal + totalTax;
    total += totalAdditionalChargesValue;
    total += (formData.tcsAmount || 0);
    total -= (formData.discountTotal || 0);
    if (formData.isRoundOffActive) {
      return Math.round(total);
    }
    return total;
  }, [totalQuotationVal, totalTax, totalAdditionalChargesValue, formData.tcsAmount, formData.discountTotal, formData.isRoundOffActive]);

  useEffect(() => {
    setFormData(prev => ({ ...prev, amount: grandTotal }));
  }, [grandTotal, setFormData]);

  const calculateLineTotal = (item: Partial<BillingLineItem>) => {
    const qty = item.qty || 0;
    const price = item.price || 0;
    const disc = isRevisionMode ? (item.discount || 0) : 0;
    const gross = qty * price;
    const discountAmt = item.discountType === 'percentage' ? (gross * disc / 100) : disc;
    return gross - discountAmt;
  };

  const handleUpdateItem = (idx: number, updates: Partial<BillingLineItem>) => {
    const newItems = [...(formData.items || [])];
    const updatedItem = { ...newItems[idx], ...updates };
    updatedItem.total = calculateLineTotal(updatedItem);
    newItems[idx] = updatedItem as BillingLineItem;
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleAddItem = () => {
    const newItem: BillingLineItem = {
      id: Math.random().toString(36).substr(2, 9),
      description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage' as any, gstRate: 18, total: 0
    };
    setFormData(prev => ({ ...prev, items: [...(prev.items || []), newItem] }));
  };

  const handleRemoveItem = (idx: number) => {
    if (window.confirm("Are you sure you want to remove this item?")) {
      const newItems = (formData.items || []).filter((_, i) => i !== idx);
      setFormData(prev => ({ ...prev, items: newItems }));
    }
  };

  const handleAddCharge = () => {
    const newCharge: AdditionalCharge = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'TRANSPORT',
      amount: 0
    };
    setFormData(prev => ({ 
      ...prev, 
      additionalChargesList: [...(prev.additionalChargesList || []), newCharge] 
    }));
  };

  const handleUpdateCharge = (idx: number, updates: Partial<AdditionalCharge>) => {
    const newCharges = [...(formData.additionalChargesList || [])];
    newCharges[idx] = { ...newCharges[idx], ...updates };
    setFormData(prev => ({ ...prev, additionalChargesList: newCharges }));
  };

  const handleRemoveCharge = (idx: number) => {
    const newCharges = (formData.additionalChargesList || []).filter((_, i) => i !== idx);
    setFormData(prev => ({ ...prev, additionalChargesList: newCharges }));
  };

  const handleImageUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 200000) {
        toast({ variant: "destructive", title: "Matrix Overflow", description: "Technical attachment exceeds 200KB limit." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        handleUpdateItem(idx, { imageUrl: reader.result as string });
        toast({ title: "Attachment Cached" });
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (formData.status === 'Completed' && uiSettings.autoApplySignature) {
      const updates: any = {};
      if (!formData.signatorySignature && uiSettings.signatorySignature) updates.signatorySignature = uiSettings.signatorySignature;
      if (!formData.signatoryName && uiSettings.signatoryName) updates.signatoryName = uiSettings.signatoryName;
      if (!formData.signatoryDesignation && uiSettings.signatoryDesignation) updates.signatoryDesignation = uiSettings.signatoryDesignation;
      
      if (Object.keys(updates).length > 0) {
        setFormData(prev => ({ ...prev, ...updates }));
      }
    }
  }, [formData.status, uiSettings, setFormData]);

  const logo = formData.companyLogo || uiSettings.brandLogo;
  const cName = formData.companyName || uiSettings.erpCompanyName;
  const tagline = formData.companyTagline || uiSettings.erpTagline;
  const l1 = formData.companyAddress || uiSettings.erpAddress;
  const city = formData.companyCity || uiSettings.erpCity;
  const state = formData.companyState || uiSettings.erpState;
  const pin = formData.companyPinCode || uiSettings.erpPinCode;
  const gst = formData.companyGst || uiSettings.erpGstNumber;
  const phone = formData.companyPhone || uiSettings.erpContactNumber;
  const email = formData.companyEmail || uiSettings.erpEmail;
  const web = formData.companyWebsite || uiSettings.erpWebsite;

  return (
    <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen animate-in fade-in duration-300 pb-20 font-body">
      <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary">
              {formData.revisionNumber && parseInt(formData.revisionNumber) > 0 ? `REVISION R${formData.revisionNumber}` : 'ORIGINAL PROTOCOL R00'}
            </span>
            <h2 className="text-lg font-display font-bold uppercase leading-none">{activeTab.replace('_', ' ')} Editor</h2>
          </div>
          {(formData.parentNumber || (formData.revisionNumber && parseInt(formData.revisionNumber) > 0)) && (
            <Button 
              variant="outline" 
              size="sm" 
              className="h-8 bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-lg text-[9px] font-bold uppercase tracking-widest gap-2"
              onClick={() => { setHistoryBaseNumber(formData.parentNumber || formData.number!); setIsHistoryOpen(true); }}
            >
              <RevisionIcon className="h-3 w-3" /> Protocol History
            </Button>
          )}
        </div>
        <div className="flex gap-3">
           <Button disabled={isGeneratingPDF} className="bg-[#00E5A8] hover:bg-emerald-600 text-[#001F3D] h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleExportPDF}>
             {isGeneratingPDF ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} PDF
           </Button>
           {!readOnly && (
             <Button disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl" onClick={handleSave}>
               {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />} Save
             </Button>
           )}
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full p-6 space-y-6">
        <Card className="p-8 md:p-10 border-slate-200 shadow-sm rounded-none bg-white relative overflow-hidden">
           <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px' }} />
           <div className="flex flex-col md:flex-row justify-between items-start gap-8 relative z-10">
              <div className="flex gap-8 items-start">
                 {logo && (
                   <div className="h-24 w-24 bg-white border border-slate-100 p-2 rounded-none flex items-center justify-center shadow-sm shrink-0">
                      <img src={logo} alt="Logo" className="max-h-full max-w-full object-contain" />
                   </div>
                 )}
                 <div className="space-y-1">
                    <h1 className="text-2xl md:text-3xl font-display font-black uppercase text-[#001F3D] tracking-tighter leading-none">{cName || 'DATUM AXIS'}</h1>
                    <p className="text-[10px] font-bold text-primary uppercase tracking-[0.3em] mt-1">{tagline}</p>
                    <div className="text-[10px] text-slate-500 max-w-md mt-4 font-medium uppercase leading-relaxed space-y-0.5">
                       <p className="font-bold text-slate-800">{l1}</p>
                       <p>{city}, {state} {pin}</p>
                       {gst && <p className="font-black text-[#001F3D] pt-2">GSTIN: {gst}</p>}
                    </div>
                 </div>
              </div>
              <div className="text-right space-y-1 mt-2 md:mt-0 shrink-0">
                 <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contact: <span className="text-slate-900">{phone || '---'}</span></p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email: <span className="text-slate-900">{email || '---'}</span></p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Web: <span className="text-blue-600">{web || '---'}</span></p>
                 </div>
              </div>
           </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
             <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Customer Identity</h3>
             <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Account M/S.<span className="text-red-500">*</span></Label>
                  <Select disabled={readOnly} value={formData.customerId} onValueChange={(id) => { 
                    const c = customers.find(x => x.id === id); 
                    setFormData(prev => ({ 
                      ...prev, 
                      customerId: id, 
                      customerName: c?.name || '', 
                      contactPerson: c?.contactPerson || '', 
                      phoneNo: c?.contactNumber || '', 
                      gstNumber: c?.gstNumber || '',
                      address: c?.address || '',
                      shipTo: c?.shippingAddress || c?.address || '',
                      shippingSameAsBilling: true
                    })); 
                  }}>
                    <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                      <SelectValue placeholder="Identify Account..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                      {customers.map(c => <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase py-3">{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
             </div>
          </Card>

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
             <div className="flex justify-between items-center mb-6">
               <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Address Matrix</h3>
               <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">Same as Billing</span>
                  <Switch 
                    checked={formData.shippingSameAsBilling} 
                    onCheckedChange={(v) => {
                      const updates: any = { shippingSameAsBilling: v };
                      if (v) updates.shipTo = formData.address;
                      setFormData(prev => ({...prev, ...updates}));
                    }} 
                    disabled={readOnly} 
                    className="scale-75"
                  />
               </div>
             </div>
             <Textarea 
               readOnly={readOnly} 
               className="bg-slate-50 border-none rounded-xl text-xs min-h-[100px] font-medium uppercase shadow-inner" 
               value={formData.address} 
               onChange={(e)=>{
                 const val = e.target.value;
                 const updates: any = { address: val };
                 if (formData.shippingSameAsBilling) updates.shipTo = val;
                 setFormData(prev => ({...prev, ...updates}));
               }} 
             />
          </Card>

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
             <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Document Metadata</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Doc. Number</Label>
                  <Input readOnly className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold text-center font-code" value={formData.number} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Issue Date</Label>
                  <DatePicker disabled={readOnly} value={formData.date} onChange={(val)=>setFormData(prev => ({...prev, date: val}))} className="h-10" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Validity Date</Label>
                  <DatePicker disabled={readOnly} value={formData.dueDate} onChange={(val)=>setFormData(prev => ({...prev, dueDate: val}))} className="h-10" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Status</Label>
                  <Select disabled={readOnly} value={formData.status} onValueChange={(v)=>setFormData(prev => ({...prev, status: v}))}>
                    <SelectTrigger className={cn("h-10 border-none rounded-xl text-[10px] font-black uppercase shadow-sm", formData.status === 'REVISION CHANGE' && 'bg-amber-50 text-amber-700 border-amber-200')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                       <SelectItem value="Draft">Draft</SelectItem>
                       {formData.number && (formData.revisionNumber || formData.parentNumber) && <SelectItem value="REVISION CHANGE" className="text-amber-600 font-bold">REVISION CHANGE</SelectItem>}
                       <SelectItem value="Pending Approval">Pending Approval</SelectItem>
                       <SelectItem value="Completed" disabled={!canApprove}>Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
             </div>
          </Card>
        </div>

        <Card className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-50 dark:border-border bg-slate-50/50 flex justify-between items-center no-print">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Product / Service Matrix</h3>
            <Button disabled={readOnly} variant="ghost" size="sm" className="h-8 text-[8px] font-black uppercase tracking-widest text-primary gap-2 hover:bg-primary/5" onClick={handleAddItem}>
              <Plus className="h-3 w-3" /> Append Item
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-border text-[8px] font-black uppercase text-slate-400">
                  <th className="py-3 px-4 w-12 text-center border-r dark:border-border">SR.</th>
                  <th className="py-3 px-4 w-24 text-center border-r dark:border-border">IMAGE</th>
                  <th className="py-3 px-4 border-r dark:border-border">IDENTITY & DESCRIPTION</th>
                  <th className="py-3 px-4 w-32 border-r dark:border-border">HSN/SAC</th>
                  <th className="py-3 px-4 w-24 text-center border-r dark:border-border">QTY.</th>
                  <th className="py-3 px-4 w-32 text-center border-r dark:border-border">RATE</th>
                  {isRevisionMode && <th className="py-3 px-4 w-24 text-center border-r dark:border-border">DISC %</th>}
                  <th className="py-3 px-4 w-32 text-center border-r dark:border-border">TAX (IGST)</th>
                  <th className="py-3 px-4 w-32 text-right border-r dark:border-border">TOTAL</th>
                  <th className="py-3 px-4 w-16 text-center no-print">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {(formData.items || []).map((item, idx) => (
                  <tr key={item.id} className="border-b border-slate-100 dark:border-border hover:bg-slate-50/50 align-top">
                    <td className="text-center py-6 border-r dark:border-border text-[10px] font-bold text-slate-300">{idx + 1}</td>
                    
                    <td className="p-4 border-r dark:border-border">
                       <div className="flex flex-col items-center gap-2">
                          <div className="h-16 w-16 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-center overflow-hidden shadow-inner relative group">
                             {item.imageUrl ? <img src={item.imageUrl} alt="" className="max-h-full max-w-full object-contain" /> : <LucideImage className="h-6 w-6 text-slate-200" />}
                             {!readOnly && (
                               <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center no-print">
                                  <label className="cursor-pointer"><Upload className="h-4 w-4 text-white" /><input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(idx, e)} /></label>
                               </div>
                             )}
                          </div>
                       </div>
                    </td>

                    <td className="p-4 border-r dark:border-border space-y-3">
                      <Select disabled={readOnly} value={item.productId} onValueChange={(pId) => {
                        const p = products.find(x => x.id === pId);
                        handleUpdateItem(idx, { 
                          productId: pId, 
                          description: p?.description || '', 
                          hsn: p?.hsn || '', 
                          price: p?.saleRate || 0, 
                          imageUrl: p?.imageUrls?.[0] || p?.imageUrl || '',
                          gstRate: p?.gstRate || 18 
                        });
                      }}>
                        <SelectTrigger className="border-none bg-slate-50 h-10 text-[11px] font-black uppercase rounded-lg shadow-inner focus:ring-0">
                          <SelectValue placeholder="Identify Product..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                           {products.map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase py-2">{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Textarea 
                        readOnly={readOnly}
                        placeholder="Technical specification..."
                        className="min-h-[80px] bg-white border-slate-100 text-[10px] font-medium leading-relaxed resize-none focus-visible:ring-primary/20"
                        value={item.description}
                        onChange={(e) => handleUpdateItem(idx, { description: e.target.value })}
                      />
                    </td>

                    <td className="p-4 border-r dark:border-border"><Input readOnly className="border-none bg-transparent h-10 text-center text-[10px] font-code" value={item.hsn} /></td>
                    <td className="p-4 border-r dark:border-border"><Input readOnly={readOnly} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner" value={item.qty} onChange={(e) => handleUpdateItem(idx, { qty: Number(e.target.value) })} /></td>
                    <td className="p-4 border-r dark:border-border"><Input readOnly={readOnly} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner" value={item.price} onChange={(e) => handleUpdateItem(idx, { price: Number(e.target.value) })} /></td>
                    
                    {isRevisionMode && (
                      <td className="p-4 border-r dark:border-border">
                        <Input readOnly={readOnly} type="number" className="h-10 bg-emerald-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner text-emerald-700" value={item.discount} onChange={(e) => handleUpdateItem(idx, { discount: Number(e.target.value) })} />
                      </td>
                    )}

                    <td className="p-4 border-r dark:border-border">
                      <Select disabled={readOnly} value={item.gstRate.toString()} onValueChange={(val)=> handleUpdateItem(idx, { gstRate: Number(val) })}>
                          <SelectTrigger className="border-none bg-transparent h-10 text-[10px] font-bold text-center"><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="0">0%</SelectItem><SelectItem value="5">5%</SelectItem><SelectItem value="12">12%</SelectItem><SelectItem value="18">18%</SelectItem><SelectItem value="28">28%</SelectItem></SelectContent>
                       </Select>
                    </td>
                    <td className="p-4 text-right text-[11px] font-black text-[#001F3D] py-6 border-r dark:border-border">₹ {item.total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="p-4 text-center no-print">{!readOnly && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500 transition-all" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-4 w-4" /></Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
             <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Commercial Terms</h3>
                  <Select disabled={readOnly} value={formData.termsTemplateId} onValueChange={(tId) => {
                    const t = (uiSettings.commercialTemplates || []).find(x => x.id === tId);
                    if (t) setFormData(prev => ({ ...prev, terms: t.content, termsTemplateId: tId, termsTemplateName: t.name }));
                  }}>
                    <SelectTrigger className="h-8 w-48 bg-slate-50 border-none rounded-lg text-[9px] font-bold uppercase shadow-inner">
                      <SelectValue placeholder="Protocol Template..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                       {(uiSettings.commercialTemplates || []).filter(t => t.documentGroup === 'quotation' && t.isActive !== false).map(t => (
                         <SelectItem key={t.id} value={t.id} className="text-[9px] font-bold uppercase py-2">{t.name}</SelectItem>
                       ))}
                    </SelectContent>
                  </Select>
                </div>
                <Textarea readOnly={readOnly} className="min-h-[250px] bg-slate-50 dark:bg-slate-900 border-none text-[10px] font-medium leading-relaxed shadow-inner" value={formData.terms} onChange={(e) => setFormData(prev => ({...prev, terms: e.target.value}))} />
             </Card>

             <Card className="p-8 bg-slate-50 dark:bg-slate-900 border-none rounded-3xl shadow-inner space-y-8">
                <div className="flex items-center gap-3 border-l-4 border-emerald-500 pl-4">
                   <Landmark className="h-5 w-5 text-emerald-600" />
                   <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">Settlement Matrix (Bank Details)</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div className="space-y-1"><p className="text-[8px] font-black uppercase text-slate-400">Beneficiary</p><p className="text-sm font-black text-slate-700 dark:text-white uppercase">{formData.erpBankAccountHolder || '---'}</p></div>
                   <div className="space-y-1"><p className="text-[8px] font-black uppercase text-slate-400">Institutional Bank</p><p className="text-sm font-black text-slate-700 dark:text-white uppercase">{formData.erpBankName || '---'}</p></div>
                   <div className="space-y-1"><p className="text-[8px] font-black uppercase text-slate-400">Account Number</p><p className="text-sm font-black text-primary font-code">{formData.erpBankAccountNumber || '---'}</p></div>
                   <div className="space-y-1"><p className="text-[8px] font-black uppercase text-slate-400">IFSC Protocol</p><p className="text-sm font-black text-primary font-code uppercase">{formData.erpBankIFSC || '---'}</p></div>
                </div>
             </Card>
          </div>

          <div className="lg:col-span-5 space-y-6">
             <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl space-y-6">
                <div className="flex items-center justify-between border-b pb-4">
                  <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest flex items-center gap-2">
                    <Receipt className="h-4 w-4" /> Financial Summary
                  </h3>
                  {!readOnly && (
                    <Button variant="ghost" size="sm" onClick={handleAddCharge} className="h-7 text-[8px] font-black uppercase text-primary gap-1.5 hover:bg-primary/5">
                      <PlusCircle className="h-3 w-3" /> Add Charge
                    </Button>
                  )}
                </div>

                <div className="space-y-4">
                  {(formData.additionalChargesList || []).map((charge, cIdx) => (
                    <div key={charge.id} className="grid grid-cols-12 gap-3 items-end group animate-in slide-in-from-right-2 duration-300">
                      <div className="col-span-4 space-y-1">
                        <Label className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Type</Label>
                        <Select disabled={readOnly} value={charge.type} onValueChange={(val: any) => handleUpdateCharge(cIdx, { type: val })}>
                          <SelectTrigger className="h-9 bg-slate-50 border-none rounded-lg text-[10px] font-bold uppercase shadow-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl shadow-2xl">
                            <SelectItem value="TRANSPORT" className="text-[10px] font-bold uppercase">TRANSPORT</SelectItem>
                            <SelectItem value="PACKING" className="text-[10px] font-bold uppercase">PACKING</SelectItem>
                            <SelectItem value="LIFTING" className="text-[10px] font-bold uppercase">LIFTING</SelectItem>
                            <SelectItem value="OTHER" className="text-[10px] font-bold uppercase">OTHER</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-4 space-y-1">
                        <Label className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Description / Note</Label>
                        <Input 
                          readOnly={readOnly}
                          className="h-9 bg-slate-50 border-none rounded-lg text-[10px] font-medium" 
                          placeholder="Note..." 
                          value={charge.description || ''} 
                          onChange={(e) => handleUpdateCharge(cIdx, { description: e.target.value })}
                        />
                      </div>
                      <div className="col-span-3 space-y-1">
                        <Label className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Amount (₹)</Label>
                        <Input 
                          readOnly={readOnly}
                          type="number" 
                          className="h-9 bg-slate-50 border-none rounded-lg text-[10px] font-black text-right shadow-inner" 
                          value={charge.amount} 
                          onChange={(e) => handleUpdateCharge(cIdx, { amount: Number(e.target.value) })}
                        />
                      </div>
                      <div className="col-span-1 pb-1">
                        {!readOnly && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500" onClick={() => handleRemoveCharge(cIdx)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {(formData.additionalChargesList || []).length > 0 && (
                    <div className="flex justify-between items-center py-3 border-y border-dashed border-slate-100 bg-slate-50/30 px-2">
                       <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Surcharge</span>
                       <span className="text-sm font-display font-black text-[#001F3D]">₹ {totalAdditionalChargesValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-4">
                   <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Sub Total (Excl. Tax)</span><span>₹ {totalQuotationVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                   <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Total GST Matrix</span><span>₹ {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                   
                   <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-6 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary shadow-inner">
                      <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">Grand Total</span>
                      <span className="text-2xl font-display font-black text-[#001F3D] dark:text-primary mr-4">₹ {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                   </div>

                   <div className="pt-4 space-y-1">
                      <p className="text-[9px] font-black uppercase text-slate-300 tracking-widest">Transcription Protocol</p>
                      <p className="text-[10px] font-black uppercase text-[#001F3D] dark:text-primary leading-relaxed">{numberToWords(grandTotal)}</p>
                   </div>
                </div>
             </Card>

             <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-3xl space-y-6">
                <div className="flex items-center gap-3 border-l-4 border-slate-300 pl-4">
                   <UserCheck className="h-5 w-5 text-slate-400" />
                   <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">Authorized Signatory</h4>
                </div>
                <div className="flex flex-col items-center justify-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                   {formData.status === 'Completed' && formData.signatorySignature ? (
                      <div className="flex flex-col items-center gap-6 animate-in zoom-in-95 duration-500">
                         <img src={formData.signatorySignature} className="max-h-24 object-contain mix-blend-multiply" alt="Authorized Signature" />
                         <div className="text-center space-y-1">
                            <p className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{formData.signatoryName}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{formData.signatoryDesignation}</p>
                         </div>
                      </div>
                   ) : (
                      <div className="flex flex-col items-center gap-4 opacity-20">
                         <Lock className="h-10 w-10 text-slate-400" />
                         <p className="text-[8px] font-black uppercase tracking-widest">Signature Locked Pending Approval</p>
                         <p className="text-[10px] font-bold uppercase text-[#001F3D] mt-2">{formData.signatoryName || 'AUTHORIZED_SIGNATORY'}</p>
                      </div>
                   )}
                </div>
             </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export function BillingManagement({ 
  currentUser, customers, vendors, records, orders, users, inventory, products, permissions, 
  onSaveRecord, onDeleteRecord, uiSettings, initialTab = 'invoice',
  jobWorks, onNavigateToJobWork, onNavigateToWorkOrder
}: BillingManagementProps) {
  const { auth, user, firestore: db, isOnline } = useFirebase();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyBaseNumber, setHistoryBaseNumber] = useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1);
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<BillingRecord | null>(null);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);

  const currentTabPermission = useMemo(() => {
    const mapping: Record<string, string> = {
      'quotation': 'billing-quotation',
      'invoice': 'billing-invoice',
      'purchase_order': 'billing-po',
      'delivery_challan': 'billing-dc',
      'proforma': 'billing-proforma',
      'inward_payment': 'billing-inward',
      'outward_payment': 'billing-outward'
    };
    const key = mapping[activeTab] || 'billing';
    return permissions[key] || 'none';
  }, [activeTab, permissions]);

  const readOnly = currentTabPermission === 'read';

  const [formData, setFormData] = useState<Partial<BillingRecord>>({});

  const masterAdminRecord = useMemo(() => users.find(u => u.role === 'Master Admin' || u.id === 'admin-master-node'), [users]);

  // Unified stats calculation node
  const summaryStats = useMemo(() => {
    const tabRecords = records.filter(r => r.type === activeTab);
    
    // Group by base number to get latest revisions for summary stats
    const latestRevs: Record<string, BillingRecord> = {};
    tabRecords.forEach(r => {
      const base = r.parentNumber || r.number || r.id;
      const rev = parseInt(r.revisionNumber || '0');
      if (!latestRevs[base] || parseInt(latestRevs[base].revisionNumber || '0') < rev) {
        latestRevs[base] = r;
      }
    });

    const items = Object.values(latestRevs);
    
    let totalValuation = 0;
    let pendingCount = 0;
    let settledCount = 0;

    items.forEach(r => {
      // Robust Amount Processing
      const amt = Number(r.amount) || 0;
      if (amt > 0) {
        totalValuation += amt;
      } else if (r.items && r.items.length > 0) {
        // High-Fidelity Fallback: Calculate from items matrix
        const calcAmt = r.items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
        totalValuation += calcAmt;
      }

      // Case-Insensitive Status Protocol
      const s = (r.status || '').toLowerCase();
      if (s === 'paid' || s === 'completed' || s === 'authorized' || s === 'settled') {
        settledCount++;
      } else {
        pendingCount++;
      }
    });

    return {
      total: items.length,
      valuation: totalValuation,
      pending: pendingCount,
      settled: settledCount
    };
  }, [records, activeTab]);

  const filteredRecords = useMemo(() => {
    const tabRecords = records.filter(r => r.type === activeTab);
    const latestRevs: Record<string, BillingRecord> = {};
    tabRecords.forEach(r => {
      const baseNumber = r.parentNumber || r.number;
      const currentRev = parseInt(r.revisionNumber || '0');
      if (!latestRevs[baseNumber] || parseInt(latestRevs[baseNumber].revisionNumber || '0') < currentRev) {
        latestRevs[baseNumber] = r;
      }
    });
    return Object.values(latestRevs).filter(r => {
      const matchesSearch = (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [records, activeTab, searchTerm]);

  useEffect(() => { setActiveTab(initialTab); }, [initialTab]);

  const handleOpenForm = (type: string, record?: BillingRecord) => {
    if (record) {
      setEditingRecordId(record.id);
      setFormData({ 
        ...record, 
        additionalChargesList: record.additionalChargesList || [],
        shippingSameAsBilling: record.shippingSameAsBilling ?? (record.shipTo === record.address),
        signatoryName: record.signatoryName || uiSettings.signatoryName || '',
        signatoryDesignation: record.signatoryDesignation || uiSettings.signatoryDesignation || '',
        signatorySignature: record.signatorySignature || (uiSettings.autoApplySignature ? (uiSettings.signatorySignature || '') : ''),
        companyLogo: record.companyLogo || uiSettings.brandLogo || '',
        companyName: record.companyName || uiSettings.erpCompanyName || '',
        companyTagline: record.companyTagline || uiSettings.erpTagline || '',
        companyAddress: record.companyAddress || uiSettings.erpAddress || '',
        companyAddress2: record.companyAddress2 || uiSettings.erpAddress2 || '',
        companyCity: record.companyCity || uiSettings.erpCity || '',
        companyState: record.companyState || uiSettings.erpState || '',
        companyPinCode: record.companyPinCode || uiSettings.erpPinCode || '',
        companyGst: record.companyGst || uiSettings.erpGstNumber || '',
        companyPan: record.companyPan || uiSettings.erpPanNumber || '',
        companyPhone: record.companyPhone || uiSettings.erpContactNumber || '',
        companyEmail: record.companyEmail || uiSettings.erpEmail || '',
        companyWebsite: record.companyWebsite || uiSettings.erpWebsite || '',
        erpBankName: record.erpBankName || uiSettings.erpBankName || '',
        erpBankAccountHolder: record.erpBankAccountHolder || uiSettings.erpBankAccountHolder || '',
        erpBankAccountNumber: record.erpBankAccountNumber || uiSettings.erpBankAccountNumber || '',
        erpBankIFSC: record.erpBankIFSC || uiSettings.erpBankIFSC || '',
        erpBankBranch: record.erpBankBranch || uiSettings.erpBankBranch || ''
      });
    } else {
      setEditingRecordId(null);
      const fy = getFinancialYear();
      const seriesKey = `${type}_${fy}`;
      const series = uiSettings.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC' };
      const nextNum = (series.currentNumber || 0) + 1;
      const generatedNumber = formatDocNumber(series.prefix, nextNum, series.length, fy);
      const defaultTemplate = (uiSettings.commercialTemplates || []).find(t => t.documentGroup === type && t.isDefault && t.isActive !== false);
      setFormData({
        id: '', 
        type, customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
        number: `${generatedNumber} (PROVISIONAL)`, status: 'Draft', 
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage' as any, gstRate: 18, total: 0 }],
        additionalChargesList: [],
        subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0, roundOff: 0, notes: '', 
        terms: defaultTemplate?.content || '', termsTemplateId: defaultTemplate?.id || '', 
        quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
        placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
        revCharge: 'No', isRoundOffActive: false, tcsRate: 0, tcsAmount: 0, shippingSameAsBilling: true,
        revisionNumber: '00', parentNumber: '', dueDate: '',
        erpBankName: uiSettings.erpBankName || '', erpBankAccountHolder: uiSettings.erpBankAccountHolder || '', erpBankAccountNumber: uiSettings.erpBankAccountNumber || '', erpBankIFSC: uiSettings.erpBankIFSC || '', erpBankBranch: uiSettings.erpBankBranch || '',
        signatoryName: uiSettings.signatoryName || '', signatoryDesignation: uiSettings.signatoryDesignation || '', signatorySignature: uiSettings.autoApplySignature ? (uiSettings.signatorySignature || '') : '',
        companyLogo: uiSettings.brandLogo || '', companyName: uiSettings.erpCompanyName || '', companyTagline: uiSettings.erpTagline || '', companyAddress: uiSettings.erpAddress || '', companyAddress2: uiSettings.erpAddress2 || '', companyCity: uiSettings.erpCity || '', companyState: uiSettings.erpState || '', companyPinCode: uiSettings.erpPinCode || '', companyGst: uiSettings.erpGstNumber || '', companyPan: uiSettings.erpPanNumber || '', companyPhone: uiSettings.erpContactNumber || '', companyEmail: uiSettings.erpEmail || '', companyWebsite: uiSettings.erpWebsite || ''
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleSave = async () => {
    if (readOnly) return;
    if (!formData.customerId) { toast({ variant: "destructive", title: "Validation Failure", description: "Identity account required." }); return; }
    
    setIsSaving(true);

    try {
      const type = formData.type || activeTab;
      const dateVal = formData.date || new Date().toISOString().split('T')[0];
      const fy = getFinancialYear(new Date(dateVal));

      if (formData.status === 'REVISION CHANGE') {
        if (!isOnline) { toast({ variant: "destructive", title: "Offline Matrix Locked" }); setIsSaving(false); return; }
        
        await runTransaction(db, async (transaction) => {
          const baseNumber = formData.parentNumber || formData.number!.split(' (PRO')[0];
          const q = query(collection(db, 'billing'), where('parentNumber', '==', baseNumber));
          const snapshots = await getDocs(q);
          let maxRev = parseInt(formData.revisionNumber || '0');
          snapshots.forEach(doc => { const revNum = parseInt(doc.data().revisionNumber || '0'); if (revNum > maxRev) maxRev = revNum; });
          const nextRev = (maxRev + 1).toString().padStart(2, '0');
          const newNumber = `${baseNumber}/R${nextRev}`;
          const newId = `REC-REV-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
          const newRecord: BillingRecord = { 
            ...formData, 
            id: newId, 
            number: newNumber, 
            revisionNumber: nextRev, 
            parentNumber: baseNumber, 
            status: 'REVISION CHANGE', 
            date: new Date().toISOString().split('T')[0], 
            previousGrandTotal: formData.amount, 
            updatedAt: new Date().toISOString() 
          } as BillingRecord;
          transaction.set(doc(db, 'billing', newId), newRecord);
        });
        toast({ title: "Revision Protocol Committed" });
      } else if (!editingRecordId) {
        if (!isOnline) { toast({ variant: "destructive", title: "Offline Matrix Locked" }); setIsSaving(false); return; }
        
        await runTransaction(db, async (transaction) => {
          const seriesKey = `${type}_${fy}`;
          const counterRef = doc(db, 'counters', `billing_sequences/${seriesKey}`);
          const counterDoc = await transaction.get(counterRef);
          
          let current = 0;
          if (counterDoc.exists()) {
            current = counterDoc.data().current;
          } else {
            const seriesConfig = uiSettings.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC' };
            current = (seriesConfig.startingNumber || 1) - 1;
          }
          
          const nextNum = current + 1;
          const seriesConfig = uiSettings.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC' };
          const finalNumber = formatDocNumber(seriesConfig.prefix, nextNum, seriesConfig.length, fy);
          const finalId = `REC-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          
          const newRecord: BillingRecord = { 
            ...formData, 
            id: finalId, 
            number: finalNumber,
            date: dateVal,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          } as BillingRecord;

          transaction.set(doc(db, 'billing', finalId), newRecord);
          transaction.set(counterRef, { current: nextNum }, { merge: true });

          if (masterAdminRecord) {
            const updatedSettings = { ...uiSettings };
            if (!updatedSettings.numberSeries) updatedSettings.numberSeries = {};
            updatedSettings.numberSeries[seriesKey] = { ...seriesConfig, currentNumber: nextNum };
            transaction.update(doc(db, 'users', masterAdminRecord.id), { uiSettings: updatedSettings });
          }
        });
        toast({ title: "New Document Synchronized" });
      } else {
        onSaveRecord(formData as BillingRecord);
        toast({ title: "Ledger Node Updated" });
      }
      
      setIsRecordFormOpen(false);
      setEditingRecordId(null);
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Persistence Failure", description: "Atomic matrix conflict detected." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = async () => {
    if (!printRef.current) return;
    setIsGeneratingPDF(true);
    try {
      const element = printRef.current;
      element.classList.remove('hidden');
      const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false, windowWidth: 794 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${activeTab.toUpperCase()}_${formData.number}.pdf`);
      element.classList.add('hidden');
      toast({ title: "PDF Dispatched" });
    } catch (error) { toast({ variant: "destructive", title: "PDF Error" }); } finally { setIsGeneratingPDF(false); }
  };

  const canApprove = useMemo(() => {
    const isMaster = currentUser === 'admin-master-node' || currentUser === 'Master Admin';
    if (isMaster) return true;
    if (activeTab === 'quotation') return permissions['approve-quotation'] === 'full' || permissions['billing'] === 'full';
    return permissions['billing'] === 'full';
  }, [activeTab, permissions, currentUser]);

  const handleInitiateDelete = (record: BillingRecord) => {
    if (readOnly) return;
    const isLinkedToWO = orders.some(o => o.quotationId === record.id || o.quotationNumber === record.number);
    const isLinkedToInvoice = records.some(r => r.parentNumber === record.number && r.type === 'invoice');
    if (isLinkedToWO || isLinkedToInvoice) { toast({ variant: "destructive", title: "Deletion Protocol Blocked", description: "Linked to active WO or Invoices." }); return; }
    setRecordToDelete(record); setDeleteStep(1); setPasswordAttempt(''); setShowDeletePassword(false); setIsDeleteModalOpen(true);
  };

  const handleVerifyDeletePassword = async () => {
    if (!user || !passwordAttempt) return;
    setIsVerifyingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(user.email!, passwordAttempt);
      await reauthenticateWithCredential(user, credential); setDeleteStep(3);
    } catch (error: any) { toast({ variant: "destructive", title: "Authentication Failed" }); } finally { setIsVerifyingPassword(false); }
  };

  const handleFinalDelete = () => { if (!recordToDelete) return; onDeleteRecord(recordToDelete.id); setIsDeleteModalOpen(false); setRecordToDelete(null); toast({ title: "Ledger Node Purged" }); };

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700">
      {isRecordFormOpen ? (
        <FullPageEditor 
          formData={formData} setFormData={setFormData} readOnly={readOnly} isGeneratingPDF={isGeneratingPDF} handleExportPDF={handleExportPDF} handleSave={handleSave} 
          customers={customers} products={products} uiSettings={uiSettings} activeTab={activeTab} canApprove={canApprove} setIsHistoryOpen={setIsHistoryOpen} setHistoryBaseNumber={setHistoryBaseNumber} isSaving={isSaving}
        />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-end gap-6 px-1">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1 w-full">
                <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {activeTab}s</p>
                  <p className="text-2xl font-display font-black text-[#001F3D] dark:text-white">{summaryStats.total}</p>
                </Card>
                <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Valuation</p>
                  <p className="text-2xl font-display font-black text-emerald-600">₹ {summaryStats.valuation.toLocaleString()}</p>
                </Card>
                <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Protocol</p>
                  <p className="text-2xl font-display font-black text-orange-500">{summaryStats.pending}</p>
                </Card>
                <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Settled Nodes</p>
                  <p className="text-2xl font-display font-black text-blue-500">{summaryStats.settled}</p>
                </Card>
              </div>
              {!readOnly && (
                <div className="w-full sm:w-auto flex justify-end">
                  <Button className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-none font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 px-5" style={{ width: '100px' }} onClick={() => handleOpenForm(activeTab)}>
                    <Plus className="h-4 w-4" /> NEW
                  </Button>
                </div>
              )}
          </div>
          <Card className="p-4 bg-white dark:bg-card border-slate-200 dark:border-border rounded-none flex gap-4">
              <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="SEARCH NUMBER OR CUSTOMER..." className="h-12 pl-12 bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[10px] font-black uppercase" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
          </Card>
          <Card className="overflow-hidden border-none bg-white dark:bg-card shadow-sm rounded-none">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-slate-900">
                  <TableRow className="hover:bg-transparent"><TableHead className="px-8 py-5 font-black text-[9px] uppercase">Document Node</TableHead><TableHead className="font-black text-[9px] uppercase">Identity Account</TableHead><TableHead className="text-right font-black text-[9px] uppercase">Grand Total</TableHead><TableHead className="text-center font-black text-[9px] uppercase">State</TableHead><TableHead className="text-right px-8 font-black text-[9px] uppercase w-20">Action</TableHead></TableRow>
                </TableHeader>
                <TableBody>{filteredRecords.map(r => (
                  <TableRow key={r.id} className="h-20 border-b border-slate-50 dark:border-border hover:bg-slate-50/30 transition-all group">
                    <TableCell className="px-8"><div className="flex flex-col"><span className="text-xs font-bold text-primary font-code">{r.number}</span><span className="text-[9px] text-slate-400 font-bold uppercase">{r.date}</span></div></TableCell>
                    <TableCell><span className="text-sm font-black text-[#001F3D] dark:text-white uppercase tracking-tight">{r.customerName}</span></TableCell>
                    <TableCell className="text-right font-display font-black text-sm px-6">₹ {r.amount?.toLocaleString()}</TableCell>
                    <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase px-4 py-1.5 rounded-full border-slate-100">{r.status}</Badge></TableCell>
                    <TableCell className="text-right px-8">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                            <DropdownMenuItem onClick={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit3 className="h-4 w-4" /> Open / Edit</DropdownMenuItem>
                            {r.type === 'quotation' && (
                              <>
                                <DropdownMenuItem onClick={() => { setFormData({ ...r, additionalChargesList: r.additionalChargesList || [] }); setTimeout(() => handleExportPDF(), 500); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><FileDown className="h-4 w-4" /> Convert to PDF</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setFormData({ ...r, additionalChargesList: r.additionalChargesList || [] }); setTimeout(() => { const el = printRef.current; if (el) { el.classList.remove('hidden'); window.print(); el.classList.add('hidden'); } }, 500); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Printer className="h-4 w-4" /> Print</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { if (r.status !== 'Completed' && r.status !== 'Authorized') { toast({ variant: "destructive", title: "Refused", description: "Authorization required to initialize production." }); return; } onNavigateToWorkOrder?.({ customer: r.customerName, customerId: r.customerId, quotationId: r.id, quotationNumber: r.number, items: r.items, targetBudget: r.amount.toString() }); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer text-blue-600"><Plus className="h-4 w-4" /> Create Work Order</DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleInitiateDelete(r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </div>
          </Card>
        </div>
      )}
      <RevisionHistoryDialog historyBaseNumber={historyBaseNumber} isHistoryOpen={isHistoryOpen} setIsHistoryOpen={setIsHistoryOpen} records={records} handleOpenForm={handleOpenForm} />
      
      <Dialog open={isDeleteModalOpen} onOpenChange={(open) => { if (!open) { setIsDeleteModalOpen(false); setRecordToDelete(null); } }}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 overflow-hidden rounded-none">
           <DialogHeader className={cn("p-10 text-white flex flex-row items-center gap-6 rounded-none shrink-0", deleteStep === 3 ? "bg-red-600" : "bg-[#001F3D]")}>
              {deleteStep === 3 ? <AlertTriangle className="h-12 w-12" /> : <ShieldCheck className="h-12 w-12" />}
              <div><DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">{deleteStep === 3 ? 'FINAL DESTRUCTION' : 'SECURITY VERIFICATION'}</DialogTitle><DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Institutional Data Protection</DialogDescription></div>
           </DialogHeader>
           <div className="p-10 space-y-8">
              {deleteStep === 1 && recordToDelete && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <div className="p-8 bg-slate-50 border border-slate-100 rounded-none space-y-4 shadow-inner">
                      <div><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Target Document</span><p className="text-sm font-black text-[#001F3D] uppercase">{recordToDelete.number}</p></div>
                      <div><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Identity Account</span><p className="text-xs font-bold text-slate-600 uppercase">{recordToDelete.customerName}</p></div>
                   </div>
                   <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Identity Authorization Key</Label>
                      <div className="relative">
                        <Input type={showDeletePassword ? "text" : "password"} className="h-16 bg-slate-50 border-none rounded-none text-center text-xl font-bold tracking-[0.4em]" placeholder="••••••••" value={passwordAttempt} onChange={(e) => setPasswordAttempt(e.target.value)} />
                        <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-[#001F3D]">{showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                      </div>
                   </div>
                   <div className="flex gap-4"><Button variant="ghost" className="flex-1 rounded-none h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsDeleteModalOpen(false)}>Abort</Button><Button disabled={isVerifyingPassword || !passwordAttempt} className="flex-1 bg-[#001F3D] text-white rounded-none h-14 font-black uppercase text-[10px] shadow-xl" onClick={handleVerifyPassword}>{isVerifyingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Authenticate'}</Button></div>
                </div>
              )}
              {deleteStep === 3 && recordToDelete && (
                <div className="space-y-8 text-center animate-in zoom-in-95 duration-500">
                   <p className="text-lg font-bold text-slate-900 uppercase tracking-tight leading-snug">Confirm permanent destruction?</p>
                   <div className="flex gap-4"><Button variant="ghost" className="flex-1 h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button><Button className="flex-1 bg-red-600 text-white h-14 font-black uppercase text-[10px] shadow-2xl shadow-red-600/30" onClick={handleFinalDelete}>Destroy Node</Button></div>
                </div>
              )}
           </div>
        </DialogContent>
      </Dialog>

      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black font-sans p-0 m-0 print-matrix z-[-1]">
        <div className="p-[10mm] space-y-10 relative bg-white min-h-[297mm] flex flex-col">
           <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none z-0 overflow-hidden">
              {(formData.companyLogo || uiSettings.brandLogo) && <img src={formData.companyLogo || uiSettings.brandLogo} className="w-[120mm] h-[120mm] object-contain grayscale" alt="Institutional Watermark" />}
           </div>

           <header className="flex justify-between items-start border-b-2 border-[#001F3D] pb-6 relative z-10">
              <div className="flex gap-6 items-start">
                 {(formData.companyLogo || uiSettings.brandLogo) && <div className="w-24 h-24 flex items-center justify-center"><img src={formData.companyLogo || uiSettings.brandLogo} className="max-h-full max-w-full object-contain" alt="Identity" /></div>}
                 <div className="space-y-1">
                    <h1 className="text-2xl font-black uppercase tracking-tighter text-[#001F3D] leading-none">{formData.companyName || uiSettings.erpCompanyName}</h1>
                    <p className="text-[8px] font-bold text-primary uppercase tracking-[0.3em]">{formData.companyTagline || uiSettings.erpTagline}</p>
                    <div className="text-[9px] text-slate-500 font-medium uppercase leading-relaxed max-w-[100mm] mt-3">
                       <p className="font-bold text-slate-800">{formData.companyAddress || uiSettings.erpAddress}</p>
                       <p>{formData.companyCity || uiSettings.erpCity}, {formData.companyState || uiSettings.erpState} {formData.companyPinCode || uiSettings.erpPinCode}</p>
                       <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-black text-[#001F3D]">
                          <span>GST: {formData.companyGst || uiSettings.erpGstNumber}</span>
                          <span>PAN: {formData.companyPan || uiSettings.erpPanNumber || '---'}</span>
                       </div>
                       <div className="flex gap-4 mt-1">
                          <span>Phone: {formData.companyPhone || uiSettings.erpContactNumber}</span>
                          <span>Web: {formData.companyWebsite || uiSettings.erpWebsite}</span>
                       </div>
                    </div>
                 </div>
              </div>
              <div className="text-right space-y-4">
                 <div className="space-y-1">
                    <h2 className="text-2xl font-black uppercase text-[#001F3D] tracking-tight">{formData.type === 'quotation' ? 'QUOTATION' : formData.type?.replace('_', ' ').toUpperCase()}</h2>
                    <p className="text-xs font-bold text-primary font-code uppercase">#{formData.number}</p>
                 </div>
                 <div className="text-[9px] font-bold text-slate-400 uppercase space-y-1">
                    <p>Issue Date: <span className="text-slate-900 font-code">{formData.date}</span></p>
                    <p>Validity Node: <span className="text-slate-900 font-code">{formData.dueDate || '---'}</span></p>
                    {formData.revisionNumber && parseInt(formData.revisionNumber) > 0 && <p>Revision Node: <span className="text-primary font-code">R{formData.revisionNumber}</span></p>}
                 </div>
              </div>
           </header>

           <div className="grid grid-cols-2 gap-8 relative z-10">
              <div className="space-y-3">
                 <h3 className="text-[9px] font-black uppercase text-white bg-[#001F3D] px-3 py-1 w-fit">Bill To / Account</h3>
                 <div className="text-[10px] font-medium uppercase leading-relaxed text-slate-700">
                    <p className="text-xs font-black text-[#001F3D]">{formData.customerName}</p>
                    <p className="mt-1">{formData.address}</p>
                    <p className="mt-2 font-bold text-slate-900">GSTIN: {formData.gstNumber || '---'}</p>
                    <p>Contact: {formData.contactPerson || '---'}</p>
                 </div>
              </div>
              <div className="space-y-3">
                 <h3 className="text-[9px] font-black uppercase text-[#001F3D] border border-[#001F3D] px-3 py-1 w-fit">Ship To / Dispatch</h3>
                 <div className="text-[10px] font-medium uppercase leading-relaxed text-slate-700">
                    <p className="text-slate-600">{formData.shipTo || formData.address}</p>
                    <p className="mt-2 font-bold text-slate-900">Phone: {formData.phoneNo || '---'}</p>
                 </div>
              </div>
           </div>

           <div className="relative z-10">
              <table className="w-full border-collapse border-2 border-[#001F3D]">
                 <thead className="bg-[#001F3D] text-white">
                    <tr className="text-[8px] font-black uppercase tracking-wider">
                       <th className="p-2 border-r border-white/10 text-center w-[10mm]">SR.</th>
                       <th className="p-2 border-r border-white/10 text-left">PRODUCT IDENTITY & DESCRIPTION</th>
                       <th className="p-2 border-r border-white/10 text-center w-[20mm]">HSN/SAC</th>
                       <th className="p-2 border-r border-white/10 text-center w-[12mm]">QTY</th>
                       <th className="p-2 border-r border-white/10 text-center w-[12mm]">UOM</th>
                       <th className="p-2 border-r border-white/10 text-right w-[25mm]">RATE (₹)</th>
                       {formData.revisionNumber && parseInt(formData.revisionNumber) > 0 && <th className="p-2 border-r border-white/10 text-center w-[15mm]">DISC%</th>}
                       <th className="p-2 border-r border-white/10 text-center w-[15mm]">GST%</th>
                       <th className="p-2 text-right w-[30mm]">TOTAL (₹)</th>
                    </tr>
                 </thead>
                 <tbody>
                    {(formData.items || []).map((item, idx) => (
                       <tr key={idx} className="border-b border-slate-200 align-top">
                          <td className="p-2 border-r border-slate-200 text-center text-[9px] text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-2 border-r border-slate-200 space-y-2">
                             <div className="flex gap-4">
                                {item.imageUrl && <div className="w-16 h-16 shrink-0 flex items-center justify-center bg-slate-50 border border-slate-100"><img src={item.imageUrl} className="max-h-full max-w-full object-contain" /></div>}
                                <div className="space-y-1">
                                   <p className="text-[10px] font-black uppercase text-[#001F3D] leading-tight">{item.productId || 'GEN-NODE'}</p>
                                   <p className="text-[9px] text-slate-600 font-medium whitespace-pre-wrap leading-tight">{item.description}</p>
                                </div>
                             </div>
                          </td>
                          <td className="p-2 border-r border-slate-200 text-center text-[9px] font-code">{item.hsn}</td>
                          <td className="p-2 border-r border-slate-200 text-center text-[10px] font-black">{item.qty}</td>
                          <td className="p-2 border-r border-slate-200 text-center text-[9px] font-bold text-slate-400 uppercase">{item.unit}</td>
                          <td className="p-2 border-r border-slate-200 text-right text-[10px] font-bold">{item.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          {formData.revisionNumber && parseInt(formData.revisionNumber) > 0 && <td className="p-2 border-r border-slate-200 text-center text-[9px] font-black text-emerald-600">{item.discount}%</td>}
                          <td className="p-2 border-r border-slate-200 text-center text-[9px] font-bold text-slate-500">{item.gstRate}%</td>
                          <td className="p-2 text-right text-[10px] font-black text-[#001F3D]">{item.total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>

           <div className="grid grid-cols-12 gap-8 relative z-10 pt-4 flex-1">
              <div className="col-span-7 space-y-6">
                 <div className="space-y-2">
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-[#001F3D] border-b border-slate-900 pb-1">Commercial Terms & Conditions</h4>
                    <div className="text-[9px] text-slate-500 font-medium leading-relaxed whitespace-pre-wrap pr-4">{formData.terms}</div>
                 </div>
                 
                 <div className="space-y-3 pt-4 border-t border-slate-100">
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-[#001F3D] border-b pb-1">Settlement Matrix</h4>
                    <div className="grid grid-cols-2 gap-4 text-[8px] font-bold uppercase text-slate-600">
                       <div className="space-y-1">
                          <p>Bank: <span className="text-slate-900">{formData.erpBankName}</span></p>
                          <p>Beneficiary: <span className="text-slate-900">{formData.erpBankAccountHolder}</span></p>
                       </div>
                       <div className="space-y-1">
                          <p>A/C No: <span className="text-slate-900 font-code">{formData.erpBankAccountNumber}</span></p>
                          <p>IFSC: <span className="text-slate-900 font-code">{formData.erpBankIFSC}</span></p>
                       </div>
                    </div>
                 </div>
              </div>
              
              <div className="col-span-5 space-y-6">
                 <div className="bg-slate-50 p-4 border-l-4 border-[#001F3D] space-y-3">
                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase"><span>Sub Total (Excl. Tax)</span><span className="font-bold">₹ {((formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase"><span>Total GST Matrix</span><span className="font-bold">₹ {((formData.items || []).reduce((acc, i) => acc + (i.total * (i.gstRate/100)), 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                    
                    {(formData.additionalChargesList || []).length > 0 && (
                      <div className="pt-2 border-t border-slate-200 space-y-1">
                        {formData.additionalChargesList?.map(c => (
                          <div key={c.id} className="flex justify-between text-[8px] font-bold uppercase text-slate-400">
                             <span>{c.type} {c.description && `(${c.description})`}</span>
                             <span>₹ {c.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </div>
                        ))}
                        <div className="flex justify-between text-[9px] font-black text-slate-700 uppercase pt-1">
                           <span>Total Surcharges</span>
                           <span>₹ {((formData.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center border-t-2 border-[#001F3D] pt-3 mt-1">
                       <span className="text-xs font-black uppercase text-[#001F3D]">Grand Total</span>
                       <span className="text-sm font-display font-black text-[#001F3D]">₹ {(formData.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                 </div>
                 
                 <div className="text-right space-y-1">
                    <p className="text-[7px] font-black uppercase text-slate-300 tracking-widest">Amount in Words</p>
                    <p className="text-[9px] font-black uppercase text-[#001F3D] leading-tight">{numberToWords(formData.amount || 0)}</p>
                 </div>

                 <div className="pt-16 flex flex-col items-end gap-3 text-right">
                    {formData.status === 'Completed' && formData.signatorySignature && (
                       <img src={formData.signatorySignature} className="h-16 object-contain mix-blend-multiply" alt="Seal" />
                    )}
                    <div className="space-y-0.5">
                       <p className="text-[10px] font-black uppercase text-[#001F3D]">{formData.signatoryName || uiSettings.signatoryName}</p>
                       <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{formData.signatoryDesignation || uiSettings.signatoryDesignation}</p>
                       <div className="h-[0.5px] bg-slate-900 w-40 mt-3 ml-auto opacity-30" />
                       <p className="text-[7px] font-bold text-slate-300 uppercase tracking-[0.3em] mt-1">Authorized Protocol Node</p>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      <Toaster />
    </div>
  );
}

const RevisionHistoryDialog = ({ historyBaseNumber, isHistoryOpen, setIsHistoryOpen, records, handleOpenForm }: { historyBaseNumber: string | null; isHistoryOpen: boolean; setIsHistoryOpen: (b: boolean) => void; records: BillingRecord[]; handleOpenForm: any; }) => {
  const history = useMemo(() => { if (!historyBaseNumber) return []; return records.filter(r => r.parentNumber === historyBaseNumber || r.number === historyBaseNumber).sort((a, b) => (parseInt(a.revisionNumber || '0') - parseInt(b.revisionNumber || '0'))); }, [historyBaseNumber, records]);
  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="max-w-4xl h-[90vh] bg-white border-none shadow-2xl rounded-[2rem] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="p-8 bg-slate-900 text-white shrink-0"><div className="flex items-center gap-4"><RevisionIcon className="h-8 w-8 text-primary" /><div><DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">Revision History</DialogTitle></div></div></DialogHeader>
        <ScrollArea className="flex-1 overflow-y-auto"><div className="p-8"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-6 py-4 font-black text-[9px] uppercase">Rev</TableHead><TableHead className="font-black text-[9px] uppercase">Number</TableHead><TableHead className="font-black text-[9px] uppercase text-right">Total</TableHead><TableHead className="text-right px-6"></TableHead></TableRow></TableHeader><TableBody>{history.map(rev => (<TableRow key={rev.id} className="h-16 hover:bg-slate-50/50"><TableCell className="px-6"><Badge variant="outline" className="font-code font-bold">R{rev.revisionNumber || '00'}</Badge></TableCell><TableCell className="font-bold text-[#001F3D] uppercase">{rev.number}</TableCell><TableCell className="text-right font-display font-bold">₹ {rev.amount.toLocaleString()}</TableCell><TableCell className="text-right px-6"><Button variant="ghost" size="icon" onClick={() => { handleOpenForm(rev.type, rev); setIsHistoryOpen(false); }}><Eye className="h-4 w-4" /></Button></TableCell></TableRow>))}</TableBody></Table></div></ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
