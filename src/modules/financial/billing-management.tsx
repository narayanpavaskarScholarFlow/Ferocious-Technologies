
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
  NumberSeries,
  ProductMaster,
  AdditionalCharge,
  AuditLog,
  BillingTemplate,
  PrintLayout,
} from '@/lib/types';
import {cn, getFinancialYear, formatDocNumber} from '@/lib/utils';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {ScrollArea, ScrollBar} from '@/components/ui/scroll-area';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import {useToast} from '@/hooks/use-toast';
import {DatePicker} from '@/components/ui/date-picker';
import {Textarea} from '@/components/ui/textarea';
import {
  parseISO,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
  format,
  isValid,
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
import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';

// --- INSTITUTIONAL UTILITIES ---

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

const STATUS_OPTIONS = [
  { label: 'Draft', color: 'bg-slate-100 text-slate-500 border-slate-200' },
  { label: 'Revised', color: 'bg-[#001F3D] text-white border-[#001F3D]' },
  { label: 'Pending', color: 'bg-amber-50 text-amber-600 border-amber-200' },
  { label: 'Authorized', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  { label: 'Paid', color: 'bg-green-50 text-green-600 border-green-200' },
];

function numberToWords(num: number): string {
  if (num === 0) return 'ZERO RUPEES ONLY';
  const single = [
    '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN',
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
      return convert(Math.floor(n / 100000)) + ' LAKH' + (remainder !== 0 ? ' ' + convert(remainder) : '');
    }
    const crore = Math.floor(n / 10000000);
    const croreRemainder = n % 10000000;
    return convert(crore) + ' CRORE' + (croreRemainder !== 0 ? ' ' + convert(croreRemainder) : '');
  }

  return (convert(Math.floor(num)) + ' RUPEES ONLY').trim().replace(/\s+/g, ' ');
}

// --- DYNAMIC RENDERER BRIDGE (ES-10) ---

const DynamicA4Renderer = ({ record, layout, uiSettings }: { record: Partial<BillingRecord>, layout: PrintLayout, uiSettings: UISettings }) => {
  const getSectionContent = (id: string) => {
    switch (id) {
      case 'logo': return <div className="w-full h-full flex items-center justify-center p-2">{(record.companyLogo || uiSettings.brandLogo) && <img src={record.companyLogo || uiSettings.brandLogo} className="max-h-full max-w-full object-contain" />}</div>;
      case 'companyInfo': return (
        <div className="space-y-0.5 leading-tight uppercase font-bold text-slate-700">
           <p className="text-[1.2em] font-black text-[#001F3D]">{record.companyName || uiSettings.erpCompanyName}</p>
           <p className="text-[0.8em] text-primary">{record.companyTagline || uiSettings.erpTagline}</p>
           <p className="text-[0.7em] text-slate-500 mt-1">{record.companyAddress || uiSettings.erpAddress}</p>
           <p className="text-[0.7em] text-slate-900 mt-1">GSTIN: {record.companyGst || uiSettings.erpGstNumber}</p>
        </div>
      );
      case 'title': return <h2 className="font-display font-black uppercase text-[#001F3D]">{record.type?.replace('_', ' ')}</h2>;
      case 'docNumber': return <p className="font-code font-bold text-[#001F3D]">#{record.number?.split(' (PRO')[0]}</p>;
      case 'docDate': return <p className="font-bold text-slate-500 uppercase tracking-tighter">DATE: {record.date}</p>;
      case 'validityDate': return <p className="font-bold text-slate-500 uppercase tracking-tighter">VALID UNTIL: {record.dueDate || '---'}</p>;
      case 'billTo': return (
        <div className="space-y-1 text-slate-700 uppercase">
           <p className="text-[11px] font-black text-[#001F3D]">{record.customerName}</p>
           <p className="text-[9px] font-medium leading-relaxed">{record.address}</p>
           <p className="text-[9px] font-black text-slate-900 mt-2">GST: {record.gstNumber || '---'}</p>
        </div>
      );
      case 'shipTo': return (
        <div className="space-y-1 text-slate-700 uppercase">
           <p className="text-[9px] font-medium leading-relaxed">{record.shipTo || record.address}</p>
        </div>
      );
      case 'productMatrix': return (
        <div className="w-full border-2 border-[#001F3D]">
           <div className="bg-[#001F3D] text-white flex text-[8px] font-black p-1">
              <span className="w-10 text-center">SR.</span>
              <span className="flex-1">IDENTITY_PROTOCOL</span>
              <span className="w-20 text-center">HSN</span>
              <span className="w-12 text-center">QTY</span>
              <span className="w-24 text-right pr-2">RATE</span>
           </div>
           {(record.items || []).map((item, idx) => (
             <div key={idx} className="flex border-t border-slate-100 p-2 text-[9px] font-bold">
                <span className="text-center text-slate-300 w-10">{idx+1}</span>
                <span className="flex-1 text-[#001F3D] truncate">{item.description}</span>
                <span className="w-20 text-center font-code">{item.hsn}</span>
                <span className="w-12 text-center">{item.qty}</span>
                <span className="w-24 text-right pr-2">₹ {item.price?.toLocaleString()}</span>
             </div>
           ))}
        </div>
      );
      case 'billingDetails': return (
        <div className="space-y-2 text-right">
           <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400"><span>SUB TOTAL</span><span>₹ {record.subTotal?.toLocaleString()}</span></div>
           {record.discountTotal ? <div className="flex justify-between gap-10 text-[10px] font-bold text-rose-500"><span>DISCOUNT</span><span>- ₹ {record.discountTotal.toLocaleString()}</span></div> : null}
           <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400"><span>GST MATRIX</span><span>₹ {record.taxTotal?.toLocaleString()}</span></div>
           <div className="border-t-2 border-[#001F3D] pt-2 flex justify-between gap-10 text-lg font-display font-black text-[#001F3D]"><span>TOTAL</span><span>₹ {record.amount?.toLocaleString()}</span></div>
           <div className="pt-2"><p className="text-[8px] font-black uppercase text-slate-300">In Words: {numberToWords(record.amount || 0)}</p></div>
        </div>
      );
      case 'commercialTerms': return (
        <div className="space-y-1">
           <h4 className="text-[9px] font-black uppercase tracking-widest text-[#001F3D]">Terms & Conditions</h4>
           <div className="text-[8px] text-slate-500 whitespace-pre-wrap leading-relaxed">{record.terms}</div>
        </div>
      );
      case 'bankDetails': return (
        <div className="space-y-1">
           <h4 className="text-[9px] font-black uppercase tracking-widest text-[#001F3D]">Settlement Matrix</h4>
           <div className="text-[8px] text-slate-500 font-bold uppercase">
              <p>{record.erpBankName}</p>
              <p>A/C: {record.erpBankAccountNumber}</p>
              <p>IFSC: {record.erpBankIFSC}</p>
           </div>
        </div>
      );
      case 'signature': return (
        <div className="flex flex-col items-center gap-2">
           {record.signatorySignature || uiSettings.signatorySignature ? <img src={record.signatorySignature || uiSettings.signatorySignature} className="max-h-16 object-contain mix-blend-multiply" /> : <div className="h-10 w-20 border-2 border-dashed border-slate-100" />}
           <div className="text-center"><p className="text-[10px] font-black uppercase">{record.signatoryName || uiSettings.signatoryName}</p><p className="text-[8px] font-bold text-slate-400 uppercase">Authorized Signatory</p></div>
        </div>
      );
      case 'watermark': return <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.04] z-0"><img src={record.companyLogo || uiSettings.brandLogo} className="w-[100mm]" /></div>;
      case 'footer': return <div className="w-full text-center py-4 border-t border-slate-100"><p className="text-[7px] font-bold text-slate-300 uppercase tracking-[0.5em]">{record.companyName} • Institutional Fidelity v2.4</p></div>;
      default: return null;
    }
  };

  return (
    <div className={cn("relative bg-white mx-auto", layout.orientation === 'landscape' ? "w-[297mm] h-[210mm]" : "w-[210mm] h-[297mm]")}>
       {layout.sections.filter(s => s.visible).map(section => (
         <div 
           key={section.id} 
           className="absolute overflow-hidden"
           style={{ 
             left: `${section.x}mm`, top: `${section.y}mm`, width: `${section.width}mm`, height: `${section.height || 10}mm`,
             textAlign: section.textAlign, fontSize: `${section.fontSize}pt`, fontWeight: section.fontWeight, opacity: section.opacity ?? 1
           }}
         >
            {getSectionContent(section.id)}
         </div>
       ))}
    </div>
  );
};

