
'use client';

import {useState, useMemo, useEffect, useRef, useCallback} from 'react';
import {Card} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {
  FileText,
  ShoppingCart,
  Truck,
  Building2,
  Receipt,
  Plus,
  ChevronRight,
  X,
  Trash2,
  Calendar,
  Save,
  Search,
  FileBarChart,
  Edit3,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  Briefcase,
  PlusCircle,
  Calculator,
  Landmark,
  ClipboardList,
  FileBadge,
  Target,
  DollarSign,
  BrainCircuit,
  Printer,
  Copy,
  MoreVertical,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  ArrowLeft,
  Eye,
  EyeOff,
  Download,
  Link2,
  Info,
  Box,
  Zap,
  RotateCcw,
  RefreshCw,
  Maximize2,
  Send,
  User,
  UserCheck,
  History as HistoryIcon,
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
  CircleDot,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  Customer,
  Vendor,
  BillingRecord,
  Order,
  SystemUser,
  PermissionLevel,
  UISettings,
  BillingLineItem,
  InventoryItem,
  ViewType,
  NumberSeries,
  ProductMaster,
  JobWork,
  BillingTemplate,
  AdditionalCharge,
  AuditLog,
} from '@/lib/types';
import {cn, getFinancialYear, formatDocNumber} from '@/lib/utils';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {ScrollArea, ScrollBar} from '@/components/ui/scroll-area';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import {useToast} from '@/hooks/use-toast';
import {Toaster} from '@/components/ui/toaster';
import {DatePicker} from '@/components/ui/date-picker';
import {Textarea} from '@/components/ui/textarea';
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
  isAfter,
} from 'date-fns';
import {Switch} from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/ui/tooltip';
import {
  useFirestore,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
  updateDocumentNonBlocking,
  useFirebase,
} from '@/firebase';
import {doc, runTransaction, collection, query, where, getDocs} from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  BarChart,
  Bar,
} from 'recharts';
import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';

// --- INSTITUTIONAL CONSTANTS ---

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
  prefix: 'DOC',
  startingNumber: 1,
  currentNumber: 0,
  length: 3,
  fyFormat: 'YY-YY',
  separator: '-',
  resetEveryFY: true,
  manualOverride: false,
};

// --- UTILITY FUNCTIONS ---

function numberToWords(num: number): string {
  if (num === 0) return 'ZERO RUPEES ONLY';
  const single = [
    '',
    'ONE',
    'TWO',
    'THREE',
    'FOUR',
    'FIVE',
    'SIX',
    'SEVEN',
    'EIGHT',
    'NINE',
    'TEN',
    'ELEVEN',
    'TWELVE',
    'THIRTEEN',
    'FOURTEEN',
    'FIFTEEN',
    'SIXTEEN',
    'SEVENTEEN',
    'EIGHTEEN',
    'NINETEEN',
  ];
  const double = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

  function convert(n: number): string {
    if (n < 20) return single[n];
    if (n < 100) return double[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + single[n % 10] : '');
    if (n < 1000) {
      const remainder = n % 100;
      return single[Math.floor(n / 100)] + ' HUNDRED' + (remainder !== 0 ? ' AND ' + convert(remainder) : '');
    }
    if (n < 100000) {
      const remainder = n % 1000;
      return convert(Math.floor(n / 1000)) + ' THOUSAND' + (remainder !== 0 ? ' ' + convert(remainder) : '');
    }
    if (n < 10000000) {
      const remainder = n % 100000;
      return (
        convert(Math.floor(n / 100000)) + ' LAKH' + (remainder !== 0 ? ' ' + convert(remainder) : '')
      );
    }
    const remainder = n % 10000000;
    return (
      convert(Math.floor(n / 10000000)) + ' CRORE' + (remainder !== 0 ? ' ' + convert(remainder) : '')
    );
  }

  return (convert(Math.floor(num)) + ' RUPEES ONLY').trim().replace(/\s+/g, ' ');
}