// --- SUB-COMPONENTS ---

const FullPageEditor = ({
  formData,
  setFormData,
  readOnly,
  isGeneratingPDF,
  handleExportPDF,
  handleSave,
  handleSaveAndPrint,
  customers,
  products,
  uiSettings,
  activeTab,
  isSaving,
  totalQuotationVal,
  totalTax,
  totalAdditionalChargesValue,
  grandTotal,
  showDiscount,
  setIsHistoryOpen,
  setHistoryBaseNumber,
}: {
  formData: Partial<BillingRecord>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<BillingRecord>>>;
  readOnly: boolean;
  isGeneratingPDF: boolean;
  handleExportPDF: () => void;
  handleSave: () => void;
  handleSaveAndPrint: () => void;
  customers: Customer[];
  products: ProductMaster[];
  uiSettings: UISettings;
  activeTab: string;
  isSaving: boolean;
  totalQuotationVal: number;
  totalTax: number;
  totalAdditionalChargesValue: number;
  grandTotal: number;
  showDiscount: boolean;
  setIsHistoryOpen: (b: boolean) => void;
  setHistoryBaseNumber: (s: string | null) => void;
}) => {
  const {toast} = useToast();

  const handleUpdateItem = (idx: number, updates: Partial<BillingLineItem>) => {
    const newItems = [...(formData.items || [])];
    const updatedItem = {...newItems[idx], ...updates};
    
    let baseTotal = (updatedItem.qty || 0) * (updatedItem.price || 0);
    let discountAmt = 0;
    if (updatedItem.discount > 0) {
      if (updatedItem.discountType === 'percentage') {
        discountAmt = baseTotal * (updatedItem.discount / 100);
      } else {
        discountAmt = updatedItem.discount;
      }
    }
    updatedItem.total = baseTotal - discountAmt;
    
    newItems[idx] = updatedItem as BillingLineItem;
    setFormData(prev => ({...prev, items: newItems}));
  };

  const handleAddItem = () => {
    const newItem: BillingLineItem = {
      id: Math.random().toString(36).substr(2, 9),
      description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage' as any, gstRate: 18, total: 0,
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

  const activeQuotationTemplates = useMemo(() => {
    return (uiSettings.commercialTemplates || []).filter(t => t.documentGroup === activeTab && t.type === 'terms' && t.isActive !== false);
  }, [uiSettings.commercialTemplates, activeTab]);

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
        </div>
        <div className="flex gap-3">
          {parseInt(formData.revisionNumber || '0') > 0 && (
            <Button
              variant="outline"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-xl px-6 h-10 font-bold uppercase text-[9px] tracking-widest"
              onClick={() => {
                setHistoryBaseNumber(formData.parentNumber || formData.number || null);
                setIsHistoryOpen(true);
              }}
            >
              <RevisionIcon className="h-4 w-4 mr-2" /> History
            </Button>
          )}
          <Button
            disabled={isGeneratingPDF}
            className="bg-white/10 border-white/20 text-white h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2"
            onClick={handleExportPDF}
          >
            {isGeneratingPDF ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} PDF
          </Button>
          {!readOnly && (
            <>
              <Button
                disabled={isSaving}
                className="bg-[#00E5A8] hover:bg-emerald-600 text-[#001F3D] h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2"
                onClick={handleSaveAndPrint}
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Printer className="h-4 w-4" />} Save & Print
              </Button>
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
            </>
          )}
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full p-6 space-y-6 no-print">
        <Card className="p-8 md:p-10 border-slate-200 shadow-sm rounded-none bg-white relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.02] pointer-events-none"
            style={{backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px'}}
          />
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 relative z-10">
            <div className="flex gap-8 items-start">
              {(formData.companyLogo || uiSettings.brandLogo) && (
                <div className="h-24 w-24 bg-white border border-slate-100 p-2 rounded-none flex items-center justify-center shadow-sm shrink-0">
                  <img src={formData.companyLogo || uiSettings.brandLogo} alt="Logo" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-display font-black uppercase text-[#001F3D] tracking-tighter leading-none">
                  {formData.companyName || uiSettings.erpCompanyName || 'DATUM AXIS'}
                </h1>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.3em] mt-1">
                  {formData.companyTagline || uiSettings.erpTagline}
                </p>
                <div className="text-[9px] text-slate-500 max-w-[100mm] mt-4 font-medium uppercase leading-relaxed space-y-0.5">
                  <p className="font-bold text-slate-800">{formData.companyAddress || uiSettings.erpAddress}</p>
                  <p>
                    {formData.companyCity || uiSettings.erpCity}, {formData.companyState || uiSettings.erpState} {formData.companyPinCode || uiSettings.erpPinCode}
                  </p>
                  <div className="pt-1.5 flex flex-wrap gap-x-4 gap-y-0.5">
                     {(formData.companyGst || uiSettings.erpGstNumber) && <p className="font-black text-[#001F3D]">GSTIN: {formData.companyGst || uiSettings.erpGstNumber}</p>}
                     <p className="text-slate-600">PHONE: {formData.companyPhone || uiSettings.erpContactNumber}</p>
                     {(formData.companyEmail || uiSettings.erpEmail) && <p className="text-slate-600">EMAIL: {formData.companyEmail || uiSettings.erpEmail}</p>}
                     {(formData.companyWebsite || uiSettings.erpWebsite) && <p className="text-slate-600">WEB: {formData.companyWebsite || uiSettings.erpWebsite}</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Customer Identity</h3>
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
                  <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase py-3">{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Card>

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Address Matrix</h3>
              <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">Same as Billing</span>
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
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Billing Address</Label>
                <Textarea
                  readOnly={readOnly}
                  className="bg-slate-50 border-none rounded-xl text-xs min-h-[80px] font-medium uppercase shadow-inner"
                  value={formData.address}
                  onChange={e => {
                    const val = e.target.value;
                    const updates: any = {address: val};
                    if (formData.shippingSameAsBilling) updates.shipTo = val;
                    setFormData(prev => ({...prev, ...updates}));
                  }}
                />
              </div>
              {!formData.shippingSameAsBilling && (
                <div className="space-y-2 animate-in fade-in duration-300">
                  <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Shipping Address</Label>
                  <Textarea
                    readOnly={readOnly}
                    className="bg-white border border-slate-200 rounded-xl text-xs min-h-[80px] font-medium uppercase"
                    value={formData.shipTo}
                    onChange={e => setFormData(prev => ({...prev, shipTo: e.target.value}))}
                  />
                </div>
              )}
            </div>
          </Card>

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Metadata Protocol</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1"><Label className="text-[9px] font-bold uppercase text-slate-400">Doc #</Label><Input readOnly className="h-10 bg-slate-50 border-none rounded-xl font-code text-xs" value={formData.number} /></div>
              <div className="space-y-1"><Label className="text-[9px] font-bold uppercase text-slate-400">Date</Label><DatePicker disabled={readOnly} value={formData.date} onChange={val => setFormData(prev => ({...prev, date: val}))} className="h-10" /></div>
              <div className="space-y-1"><Label className="text-[9px] font-bold uppercase text-slate-400">Validity Date</Label><DatePicker disabled={readOnly} value={formData.dueDate} onChange={val => setFormData(prev => ({...prev, dueDate: val}))} className="h-10" /></div>
              <div className="space-y-1">
                <Label className="text-[9px] font-bold uppercase text-slate-400">Status Node</Label>
                <Select disabled={readOnly} value={formData.status} onValueChange={(val)=>setFormData(prev=>({...prev, status: val}))}>
                   <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase">
                      <SelectValue />
                   </SelectTrigger>
                   <SelectContent className="rounded-xl shadow-2xl border-slate-100">
                      {STATUS_OPTIONS.map(opt => <SelectItem key={opt.label} value={opt.label} className="text-[10px] font-bold uppercase py-2">{opt.label}</SelectItem>)}
                   </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </div>

        <Card className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-50 dark:border-border bg-slate-50/50 flex justify-between items-center no-print">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Product Matrix</h3>
            <Button disabled={readOnly} variant="ghost" size="sm" className="h-8 text-[8px] font-black uppercase text-primary gap-2" onClick={handleAddItem}><Plus className="h-3.5 w-3.5" /> Append Item</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-border text-[8px] font-black uppercase text-slate-400">
                  <th className="py-3 px-4 w-12 text-center border-r dark:border-border">SR.</th>
                  <th className="py-3 px-4 border-r dark:border-border">IMAGE</th>
                  <th className="py-3 px-4 border-r dark:border-border">IDENTITY & DESCRIPTION</th>
                  <th className="py-3 px-4 w-24 border-r dark:border-border">HSN/SAC</th>
                  <th className="py-3 px-4 w-20 text-center border-r dark:border-border">QTY.</th>
                  <th className="py-3 px-4 w-32 text-center border-r dark:border-border">RATE</th>
                  <th className="py-3 px-4 w-20 text-center border-r dark:border-border">GST %</th>
                  {showDiscount && <th className="py-3 px-4 w-24 text-center border-r dark:border-border">DISCOUNT</th>}
                  <th className="py-3 px-4 w-32 text-right">TOTAL</th>
                  <th className="py-3 px-4 w-16 text-center no-print">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {(formData.items || []).map((item, idx) => (
                  <tr key={item.id} className="border-b border-slate-100 dark:border-border hover:bg-slate-50/50 align-top">
                    <td className="text-center py-6 border-r dark:border-border text-[10px] font-bold text-slate-300">{idx + 1}</td>
                    <td className="p-4 border-r dark:border-border w-24">
                       <div className="relative h-16 w-16 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-center overflow-hidden group">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} className="h-full w-full object-contain" alt="Product" />
                          ) : (
                            <ImageIcon className="h-6 w-6 text-slate-200" />
                          )}
                          {!readOnly && (
                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center no-print">
                              <label className="cursor-pointer">
                                <Upload className="h-4 w-4 text-white" />
                                <input
                                  type="file"
                                  className="hidden"
                                  accept="image/*"
                                  onChange={(e) => handleImageUpload(idx, e)}
                                />
                              </label>
                            </div>
                          )}
                       </div>
                    </td>
                    <td className="p-4 border-r dark:border-border space-y-3">
                      <Select disabled={readOnly} value={item.productId} onValueChange={pId => {
                        const p = products.find(x => x.id === pId);
                        handleUpdateItem(idx, { productId: pId, description: p?.name || '', hsn: p?.hsn || '', price: p?.saleRate || 0, imageUrl: p?.imageUrls?.[0] || p?.imageUrl || '', gstRate: p?.gstRate || 18 });
                      }}>
                        <SelectTrigger className="border-none bg-slate-50 h-10 text-[11px] font-black uppercase rounded-lg shadow-inner focus:ring-0">
                          <SelectValue placeholder="Identify Product..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                          {products.map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase py-2">{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Textarea readOnly={readOnly} placeholder="Description..." className="min-h-[60px] bg-white border-slate-100 text-[10px] font-medium leading-relaxed resize-none" value={item.description} onChange={e => handleUpdateItem(idx, {description: e.target.value})} />
                    </td>
                    <td className="p-4 border-r dark:border-border"><Input readOnly className="border-none bg-transparent h-10 text-center text-[10px] font-code" value={item.hsn} /></td>
                    <td className="p-4 border-r dark:border-border"><Input readOnly={readOnly} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner" value={item.qty} onChange={e => handleUpdateItem(idx, {qty: Number(e.target.value)})} /></td>
                    <td className="p-4 border-r dark:border-border"><Input readOnly={readOnly} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner" value={item.price} onChange={e => handleUpdateItem(idx, {price: Number(e.target.value)})} /></td>
                    <td className="p-4 border-r dark:border-border">
                       <Select disabled={readOnly} value={item.gstRate.toString()} onValueChange={(val)=>handleUpdateItem(idx, {gstRate: Number(val)})}>
                          <SelectTrigger className="h-9 border-none bg-slate-50 rounded-lg text-[10px] font-bold"><SelectValue /></SelectTrigger>
                          <SelectContent className="rounded-xl shadow-2xl border-slate-100"><SelectItem value="0" className="text-[10px] font-bold uppercase">0%</SelectItem><SelectItem value="5" className="text-[10px] font-bold uppercase">5%</SelectItem><SelectItem value="12" className="text-[10px] font-bold uppercase">12%</SelectItem><SelectItem value="18" className="text-[10px] font-bold uppercase">18%</SelectItem><SelectItem value="28" className="text-[10px] font-bold uppercase">28%</SelectItem></SelectContent>
                       </Select>
                    </td>
                    {showDiscount && (
                      <td className="p-4 border-r dark:border-border">
                        <div className="flex flex-col gap-1">
                          <Input readOnly={readOnly} type="number" className="h-9 bg-slate-50 border-none rounded-lg text-center text-[10px] font-bold" value={item.discount} onChange={e => handleUpdateItem(idx, {discount: Number(e.target.value)})} />
                          <Select disabled={readOnly} value={item.discountType} onValueChange={(val: any) => handleUpdateItem(idx, {discountType: val})}>
                            <SelectTrigger className="h-6 border-none bg-transparent text-[8px] font-bold uppercase"><SelectValue /></SelectTrigger>
                            <SelectContent className="rounded-lg"><SelectItem value="percentage" className="text-[8px] font-bold">%</SelectItem><SelectItem value="amount" className="text-[8px] font-bold">Amt</SelectItem></SelectContent>
                          </Select>
                        </div>
                      </td>
                    )}
                    <td className="p-4 text-right text-[11px] font-black text-[#001F3D] py-6 border-r dark:border-border">₹ {item.total?.toLocaleString()}</td>
                    <td className="p-4 text-center no-print">
                      {!readOnly && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-4 w-4" /></Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 no-print">
          <div className="col-span-12 lg:col-span-7 space-y-6">
            <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-6">
              <div className="flex justify-between items-center border-b pb-4">
                 <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Commercial Terms</h3>
                 <Select disabled={readOnly} value={formData.termsTemplateId} onValueChange={(val) => {
                    const template = activeQuotationTemplates.find(t => t.id === val);
                    if (template) setFormData(prev => ({...prev, terms: template.content, termsTemplateId: val, termsTemplateName: template.name}));
                 }}>
                    <SelectTrigger className="h-9 w-64 bg-slate-50 border-none rounded-lg text-[9px] font-black uppercase shadow-inner">
                       <SelectValue placeholder="SELECT TEMPLATE MATRIX" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-2xl border-slate-100">
                       {activeQuotationTemplates.map(t => <SelectItem key={t.id} value={t.id} className="text-[9px] font-bold uppercase py-2">{t.name}</SelectItem>)}
                    </SelectContent>
                 </Select>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl shadow-inner min-h-[100px] p-4">
                <Textarea readOnly={readOnly} className="min-h-[80px] bg-transparent border-none text-[10px] font-medium leading-relaxed resize-none p-0" value={formData.terms} onChange={e => setFormData(prev => ({...prev, terms: e.target.value}))} />
              </div>
            </Card>
            <Card className="p-6 bg-slate-50 dark:bg-slate-900 border-none rounded-3xl shadow-inner space-y-8">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white border-l-4 border-emerald-500 pl-4">Settlement Matrix (Bank Details)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Beneficiary</p><p className="text-sm font-black text-slate-700 dark:text-white uppercase">{formData.erpBankAccountHolder || '---'}</p></div>
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Institutional Bank</p><p className="text-sm font-black text-slate-700 dark:text-white uppercase">{formData.erpBankName || '---'}</p></div>
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Account Node</p><p className="text-sm font-black text-primary font-code">{formData.erpBankAccountNumber || '---'}</p></div>
                <div className="space-y-1"><p className="text-[8px] font-black text-primary font-code uppercase tracking-widest">IFSC Protocol</p><p className="text-sm font-black text-primary font-code uppercase">{formData.erpBankIFSC || '---'}</p></div>
              </div>
            </Card>
          </div>
          <div className="col-span-12 lg:col-span-5 space-y-6">
            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl space-y-6">
              <div className="flex items-center justify-between border-b pb-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest flex items-center gap-2"><Receipt className="h-4 w-4" /> Billing Details</h3>
                {!readOnly && <Button variant="ghost" size="sm" onClick={handleAddCharge} className="h-7 text-[8px] font-black uppercase text-primary gap-1.5 hover:bg-primary/5"><PlusCircle className="h-3.5 w-3.5" /> Add Charge</Button>}
              </div>

              <div className="space-y-4">
                 {(formData.additionalChargesList || []).map((charge, cIdx) => (
                    <div key={charge.id || cIdx} className="grid grid-cols-12 gap-2 items-end">
                       <div className="col-span-5">
                          <Select disabled={readOnly} value={charge.type} onValueChange={(val: any)=>handleUpdateCharge(cIdx, {type: val})}>
                             <SelectTrigger className="h-9 text-[10px] bg-slate-50 border-none rounded-lg"><SelectValue /></SelectTrigger>
                             <SelectContent className="rounded-lg shadow-xl"><SelectItem value="TRANSPORT" className="text-[10px] font-bold uppercase">TRANSPORT</SelectItem><SelectItem value="PACKING" className="text-[10px] font-bold uppercase">PACKING</SelectItem><SelectItem value="LIFTING" className="text-[10px] font-bold uppercase">LIFTING</SelectItem><SelectItem value="OTHER" className="text-[10px] font-bold uppercase">OTHER</SelectItem></SelectContent>
                          </Select>
                       </div>
                       <div className="col-span-5"><Input disabled={readOnly} className="h-9 text-[10px] bg-slate-50 border-none rounded-lg text-center font-bold" type="number" value={charge.amount} onChange={e => handleUpdateCharge(cIdx, {amount: Number(e.target.value)})} /></div>
                       <div className="col-span-2"><Button disabled={readOnly} variant="ghost" size="icon" onClick={() => handleRemoveCharge(cIdx)}><X className="h-4 w-4 text-red-500" /></Button></div>
                    </div>
                 ))}
              </div>

              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Sub Total (Excl. Tax)</span><span>₹ {totalQuotationVal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
                {formData.discountTotal && formData.discountTotal > 0 && (
                  <div className="flex justify-between items-center text-[11px] font-bold text-rose-400 uppercase tracking-widest">
                    <span>Total Discount</span>
                    <span>- ₹ {formData.discountTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Taxable Value</span><span>₹ {(totalQuotationVal - (formData.discountTotal || 0)).toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>GST Matrix</span><span>₹ {totalTax.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
                
                {(formData.additionalChargesList || []).length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Additional Charges Breakdown</p>
                    {(formData.additionalChargesList || []).map((charge, idx) => (
                      <div key={charge.id || idx} className="flex justify-between items-center text-[10px] text-slate-600 uppercase">
                        <span>{charge.type} {charge.description ? `(${charge.description})` : ''}</span>
                        <span className="font-bold">₹ {charge.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center text-[10px] font-black text-[#001F3D] uppercase pt-2 border-t border-dotted border-slate-200">
                      <span>Total Additional Charges</span>
                      <span>₹ {totalAdditionalChargesValue.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                  </div>
                )}

                <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-6 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary shadow-inner">
                  <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">GRAND TOTAL</span>
                  <span className="text-2xl font-display font-black text-[#001F3D] dark:text-primary mr-4">₹ {grandTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
                <div className="pt-4 space-y-1"><p className="text-[7px] font-black text-slate-300 tracking-[0.4em]">TRANSCRIPTION PROTOCOL</p><p className="text-[10px] font-black uppercase text-[#001F3D] dark:text-primary leading-relaxed">{numberToWords(grandTotal)}</p></div>
              </div>
            </Card>

            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-3xl space-y-6">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white border-l-4 border-slate-300 pl-4">Authorized Signatory</h4>
              <div className="flex flex-col items-center justify-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                {(formData.status === 'Completed' || formData.status === 'Authorized' || formData.status === 'Revised') && (formData.signatorySignature || uiSettings.signatorySignature) ? (
                  <div className="flex flex-col items-center gap-6 animate-in zoom-in-95 duration-500">
                    <img src={formData.signatorySignature || uiSettings.signatorySignature} className="max-h-24 object-contain mix-blend-multiply" alt="Seal" />
                    <div className="text-center"><p className="text-sm font-black text-[#001F3D] uppercase">{formData.signatoryName || uiSettings.signatoryName}</p><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{formData.signatoryDesignation || uiSettings.signatoryDesignation}</p></div>
                  </div>
                ) : (<div className="flex flex-col items-center gap-4 opacity-20"><Lock className="h-10 w-10" /><p className="text-[8px] font-black uppercase tracking-widest">Awaiting Authorization</p></div>)}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RevisionHistoryDialogProps {
  historyBaseNumber: string | null;
  isHistoryOpen: boolean;
  setIsHistoryOpen: (b: boolean) => void;
  records: BillingRecord[];
  handleOpenForm: (type: string, record: BillingRecord) => void;
}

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
            <div><DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">Revision History</DialogTitle></div>
          </div>
        </DialogHeader>
        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="p-8">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow><TableHead className="px-6 py-4 font-black text-[9px] uppercase">Rev</TableHead><TableHead className="font-black text-[9px] uppercase">Number</TableHead><TableHead className="font-black text-[9px] uppercase text-right">Total</TableHead><TableHead className="text-right px-6"></TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {history.map(rev => (
                  <TableRow key={rev.id} className="h-16 hover:bg-slate-50/50">
                    <TableCell className="px-6"><Badge variant="outline" className="font-code font-bold">R{rev.revisionNumber || '00'}</Badge></TableCell>
                    <TableCell className="font-bold text-[#001F3D] uppercase">{rev.number}</TableCell>
                    <TableCell className="text-right font-display font-bold">₹ {rev.amount?.toLocaleString()}</TableCell>
                    <TableCell className="text-right px-6"><Button variant="ghost" size="icon" onClick={() => { handleOpenForm(rev.type, rev); setIsHistoryOpen(false); }}><Eye className="h-4 w-4" /></Button></TableCell>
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
  onNavigateToWorkOrder
}: BillingManagementProps) {
  const {firestore: db, isOnline} = useFirebase();
  const {toast} = useToast();

  const isMasterAdmin = useMemo(() => {
    return currentUser === 'admin-master-node' || 
           currentUser === 'Master Admin' || 
           users.find(u => u.id === currentUser)?.role === 'Master Admin' ||
           users.find(u => u.id === currentUser)?.role === 'Super Master Admin';
  }, [currentUser, users]);

  const [formData, setFormData] = useState<Partial<BillingRecord>>({});
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyBaseNumber, setHistoryBaseNumber] = useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1);
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<BillingRecord | null>(null);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);

  // Financial Calculations
  const totalQuotationVal = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0);
  }, [formData.items]);

  const totalTax = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total * ((i.gstRate || 0) / 100)), 0);
  }, [formData.items]);

  const totalAdditionalChargesValue = useMemo(() => {
    return (formData.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0);
  }, [formData.additionalChargesList]);

  const grandTotal = useMemo(() => {
    let total = totalQuotationVal + totalTax + totalAdditionalChargesValue;
    total += formData.tcsAmount || 0;
    total -= formData.discountTotal || 0;
    return formData.isRoundOffActive ? Math.round(total) : total;
  }, [totalQuotationVal, totalTax, totalAdditionalChargesValue, formData.tcsAmount, formData.discountTotal, formData.isRoundOffActive]);

  // ES-10: Resolution Node for Active Designer Template
  const activeDesignerTemplate = useMemo(() => {
    return uiSettings.allLayouts?.find(l => l.documentType === activeTab && l.status === 'Active');
  }, [uiSettings.allLayouts, activeTab]);

  const showDiscount = useMemo(() => {
    return parseInt(formData.revisionNumber || '0') > 0;
  }, [formData.revisionNumber]);

  const currentTabPermission = useMemo(() => {
    const mapping: Record<string, string> = {
      quotation: 'billing-quotation', invoice: 'billing-invoice', purchase_order: 'billing-po', delivery_challan: 'billing-dc', proforma: 'billing-proforma', inward_payment: 'billing-inward', outward_payment: 'billing-outward',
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
      if (!latestRevs[base] || parseInt(latestRevs[base].revisionNumber || '0') < rev) latestRevs[base] = r;
    });
    const items = Object.values(latestRevs);
    let valuationTotal = 0; let pendingCount = 0; let settledCount = 0;
    items.forEach(r => {
      valuationTotal += Number(r.amount) || 0;
      const s = (r.status || '').toLowerCase();
      if (['paid', 'completed', 'authorized', 'settled', 'revised'].includes(s)) settledCount++; else pendingCount++;
    });
    return {total: items.length, valuation: valuationTotal, pending: pendingCount, settled: settledCount};
  }, [records, activeTab]);

  const filteredRecords = useMemo(() => {
    const tabRecords = records.filter(r => r.type === activeTab);
    const latestRevs: Record<string, BillingRecord> = {};
    tabRecords.forEach(r => {
      const baseNumber = r.parentNumber || r.number || r.id;
      const currentRev = parseInt(r.revisionNumber || '0');
      if (!latestRevs[baseNumber] || parseInt(latestRevs[baseNumber].revisionNumber || '0') < currentRev) latestRevs[baseNumber] = r;
    });
    return Object.values(latestRevs).filter(r => (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) || (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()));
  }, [records, activeTab, searchTerm]);

  const handleOpenForm = (type: string, record?: BillingRecord) => {
    if (record) {
      setEditingRecordId(record.id);
      const mappedStatus = record.status === 'REVISION CHANGE' ? 'Revised' : record.status;
      setFormData({ ...record, status: mappedStatus, additionalChargesList: record.additionalChargesList || [], shippingSameAsBilling: record.shippingSameAsBilling ?? record.shipTo === record.address });
    } else {
      setEditingRecordId(null);
      const fy = getFinancialYear();
      const seriesKey = `${type}_${fy}`;
      const nextNum = (uiSettings.numberSeries?.[seriesKey]?.currentNumber || 0) + 1;
      const seriesConfig = uiSettings.numberSeries?.[seriesKey] || { prefix: DOCUMENT_TYPES.find(t => t.id === type)?.prefix || 'DOC', length: 3 };
      const generatedNumber = formatDocNumber(seriesConfig.prefix, nextNum, seriesConfig.length, fy);
      const defaultTemplate = (uiSettings.commercialTemplates || []).find(t => t.documentGroup === type && t.isDefault && t.isActive !== false);
      setFormData({
        id: '', type, customerName: '', customerId: '', date: new Date().toISOString().split('T')[0], number: `${generatedNumber} (PROVISIONAL)`, status: 'Draft',
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage' as any, gstRate: 18, total: 0 }],
        additionalChargesList: [], terms: defaultTemplate?.content || '', termsTemplateId: defaultTemplate?.id || '', shippingSameAsBilling: true, revisionNumber: '00', parentNumber: '', dueDate: '',
        erpBankName: uiSettings.erpBankName || '', erpBankAccountHolder: uiSettings.erpBankAccountHolder || '', erpBankAccountNumber: uiSettings.erpBankAccountNumber || '', erpBankIFSC: uiSettings.erpBankIFSC || '', erpBankBranch: uiSettings.erpBankBranch || '',
        signatoryName: uiSettings.signatoryName || '', signatoryDesignation: uiSettings.signatoryDesignation || '', signatorySignature: uiSettings.autoApplySignature ? uiSettings.signatorySignature || '' : '',
        companyLogo: uiSettings.brandLogo || '', companyName: uiSettings.erpCompanyName || '', companyTagline: uiSettings.erpTagline || '', companyAddress: uiSettings.erpAddress || '', companyAddress2: uiSettings.erpAddress2 || '', companyCity: uiSettings.erpCity || '', companyState: uiSettings.erpState || '', companyPinCode: uiSettings.erpPinCode || '', companyGst: uiSettings.erpGstNumber || '', companyPan: uiSettings.erpPanNumber || '', companyPhone: uiSettings.erpContactNumber || '', companyEmail: uiSettings.erpEmail || '', companyWebsite: uiSettings.erpWebsite || ''
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleSave = async () => {
    if (readOnly || !formData.customerId) return;
    setIsSaving(true);
    try {
      const type = formData.type || activeTab;
      const dateVal = formData.date || new Date().toISOString().split('T')[0];
      const fy = getFinancialYear(new Date(dateVal));
      const cleanData = {...formData, amount: grandTotal, subTotal: totalQuotationVal, taxTotal: totalTax}; delete cleanData.id;

      if (formData.status === 'Revised' || formData.status === 'REVISION CHANGE') {
        if (!isOnline) { toast({variant: 'destructive', title: 'Offline'}); setIsSaving(false); return; }
        const baseNumber = formData.parentNumber || (formData.number ? formData.number.split(' (PRO')[0] : '');
        const snapshots = await getDocs(query(collection(db, 'billing'), where('parentNumber', '==', baseNumber)));
        await runTransaction(db, async transaction => {
          let maxRev = parseInt(formData.revisionNumber || '0');
          snapshots.forEach(doc => { const revNum = parseInt(doc.data().revisionNumber || '0'); if (revNum > maxRev) maxRev = revNum; });
          const nextRev = (maxRev + 1).toString().padStart(2, '0');
          const newNumber = `${baseNumber}/R${nextRev}`;
          const newId = `REC-REV-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
          transaction.set(doc(db, 'billing', newId), { ...cleanData, id: newId, number: newNumber, revisionNumber: nextRev, parentNumber: baseNumber, date: new Date().toISOString().split('T')[0], status: 'Revised', updatedAt: new Date().toISOString() });
        });
        toast({title: 'Revision Committed'});
      } else if (!editingRecordId) {
        if (!isOnline) { toast({variant: 'destructive', title: 'Offline'}); setIsSaving(false); return; }
        await runTransaction(db, async transaction => {
          const seriesKey = `${type}_${fy}`;
          const counterRef = doc(db, 'counters', `billing_sequence_${seriesKey}`);
          const counterDoc = await transaction.get(counterRef);
          let current = counterDoc.exists() ? counterDoc.data().current : (uiSettings.numberSeries?.[seriesKey]?.startingNumber || 1) - 1;
          const nextNum = current + 1;
          const seriesConfig = uiSettings.numberSeries?.[seriesKey] || { prefix: DOCUMENT_TYPES.find(t => t.id === type)?.prefix || 'DOC', length: 3 };
          const finalNumber = formatDocNumber(seriesConfig.prefix, nextNum, seriesConfig.length, fy);
          const finalId = `REC-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          transaction.set(doc(db, 'billing', finalId), { ...cleanData, id: finalId, number: finalNumber, date: dateVal, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
          transaction.set(counterRef, {current: nextNum}, {merge: true});
        });
        toast({title: 'Document Synchronized'});
      } else {
        onSaveRecord(formData as BillingRecord);
        toast({title: 'Ledger Updated'});
      }
      setIsRecordFormOpen(false); setEditingRecordId(null);
    } catch (error: any) {
      toast({variant: 'destructive', title: 'Persistence Failure', description: error.message});
    } finally { setIsSaving(false); }
  };

  const handleVerifyPassword = async () => {
    if (!passwordAttempt) return;
    setIsVerifyingPassword(true);
    try {
      const currentIdentity = users.find(u => u.id === currentUser || u.name === currentUser || u.email === currentUser);
      let isVerified = false;
      if (isMasterAdmin || currentUser === 'admin-master-node') {
        isVerified = passwordAttempt === 'admin123' || (currentIdentity?.password === passwordAttempt);
      } else if (currentIdentity) {
        isVerified = passwordAttempt === (currentIdentity.password || 'user123');
      }
      if (!isVerified) throw new Error("Identity security key mismatch.");
      setDeleteStep(3);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Authentication Failed", description: "Protocol rejected." });
    } finally {
      setIsVerifyingPassword(false);
      setPasswordAttempt('');
    }
  };

  const handleFinalDelete = () => { 
    if (recordToDelete) { 
      onDeleteRecord(recordToDelete.id); 
      setIsDeleteModalOpen(false); 
      setRecordToDelete(null); 
      toast({title: 'Ledger Node Purged'}); 
    } 
  };

  const executePDFExport = useCallback(async (record: BillingRecord) => {
    setIsGeneratingPDF(true);
    setFormData({...record, additionalChargesList: record.additionalChargesList || []});
    
    setTimeout(async () => {
      const element = printRef.current;
      if (!element) { 
        setIsGeneratingPDF(false); 
        toast({variant: 'destructive', title: 'PDF Engine Failure'}); 
        return; 
      }
      try {
        element.classList.remove('hidden');
        const canvas = await html2canvas(element, {
          scale: 2, 
          useCORS: true, 
          logging: false, 
          windowWidth: 794,
          backgroundColor: '#ffffff'
        });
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
    }, 800);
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
    }, 800);
  }, []);

  const handleSaveAndPrint = async () => {
    setIsSaving(true);
    try {
      await handleSave();
      executePrint(formData as BillingRecord);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700">
      {isRecordFormOpen ? (
        <FullPageEditor
          formData={formData} setFormData={setFormData} readOnly={readOnly} isGeneratingPDF={isGeneratingPDF} handleExportPDF={() => executePDFExport(formData as BillingRecord)} handleSave={handleSave} handleSaveAndPrint={handleSaveAndPrint}
          customers={customers} products={products} uiSettings={uiSettings} activeTab={activeTab} isSaving={isSaving} totalQuotationVal={totalQuotationVal} totalTax={totalTax} totalAdditionalChargesValue={totalAdditionalChargesValue} grandTotal={grandTotal}
          showDiscount={showDiscount} setIsHistoryOpen={setIsHistoryOpen} setHistoryBaseNumber={setHistoryBaseNumber}
        />
      ) : (
        <div className="space-y-8 no-print">
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6 px-1 no-print">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 flex-1 w-full">
              <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none flex flex-col justify-between">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {activeTab}s</p>
                <p className="text-2xl font-display font-black text-[#001F3D] dark:text-white leading-none">{summaryStats.total}</p>
              </Card>
              <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none flex flex-col justify-between">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Valuation</p>
                <p className="text-2xl font-display font-black text-emerald-600 leading-none">₹ {summaryStats.valuation.toLocaleString()}</p>
              </Card>
              <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none flex flex-col justify-between">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Protocol</p>
                <p className="text-2xl font-display font-black text-orange-500 leading-none">{summaryStats.pending}</p>
              </Card>
              <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none flex flex-col justify-between">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Settled Nodes</p>
                <p className="text-2xl font-display font-black text-blue-500 leading-none">{summaryStats.settled}</p>
              </Card>
            </div>
            {!readOnly && (
              <div className="w-full lg:w-auto flex justify-end shrink-0 no-print">
                <Button 
                  className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-none font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 px-8" 
                  onClick={() => handleOpenForm(activeTab)}
                >
                  <Plus className="h-4 w-4" /> NEW {activeTab.replace('_', ' ').toUpperCase()}
                </Button>
              </div>
            )}
          </div>
          <Card className="p-4 bg-white dark:bg-card border-slate-200 dark:border-border rounded-none flex gap-4 no-print"><div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="SEARCH..." className="h-12 pl-12 bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[10px] font-black uppercase" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} /></div></Card>
          <Card className="overflow-hidden border-none bg-white dark:bg-card shadow-sm rounded-none no-print">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-slate-900"><TableRow className="hover:bg-transparent border-none"><TableHead className="px-8 py-5 font-black text-[9px] uppercase">Document Node</TableHead><TableHead className="font-black text-[9px] uppercase">Identity Account</TableHead><TableHead className="text-right font-black text-[9px] uppercase">Grand Total</TableHead><TableHead className="text-center font-black text-[9px] uppercase">State</TableHead><TableHead className="text-right px-8 font-black text-[9px] uppercase w-20">Action</TableHead></TableRow></TableHeader>
                <TableBody>{filteredRecords.map(r => (
                  <TableRow key={r.id} className="h-20 border-b border-slate-50 dark:border-border hover:bg-slate-50/30 transition-all group">
                    <TableCell className="px-8"><div className="flex flex-col"><span className="text-xs font-bold text-primary font-code">{r.number}</span><span className="text-[9px] text-slate-400 font-bold uppercase">{r.date}</span></div></TableCell>
                    <TableCell><span className="text-sm font-black text-[#001F3D] dark:text-white uppercase tracking-tight">{r.customerName}</span></TableCell>
                    <TableCell className="text-right font-display font-black text-sm px-6">₹ {r.amount?.toLocaleString()}</TableCell>
                    <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase px-4 py-1.5 rounded-full border-slate-100">{r.status}</Badge></TableCell>
                    <TableCell className="text-right px-8">
                      <DropdownMenu onOpenChange={(open) => { if(!open) setTimeout(() => { document.body.style.pointerEvents = 'auto'; }, 150); }}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-10 w-10 rounded-none"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleOpenForm(r.type, r); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit3 className="h-4 w-4" /> Open / Edit</DropdownMenuItem>
                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); executePDFExport(r); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><FileDown className="h-4 w-4" /> Convert to PDF</DropdownMenuItem>
                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); executePrint(r); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Printer className="h-4 w-4" /> Print</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={(e) => { 
                          e.preventDefault(); 
                          setRecordToDelete(r); 
                          setTimeout(() => { 
                            setIsDeleteModalOpen(true); 
                            setDeleteStep(1);
                          }, 150); 
                        }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent></DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </div>
          </Card>
        </div>
      )}

      {/* PDF PRINT MATRIX (Hoisted to root level for global visibility) */}
      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black font-sans p-0 m-0 print-matrix z-[1000] print:block print:relative print:z-auto">
        {activeDesignerTemplate ? (
          <DynamicA4Renderer record={formData} layout={activeDesignerTemplate} uiSettings={uiSettings} />
        ) : (
          <div className="p-[8mm] space-y-6 relative bg-white min-h-[297mm] flex flex-col">
            {(formData.companyLogo || uiSettings.brandLogo) && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.04] z-0">
                <img src={formData.companyLogo || uiSettings.brandLogo} className="w-[120mm] h-[120mm] object-contain grayscale" alt="" />
              </div>
            )}

            <header className="flex justify-between items-start border-b-2 border-[#001F3D] pb-5 relative z-10">
              <div className="flex gap-6 items-start">
                {(formData.companyLogo || uiSettings.brandLogo) && (
                  <div className="w-20 h-20 flex items-center justify-center bg-white p-1 border shadow-sm shrink-0">
                    <img src={formData.companyLogo || uiSettings.brandLogo} className="max-h-full max-w-full object-contain" alt="Logo" />
                  </div>
                )}
                <div className="space-y-1">
                  <h1 className="text-xl font-black uppercase leading-none text-[#001F3D]">{formData.companyName || uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                  <p className="text-[8px] font-bold text-primary uppercase tracking-[0.3em] mt-1">{formData.companyTagline || uiSettings.erpTagline}</p>
                  <div className="text-[8px] text-slate-500 max-w-[110mm] mt-2 font-medium uppercase leading-relaxed space-y-0.5">
                    <p className="font-bold text-slate-800">{formData.companyAddress || uiSettings.erpAddress}</p>
                    <p>{formData.companyCity || uiSettings.erpCity}, {formData.companyState || uiSettings.erpState} {formData.companyPinCode || uiSettings.erpPinCode}</p>
                    <div className="pt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                      {(formData.companyGst || uiSettings.erpGstNumber) && <p className="font-black text-[#001F3D]">GSTIN: {formData.companyGst || uiSettings.erpGstNumber}</p>}
                      <p className="text-slate-600">PHONE: {formData.companyPhone || uiSettings.erpContactNumber}</p>
                      {(formData.companyEmail || uiSettings.erpEmail) && <p className="text-slate-600">EMAIL: {formData.companyEmail || uiSettings.erpEmail}</p>}
                      {(formData.companyWebsite || uiSettings.erpWebsite) && <p className="text-slate-600">WEB: {formData.companyWebsite || uiSettings.erpWebsite}</p>}
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-right space-y-4 shrink-0 bg-transparent h-fit rounded-none mt-0">
                <div className="space-y-0.5 bg-transparent h-fit">
                  <h2 className="text-2xl font-black uppercase text-[#001F3D] tracking-tight leading-none">QUOTATION</h2>
                  <p className="text-xs font-bold text-primary font-code uppercase mt-1">#{formData.number?.split(' (PRO')[0]}</p>
                </div>
                <div className="space-y-1 text-[8px] font-bold uppercase text-slate-400">
                  <p>ISSUE DATE: <span className="text-slate-900 font-code">{formData.date}</span></p>
                  <p>VALIDITY: <span className="text-slate-900 font-code">{formData.dueDate || '---'}</span></p>
                </div>
              </div>
            </header>

            <div className="grid grid-cols-2 gap-8 relative z-10">
              <div className="space-y-3">
                <div className="bg-[#001F3D] text-white px-3 py-1 w-fit"><h3 className="text-[8px] font-black uppercase tracking-widest">BILL TO</h3></div>
                <div className="text-[10px] font-medium uppercase leading-relaxed text-slate-700 px-1">
                  <p className="text-[11px] font-black text-[#001F3D]">{formData.customerName}</p>
                  <p className="mt-1 text-slate-500 font-bold">{formData.address}</p>
                  <div className="mt-2">
                    <p className="font-black text-slate-900">GSTIN: {formData.gstNumber || '---'}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="border-2 border-[#001F3D] text-[#001F3D] px-3 py-1 w-fit"><h3 className="text-[8px] font-black uppercase tracking-widest">SHIP TO</h3></div>
                <div className="text-[10px] font-medium uppercase leading-relaxed text-slate-600 px-1">
                  <p className="font-bold">{formData.shipTo || formData.address}</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 overflow-hidden border border-slate-200">
              <table className="w-full border-collapse">
                <thead className="bg-[#001F3D] text-white">
                  <tr className="text-[7px] font-black uppercase tracking-wider">
                    <th className="p-2 border-r border-white/10 text-center w-[8mm]">SR.</th>
                    <th className="p-2 border-r border-white/10 text-left">IDENTITY PROTOCOL & DESCRIPTION</th>
                    <th className="p-2 border-r border-white/10 text-center w-[18mm]">HSN/SAC</th>
                    <th className="p-2 border-r border-white/10 text-center w-[10mm]">QTY</th>
                    <th className="p-2 border-r border-white/10 text-right w-[24mm]">RATE (₹)</th>
                    <th className="p-2 border-r border-white/10 text-center w-[10mm]">GST%</th>
                    {showDiscount && <th className="p-2 border-r border-white/10 text-center w-[12mm]">DISC%</th>}
                    <th className="p-2 text-right w-[30mm]">TOTAL (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {(formData.items || []).map((item, idx) => (
                    <tr key={idx} className="border-b border-slate-100 align-top">
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] text-slate-400 font-bold">{idx + 1}</td>
                      <td className="p-2 border-r border-slate-100 flex gap-3 items-start">
                        {item.imageUrl && <div className="w-10 h-10 bg-white border p-0.5 shrink-0"><img src={item.imageUrl} className="w-full h-full object-contain" /></div>}
                        <div className="space-y-0.5 flex-1">
                            <p className="text-[10px] font-black uppercase text-[#001F3D] leading-tight">{item.description}</p>
                            {item.note && <p className="text-[7px] text-slate-400 normal-case italic">{item.note}</p>}
                        </div>
                      </td>
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] font-code font-bold text-slate-500">{item.hsn}</td>
                      <td className="p-2 border-r border-slate-100 text-center text-[10px] font-black">{item.qty}</td>
                      <td className="p-2 border-r border-slate-100 text-right text-[10px] font-bold">{item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] font-bold text-slate-400">{item.gstRate}%</td>
                      {showDiscount && <td className="p-2 border-r border-slate-100 text-center text-[9px] font-bold text-primary">{item.discount}%</td>}
                      <td className="p-2 text-right text-[10px] font-black text-[#001F3D]">{item.total?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-[45fr_55fr] gap-6 relative z-10 pt-2 flex-1 items-start">
              <div className="space-y-5">
                <div className="space-y-3">
                  <h4 className="text-[9px] font-black uppercase tracking-widest text-[#001F3D] border-l-4 border-primary pl-2 mb-1">COMMERCIAL TERMS</h4>
                  <div className="text-[8px] text-slate-700 font-medium leading-relaxed whitespace-pre-wrap px-1">{formData.terms}</div>
                </div>
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h4 className="text-[9px] font-black uppercase tracking-widest text-[#001F3D] border-l-4 border-emerald-500 pl-2 mb-1">SETTLEMENT MATRIX</h4>
                  <div className="grid grid-cols-1 gap-y-2 px-1 text-[8.5px] font-bold uppercase text-slate-700">
                    <p className="text-[#001F3D]">{formData.erpBankName}</p>
                    <p className="text-primary font-code">A/C: {formData.erpBankAccountNumber}</p>
                    <p className="text-primary font-code">IFSC: {formData.erpBankIFSC}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-5">
                <Card className="border border-slate-200 rounded-none overflow-hidden shadow-sm">
                  <div className="bg-slate-50 p-2 border-b border-slate-100"><h4 className="text-[8px] font-black uppercase tracking-widest text-[#001F3D] text-center">BILLING DETAILS</h4></div>
                  <div className="p-3 space-y-1">
                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase">
                      <span>Sub Total (Excl. Tax)</span>
                      <span className="text-slate-800 whitespace-nowrap">₹ {totalQuotationVal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                    {formData.discountTotal && formData.discountTotal > 0 && (
                      <div className="flex justify-between items-center text-[9px] font-bold text-rose-500 uppercase">
                        <span>Total Discount</span>
                        <span className="whitespace-nowrap">- ₹ {formData.discountTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase">
                      <span>GST Matrix</span>
                      <span className="text-slate-800 whitespace-nowrap">₹ {totalTax.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                    {(formData.additionalChargesList || []).map((charge, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[9px] font-medium text-slate-500 uppercase italic">
                        <span className="truncate pr-2">{charge.type}</span>
                        <span className="text-slate-800 whitespace-nowrap">₹ {charge.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-y-2 border-[#001F3D] p-2 flex justify-between items-center bg-[#FFFDE7]">
                    <span className="text-[10px] font-black uppercase text-[#001F3D] tracking-widest">GRAND TOTAL</span>
                    <span className="text-2xl font-display font-black text-[#001F3D] tracking-tighter whitespace-nowrap">₹ {grandTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="p-2 space-y-1 bg-slate-50/50">
                    <p className="text-[6px] font-black text-slate-300 tracking-[0.4em]">TRANSCRIPTION</p>
                    <p className="text-[8px] font-black uppercase text-[#001F3D] leading-tight">{numberToWords(grandTotal)}</p>
                  </div>
                </Card>

                <div className="flex flex-col items-center gap-2 pt-2">
                  {(formData.status === 'Completed' || formData.status === 'Authorized' || formData.status === 'Revised') && (formData.signatorySignature || uiSettings.signatorySignature) ? (
                      <div className="flex flex-col items-center gap-2 animate-in zoom-in-95 duration-700">
                        <img src={formData.signatorySignature || uiSettings.signatorySignature} className="max-w-[120px] max-h-[50px] object-contain mix-blend-multiply" alt="Seal" />
                        <div className="text-center pt-1 w-full">
                            <p className="text-[9px] font-black uppercase text-[#001F3D] tracking-[0.1em]">AUTHORIZED SIGNATORY</p>
                            <p className="text-[8px] font-bold text-slate-400 uppercase">{formData.signatoryName || uiSettings.signatoryName}</p>
                        </div>
                      </div>
                    ) : (<div className="h-16 flex items-center justify-center opacity-10 border-t border-slate-100 w-full"><p className="text-[7px] font-black uppercase tracking-widest">AWAITING AUTHORIZATION</p></div>)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={isDeleteModalOpen} onOpenChange={open => { 
        if (!open) { setIsDeleteModalOpen(false); setRecordToDelete(null); setDeleteStep(1); setPasswordAttempt(''); setShowDeletePassword(false); document.body.style.pointerEvents = 'auto'; } 
      }}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 overflow-hidden rounded-none">
           <DialogHeader className={cn("p-10 text-white flex flex-row items-center gap-6 rounded-none shrink-0", deleteStep === 3 ? "bg-red-600" : "bg-[#001F3D]")}>
              {deleteStep === 3 ? <AlertTriangle className="h-12 w-12" /> : <ShieldCheck className="h-12 w-12" />}
              <div><DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">{deleteStep === 3 ? 'FINAL DESTRUCTION' : 'SECURITY VERIFICATION'}</DialogTitle><DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Institutional Data Protection Protocol</DialogDescription></div>
           </DialogHeader>
           <div className="p-10 space-y-8">
              {deleteStep === 1 && recordToDelete && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <div className="p-8 bg-slate-50 border-slate-100 rounded-none space-y-4 shadow-inner">
                      <div><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Target Document</span><p className="text-sm font-black text-[#001F3D] uppercase">{recordToDelete.number}</p></div>
                      <div className="grid grid-cols-2 gap-4"><div><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Identity Account</span><p className="text-xs font-bold text-slate-600 uppercase truncate">{recordToDelete.customerName}</p></div><div><span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Revision</span><p className="text-xs font-bold text-slate-600 uppercase">R{recordToDelete.revisionNumber || '00'}</p></div></div>
                   </div>
                   <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">ENTER YOUR LOGIN PASSWORD</Label>
                      <div className="relative">
                        <Input type={showDeletePassword ? "text" : "password"} className="h-16 bg-slate-50 border-none rounded-none text-center text-xl font-bold tracking-[0.5em]" placeholder="••••••••" value={passwordAttempt} onChange={e => setPasswordAttempt(e.target.value)} />
                        <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-[#001F3D]">{showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                      </div>
                   </div>
                   <div className="flex gap-4"><Button variant="ghost" className="flex-1 rounded-none h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsDeleteModalOpen(false)}>CANCEL</Button><Button disabled={isVerifyingPassword || !passwordAttempt} className="flex-1 bg-[#001F3D] text-white rounded-none h-14 font-black uppercase text-[10px] shadow-xl" onClick={handleVerifyPassword}>{isVerifyingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : 'VERIFY PASSWORD'}</Button></div>
                </div>
              )}
              {deleteStep === 3 && recordToDelete && (
                <div className="space-y-8 text-center animate-in zoom-in-95 duration-500">
                   <p className="text-lg font-bold text-slate-900 uppercase tracking-tight leading-snug">Confirm permanent destruction of <br/> {recordToDelete.number}?</p>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsDeleteModalOpen(false)}>Cancel Deletion</Button>
                      <Button className="flex-1 bg-red-600 text-white h-14 font-black uppercase text-[10px] shadow-2xl shadow-red-600/30" onClick={handleFinalDelete}>CONFIRM DELETE</Button>
                   </div>
                </div>
              )}
           </div>
        </DialogContent>
      </Dialog>
      
      <RevisionHistoryDialog historyBaseNumber={historyBaseNumber} isHistoryOpen={isHistoryOpen} setIsHistoryOpen={setIsHistoryOpen} records={records} handleOpenForm={handleOpenForm} />
    </div>
  );
}