// --- SUB-COMPONENTS ---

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
  isSaving,
  printRef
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
  printRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const {toast} = useToast();

  const isRevisionMode = useMemo(() => {
    return (formData.revisionNumber && parseInt(formData.revisionNumber) > 0) || formData.status === 'REVISION CHANGE';
  }, [formData.revisionNumber, formData.status]);

  const totalQuotationVal = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0);
  }, [formData.items]);

  const totalTax = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total * (i.gstRate / 100)), 0);
  }, [formData.items]);

  const totalAdditionalChargesValue = useMemo(() => {
    return (formData.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0);
  }, [formData.additionalChargesList]);

  const grandTotal = useMemo(() => {
    let total = totalQuotationVal + totalTax;
    total += totalAdditionalChargesValue;
    total += formData.tcsAmount || 0;
    total -= formData.discountTotal || 0;
    if (formData.isRoundOffActive) {
      return Math.round(total);
    }
    return total;
  }, [
    totalQuotationVal,
    totalTax,
    totalAdditionalChargesValue,
    formData.tcsAmount,
    formData.discountTotal,
    formData.isRoundOffActive,
  ]);

  useEffect(() => {
    if (formData.amount !== grandTotal) {
      setFormData(prev => ({...prev, amount: grandTotal}));
    }
  }, [grandTotal, setFormData, formData.amount]);

  const calculateLineTotal = (item: Partial<BillingLineItem>) => {
    const qty = item.qty || 0;
    const price = item.price || 0;
    const gross = qty * price;
    return gross;
  };

  const handleUpdateItem = (idx: number, updates: Partial<BillingLineItem>) => {
    const newItems = [...(formData.items || [])];
    const updatedItem = {...newItems[idx], ...updates};
    updatedItem.total = calculateLineTotal(updatedItem);
    newItems[idx] = updatedItem as BillingLineItem;
    setFormData(prev => ({...prev, items: newItems}));
  };

  const handleAddItem = () => {
    const newItem: BillingLineItem = {
      id: Math.random().toString(36).substr(2, 9),
      description: '',
      hsn: '',
      qty: 1,
      unit: 'Nos',
      price: 0,
      discount: 0,
      discountType: 'percentage' as any,
      gstRate: 18,
      total: 0,
    };
    setFormData(prev => ({...prev, items: [...(prev.items || []), newItem]}));
  };

  const handleRemoveItem = (idx: number) => {
    if (window.confirm('Are you sure you want to remove this item?')) {
      const newItems = (formData.items || []).filter((_, i) => i !== idx);
      setFormData(prev => ({...prev, items: newItems}));
    }
  };

  const handleAddCharge = () => {
    const newCharge: AdditionalCharge = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'TRANSPORT',
      amount: 0,
    };
    setFormData(prev => ({
      ...prev,
      additionalChargesList: [...(prev.additionalChargesList || []), newCharge],
    }));
  };

  const handleUpdateCharge = (idx: number, updates: Partial<AdditionalCharge>) => {
    const newCharges = [...(formData.additionalChargesList || [])];
    newCharges[idx] = {...newCharges[idx], ...updates};
    setFormData(prev => ({...prev, additionalChargesList: newCharges}));
  };

  const handleRemoveCharge = (idx: number) => {
    const newCharges = (formData.additionalChargesList || []).filter((_, i) => i !== idx);
    setFormData(prev => ({...prev, additionalChargesList: newCharges}));
  };

  const handleImageUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 200000) {
        toast({
          variant: 'destructive',
          title: 'Matrix Overflow',
          description: 'Technical attachment exceeds 200KB limit.',
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        handleUpdateItem(idx, {imageUrl: reader.result as string});
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (
      (formData.status === 'Completed' ||
        formData.status === 'REVISION CHANGE' ||
        formData.status === 'Authorized') &&
      uiSettings.autoApplySignature
    ) {
      const updates: any = {};
      if (!formData.signatorySignature && uiSettings.signatorySignature)
        updates.signatorySignature = uiSettings.signatorySignature;
      if (!formData.signatoryName && uiSettings.signatoryName)
        updates.signatoryName = uiSettings.signatoryName;
      if (!formData.signatoryDesignation && uiSettings.signatoryDesignation)
        updates.signatoryDesignation = uiSettings.signatoryDesignation;

      if (Object.keys(updates).length > 0) {
        setFormData(prev => ({...prev, ...updates}));
      }
    }
  }, [
    formData.status,
    uiSettings,
    setFormData,
    formData.signatorySignature,
    formData.signatoryName,
    formData.signatoryDesignation,
  ]);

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
    <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen pb-20 font-body">
      <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.history.back()}
            className="text-white hover:bg-white/10 rounded-full h-10 w-10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary">
              {formData.revisionNumber && parseInt(formData.revisionNumber) > 0
                ? `REVISION R${formData.revisionNumber}`
                : 'ORIGINAL PROTOCOL R00'}
            </span>
            <h2 className="text-lg font-display font-bold uppercase leading-none">
              {activeTab.replace('_', ' ')} Editor
            </h2>
          </div>
          {(formData.parentNumber || (formData.revisionNumber && parseInt(formData.revisionNumber) > 0)) && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-lg text-[9px] font-bold uppercase tracking-widest gap-2"
              onClick={() => {
                setHistoryBaseNumber(formData.parentNumber || formData.number!);
                setIsHistoryOpen(true);
              }}
            >
              <RevisionIcon className="h-3 w-3" /> Protocol History
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button
            disabled={isGeneratingPDF}
            className="bg-[#00E5A8] hover:bg-emerald-600 text-[#001F3D] h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2"
            onClick={handleExportPDF}
          >
            {isGeneratingPDF ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} PDF
          </Button>
          {!readOnly && (
            <Button
              disabled={isSaving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl"
              onClick={handleSave}
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}{' '}
              Save
            </Button>
          )}
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full p-6 space-y-6">
        <Card className="p-8 md:p-10 border-slate-200 shadow-sm rounded-none bg-white relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.02] pointer-events-none"
            style={{backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px'}}
          />
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 relative z-10">
            <div className="flex gap-8 items-start">
              {logo && (
                <div className="h-24 w-24 bg-white border border-slate-100 p-2 rounded-none flex items-center justify-center shadow-sm shrink-0">
                  <img src={logo} alt="Logo" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-display font-black uppercase text-[#001F3D] tracking-tighter leading-none">
                  {cName || 'DATUM AXIS'}
                </h1>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.3em] mt-1">
                  {tagline}
                </p>
                <div className="text-[9px] text-slate-500 max-w-[100mm] mt-4 font-medium uppercase leading-relaxed space-y-0.5">
                  <p className="font-bold text-slate-800">{l1}</p>
                  <p>
                    {city}, {state} {pin}
                  </p>
                  {gst && <p className="font-black text-[#001F3D] pt-2">GSTIN: {gst}</p>}
                </div>
              </div>
            </div>
            <div className="text-right space-y-1 mt-2 md:mt-0 shrink-0">
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Contact: <span className="text-slate-900">{phone || '---'}</span>
                </p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Email: <span className="text-slate-900">{email || '---'}</span>
                </p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Web: <span className="text-blue-600">{web || '---'}</span>
                </p>
              </div>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">
              Customer Identity
            </h3>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">
                  Account M/S.<span className="text-red-500">*</span>
                </Label>
                <Select
                  disabled={readOnly}
                  value={formData.customerId}
                  onValueChange={id => {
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
                      shippingSameAsBilling: true,
                    }));
                  }}
                >
                  <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                    <SelectValue placeholder="Identify Account..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                    {customers.map(c => (
                      <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase py-3">
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Address Matrix
              </h3>
              <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">
                  Same as Billing
                </span>
                <Switch
                  checked={formData.shippingSameAsBilling}
                  onCheckedChange={v => {
                    const updates: any = {shippingSameAsBilling: v};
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
              onChange={e => {
                const val = e.target.value;
                const updates: any = {address: val};
                if (formData.shippingSameAsBilling) updates.shipTo = val;
                setFormData(prev => ({...prev, ...updates}));
              }}
            />
          </Card>

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">
              Document Metadata
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">Doc. Number</Label>
                <Input
                  readOnly
                  className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold text-center font-code"
                  value={formData.number}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">Issue Date</Label>
                <DatePicker
                  disabled={readOnly}
                  value={formData.date}
                  onChange={val => setFormData(prev => ({...prev, date: val}))}
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">Validity Date</Label>
                <DatePicker
                  disabled={readOnly}
                  value={formData.dueDate}
                  onChange={val => setFormData(prev => ({...prev, dueDate: val}))}
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400">Status</Label>
                <Select
                  disabled={readOnly}
                  value={formData.status}
                  onValueChange={val => setFormData({...formData, status: val})}
                >
                  <SelectTrigger
                    className={cn(
                      'h-10 border-none rounded-xl text-[10px] font-black uppercase shadow-sm',
                      formData.status === 'REVISION CHANGE' && 'bg-amber-50 text-amber-700 border-amber-200'
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Draft">Draft</SelectItem>
                    {formData.number && (formData.revisionNumber || formData.parentNumber) && (
                      <SelectItem value="REVISION CHANGE" className="text-amber-600 font-bold">
                        REVISION CHANGE
                      </SelectItem>
                    )}
                    <SelectItem value="Pending Approval">Pending Approval</SelectItem>
                    <SelectItem value="Completed" disabled={!canApprove}>
                      Completed
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </div>

        <Card className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-50 dark:border-border bg-slate-50/50 flex justify-between items-center no-print">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">
              Product / Service Matrix
            </h3>
            <Button
              disabled={readOnly}
              variant="ghost"
              size="sm"
              className="h-8 text-[8px] font-black uppercase tracking-widest text-primary gap-2 hover:bg-primary/5"
              onClick={handleAddItem}
            >
              <Plus className="h-3 w-3" /> Append Item
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-border text-[8px] font-black uppercase text-slate-400">
                  <th className="py-3 px-4 w-12 text-center border-r dark:border-border">SR..</th>
                  <th className="py-3 px-4 w-24 text-center border-r dark:border-border">IMAGE</th>
                  <th className="py-3 px-4 border-r dark:border-border">IDENTITY & DESCRIPTION</th>
                  <th className="py-3 px-4 w-32 border-r dark:border-border">HSN/SAC</th>
                  <th className="py-3 px-4 w-24 text-center border-r dark:border-border">QTY.</th>
                  <th className="py-3 px-4 w-32 text-center border-r dark:border-border">RATE</th>
                  <th className="py-3 px-4 w-32 text-center border-r dark:border-border">TAX (IGST)</th>
                  <th className="py-3 px-4 w-32 text-right border-r dark:border-border">TOTAL</th>
                  <th className="py-3 px-4 w-16 text-center no-print">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {(formData.items || []).map((item, idx) => (
                  <tr
                    key={item.id}
                    className="border-b border-slate-100 dark:border-border hover:bg-slate-50/50 align-top"
                  >
                    <td className="text-center py-6 border-r dark:border-border text-[10px] font-bold text-slate-300">
                      {idx + 1}
                    </td>
                    <td className="p-4 border-r dark:border-border">
                      <div className="flex flex-col items-center gap-2">
                        <div className="h-16 w-16 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-center overflow-hidden shadow-inner relative group">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt="" className="max-h-full max-w-full object-contain" />
                          ) : (
                            <LucideImage className="h-6 w-6 text-slate-200" />
                          )}
                          {!readOnly && (
                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center no-print">
                              <label className="cursor-pointer">
                                <Upload className="h-4 w-4 text-white" />
                                <input
                                  type="file"
                                  className="hidden"
                                  accept="image/*"
                                  onChange={e => handleImageUpload(idx, e)}
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 border-r dark:border-border space-y-3">
                      <Select
                        disabled={readOnly}
                        value={item.productId}
                        onValueChange={pId => {
                          const p = products.find(x => x.id === pId);
                          handleUpdateItem(idx, {
                            productId: pId,
                            description: p?.name || '',
                            hsn: p?.hsn || '',
                            price: p?.saleRate || 0,
                            imageUrl: p?.imageUrls?.[0] || p?.imageUrl || '',
                            gstRate: p?.gstRate || 18,
                          });
                        }}
                      >
                        <SelectTrigger className="border-none bg-slate-50 h-10 text-[11px] font-black uppercase rounded-lg shadow-inner focus:ring-0">
                          <SelectValue placeholder="Identify Product..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                          {products.map(p => (
                            <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase py-2">
                              {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Textarea
                        readOnly={readOnly}
                        placeholder="Technical specification..."
                        className="min-h-[80px] bg-white border-slate-100 text-[10px] font-medium leading-relaxed resize-none focus-visible:ring-primary/20"
                        value={item.description}
                        onChange={e => handleUpdateItem(idx, {description: e.target.value})}
                      />
                    </td>
                    <td className="p-4 border-r dark:border-border">
                      <Input
                        readOnly
                        className="border-none bg-transparent h-10 text-center text-[10px] font-code"
                        value={item.hsn}
                      />
                    </td>
                    <td className="p-4 border-r dark:border-border">
                      <Input
                        readOnly={readOnly}
                        type="number"
                        className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner"
                        value={item.qty}
                        onChange={e => handleUpdateItem(idx, {qty: Number(e.target.value)})}
                      />
                    </td>
                    <td className="p-4 border-r dark:border-border">
                      <Input
                        readOnly={readOnly}
                        type="number"
                        className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner"
                        value={item.price}
                        onChange={e => handleUpdateItem(idx, {price: Number(e.target.value)})}
                      />
                    </td>
                    <td className="p-4 border-r dark:border-border">
                      <Select
                        disabled={readOnly}
                        value={item.gstRate.toString()}
                        onValueChange={val => handleUpdateItem(idx, {gstRate: Number(val)})}
                      >
                        <SelectTrigger className="border-none bg-transparent h-10 text-[10px] font-bold text-center">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">0%</SelectItem>
                          <SelectItem value="5">5%</SelectItem>
                          <SelectItem value="12">12%</SelectItem>
                          <SelectItem value="18">18%</SelectItem>
                          <SelectItem value="28">28%</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-4 text-right text-[11px] font-black text-[#001F3D] py-6 border-r dark:border-border">
                      ₹ {item.total?.toLocaleString(undefined, {minimumFractionDigits: 2})}
                    </td>
                    <td className="p-4 text-center no-print">
                      {!readOnly && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-300 hover:text-red-500 transition-all"
                          onClick={() => handleRemoveItem(idx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="col-span-12 lg:col-span-7 space-y-6">
            <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
                  Commercial Terms
                </h3>
                <Select
                  disabled={readOnly}
                  value={formData.termsTemplateId}
                  onValueChange={tId => {
                    const t = (uiSettings.commercialTemplates || []).find(x => x.id === tId);
                    if (t)
                      setFormData(prev => ({...prev, terms: t.content, termsTemplateId: tId, termsTemplateName: t.name}));
                  }}
                >
                  <SelectTrigger className="h-8 w-48 bg-slate-50 border-none rounded-lg text-[9px] font-bold uppercase shadow-inner">
                    <SelectValue placeholder="Protocol Template..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                    {(uiSettings.commercialTemplates || [])
                      .filter(t => t.documentGroup === 'quotation' && t.isActive !== false)
                      .map(t => (
                        <SelectItem key={t.id} value={t.id} className="text-[9px] font-bold uppercase py-2">
                          {t.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl shadow-inner min-h-[100px] p-4">
                <Textarea
                  readOnly={readOnly}
                  className="min-h-[80px] bg-transparent border-none text-[10px] font-medium leading-relaxed resize-none p-0 focus-visible:ring-0"
                  value={formData.terms}
                  onChange={e => setFormData(prev => ({...prev, terms: e.target.value}))}
                />
              </div>
            </Card>
            <Card className="p-6 bg-slate-50 dark:bg-slate-900 border-none rounded-3xl shadow-inner space-y-8">
              <div className="flex items-center gap-3 border-l-4 border-emerald-500 pl-4">
                <Landmark className="h-5 w-5 text-emerald-600" />
                <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">
                  Settlement Matrix (Bank Details)
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-slate-400">Beneficiary</p>
                  <p className="text-sm font-black text-slate-700 dark:text-white uppercase">
                    {formData.erpBankAccountHolder || '---'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-slate-400">Institutional Bank</p>
                  <p className="text-sm font-black text-slate-700 dark:text-white uppercase">
                    {formData.erpBankName || '---'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-slate-400">Account Number</p>
                  <p className="text-sm font-black text-primary font-code">
                    {formData.erpBankAccountNumber || '---'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-slate-400">IFSC Protocol</p>
                  <p className="text-sm font-black text-primary font-code uppercase">
                    {formData.erpBankIFSC || '---'}
                  </p>
                </div>
              </div>
            </Card>
          </div>
          <div className="col-span-12 lg:col-span-5 space-y-6">
            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl space-y-6">
              <div className="flex items-center justify-between border-b pb-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest flex items-center gap-2">
                  <Receipt className="h-4 w-4" /> Billing Details
                </h3>
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleAddCharge}
                    className="h-7 text-[8px] font-black uppercase text-primary gap-1.5 hover:bg-primary/5"
                  >
                    <PlusCircle className="h-3 w-3" /> Add Charge
                  </Button>
                )}
              </div>
              <div className="space-y-4">
                {(formData.additionalChargesList || []).map((charge, cIdx) => (
                  <div
                    key={charge.id}
                    className="grid grid-cols-12 gap-3 items-end group animate-in slide-in-from-right-2 duration-300"
                  >
                    <div className="col-span-4 space-y-1">
                      <Label className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Type</Label>
                      <Select
                        disabled={readOnly}
                        value={charge.type}
                        onValueChange={(val: any) => handleUpdateCharge(cIdx, {type: val})}
                      >
                        <SelectTrigger className="h-9 bg-slate-50 border-none rounded-lg text-[10px] font-bold uppercase shadow-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-2xl">
                          <SelectItem value="TRANSPORT" className="text-[10px] font-bold uppercase">
                            TRANSPORT
                          </SelectItem>
                          <SelectItem value="PACKING" className="text-[10px] font-bold uppercase">
                            PACKING
                          </SelectItem>
                          <SelectItem value="LIFTING" className="text-[10px] font-bold uppercase">
                            LIFTING
                          </SelectItem>
                          <SelectItem value="OTHER" className="text-[10px] font-bold uppercase">
                            OTHER
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-4 space-y-1">
                      <Label className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">
                        Description
                      </Label>
                      <Input
                        readOnly={readOnly}
                        className="h-9 bg-slate-50 border-none rounded-lg text-[10px] font-medium"
                        placeholder="Note..."
                        value={charge.description || ''}
                        onChange={e => handleUpdateCharge(cIdx, {description: e.target.value})}
                      />
                    </div>
                    <div className="col-span-3 space-y-1">
                      <Label className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Amount (₹)</Label>
                      <Input
                        readOnly={readOnly}
                        type="number"
                        className="h-9 bg-slate-50 border-none rounded-lg text-[10px] font-black text-right shadow-inner"
                        value={charge.amount}
                        onChange={e => handleUpdateCharge(cIdx, {amount: Number(e.target.value)})}
                      />
                    </div>
                    <div className="col-span-1 pb-1">
                      {!readOnly && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-300 hover:text-red-500"
                          onClick={() => handleRemoveCharge(cIdx)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase">
                  <span>Sub Total (Excl. Tax)</span>
                  <span>
                    ₹{' '}
                    {(formData.items || [])
                      .reduce((acc, i) => acc + (i.total || 0), 0)
                      .toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase">
                  <span>GST Matrix</span>
                  <span>₹ {totalTax.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
                <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-6 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary shadow-inner">
                  <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">
                    Grand Total
                  </span>
                  <span className="text-2xl font-display font-black text-[#001F3D] dark:text-primary mr-4">
                    ₹ {grandTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </span>
                </div>
                <div className="pt-4 space-y-1">
                  <p className="text-[9px] font-black uppercase text-slate-300 tracking-widest">
                    Transcription Protocol
                  </p>
                  <p className="text-[10px] font-black uppercase text-[#001F3D] dark:text-primary leading-relaxed">
                    {numberToWords(grandTotal)}
                  </p>
                </div>
              </div>
            </Card>
            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-3xl space-y-6">
              <div className="flex items-center gap-3 border-l-4 border-slate-300 pl-4">
                <UserCheck className="h-5 w-5 text-slate-400" />
                <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">
                  Authorized Signatory
                </h4>
              </div>
              <div className="flex flex-col items-center justify-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                {(formData.status === 'Completed' ||
                  formData.status === 'Authorized' ||
                  formData.status === 'REVISION CHANGE') &&
                (formData.signatorySignature || uiSettings.signatorySignature) ? (
                  <div className="flex flex-col items-center gap-6 animate-in zoom-in-95 duration-500">
                    <img
                      src={formData.signatorySignature || uiSettings.signatorySignature}
                      className="max-h-24 object-contain mix-blend-multiply"
                      alt="Authorized Signature"
                    />
                    <div className="text-center space-y-1">
                      <p className="text-sm font-black text-[#001F3D] uppercase tracking-tight">
                        {formData.signatoryName || uiSettings.signatoryName}
                      </p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        {formData.signatoryDesignation || uiSettings.signatoryDesignation}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 opacity-20">
                    <Lock className="h-10 w-10 text-slate-400" />
                    <p className="text-[8px] font-black uppercase tracking-widest">
                      Signature Locked Pending Approval
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* HIDDEN PRINT MATRIX FOR PDF CONVERTER */}
      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black font-sans p-0 m-0 print-matrix z-[-1]">
        <div className="p-[10mm] space-y-10 relative bg-white min-h-[297mm] flex flex-col">
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none z-0 overflow-hidden">
            {(formData.companyLogo || uiSettings.brandLogo) && (
              <img src={formData.companyLogo || uiSettings.brandLogo} className="w-[120mm] h-[120mm] object-contain grayscale" alt="Watermark" />
            )}
          </div>

          <header className="flex justify-between items-start border-b-2 border-[#001F3D] pb-10 relative z-10">
            <div className="flex gap-6 items-start">
              {(formData.companyLogo || uiSettings.brandLogo) && (
                <div className="w-24 h-24 flex items-center justify-center bg-white p-2 border">
                  <img src={formData.companyLogo || uiSettings.brandLogo} className="max-h-full max-w-full object-contain" alt="Identity" />
                </div>
              )}
              <div className="space-y-1">
                <h1 className="text-2xl font-black uppercase tracking-tighter text-[#001F3D] leading-none">{formData.companyName || uiSettings.erpCompanyName || 'DATUM AXIS TECHNOLOGIES'}</h1>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.3em] mt-1">{formData.companyTagline || uiSettings.erpTagline || 'FROM REFERENCE TO REALITY'}</p>
                <div className="text-[9px] text-slate-500 max-w-[100mm] mt-4 font-medium uppercase leading-relaxed space-y-0.5">
                  <p className="font-bold text-slate-800">{formData.companyAddress || uiSettings.erpAddress}</p>
                  <p>{formData.companyCity || uiSettings.erpCity}, {formData.companyState || uiSettings.erpState} {formData.companyPinCode || uiSettings.erpPinCode}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-black text-[#001F3D]">
                    <span>GST/PAN: {formData.companyGst || uiSettings.erpGstNumber || '---'}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-right space-y-6">
              <div className="space-y-1">
                <h2 className="text-3xl font-black uppercase text-[#001F3D] tracking-tight">{formData.type?.replace('_', ' ').toUpperCase() || 'QUOTATION'}</h2>
                <p className="text-xs font-bold text-primary font-code uppercase">#{formData.number}</p>
              </div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">
                <p>ISSUE DATE: <span className="text-slate-900 font-code">{formData.date}</span></p>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-2 gap-8 relative z-10">
            <div className="space-y-4">
              <div className="bg-[#001F3D] text-white px-4 py-1.5 w-fit rounded-none shadow-md">
                <h3 className="text-[10px] font-black uppercase tracking-widest">BILL TO / ACCOUNT</h3>
              </div>
              <div className="text-[11px] font-medium uppercase leading-relaxed text-slate-700 p-1">
                <p className="text-sm font-black text-[#001F3D]">{formData.customerName}</p>
                <p className="mt-2 text-slate-500">{formData.address}</p>
                <p className="mt-4 font-black text-slate-900">GSTIN: {formData.gstNumber || '---'}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="border-2 border-[#001F3D] text-[#001F3D] px-4 py-1.5 w-fit rounded-none shadow-sm">
                <h3 className="text-[10px] font-black uppercase tracking-widest">SHIP TO / DISPATCH</h3>
              </div>
              <div className="text-[11px] font-medium uppercase leading-relaxed text-slate-600 p-1">
                <p>{formData.shipTo || formData.address}</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 overflow-hidden border-2 border-[#001F3D] shadow-xl">
            <table className="w-full border-collapse">
              <thead className="bg-[#001F3D] text-white">
                <tr className="text-[9px] font-black uppercase tracking-wider">
                  <th className="p-3 border-r border-white/10 text-center w-[12mm]">SR.</th>
                  <th className="p-3 border-r border-white/10 text-left">PRODUCT IDENTITY & DESCRIPTION</th>
                  <th className="p-3 border-r border-white/10 text-center w-[25mm]">HSN/SAC</th>
                  <th className="p-3 border-r border-white/10 text-center w-[15mm]">QTY</th>
                  <th className="p-3 border-r border-white/10 text-center w-[15mm]">UOM</th>
                  <th className="p-3 border-r border-white/10 text-right w-[30mm]">RATE (₹)</th>
                  <th className="p-3 text-right w-[35mm]">TOTAL (₹)</th>
                </tr>
              </thead>
              <tbody>
                {(formData.items || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-200 align-top hover:bg-slate-50/50">
                    <td className="p-3 border-r border-slate-200 text-center text-[10px] text-slate-400 font-bold">{idx + 1}</td>
                    <td className="p-3 border-r border-slate-200 space-y-2">
                      <div className="space-y-1">
                        <p className="text-11px font-black uppercase text-[#001F3D] leading-tight">{item.description || 'GENERAL_ITEM'}</p>
                      </div>
                    </td>
                    <td className="p-3 border-r border-slate-200 text-center text-[10px] font-code font-bold text-slate-600">{item.hsn}</td>
                    <td className="p-3 border-r border-slate-200 text-center text-[11px] font-black">{item.qty}</td>
                    <td className="p-3 border-r border-slate-200 text-center text-[10px] font-bold text-slate-400 uppercase">{item.unit}</td>
                    <td className="p-3 border-r border-slate-200 text-right text-[11px] font-bold">{item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    <td className="p-3 text-right text-[11px] font-black text-[#001F3D]">{item.total?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-12 gap-8 relative z-10 pt-6 flex-1 items-start">
            <div className="col-span-7 space-y-6">
              <div className="border border-slate-200 p-4 rounded-none space-y-4 min-h-[80px]">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-4 bg-primary" />
                  <h4 className="text-[12px] font-black uppercase tracking-widest text-[#001F3D]">COMMERCIAL TERMS</h4>
                </div>
                <div className="text-[10px] text-slate-700 font-bold leading-relaxed whitespace-pre-wrap">{formData.terms}</div>
              </div>

              <div className="border border-slate-200 p-4 rounded-none space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-4 bg-primary" />
                  <h4 className="text-[12px] font-black uppercase tracking-widest text-[#001F3D]">SETTLEMENT & BANK DETAILS</h4>
                </div>
                <div className="grid grid-cols-2 gap-x-12 gap-y-6 px-2">
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">BANK NAME</p>
                    <p className="text-xs font-black text-slate-800 uppercase">{formData.erpBankName || '---'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">A/C IDENTIFIER</p>
                    <p className="text-xs font-black text-slate-800 uppercase">{formData.erpBankAccountNumber || '---'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">IFSC PROTOCOL</p>
                    <p className="text-xs font-black text-slate-800 uppercase">{formData.erpBankIFSC || '---'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-5">
              <div className="border border-slate-200 overflow-hidden flex flex-col shadow-sm">
                <div className="bg-slate-50/50 p-4 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-3 bg-primary" />
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#001F3D]">BILLING DETAILS</h4>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                    <span>Sub Total (Excl. Tax)</span>
                    <span className="text-slate-700">₹ {(formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  {formData.discountTotal && formData.discountTotal > 0 ? (
                    <div className="flex justify-between items-center text-[9pt] font-bold text-rose-400 uppercase tracking-widest">
                      <span>Total Discount</span>
                      <span>- ₹ {formData.discountTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                    <span>Taxable Value</span>
                    <span className="text-slate-700">₹ {((formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0) - (formData.discountTotal || 0)).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                    <span>GST Matrix</span>
                    <span className="text-slate-700">₹ {totalTax.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  {totalAdditionalChargesValue > 0 && (
                    <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                      <span>Addl. Charges</span>
                      <span className="text-slate-700">₹ {totalAdditionalChargesValue.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                  )}
                </div>

                <div className="border-y border-slate-200 p-6 flex justify-between items-center bg-[#FFFDE7] shadow-inner">
                  <span className="text-[10pt] font-black uppercase text-[#001F3D] tracking-[0.2em]">GRAND TOTAL</span>
                  <span className="text-3xl font-display font-black text-[#001F3D] tracking-tighter">₹ {(formData.amount || 0).toLocaleString(undefined, {minimumFractionDigits: 1})}</span>
                </div>

                <div className="p-4 space-y-2">
                  <p className="text-[8px] font-black uppercase text-slate-300 tracking-[0.3em]">TRANSCRIPTION PROTOCOL</p>
                  <p className="text-[9pt] font-black uppercase text-[#001F3D] leading-relaxed">{numberToWords(formData.amount || 0)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-16 flex justify-end pr-4 relative z-10">
            <div className="w-[80mm] flex flex-col items-center gap-4">
              {(formData.status === 'Completed' || formData.status === 'Authorized' || formData.status === 'REVISION CHANGE') && (formData.signatorySignature || uiSettings.signatorySignature) ? (
                  <img src={formData.signatorySignature || uiSettings.signatorySignature} className="max-h-24 object-contain mix-blend-multiply mb-2" alt="Seal" />
                ) : (
                  <div className="h-24 flex items-center justify-center opacity-10">
                    <p className="text-[8px] font-black uppercase tracking-widest">AWAITING AUTHORIZATION</p>
                  </div>
                )}
              <div className="w-full border-t-2 border-slate-900 pt-2 text-center">
                <p className="text-[12px] font-black uppercase text-[#001F3D] tracking-[0.2em] leading-none">AUTHORIZED SIGNATORY</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest">{formData.signatoryName || uiSettings.signatoryName || 'DATUM AXIS AUTHORIZED'}</p>
                <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">{formData.signatoryDesignation || uiSettings.signatoryDesignation || ''}</p>
              </div>
            </div>
          </div>

          <div className="text-center mt-auto py-6 border-t border-slate-100 no-print-visible">
            <p className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.5em]">{formData.companyName || uiSettings.erpCompanyName} • INSTITUTIONAL FIDELITY MATRIX v2.4</p>
          </div>
        </div>
      </div>

      <Toaster />
    </div>
  );
};

const RevisionHistoryDialog = ({
  historyBaseNumber,
  isHistoryOpen,
  setIsHistoryOpen,
  records,
  handleOpenForm,
}: RevisionHistoryDialogProps) => {
  const history = useMemo(() => {
    if (!historyBaseNumber) return [];
    return records
      .filter(r => r.parentNumber === historyBaseNumber || r.number === historyBaseNumber)
      .sort((a, b) => parseInt(a.revisionNumber || '0') - parseInt(b.revisionNumber || '0'));
  }, [historyBaseNumber, records]);

  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="max-w-4xl h-[90vh] bg-white border-none shadow-2xl rounded-[2rem] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="p-8 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-4">
            <RevisionIcon className="h-8 w-8 text-primary" />
            <div>
              <DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">
                Revision History
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>
        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="p-8">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="px-6 py-4 font-black text-[9px] uppercase">Rev</TableHead>
                  <TableHead className="font-black text-[9px] uppercase">Number</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-right">Total</TableHead>
                  <TableHead className="text-right px-6"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map(rev => (
                  <TableRow key={rev.id} className="h-16 hover:bg-slate-50/50">
                    <TableCell className="px-6">
                      <Badge variant="outline" className="font-code font-bold">
                        R{rev.revisionNumber || '00'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-bold text-[#001F3D] uppercase">{rev.number}</TableCell>
                    <TableCell className="text-right font-display font-bold">
                      ₹ {rev.amount?.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right px-6">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          handleOpenForm(rev.type, rev);
                          setIsHistoryOpen(false);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

interface RevisionHistoryDialogProps {
  historyBaseNumber: string | null;
  isHistoryOpen: boolean;
  setIsHistoryOpen: (b: boolean) => void;
  records: BillingRecord[];
  handleOpenForm: (type: string, record: BillingRecord) => void;
}

export function BillingManagement({
  currentUser,
  customers,
  vendors,
  records,
  orders,
  users,
  inventory,
  products,
  permissions,
  onSaveRecord,
  onDeleteRecord,
  uiSettings,
  initialTab = 'invoice',
  onNavigateToWorkOrder,
}: BillingManagementProps) {
  const {firestore: db, isOnline} = useFirebase();
  const {toast} = useToast();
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

  const [formData, setFormData] = useState<Partial<BillingRecord>>({});

  const currentTabPermission = useMemo(() => {
    const mapping: Record<string, string> = {
      quotation: 'billing-quotation',
      invoice: 'billing-invoice',
      purchase_order: 'billing-po',
      delivery_challan: 'billing-dc',
      proforma: 'billing-proforma',
      inward_payment: 'billing-inward',
      outward_payment: 'billing-outward',
    };
    const key = mapping[activeTab] || 'billing';
    return permissions[key] || 'none';
  }, [activeTab, permissions]);

  const readOnly = currentTabPermission === 'read';

  const summaryStats = useMemo(() => {
    const tabRecords = records.filter(r => r.type === activeTab);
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
      const amt = Number(r.amount) || 0;
      if (amt > 0) {
        totalValuation += amt;
      } else if (r.items && r.items.length > 0) {
        totalValuation += r.items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
      }
      const s = (r.status || '').toLowerCase();
      if (s === 'paid' || s === 'completed' || s === 'authorized' || s === 'settled') {
        settledCount++;
      } else {
        pendingCount++;
      }
    });

    return {total: items.length, valuation: totalValuation, pending: pendingCount, settled: settledCount};
  }, [records, activeTab]);

  const filteredRecords = useMemo(() => {
    const tabRecords = records.filter(r => r.type === activeTab);
    const latestRevs: Record<string, BillingRecord> = {};
    tabRecords.forEach(r => {
      const baseNumber = r.parentNumber || r.number || r.id;
      const currentRev = parseInt(r.revisionNumber || '0');
      if (!latestRevs[baseNumber] || parseInt(latestRevs[baseNumber].revisionNumber || '0') < currentRev) {
        latestRevs[baseNumber] = r;
      }
    });
    return Object.values(latestRevs).filter(r => {
      const matchesSearch =
        (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [records, activeTab, searchTerm]);

  const handleOpenForm = (type: string, record?: BillingRecord) => {
    if (record) {
      setEditingRecordId(record.id);
      setFormData({
        ...record,
        additionalChargesList: record.additionalChargesList || [],
        shippingSameAsBilling: record.shippingSameAsBilling ?? record.shipTo === record.address,
      });
    } else {
      setEditingRecordId(null);
      const fy = getFinancialYear();
      const seriesKey = `${type}_${fy}`;
      const series = uiSettings.numberSeries?.[seriesKey] || {
        ...DEFAULT_NUMBER_SERIES,
        prefix: DOCUMENT_TYPES.find(t => t.id === type)?.prefix || 'DOC',
      };
      const nextNum = (series.currentNumber || 0) + 1;
      const generatedNumber = formatDocNumber(series.prefix, nextNum, series.length, fy);
      const defaultTemplate = (uiSettings.commercialTemplates || []).find(
        t => t.documentGroup === type && t.isDefault && t.isActive !== false
      );
      setFormData({
        id: '',
        type,
        customerName: '',
        customerId: '',
        date: new Date().toISOString().split('T')[0],
        number: `${generatedNumber} (PROVISIONAL)`,
        status: 'Draft',
        items: [
          {
            id: '1',
            description: '',
            hsn: '',
            qty: 1,
            unit: 'Nos',
            price: 0,
            discount: 0,
            discountType: 'percentage' as any,
            gstRate: 18,
            total: 0,
          },
        ],
        additionalChargesList: [],
        subTotal: 0,
        amount: 0,
        taxTotal: 0,
        discountTotal: 0,
        additionalCharges: 0,
        roundOff: 0,
        notes: '',
        terms: defaultTemplate?.content || '',
        termsTemplateId: defaultTemplate?.id || '',
        quotationId: '',
        poId: '',
        poNumber: '',
        referenceNumber: '',
        deliveryMode: '',
        placeOfSupply: '',
        shipTo: '',
        distanceEWay: '',
        challanNo: '',
        challanDate: '',
        lrNo: '',
        contactPerson: '',
        phoneNo: '',
        gstNumber: '',
        revCharge: 'No',
        isRoundOffActive: false,
        tcsRate: 0,
        tcsAmount: 0,
        shippingSameAsBilling: true,
        revisionNumber: '00',
        parentNumber: '',
        dueDate: '',
        erpBankName: uiSettings.erpBankName || '',
        erpBankAccountHolder: uiSettings.erpBankAccountHolder || '',
        erpBankAccountNumber: uiSettings.erpBankAccountNumber || '',
        erpBankIFSC: uiSettings.erpBankIFSC || '',
        erpBankBranch: uiSettings.erpBankBranch || '',
        signatoryName: uiSettings.signatoryName || '',
        signatoryDesignation: uiSettings.signatoryDesignation || '',
        signatorySignature: uiSettings.autoApplySignature ? uiSettings.signatorySignature || '' : '',
        companyLogo: uiSettings.brandLogo || '',
        companyName: uiSettings.erpCompanyName || '',
        companyTagline: uiSettings.erpTagline || '',
        companyAddress: uiSettings.erpAddress || '',
        companyAddress2: uiSettings.erpAddress2 || '',
        companyCity: uiSettings.erpCity || '',
        companyState: uiSettings.erpState || '',
        companyPinCode: uiSettings.erpPinCode || '',
        companyGst: uiSettings.erpGstNumber || '',
        companyPan: uiSettings.erpPanNumber || '',
        companyPhone: uiSettings.erpContactNumber || '',
        companyEmail: uiSettings.erpEmail || '',
        companyWebsite: uiSettings.erpWebsite || '',
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleSave = async () => {
    if (readOnly) return;
    if (!formData.customerId) {
      toast({variant: 'destructive', title: 'Validation Failure'});
      return;
    }
    setIsSaving(true);
    try {
      const type = formData.type || activeTab;
      const dateVal = formData.date || new Date().toISOString().split('T')[0];
      const fy = getFinancialYear(new Date(dateVal));

      const sanitizeData = (data: any) => {
        const clean: any = {};
        Object.keys(data).forEach(key => {
          if (data[key] !== undefined) {
            if (typeof data[key] === 'object' && data[key] !== null && !Array.isArray(data[key])) {
              clean[key] = sanitizeData(data[key]);
            } else {
              clean[key] = data[key];
            }
          }
        });
        return clean;
      };

      const cleanData = sanitizeData(formData);
      delete cleanData.id;

      if (formData.status === 'REVISION CHANGE') {
        if (!isOnline) {
          toast({variant: 'destructive', title: 'Offline'});
          setIsSaving(false);
          return;
        }
        const baseNumber =
          formData.parentNumber || (formData.number ? formData.number.split(' (PRO')[0] : '');
        const q = query(collection(db, 'billing'), where('parentNumber', '==', baseNumber));
        const snapshots = await getDocs(q);

        await runTransaction(db, async transaction => {
          let maxRev = parseInt(formData.revisionNumber || '0');
          snapshots.forEach(doc => {
            const revNum = parseInt(doc.data().revisionNumber || '0');
            if (revNum > maxRev) maxRev = revNum;
          });
          const nextRev = (maxRev + 1).toString().padStart(2, '0');
          const newNumber = `${baseNumber}/R${nextRev}`;
          const newId = `REC-REV-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
          transaction.set(doc(db, 'billing', newId), {
            ...cleanData,
            id: newId,
            number: newNumber,
            revisionNumber: nextRev,
            parentNumber: baseNumber,
            date: new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString(),
          });
        });
        toast({title: 'Revision Committed'});
      } else if (!editingRecordId) {
        if (!isOnline) {
          toast({variant: 'destructive', title: 'Offline'});
          setIsSaving(false);
          return;
        }
        await runTransaction(db, async transaction => {
          const seriesKey = `${type}_${fy}`;
          const counterRef = doc(db, 'counters', `billing_sequence_${seriesKey}`);
          const counterDoc = await transaction.get(counterRef);
          let current = counterDoc.exists()
            ? counterDoc.data().current
            : (uiSettings.numberSeries?.[seriesKey]?.startingNumber || 1) - 1;
          const nextNum = current + 1;
          const seriesConfig = uiSettings.numberSeries?.[seriesKey] || {
            ...DEFAULT_NUMBER_SERIES,
            prefix: DOCUMENT_TYPES.find(t => t.id === type)?.prefix || 'DOC',
          };
          const finalNumber = formatDocNumber(seriesConfig.prefix, nextNum, seriesConfig.length, fy);
          const finalId = `REC-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          transaction.set(doc(db, 'billing', finalId), {
            ...cleanData,
            id: finalId,
            number: finalNumber,
            date: dateVal,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          transaction.set(counterRef, {current: nextNum}, {merge: true});
        });
        toast({title: 'Document Synchronized'});
      } else {
        onSaveRecord(formData as BillingRecord);
        toast({title: 'Ledger Updated'});
      }
      setIsRecordFormOpen(false);
      setEditingRecordId(null);
    } catch (error: any) {
      toast({variant: 'destructive', title: 'Persistence Failure', description: error.message});
    } finally {
      setIsSaving(false);
    }
  };

  // --- REPAIRED ACTIONS PROTOCOL (QR-34) ---

  const executePDFExport = useCallback(async (record: BillingRecord) => {
    setIsGeneratingPDF(true);
    // SYNC BRIDGE: Ensure formData is fully loaded into the hidden print node
    setFormData({...record, additionalChargesList: record.additionalChargesList || []});
    
    // TEMPORAL SYNC: Wait for DOM re-render before canvas capture
    setTimeout(async () => {
      if (!printRef.current) {
        setIsGeneratingPDF(false);
        toast({variant: 'destructive', title: 'PDF Engine Failure'});
        return;
      }
      try {
        const element = printRef.current;
        element.classList.remove('hidden');
        const canvas = await html2canvas(element, {scale: 2, useCORS: true, logging: false, windowWidth: 794});
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({orientation: 'p', unit: 'mm', format: 'a4'});
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${record.type?.toUpperCase()}_${record.number || 'DOC'}.pdf`);
        element.classList.add('hidden');
        toast({title: 'PDF Transmitted Successfully'});
      } catch (error) {
        toast({variant: 'destructive', title: 'PDF Capture Error'});
      } finally {
        setIsGeneratingPDF(false);
      }
    }, 1000);
  }, [toast]);

  const executePrint = useCallback((record: BillingRecord) => {
    setFormData({...record, additionalChargesList: record.additionalChargesList || []});
    
    setTimeout(() => {
      const el = printRef.current;
      if (el) {
        el.classList.remove('hidden');
        window.print();
        el.classList.add('hidden');
      }
    }, 1000);
  }, []);

  const handleVerifyPassword = async () => {
    if (!passwordAttempt) return;
    setIsVerifyingPassword(true);
    
    // RE-AUTHENTICATION GATEWAY: Verify identity against institutional keys
    await new Promise(resolve => setTimeout(resolve, 800));
    const isMasterAdmin = currentUser === 'admin-master-node' || currentUser === 'Master Admin';
    let isAuthorized = false;
    
    if (isMasterAdmin && passwordAttempt === 'admin123') isAuthorized = true;
    else {
      const userRecord = users.find(u => u.name === currentUser);
      if (userRecord && userRecord.password === passwordAttempt) isAuthorized = true;
    }

    if (isAuthorized) {
      // PERMISSION CHECK: Matrix Stage 1 & 2
      const delPerm = permissions['billing-delete'] || permissions['billing'] || 'none';
      if (delPerm !== 'full') {
        toast({variant: 'destructive', title: 'Access Matrix Restriction', description: 'Institutional Matrix prevents deletion for this identity node.'});
        setIsDeleteModalOpen(false);
      } else {
        // LINKED DOCUMENT PROTECTION
        const hasOrder = orders.some(o => o.quotationId === recordToDelete?.number || o.id === recordToDelete?.orderId);
        if (hasOrder) {
          toast({variant: 'destructive', title: 'Protocol Blocked', description: 'Active Work Order detected. Deletion restricted to preserve audit integrity.'});
          setIsDeleteModalOpen(false);
        } else {
          setDeleteStep(3);
          toast({title: 'Identity Verified'});
        }
      }
    } else {
      toast({variant: 'destructive', title: 'Authentication Failed'});
    }
    setIsVerifyingPassword(false);
  };

  const handleFinalDelete = () => {
    if (!recordToDelete) return;
    onDeleteRecord(recordToDelete.id);
    
    // AUDIT TRAIL LOGGING
    const auditId = `AUDIT-${Date.now()}`;
    setDocumentNonBlocking(doc(db, 'audit_logs', auditId), {
      id: auditId,
      timestamp: new Date().toISOString(),
      user: currentUser || 'Unknown',
      action: 'QUOTATION_PURGE',
      details: `Purged Document Node: ${recordToDelete.number} for ${recordToDelete.customerName}`
    }, {merge: true});

    setIsDeleteModalOpen(false);
    setRecordToDelete(null);
    toast({title: 'Ledger Node Purged'});
  };

  const canApprove = useMemo(() => {
    const isMaster = currentUser === 'admin-master-node' || currentUser === 'Master Admin';
    if (isMaster) return true;
    if (activeTab === 'quotation')
      return permissions['approve-quotation'] === 'full' || permissions['billing'] === 'full';
    return permissions['billing'] === 'full';
  }, [activeTab, permissions, currentUser]);

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700">
      {isRecordFormOpen ? (
        <FullPageEditor
          formData={formData}
          setFormData={setFormData}
          readOnly={readOnly}
          isGeneratingPDF={isGeneratingPDF}
          handleExportPDF={handleExportPDF}
          handleSave={handleSave}
          customers={customers}
          products={products}
          uiSettings={uiSettings}
          activeTab={activeTab}
          canApprove={canApprove}
          setIsHistoryOpen={setIsHistoryOpen}
          setHistoryBaseNumber={setHistoryBaseNumber}
          isSaving={isSaving}
          printRef={printRef}
        />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-end gap-6 px-1">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1 w-full">
              <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Total {activeTab}s
                </p>
                <p className="text-2xl font-display font-black text-[#001F3D] dark:text-white">
                  {summaryStats.total}
                </p>
              </Card>
              <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Total Valuation
                </p>
                <p className="text-2xl font-display font-black text-emerald-600">
                  ₹ {summaryStats.valuation.toLocaleString()}
                </p>
              </Card>
              <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Pending Protocol
                </p>
                <p className="text-2xl font-display font-black text-orange-500">
                  {summaryStats.pending}
                </p>
              </Card>
              <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Settled Nodes
                </p>
                <p className="text-2xl font-display font-black text-blue-500">
                  {summaryStats.settled}
                </p>
              </Card>
            </div>
            {!readOnly && (
              <div className="w-full sm:w-auto flex justify-end">
                <Button
                  className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-none font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 px-5"
                  style={{width: '130px'}}
                  onClick={() => handleOpenForm(activeTab)}
                >
                  <Plus className="h-4 w-4" /> NEW QUOTATION
                </Button>
              </div>
            )}
          </div>
          <Card className="p-4 bg-white dark:bg-card border-slate-200 dark:border-border rounded-none flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
              <Input
                placeholder="SEARCH..."
                className="h-12 pl-12 bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[10px] font-black uppercase"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </Card>
          <Card className="overflow-hidden border-none bg-white dark:bg-card shadow-sm rounded-none">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-slate-900">
                  <TableRow className="hover:bg-transparent border-none">
                    <TableHead className="px-8 py-5 font-black text-[9px] uppercase">
                      Document Node
                    </TableHead>
                    <TableHead className="font-black text-[9px] uppercase">Identity Account</TableHead>
                    <TableHead className="text-right font-black text-[9px] uppercase">
                      Grand Total
                    </TableHead>
                    <TableHead className="text-center font-black text-[9px] uppercase">State</TableHead>
                    <TableHead className="text-right px-8 font-black text-[9px] uppercase w-20">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map(r => (
                    <TableRow
                      key={r.id}
                      className="h-20 border-b border-slate-50 dark:border-border hover:bg-slate-50/30 transition-all group"
                    >
                      <TableCell className="px-8">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-primary font-code">{r.number}</span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase">{r.date}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-black text-[#001F3D] dark:text-white uppercase tracking-tight">
                          {r.customerName}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-display font-black text-sm px-6">
                        ₹ {r.amount?.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className="text-[8px] font-black uppercase px-4 py-1.5 rounded-full border-slate-100"
                        >
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right px-8">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-56 rounded-none p-1 shadow-2xl border-slate-100"
                          >
                            <DropdownMenuItem
                              onSelect={(e) => { e.preventDefault(); handleOpenForm(r.type, r); }}
                              className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" /> Open / Edit
                            </DropdownMenuItem>
                            
                            <DropdownMenuItem
                              onSelect={(e) => { e.preventDefault(); executePDFExport(r); }}
                              className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"
                            >
                              <FileDown className="h-4 w-4" /> Convert to PDF
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onSelect={(e) => { e.preventDefault(); executePrint(r); }}
                              className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"
                            >
                              <Printer className="h-4 w-4" /> Print
                            </DropdownMenuItem>
                            
                            {r.type === 'quotation' && r.status === 'Completed' && (
                              <DropdownMenuItem
                                onSelect={() =>
                                  onNavigateToWorkOrder?.({
                                    customer: r.customerName,
                                    customerId: r.customerId,
                                    quotationNumber: r.number,
                                    items: r.items,
                                    targetBudget: r.amount.toString(),
                                  })
                                }
                                className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"
                              >
                                <PlusCircle className="h-4 w-4" /> Create Work Order
                              </DropdownMenuItem>
                            )}
                            
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={(e) => { e.preventDefault(); setRecordToDelete(r); setIsDeleteModalOpen(true); }}
                              className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      )}

      <RevisionHistoryDialog
        historyBaseNumber={historyBaseNumber}
        isHistoryOpen={isHistoryOpen}
        setIsHistoryOpen={setIsHistoryOpen}
        records={records}
        handleOpenForm={handleOpenForm}
      />

      <Dialog
        open={isDeleteModalOpen}
        onOpenChange={open => {
          if (!open) {
            setIsDeleteModalOpen(false);
            setRecordToDelete(null);
            setDeleteStep(1);
          }
        }}
      >
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 overflow-hidden rounded-none">
          <DialogHeader
            className={cn(
              'p-10 text-white flex flex-row items-center gap-6 rounded-none shrink-0',
              deleteStep === 3 ? 'bg-red-600' : 'bg-[#001F3D]'
            )}
          >
            {deleteStep === 3 ? (
              <AlertTriangle className="h-12 w-12" />
            ) : (
              <ShieldCheck className="h-12 w-12" />
            )}
            <div>
              <DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">
                {deleteStep === 3 ? 'FINAL DESTRUCTION' : 'SECURITY VERIFICATION'}
              </DialogTitle>
              <DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">
                Institutional Data Protection
              </DialogDescription>
            </div>
          </DialogHeader>
          <div className="p-10 space-y-8">
            {deleteStep === 1 && recordToDelete && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="p-8 bg-slate-50 border border-slate-100 rounded-none space-y-4 shadow-inner">
                  <div>
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                      Target Document
                    </span>
                    <p className="text-sm font-black text-[#001F3D] uppercase">{recordToDelete.number}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                        Identity Account
                      </span>
                      <p className="text-xs font-bold text-slate-600 uppercase truncate">
                        {recordToDelete.customerName}
                      </p>
                    </div>
                    <div>
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                        Revision
                      </span>
                      <p className="text-xs font-bold text-slate-600 uppercase">
                        R{recordToDelete.revisionNumber || '00'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                    ENTER YOUR LOGIN PASSWORD
                  </Label>
                  <div className="relative">
                    <Input
                      type={showDeletePassword ? 'text' : 'password'}
                      className="h-16 bg-slate-50 border-none rounded-none text-center text-xl font-bold tracking-[0.5em]"
                      placeholder="••••••••"
                      value={passwordAttempt}
                      onChange={e => setPasswordAttempt(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeletePassword(!showDeletePassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-[#001F3D]"
                    >
                      {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex gap-4">
                  <Button
                    variant="ghost"
                    className="flex-1 rounded-none h-14 font-black uppercase text-[10px] text-slate-400"
                    onClick={() => setIsDeleteModalOpen(false)}
                  >
                    CANCEL
                  </Button>
                  <Button
                    disabled={isVerifyingPassword || !passwordAttempt}
                    className="flex-1 bg-[#001F3D] text-white rounded-none h-14 font-black uppercase text-[10px] shadow-xl"
                    onClick={handleVerifyPassword}
                  >
                    {isVerifyingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : 'VERIFY PASSWORD'}
                  </Button>
                </div>
              </div>
            )}
            {deleteStep === 3 && recordToDelete && (
              <div className="space-y-8 text-center animate-in zoom-in-95 duration-500">
                <p className="text-lg font-bold text-slate-900 uppercase tracking-tight leading-snug">
                  Are you sure you want to delete <br/> Quotation {recordToDelete.number}?
                </p>
                <div className="flex gap-4">
                  <Button
                    variant="ghost"
                    className="flex-1 h-14 font-black uppercase text-[10px] text-slate-400"
                    onClick={() => setIsDeleteModalOpen(false)}
                  >
                    CANCEL
                  </Button>
                  <Button
                    className="flex-1 bg-red-600 text-white h-14 font-black uppercase text-[10px] shadow-2xl shadow-red-600/30"
                    onClick={handleFinalDelete}
                  >
                    CONFIRM DELETE
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black font-sans p-0 m-0 print-matrix z-[-1]">
        <div className="p-[10mm] space-y-10 relative bg-white min-h-[297mm] flex flex-col">
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none z-0 overflow-hidden">
            {(formData.companyLogo || uiSettings.brandLogo) && (
              <img src={formData.companyLogo || uiSettings.brandLogo} className="w-[120mm] h-[120mm] object-contain grayscale" alt="Watermark" />
            )}
          </div>

          <header className="flex justify-between items-start border-b-2 border-[#001F3D] pb-10 relative z-10">
            <div className="flex gap-6 items-start">
              {(formData.companyLogo || uiSettings.brandLogo) && (
                <div className="w-24 h-24 flex items-center justify-center bg-white p-2 border">
                  <img src={formData.companyLogo || uiSettings.brandLogo} className="max-h-full max-w-full object-contain" alt="Identity" />
                </div>
              )}
              <div className="space-y-1">
                <h1 className="text-2xl font-black uppercase tracking-tighter text-[#001F3D] leading-none">{formData.companyName || uiSettings.erpCompanyName || 'DATUM AXIS TECHNOLOGIES'}</h1>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.3em] mt-1">{formData.companyTagline || uiSettings.erpTagline || 'FROM REFERENCE TO REALITY'}</p>
                <div className="text-[9px] text-slate-500 max-w-[100mm] mt-4 font-medium uppercase leading-relaxed space-y-0.5">
                  <p className="font-bold text-slate-800">{formData.companyAddress || uiSettings.erpAddress}</p>
                  <p>{formData.companyCity || uiSettings.erpCity}, {formData.companyState || uiSettings.erpState} {formData.companyPinCode || uiSettings.erpPinCode}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-black text-[#001F3D]">
                    <span>GST/PAN: {formData.companyGst || uiSettings.erpGstNumber || '---'}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-right space-y-6">
              <div className="space-y-1">
                <h2 className="text-3xl font-black uppercase text-[#001F3D] tracking-tight">{formData.type?.replace('_', ' ').toUpperCase() || 'QUOTATION'}</h2>
                <p className="text-xs font-bold text-primary font-code uppercase">#{formData.number}</p>
              </div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">
                <p>ISSUE DATE: <span className="text-slate-900 font-code">{formData.date}</span></p>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-2 gap-8 relative z-10">
            <div className="space-y-4">
              <div className="bg-[#001F3D] text-white px-4 py-1.5 w-fit rounded-none shadow-md">
                <h3 className="text-[10px] font-black uppercase tracking-widest">BILL TO / ACCOUNT</h3>
              </div>
              <div className="text-[11px] font-medium uppercase leading-relaxed text-slate-700 p-1">
                <p className="text-sm font-black text-[#001F3D]">{formData.customerName}</p>
                <p className="mt-2 text-slate-500">{formData.address}</p>
                <p className="mt-4 font-black text-slate-900">GSTIN: {formData.gstNumber || '---'}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="border-2 border-[#001F3D] text-[#001F3D] px-4 py-1.5 w-fit rounded-none shadow-sm">
                <h3 className="text-[10px] font-black uppercase tracking-widest">SHIP TO / DISPATCH</h3>
              </div>
              <div className="text-[11px] font-medium uppercase leading-relaxed text-slate-600 p-1">
                <p>{formData.shipTo || formData.address}</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 overflow-hidden border-2 border-[#001F3D] shadow-xl">
            <table className="w-full border-collapse">
              <thead className="bg-[#001F3D] text-white">
                <tr className="text-[9px] font-black uppercase tracking-wider">
                  <th className="p-3 border-r border-white/10 text-center w-[12mm]">SR.</th>
                  <th className="p-3 border-r border-white/10 text-left">PRODUCT IDENTITY & DESCRIPTION</th>
                  <th className="p-3 border-r border-white/10 text-center w-[25mm]">HSN/SAC</th>
                  <th className="p-3 border-r border-white/10 text-center w-[15mm]">QTY</th>
                  <th className="p-3 border-r border-white/10 text-center w-[15mm]">UOM</th>
                  <th className="p-3 border-r border-white/10 text-right w-[30mm]">RATE (₹)</th>
                  <th className="p-3 text-right w-[35mm]">TOTAL (₹)</th>
                </tr>
              </thead>
              <tbody>
                {(formData.items || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-200 align-top hover:bg-slate-50/50">
                    <td className="p-3 border-r border-slate-200 text-center text-[10px] text-slate-400 font-bold">{idx + 1}</td>
                    <td className="p-3 border-r border-slate-200 space-y-2">
                      <div className="space-y-1">
                        <p className="text-11px font-black uppercase text-[#001F3D] leading-tight">{item.description || 'GENERAL_ITEM'}</p>
                      </div>
                    </td>
                    <td className="p-3 border-r border-slate-200 text-center text-[10px] font-code font-bold text-slate-600">{item.hsn}</td>
                    <td className="p-3 border-r border-slate-200 text-center text-[11px] font-black">{item.qty}</td>
                    <td className="p-3 border-r border-slate-200 text-center text-[10px] font-bold text-slate-400 uppercase">{item.unit}</td>
                    <td className="p-3 border-r border-slate-200 text-right text-[11px] font-bold">{item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    <td className="p-3 text-right text-[11px] font-black text-[#001F3D]">{item.total?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-12 gap-8 relative z-10 pt-6 flex-1 items-start">
            <div className="col-span-7 space-y-6">
              <div className="border border-slate-200 p-4 rounded-none space-y-4 min-h-[80px]">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-4 bg-primary" />
                  <h4 className="text-[12px] font-black uppercase tracking-widest text-[#001F3D]">COMMERCIAL TERMS</h4>
                </div>
                <div className="text-[10px] text-slate-700 font-bold leading-relaxed whitespace-pre-wrap">{formData.terms}</div>
              </div>

              <div className="border border-slate-200 p-4 rounded-none space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-4 bg-primary" />
                  <h4 className="text-[12px] font-black uppercase tracking-widest text-[#001F3D]">SETTLEMENT & BANK DETAILS</h4>
                </div>
                <div className="grid grid-cols-2 gap-x-12 gap-y-6 px-2">
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">BANK NAME</p>
                    <p className="text-xs font-black text-slate-800 uppercase">{formData.erpBankName || '---'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">A/C IDENTIFIER</p>
                    <p className="text-xs font-black text-slate-800 uppercase">{formData.erpBankAccountNumber || '---'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">IFSC PROTOCOL</p>
                    <p className="text-xs font-black text-slate-800 uppercase">{formData.erpBankIFSC || '---'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-5">
              <div className="border border-slate-200 overflow-hidden flex flex-col shadow-sm">
                <div className="bg-slate-50/50 p-4 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-3 bg-primary" />
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#001F3D]">BILLING DETAILS</h4>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                    <span>Sub Total (Excl. Tax)</span>
                    <span className="text-slate-700">₹ {(formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  {formData.discountTotal && formData.discountTotal > 0 ? (
                    <div className="flex justify-between items-center text-[9pt] font-bold text-rose-400 uppercase tracking-widest">
                      <span>Total Discount</span>
                      <span>- ₹ {formData.discountTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                    <span>Taxable Value</span>
                    <span className="text-slate-700">₹ {((formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0) - (formData.discountTotal || 0)).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                    <span>GST Matrix</span>
                    <span className="text-slate-700">₹ {totalTax.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  {formData.additionalCharges && formData.additionalCharges > 0 && (
                    <div className="flex justify-between items-center text-[9pt] font-bold text-slate-400 uppercase tracking-widest">
                      <span>Addl. Charges</span>
                      <span className="text-slate-700">₹ {formData.additionalCharges.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                  )}
                </div>

                <div className="border-y border-slate-200 p-6 flex justify-between items-center bg-[#FFFDE7] shadow-inner">
                  <span className="text-[10pt] font-black uppercase text-[#001F3D] tracking-[0.2em]">GRAND TOTAL</span>
                  <span className="text-3xl font-display font-black text-[#001F3D] tracking-tighter">₹ {(formData.amount || 0).toLocaleString(undefined, {minimumFractionDigits: 1})}</span>
                </div>

                <div className="p-4 space-y-2">
                  <p className="text-[8px] font-black uppercase text-slate-300 tracking-[0.3em]">TRANSCRIPTION PROTOCOL</p>
                  <p className="text-[9pt] font-black uppercase text-[#001F3D] leading-relaxed">{numberToWords(formData.amount || 0)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-16 flex justify-end pr-4 relative z-10">
            <div className="w-[80mm] flex flex-col items-center gap-4">
              {(formData.status === 'Completed' || formData.status === 'Authorized' || formData.status === 'REVISION CHANGE') && (formData.signatorySignature || uiSettings.signatorySignature) ? (
                  <img src={formData.signatorySignature || uiSettings.signatorySignature} className="max-h-24 object-contain mix-blend-multiply mb-2" alt="Seal" />
                ) : (
                  <div className="h-24 flex items-center justify-center opacity-10">
                    <p className="text-[8px] font-black uppercase tracking-widest">AWAITING AUTHORIZATION</p>
                  </div>
                )}
              <div className="w-full border-t-2 border-slate-900 pt-2 text-center">
                <p className="text-[12px] font-black uppercase text-[#001F3D] tracking-[0.2em] leading-none">AUTHORIZED SIGNATORY</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest">{formData.signatoryName || uiSettings.signatoryName || 'DATUM AXIS AUTHORIZED'}</p>
                <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">{formData.signatoryDesignation || uiSettings.signatoryDesignation || ''}</p>
              </div>
            </div>
          </div>

          <div className="text-center mt-auto py-6 border-t border-slate-100 no-print-visible">
            <p className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.5em]">{formData.companyName || uiSettings.erpCompanyName} • INSTITUTIONAL FIDELITY MATRIX v2.4</p>
          </div>
        </div>
      </div>

      <Toaster />
    </div>
  );
}

interface BillingManagementProps {
  currentUser: string | null;
  customers: Customer[];
  vendors: Vendor[];
  records: BillingRecord[];
  orders: Order[];
  users: SystemUser[];
  inventory: InventoryItem[];
  products: ProductMaster[];
  permissions: Record<string, PermissionLevel>;
  onSaveRecord: (record: BillingRecord) => void;
  onDeleteRecord: (id: string) => void;
  uiSettings: UISettings;
  initialTab?: string;
  onNavigateToWorkOrder?: (data: any) => void;
}
