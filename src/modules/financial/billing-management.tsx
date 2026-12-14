
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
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
  FileBox,
  X,
  Trash2,
  Save,
  Search,
  Filter,
  Edit2,
  Edit3,
  CheckCircle2,
  Clock,
  Landmark,
  ClipboardList,
  FileBadge,
  DollarSign,
  BrainCircuit,
  Printer,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  ArrowLeft,
  Upload,
  Link2,
  Info,
  Box,
  Zap,
  RotateCcw,
  RefreshCw,
  Send,
  User,
  History,
  Contact,
  CreditCard,
  FileSpreadsheet,
  Users,
  Wallet,
  Eye,
  AlertTriangle,
  Fingerprint,
  EyeOff,
  Archive,
  FileDown,
  ImageIcon,
  MoreVertical,
  ChevronLeft,
  Mail,
  Phone,
  Target,
  ShieldCheck,
  Lock,
  ExternalLink
} from 'lucide-react';
import { Customer, Vendor, BillingRecord, Order, SystemUser, PermissionLevel, UISettings, BillingLineItem, InventoryItem, ViewType, NumberSeries, ProductMaster, BillingTemplate } from '@/lib/types';
import { cn, getFinancialYear, formatDocNumber } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { DatePicker } from '@/components/ui/date-picker';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

const DOCUMENT_TYPES = [
  { id: 'quotation', label: 'QUOTATION', icon: FileBox, prefix: 'QT' },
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

const IMAGE_SIZE_LIMIT = 200000;

function numberToWords(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (isNaN(n) || !isFinite(n)) return "ZERO RUPEES ONLY";
  if (n === 0) return "ZERO RUPEES ONLY";
  const single = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const double = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  function internalConvert(val: number): string {
    if (val === 0) return "";
    if (val < 20) return single[val];
    if (val < 100) return double[Math.floor(val / 10)] + (val % 10 !== 0 ? " " + single[val % 10] : "");
    if (val < 1000) return single[Math.floor(val / 100)] + " HUNDRED" + (val % 100 !== 0 ? " AND " + internalConvert(val % 100) : "");
    if (val < 100000) return internalConvert(Math.floor(val / 1000)) + " THOUSAND" + (val % 1000 !== 0 ? " " + internalConvert(val % 1000) : "");
    if (val < 10000000) return internalConvert(Math.floor(val / 100000)) + " LAKH" + (val % 100000 !== 0 ? " " + internalConvert(val % 100000) : "");
    return internalConvert(Math.floor(val / 10000000)) + " CRORE" + (val % 10000000 !== 0 ? " " + internalConvert(val % 10000000) : "");
  }
  return (internalConvert(n) + " RUPEES ONLY").trim().toUpperCase();
}

function sanitizeForFirestore(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(v => sanitizeForFirestore(v));
  } else if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj)
        .filter(([_, v]) => v !== undefined)
        .map(([k, v]) => [k, sanitizeForFirestore(v)])
    );
  }
  return obj;
}

const QuotationPrintDocument = ({ formData, uiSettings }: { formData: Partial<BillingRecord>, uiSettings: UISettings }) => {
  const totalTaxableValueLineItems = (formData.items || []).reduce((acc, i) => acc + ((Number(i.qty || 0) * Number(i.price || 0)) - Number(i.discount || 0)), 0);
  const totalAdditionalCharges = (Number(formData.transportationCharges) || 0) + (Number(formData.packingCharges) || 0) + (Number(formData.labourCharges) || 0);
  const netTaxableValue = totalTaxableValueLineItems + totalAdditionalCharges;
  const totalTaxLiability = (formData.items || []).reduce((acc, i) => {
    const lineTaxable = (Number(i.qty || 0) * Number(i.price || 0)) - Number(i.discount || 0);
    return acc + (lineTaxable * (Number(i.gstRate || 0) / 100));
  }, 0) + (totalAdditionalCharges * 0.18);
  let netMatrixValue = netTaxableValue + totalTaxLiability + (Number(formData.tcsAmount) || 0) - (Number(formData.discountTotal) || 0);
  if (formData.isRoundOffActive) netMatrixValue = Math.round(netMatrixValue);

  return (
    <div id="quotation-print-node" className="hidden print:block w-full bg-white text-black p-0 m-0 font-sans relative overflow-hidden" style={{ width: '210mm', minHeight: '297mm' }}>
      <div className="absolute inset-0 pointer-events-none z-0" style={{ opacity: 0.06 }}>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="absolute inset-x-0 flex flex-col items-center justify-center" style={{ height: '297mm', top: `${i * 297}mm` }}>
            {uiSettings.brandLogo && <img src={uiSettings.brandLogo} alt="" style={{ width: '90mm', height: 'auto', marginBottom: '10mm' }} className="grayscale" />}
            <p className="text-5xl font-black uppercase tracking-[0.4em] text-[#001F3D] text-center">DATUM AXIS TECH</p>
          </div>
        ))}
      </div>

      <div style={{ padding: '10mm', width: '210mm', minHeight: '297mm' }} className="flex flex-col bg-transparent relative z-10">
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
           <div className="w-[60%] flex gap-10">
              {uiSettings.brandLogo && <div className="w-32 h-32 shrink-0 flex items-center justify-center"><img src={uiSettings.brandLogo} className="object-contain w-full h-full" /></div>}
              <div className="space-y-0.5">
                 <h1 className="text-base font-black uppercase tracking-tight leading-tight">{uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                 <p className="font-bold text-slate-400 uppercase tracking-widest" style={{ fontSize: '10px' }}>{uiSettings.erpTagline}</p>
                 <p className="font-medium text-slate-600 uppercase max-w-[280px]" style={{ fontSize: '11px', lineHeight: '1.8' }}>{uiSettings.erpAddress}</p>
                 <div className="flex flex-col font-bold uppercase mt-1" style={{ fontSize: '11px', lineHeight: '2.0' }}>
                    <span>GSTIN: {uiSettings.erpGstNumber}</span>
                    <div className="font-bold text-slate-500 uppercase mt-0.5" style={{ fontSize: '11px' }}>{uiSettings.erpContactNumber}</div>
                    <div className="font-bold text-slate-500 uppercase mt-0.5" style={{ fontSize: '11px' }}><span className="lowercase text-primary">{uiSettings.erpWebsite}</span><span className="mx-2 text-slate-300 normal-case">|</span><span className="lowercase">{uiSettings.erpEmail}</span></div>
                 </div>
              </div>
           </div>
           <div className="w-[40%] text-right space-y-2 self-end">
              <h2 className="font-black text-[#001F3D] tracking-tighter leading-none" style={{ fontSize: '14px' }}>{formData.type?.toUpperCase()}</h2>
              <div className="space-y-2 text-[9px] font-bold">
                 <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Document No.  :</span><span className="font-code">{formData.number}</span></div>
                 <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Document Date :</span><span>{formData.date}</span></div>
                 {formData.dueDate && <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Valid Until    :</span><span className="text-primary">{formData.dueDate}</span></div>}
              </div>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-4">
           <div className="space-y-1">
              <h3 className="text-[8px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-0.5">BILL TO / CUSTOMER DETAILS</h3>
              <div className="space-y-1" style={{ lineHeight: '1.5' }}>
                 <p className="text-[10px] font-black uppercase text-[#001F3D]">{formData.customerName}</p>
                 {formData.gstNumber && <p className="text-[7px] font-black text-slate-400 uppercase">GSTIN: {formData.gstNumber}</p>}
                 <p className="text-[9px] font-bold text-slate-600 uppercase mt-1 max-w-[300px]">{formData.address}</p>
              </div>
           </div>
           <div className="space-y-1">
              <h3 className="text-[8px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-0.5">SHIP TO / SHIPPING ADDRESS</h3>
              <div className="space-y-1" style={{ lineHeight: '1.5' }}>
                <p className="text-[9px] font-bold text-slate-600 uppercase">{formData.shipTo}</p>
                {(formData.shipCity || formData.shipState) && <p className="text-[8px] font-bold text-slate-500 uppercase mt-0.5">{formData.shipCity}, {formData.shipState} - {formData.shipPincode}</p>}
              </div>
           </div>
        </div>

        <div className="mb-6">
           <div className="flex items-center gap-2 mb-2"><div className="w-0.5 h-3 bg-primary" /><h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">TECHNICAL YIELD MATRIX</h4></div>
           <div className="border border-slate-200 overflow-hidden">
              <table className="w-full border-collapse table-fixed">
                 <thead className="bg-[#1E293B] text-white">
                    <tr className="text-[7px] font-black uppercase tracking-wider">
                      <th style={{ width: '5%' }} className="p-2 border-r border-white/10 text-center">SR.</th>
                      <th style={{ width: '35%' }} className="p-2 border-r border-white/10 text-left">IDENTITY PROTOCOL</th>
                      <th style={{ width: '10%' }} className="p-2 border-r border-white/10 text-center">HSN/SAC</th>
                      <th style={{ width: '7%' }} className="p-2 border-r border-white/10 text-center">QTY</th>
                      <th style={{ width: '7%' }} className="p-2 border-r border-white/10 text-center">UOM</th>
                      <th style={{ width: '12%' }} className="p-2 border-r border-white/10 text-right">RATE</th>
                      <th style={{ width: '8%' }} className="p-2 border-r border-white/10 text-center">GST %</th>
                      <th style={{ width: '16%' }} className="p-2 text-right">TOTAL</th>
                    </tr>
                 </thead>
                 <tbody>
                    {formData.items?.map((item, i) => (
                       <tr key={i} className="border-b border-slate-200 last:border-0 text-[8px] break-inside-avoid">
                         <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-bold">{i + 1}</td>
                         <td className="p-4 border-r border-slate-200">
                           <div className="space-y-3">
                             <p className="font-black uppercase text-[#001F3D]">{item.description}</p>
                             {item.imageUrl && <div className="w-24 h-24 border border-slate-100 p-1 bg-white"><img src={item.imageUrl} className="object-contain w-full h-full" /></div>}
                           </div>
                         </td>
                         <td className="p-2 border-r border-slate-200 text-center font-code text-[7px]">{item.hsn}</td>
                         <td className="p-2 border-r border-slate-200 text-center font-black">{item.qty}</td>
                         <td className="p-2 border-r border-slate-200 text-center uppercase font-bold">{item.unit}</td>
                         <td className="p-2 border-r border-slate-200 text-right font-black">₹ {item.price?.toLocaleString()}</td>
                         <td className="p-2 border-r border-slate-200 text-center font-bold">{item.gstRate}%</td>
                         <td className="p-2 text-right font-black">₹ {item.total?.toLocaleString()}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>

        <div className="flex gap-6 mt-auto">
           <div className="w-[58%] space-y-4">
              <div className="border border-slate-200 p-6 bg-white space-y-4 h-fit"><div className="flex items-center gap-2 mb-2"><div className="w-0.5 h-3 bg-primary" /><h4 className="text-[8px] font-black uppercase text-[#001F3D] tracking-widest">COMMERCIAL TERMS</h4></div><div className="text-[8px] font-bold text-slate-700 leading-normal uppercase whitespace-pre-wrap">{formData.terms}</div></div>
              <div className="border border-slate-200 p-6 bg-white space-y-4 h-fit"><div className="flex items-center gap-2 mb-2"><div className="w-0.5 h-3 bg-primary" /><h4 className="text-[8px] font-black uppercase text-[#001F3D] tracking-widest">SETTLEMENT & BANK DETAILS</h4></div><div className="grid grid-cols-2 gap-y-3 gap-x-6 text-[8px] font-bold text-slate-700 uppercase"><div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">Bank Name</span>{uiSettings.erpBankName || '---'}</div><div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">A/C Identifier</span>{uiSettings.erpBankAccountNumber || '---'}</div><div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">IFSC Protocol</span>{uiSettings.erpBankIFSC || '---'}</div></div></div>
           </div>
           <div className="w-[42%] flex flex-col gap-6">
              <div className="bg-white text-[#001F3D] border border-slate-200 p-6 space-y-3 shadow-sm">
                <div className="flex justify-between text-[8px] font-bold uppercase text-slate-400"><span>Taxable Value</span><span>₹ {totalTaxableValueLineItems.toLocaleString()}</span></div>
                {Number(formData.transportationCharges) > 0 && <div className="flex justify-between text-[8px] font-bold uppercase text-slate-400"><span>Transport</span><span>₹ {Number(formData.transportationCharges).toLocaleString()}</span></div>}
                {Number(formData.packingCharges) > 0 && <div className="flex justify-between text-[8px] font-bold uppercase text-slate-400"><span>Packaging</span><span>₹ {Number(formData.packingCharges).toLocaleString()}</span></div>}
                {Number(formData.labourCharges) > 0 && <div className="flex justify-between text-[8px] font-bold uppercase text-slate-400"><span>Labour</span><span>₹ {Number(formData.labourCharges).toLocaleString()}</span></div>}
                <div className="flex justify-between text-[8px] font-bold uppercase text-slate-400"><span>GST Matrix</span><span>₹ {totalTaxLiability.toLocaleString()}</span></div>
                {Number(formData.discountTotal) > 0 && <div className="flex justify-between text-[8px] font-bold uppercase text-slate-400"><span>Cash Discount</span><span>₹ -{Number(formData.discountTotal).toLocaleString()}</span></div>}
                <div className="bg-white p-4 -mx-6 my-2 flex justify-between items-center text-[#001F3D] border-y border-slate-100"><span className="text-[9px] font-black uppercase tracking-widest">Grand Total</span><span className="text-xl font-display font-black">₹ {netMatrixValue.toLocaleString()}</span></div>
                <div className="pt-2 space-y-1"><p className="text-[6px] font-black text-slate-300 uppercase tracking-[0.2em] leading-none">Transcription Protocol</p><p className="text-[7px] font-black uppercase text-[#001F3D] leading-tight">{numberToWords(netMatrixValue)}</p></div>
              </div>
              <div className="mt-auto pt-10 flex flex-col items-end text-right">
                <div className="space-y-4">
                  {uiSettings.signatorySignature && <img src={uiSettings.signatorySignature} alt="" style={{ height: '15mm', width: 'auto' }} />}
                  <div className="w-48 border-t border-slate-900 pt-1">
                    <p className="text-[8px] font-black uppercase text-slate-900 tracking-wider leading-none">Authorized Signatory</p>
                    <p className="text-[7px] font-bold uppercase text-slate-400 mt-1">{uiSettings.signatoryName}</p>
                  </div>
                </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export function BillingManagement({ 
  customers, vendors, records, orders, users, inventory, products = [], permissions, 
  onSaveRecord, onDeleteRecord, uiSettings, initialTab = 'invoice',
  currentUser, onNavigateToWorkOrder
}: BillingManagementProps & { onNavigateToWorkOrder?: (data: any) => void }) {
  const db = useFirestore();
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<BillingRecord>>({
    id: '', type: 'invoice', customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
    number: '', status: 'Draft', items: [], subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0,
    roundOff: 0, notes: '', terms: '', quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
    placeOfSupply: '', shipTo: '', shipCity: '', shipState: '', shipPincode: '', shippingSameAsBilling: true,
    distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
    revCharge: 'No', isRoundOffActive: false, isDiscountingActive: false, tcsRate: 0, tcsAmount: 0,
    notesList: [], termsList: [], dueDate: '', vehicleNo: '',
    transportationCharges: 0, packingCharges: 0, labourCharges: 0
  });

  const [activeTab, setActiveTab] = useState(initialTab);
  const [quotationSubTab, setQuotationSubTab] = useState<'active' | 'converted'>('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [viewOnly, setViewOnly] = useState(false);
  
  // SECURE PURGE STATE
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<BillingRecord | null>(null);
  const [deleteStep, setDeleteStep] = useState(1); // 1: Info, 2: Password, 3: Final Confirm
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);

  const templatesQuery = useMemoFirebase(() => collection(db, 'billing_templates'), [db]);
  const { data: allTemplates } = useCollection<BillingTemplate>(templatesQuery);

  const currentFY = useMemo(() => getFinancialYear(), []);

  const filteredRecords = useMemo(() => {
    return (records || []).filter(r => {
      if (r.type !== activeTab) return false;
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = (r.number || '').toLowerCase().includes(searchLower) || 
                           (r.customerName || '').toLowerCase().includes(searchLower);

      if (activeTab === 'quotation') {
        const conversions = (records || []).filter(other => other.quotationId === r.number);
        const hasConversions = conversions.length > 0;
        if (quotationSubTab === 'active') return matchesSearch && !hasConversions;
        return searchLower === '' ? hasConversions : matchesSearch && hasConversions;
      }
      return matchesSearch;
    });
  }, [records, activeTab, searchTerm, quotationSubTab]);

  const totalTaxableValueLineItems = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + ((Number(i.qty || 0) * Number(i.price || 0)) - Number(i.discount || 0)), 0);
  }, [formData.items]);

  const totalAdditionalCharges = useMemo(() => {
    return (Number(formData.transportationCharges) || 0) + (Number(formData.packingCharges) || 0) + (Number(formData.labourCharges) || 0);
  }, [formData.transportationCharges, formData.packingCharges, formData.labourCharges]);

  const netTaxableValue = totalTaxableValueLineItems + totalAdditionalCharges;

  const totalTaxLiability = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => {
      const lineTaxable = (Number(i.qty || 0) * Number(i.price || 0)) - Number(i.discount || 0);
      return acc + (lineTaxable * (Number(i.gstRate || 0) / 100));
    }, 0) + (totalAdditionalCharges * 0.18);
  }, [formData.items, totalAdditionalCharges]);

  const netMatrixValue = useMemo(() => {
    let total = netTaxableValue + totalTaxLiability + (Number(formData.tcsAmount) || 0) - (Number(formData.discountTotal) || 0);
    return formData.isRoundOffActive ? Math.round(total) : total;
  }, [netTaxableValue, totalTaxLiability, formData.tcsAmount, formData.discountTotal, formData.isRoundOffActive]);

  const handleOpenForm = (type: string, record?: BillingRecord, readOnly = false) => {
    setViewOnly(readOnly);
    if (record) {
      setEditingRecordId(record.id);
      setFormData(record);
    } else {
      setEditingRecordId(null);
      const fy = getFinancialYear();
      const seriesKey = `${type}_${fy}`;
      const config = uiSettings.numberSeries?.[seriesKey] || { prefix: DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC', length: 3, currentNumber: 0 };
      const generatedNumber = formatDocNumber(config.prefix, config.currentNumber + 1, config.length, fy);

      setFormData({
        id: `REC-${Date.now()}`, type, customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
        number: generatedNumber, status: 'Draft', 
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'amount', gstRate: 18, total: 0 }],
        subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0, roundOff: 0, notes: '', terms: '', quotationId: '',
        placeOfSupply: '', shipTo: '', shipCity: '', shipState: '', shipPincode: '', shippingSameAsBilling: true,
        distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
        revCharge: 'No', isRoundOffActive: false, isDiscountingActive: false, tcsRate: 0, tcsAmount: 0,
        notesList: [], termsList: [], dueDate: '', vehicleNo: '',
        transportationCharges: 0, packingCharges: 0, labourCharges: 0
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleSave = async () => {
    if (!formData.customerId || !formData.number) return;
    const finalRecord = sanitizeForFirestore({ 
      ...formData, 
      status: 'Authorized', 
      subTotal: totalTaxableValueLineItems, 
      additionalCharges: totalAdditionalCharges,
      taxTotal: totalTaxLiability, 
      amount: netMatrixValue 
    });
    onSaveRecord(finalRecord as BillingRecord);

    if (!editingRecordId) {
      const fy = getFinancialYear();
      const seriesKey = `${formData.type}_${fy}`;
      const masterAdmin = users.find(u => u.role === 'Master Admin' || u.name?.toLowerCase() === 'master admin');
      if (masterAdmin) {
        const updatePath = `uiSettings.numberSeries.${seriesKey}.currentNumber`;
        await updateDocumentNonBlocking(doc(db, 'users', masterAdmin.id), {
          [updatePath]: increment(1)
        });
      }
    }

    toast({ title: "Ledger Matrix Synchronized" });
    setIsRecordFormOpen(false);
  };

  const handleOpenDeleteProtocol = (record: BillingRecord) => {
    setRecordToDelete(record);
    setDeleteStep(1);
    setPasswordAttempt('');
    setShowDeletePassword(false);
    setIsDeleteDialogOpen(true);
  };

  const handleVerifyIdentityNode = () => {
    const isMasterAdmin = currentUser?.toLowerCase() === 'master admin';
    const currentAdminUser = users.find(u => u.name === currentUser || u.email === currentUser);
    
    let isMatch = false;
    if (isMasterAdmin) {
      isMatch = passwordAttempt === 'admin123';
    } else if (currentAdminUser) {
      isMatch = currentAdminUser.password === passwordAttempt;
    }

    if (isMatch) {
      setDeleteStep(3);
    } else {
      toast({ variant: "destructive", title: "Authentication Failed", description: "The security key provided is invalid." });
    }
  };

  const handleFinalDelete = () => {
    if (recordToDelete) {
      onDeleteRecord(recordToDelete.id);
      setIsDeleteDialogOpen(false);
      setRecordToDelete(null);
      setDeleteStep(1);
      toast({ title: "Node Purged", description: "Record destroyed from master ledger.", variant: "destructive" });
    }
  };

  const handleConvert = (sourceRecord: BillingRecord, targetType: string) => {
    const fy = getFinancialYear();
    const seriesKey = `${targetType}_${fy}`;
    const config = uiSettings.numberSeries?.[seriesKey] || { prefix: DOCUMENT_TYPES.find(t=>t.id===targetType)?.prefix || 'DOC', length: 3, currentNumber: 0 };
    const generatedNumber = formatDocNumber(config.prefix, config.currentNumber + 1, config.length, fy);

    const newRecord: BillingRecord = {
      ...sourceRecord,
      id: `REC-${Date.now()}`,
      type: targetType,
      number: generatedNumber,
      date: new Date().toISOString().split('T')[0],
      status: 'Draft',
      quotationId: sourceRecord.number,
    };

    setFormData(newRecord);
    setEditingRecordId(null);
    setIsRecordFormOpen(true);
    toast({ title: "Matrix Conversion Initialized" });
  };

  const handleConvertPDF = async () => {
    const element = document.getElementById('quotation-print-node');
    if (!element) return;
    element.classList.remove('hidden');
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${formData.number}_${formData.customerName}.pdf`);
      toast({ title: "PDF Protocol Complete" });
    } finally {
      element.classList.add('hidden');
    }
  };

  const handleCreateWorkOrder = (record: BillingRecord) => {
    if (onNavigateToWorkOrder) {
      onNavigateToWorkOrder({
        customer: record.customerName,
        customerId: record.customerId,
        quotationId: record.id,
        quotationNumber: record.number,
        items: record.items,
        targetBudget: record.amount.toString()
      });
      toast({ title: "WO Protocol Active", description: "Directing to production matrix..." });
    }
  };

  const handleAddItemNode = () => {
    const newItems = [...(formData.items || [])];
    newItems.push({ id: Date.now().toString(), description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'amount', gstRate: 18, total: 0 });
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleUpdateItemField = (idx: number, field: keyof BillingLineItem, value: any) => {
    const newItems = [...(formData.items || [])];
    const item = { ...newItems[idx], [field]: value };
    const lineTaxable = (Number(item.qty || 0) * Number(item.price || 0)) - Number(item.discount || 0);
    item.total = lineTaxable + (lineTaxable * (Number(item.gstRate || 0) / 100));
    newItems[idx] = item;
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleLineItemImageUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => handleUpdateItemField(idx, 'imageUrl', reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const applyTemplate = (type: 'note' | 'terms', templateId: string) => {
    const template = allTemplates?.find(t => t.id === templateId);
    if (template) {
      if (type === 'note') setFormData(prev => ({ ...prev, notes: template.content }));
      else setFormData(prev => ({ ...prev, terms: template.content }));
    }
  };

  const updateField = (field: keyof BillingRecord, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getDeleteLabel = (type: string) => {
    switch(type) {
      case 'quotation': return 'DELETE QUOTATION';
      case 'invoice': return 'DELETE INVOICE';
      case 'purchase_invoice': return 'DELETE PURCHASE INVOICE';
      case 'delivery_challan': return 'DELETE DELIVERY CHALLAN';
      case 'proforma': return 'DELETE PROFORMA INVOICE';
      case 'purchase_order': return 'DELETE PURCHASE ORDER';
      case 'sale_order': return 'DELETE SALES ORDER';
      case 'job_work': return 'DELETE JOB WORK';
      default: return `DELETE ${type.toUpperCase().replace('_', ' ')}`;
    }
  };

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700 font-body">
      {isRecordFormOpen ? (
        <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen animate-in fade-in duration-300 pb-20 font-body print:hidden">
          <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => { setIsRecordFormOpen(false); setEditingRecordId(null); }} className="text-white hover:bg-white/10 h-10 w-10 flex items-center justify-center transition-all">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Transaction Matrix</span>
                <h2 className="text-lg font-display font-bold uppercase leading-none">{activeTab.replace('_', ' ')} Workspace</h2>
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="button" className="bg-indigo-600 hover:bg-indigo-700 text-white h-10 px-6 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleConvertPDF}><FileDown className="h-4 w-4" /> Convert PDF</Button>
              <Button type="button" className="bg-slate-800 hover:bg-black text-white h-10 px-6 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Matrix</Button>
              {!viewOnly && <Button type="button" className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleSave}><CheckCircle2 className="h-4 w-4" /> Save & Authorize</Button>}
            </div>
          </div>

          <div className="max-w-[1400px] mx-auto w-full p-10 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-12">
               <div className="space-y-6">
                  <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">ISSUER: {uiSettings.erpCompanyName}</h3></div>
                  <div className="space-y-6 pl-4">
                     <p className="text-[12px] font-bold text-slate-700 uppercase leading-relaxed max-w-lg">{uiSettings.erpAddress}</p>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-3">
                        <div className="flex items-center gap-2"><span className="text-[9px] font-black text-slate-400 uppercase tracking-widest min-w-[50px]">GSTIN:</span><span className="text-[11px] font-black text-[#001F3D] font-code">{uiSettings.erpGstNumber}</span></div>
                        <div className="flex items-center gap-2"><span className="text-[9px] font-black text-slate-400 uppercase tracking-widest min-w-[50px]">CONTACT:</span><span className="text-[11px] font-black text-[#001F3D]">{uiSettings.erpContactNumber}</span></div>
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">DOCUMENT NODE REGISTRY</h3></div>
                  <div className="bg-slate-50/50 p-8 space-y-6 rounded-none border border-slate-100/50 ml-4 h-full">
                     <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">IDENTIFIER:</span>
                        <span className="text-lg font-black text-[#001F3D] font-code">{formData.number}</span>
                     </div>
                     <div className="grid grid-cols-1 gap-4">
                       <div className="flex justify-between items-center">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">EXECUTION DATE:</span>
                          <div className="w-64 flex justify-end"><DatePicker disabled={viewOnly} value={formData.date} onChange={(val)=>setFormData(prev => ({...prev, date: val}))} className="h-10 border-none bg-white font-black text-right shadow-sm rounded-none uppercase text-[11px]" /></div>
                       </div>
                       <div className="flex justify-between items-center">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">VALID UNTIL:</span>
                          <div className="w-64 flex justify-end"><DatePicker disabled={viewOnly} value={formData.dueDate} onChange={(val)=>setFormData(prev => ({...prev, dueDate: val}))} className="h-10 border-none bg-white font-black text-right shadow-sm rounded-none uppercase text-[11px]" placeholder="IDENTIFY VALIDITY" /></div>
                       </div>
                     </div>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
              <Card className="p-8 border-slate-200 shadow-sm rounded-none bg-white space-y-6">
                <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">BILL TO ACCOUNT</h3>
                </div>
                <div className="space-y-4 pl-4">
                  <div className="space-y-2">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Identify Account</Label>
                    <Select 
                      disabled={viewOnly} 
                      value={formData.customerId} 
                      onValueChange={(id) => {
                        const c = customers.find(x => x.id === id);
                        if (c) {
                          setFormData(prev => ({
                            ...prev,
                            customerId: id,
                            customerName: c.name,
                            gstNumber: c.gstNumber,
                            address: c.address,
                            contactPerson: c.contactPerson,
                            phoneNo: c.contactNumber,
                            email: c.email,
                            shipTo: c.shippingAddress || c.address
                          }));
                        }
                      }}
                    >
                      <SelectTrigger className="h-11 bg-slate-50 border-none rounded-none font-bold uppercase text-[11px] shadow-inner">
                        <SelectValue placeholder="Select Customer Master..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        {customers.filter(c => c.id).map(c => <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase rounded-none">{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Customer Name</Label>
                      <Input readOnly={viewOnly} className="h-10 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={formData.customerName} onChange={(e) => updateField('customerName', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[9px] font-black uppercase text-slate-400">GSTIN Node</Label>
                      <Input readOnly={viewOnly} className="h-10 bg-slate-50 border-none rounded-none text-xs font-black font-code uppercase" value={formData.gstNumber} onChange={(e) => updateField('gstNumber', e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Billing Address</Label>
                    <Textarea readOnly={viewOnly} className="min-h-[80px] bg-slate-50 border-none rounded-none text-xs font-medium uppercase" value={formData.address} onChange={(e) => updateField('address', e.target.value)} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Contact Person</Label>
                      <Input readOnly={viewOnly} className="h-10 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={formData.contactPerson} onChange={(e) => updateField('contactPerson', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Contact Number</Label>
                      <Input readOnly={viewOnly} className="h-10 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={formData.phoneNo} onChange={(e) => updateField('phoneNo', e.target.value)} />
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-8 border-slate-200 shadow-sm rounded-none bg-white space-y-6">
                <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">DISPATCH DESTINATION</h3>
                </div>
                <div className="space-y-4 pl-4">
                   <div className="flex items-center justify-between px-1">
                      <Label className="text-[9px] font-black uppercase text-slate-400">Shipping Node Address</Label>
                      {!viewOnly && (
                        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1 border border-slate-100">
                          <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">Same as Billing</span>
                          <Switch 
                            checked={formData.shippingSameAsBilling}
                            onCheckedChange={(v) => {
                              setFormData(prev => ({
                                ...prev,
                                shippingSameAsBilling: v,
                                shipTo: v ? prev.address : prev.shipTo
                              }));
                            }}
                            className="scale-75"
                          />
                        </div>
                      )}
                   </div>
                   <Textarea 
                      readOnly={viewOnly || formData.shippingSameAsBilling} 
                      className="min-h-[120px] bg-slate-50 border-none rounded-none text-xs font-medium uppercase" 
                      value={formData.shipTo} 
                      onChange={(e) => updateField('shipTo', e.target.value)} 
                   />
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400">City</Label>
                        <Input readOnly={viewOnly || formData.shippingSameAsBilling} className="h-10 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={formData.shipCity} onChange={(e) => updateField('shipCity', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400">State</Label>
                        <Input readOnly={viewOnly || formData.shippingSameAsBilling} className="h-10 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={formData.shipState} onChange={(e) => updateField('shipState', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400">PIN Code</Label>
                        <Input readOnly={viewOnly || formData.shippingSameAsBilling} className="h-10 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={formData.shipPincode} onChange={(e) => updateField('shipPincode', e.target.value)} />
                      </div>
                   </div>
                </div>
              </Card>
            </div>

            <div className="space-y-6">
               <div className="flex items-center justify-between border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Technical Yield Matrix</h3>
                  {!viewOnly && <Button type="button" variant="ghost" className="text-[10px] font-black uppercase gap-2 text-primary" onClick={handleAddItemNode}><Plus className="h-3.5 w-3.5"/> Append Product Node</Button>}
               </div>
               <Card className="bg-white border-slate-200 shadow-sm rounded-none overflow-hidden">
                  <table className="w-full text-left border-collapse table-fixed">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[8px] font-black uppercase text-slate-400">
                        <th style={{ width: '5%' }} className="py-4 px-2 text-center border-r border-white/5">SR.</th>
                        <th style={{ width: '35%' }} className="py-4 px-4 border-r border-white/5 text-white">IDENTITY PROTOCOL</th>
                        <th style={{ width: '10%' }} className="py-4 px-2 border-r border-white/5 text-center">HSN/SAC</th>
                        <th style={{ width: '7%' }} className="py-4 px-2 border-r border-white/5 text-center">QTY.</th>
                        <th style={{ width: '7%' }} className="py-4 px-2 border-r border-white/5 text-center">UOM</th>
                        <th style={{ width: '12%' }} className="py-4 px-2 border-r border-white/5 text-center">RATE</th>
                        <th style={{ width: '8%' }} className="py-4 px-2 border-r border-white/5 text-center">GST %</th>
                        <th style={{ width: '16%' }} className="py-4 px-4 text-right text-white">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(formData.items || []).map((item, idx) => (
                        <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                          <td className="text-center py-6 border-r border-slate-100 text-[10px] font-black text-slate-300">{idx + 1}</td>
                          <td className="p-6 border-r border-slate-100">
                             <div className="space-y-6">
                                 <Select 
                                   disabled={viewOnly} 
                                   value={item.productId} 
                                   onValueChange={(pId) => {
                                     const p = (products || []).find(x => x.id === pId);
                                     if (p) {
                                       const newItems = [...(formData.items || [])];
                                       newItems[idx] = { ...newItems[idx], productId: pId, description: p.name, hsn: p.hsn, price: p.saleRate, gstRate: p.gstRate, unit: p.uom || 'Nos' };
                                       setFormData(prev => ({ ...prev, items: newItems }));
                                     }
                                   }}
                                 >
                                   <SelectTrigger className="border-none bg-slate-50 h-11 text-[11px] font-black uppercase rounded-none shadow-inner"><SelectValue placeholder="Identify Product Node..." /></SelectTrigger>
                                   <SelectContent className="rounded-none">{products.map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase rounded-none">{p.name}</SelectItem>)}</SelectContent>
                                 </Select>
                                 <div className="flex gap-4 items-start">
                                  {item.imageUrl ? (
                                    <div className="relative group shrink-0">
                                      <div className="h-24 w-24 border-2 border-slate-100 overflow-hidden bg-white shadow-inner"><img src={item.imageUrl} alt="" className="h-full w-full object-cover" /></div>
                                      {!viewOnly && <button type="button" onClick={()=>handleUpdateItemField(idx, 'imageUrl', '')} className="absolute -top-2 -right-2 bg-red-600 text-white p-1 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"><X className="h-3.5 w-3.5"/></button>}
                                    </div>
                                  ) : (
                                    <div className="relative">
                                      <input type="file" id={`upload-${idx}`} className="hidden" accept="image/*" onChange={(e)=>handleLineItemImageUpload(idx, e)} />
                                      {!viewOnly && <label htmlFor={`upload-${idx}`} className="flex items-center gap-2 text-[9px] font-black uppercase text-primary cursor-pointer hover:text-primary/70 transition-colors">
                                        <ImageIcon className="h-4 w-4" /> Attach visual node
                                      </label>}
                                    </div>
                                  )}
                                  <Textarea readOnly={viewOnly} className="flex-1 min-h-[100px] bg-slate-50 border-none rounded-none text-[11px] font-medium" placeholder="Technical specifications & line item notes..." value={item.note || ''} onChange={(e)=>handleUpdateItemField(idx, 'note', e.target.value)} />
                                </div>
                             </div>
                          </td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly className="border-none bg-transparent h-10 text-center text-[11px] font-code font-bold text-slate-500" value={item.hsn} /></td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-sm font-black text-[#001F3D]" value={item.qty} onChange={(e) => handleUpdateItemField(idx, 'qty', e.target.value)} /></td>
                          <td className="border-r border-slate-100 text-center">
                            <Select disabled={viewOnly} value={item.unit} onValueChange={(val)=>handleUpdateItemField(idx, 'unit', val)}>
                              <SelectTrigger className="border-none bg-transparent h-10 text-[10px] font-black uppercase shadow-none text-center justify-center"><SelectValue /></SelectTrigger>
                              <SelectContent className="rounded-none">
                                {['Nos', 'Pcs', 'Kg', 'Set', 'Mtr', 'Box', 'Lot'].map(u => <SelectItem key={u} value={u} className="text-[10px] font-bold uppercase">{u}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-sm font-black text-[#001F3D]" value={item.price} onChange={(e) => handleUpdateItemField(idx, 'price', e.target.value)} /></td>
                          <td className="border-r border-slate-100 text-center">
                            <Select disabled={viewOnly} value={item.gstRate?.toString()} onValueChange={(val)=>handleUpdateItemField(idx, 'gstRate', Number(val))}>
                              <SelectTrigger className="border-none bg-transparent h-10 text-[10px] font-black uppercase shadow-none text-center justify-center"><SelectValue /></SelectTrigger>
                              <SelectContent className="rounded-none">
                                {[0, 5, 12, 18, 28].map(r => <SelectItem key={r} value={r.toString()} className="text-[10px] font-bold uppercase">{r}%</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="text-right px-4 text-sm font-black text-[#001F3D]">₹ {((Number(item.qty || 0) * Number(item.price || 0)) + (((Number(item.qty || 0) * Number(item.price || 0))) * (Number(item.gstRate || 0) / 100))).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
               </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
               <div className="lg:col-span-7 space-y-8">
                  <Card className="p-8 border-slate-200 shadow-sm rounded-none bg-white space-y-6">
                    <div className="flex items-center gap-3 border-l-4 border-accent pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Additional Charges Matrix</h3></div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       <div className="space-y-2">
                          <Label className="text-[9px] font-black uppercase text-slate-400">Transport</Label>
                          <Input readOnly={viewOnly} type="number" className="bg-slate-50 border-none h-10 font-bold" value={formData.transportationCharges} onChange={(e)=>updateField('transportationCharges', Number(e.target.value))} />
                       </div>
                       <div className="space-y-2">
                          <Label className="text-[9px] font-black uppercase text-slate-400">Packaging</Label>
                          <Input readOnly={viewOnly} type="number" className="bg-slate-50 border-none h-10 font-bold" value={formData.packingCharges} onChange={(e)=>updateField('packingCharges', Number(e.target.value))} />
                       </div>
                       <div className="space-y-2">
                          <Label className="text-[9px] font-black uppercase text-slate-400">Labour / Service</Label>
                          <Input readOnly={viewOnly} type="number" className="bg-slate-50 border-none h-10 font-bold" value={formData.labourCharges} onChange={(e)=>updateField('labourCharges', Number(e.target.value))} />
                       </div>
                    </div>
                  </Card>

                  <Card className="p-8 border-slate-200 shadow-sm rounded-none flex flex-col space-y-6 bg-white">
                     <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Commercial Terms</h3></div>
                     <div className="space-y-4">
                        {!viewOnly && <Select onValueChange={(val) => applyTemplate('terms', val)}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-none text-[10px] font-black uppercase shadow-inner"><SelectValue placeholder="Identify Template..." /></SelectTrigger><SelectContent className="rounded-none">{allTemplates?.filter(t => t.type === 'terms' && t.id && t.name).map(t => <SelectItem key={t.id} value={t.id!} className="text-[10px] font-bold uppercase rounded-none">{t.name}</SelectItem>)}</SelectContent></Select>}
                        <Textarea readOnly={viewOnly} className="bg-slate-50 border-none rounded-none text-[11px] font-bold h-48" value={formData.terms || ''} onChange={(e) => updateField('terms', e.target.value)} />
                     </div>
                  </Card>

                  <Card className="p-8 border-slate-200 shadow-sm rounded-none bg-white space-y-6">
                    <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                      <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">SETTLEMENT & BANK DETAILS</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-y-6 gap-x-12 pl-4">
                       <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Bank Name</span>
                          <p className="text-sm font-black uppercase text-[#001F3D]">{uiSettings.erpBankName || '---'}</p>
                       </div>
                       <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Account Number</span>
                          <p className="text-sm font-black font-code text-[#001F3D]">{uiSettings.erpBankAccountNumber || '---'}</p>
                       </div>
                       <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">IFSC Protocol</span>
                          <p className="text-sm font-black font-code text-[#001F3D]">{uiSettings.erpBankIFSC || '---'}</p>
                       </div>
                       <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">UPI ID</span>
                          <p className="text-sm font-black text-[#001F3D]">{uiSettings.erpBankUPI || '---'}</p>
                       </div>
                    </div>
                  </Card>
               </div>

               <div className="lg:col-span-5 space-y-8">
                  <Card className="p-10 border-none shadow-2xl rounded-none bg-[#1E293B] text-white flex flex-col justify-between">
                    <div className="space-y-6">
                      <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase">
                        <span>Taxable Value</span>
                        <span>₹ {totalTaxableValueLineItems.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase">
                        <span>Add. Charges Matrix</span>
                        <span>₹ {totalAdditionalCharges.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-white/5 text-[11px] font-black text-white uppercase">
                        <span>Net Taxable Value</span>
                        <span>₹ {netTaxableValue.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase">
                        <span>GST Matrix (18%)</span>
                        <span>₹ {totalTaxLiability.toLocaleString()}</span>
                      </div>
                      
                      {formData.status === 'Authorized' && (
                        <div className="flex justify-between items-center py-2 border-y border-white/5">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-slate-400 uppercase">Commercial Discount</span>
                              <Switch disabled={viewOnly} checked={formData.isDiscountingActive} onCheckedChange={(v) => updateField('isDiscountingActive', v)} className="scale-75" />
                            </div>
                            {formData.isDiscountingActive && (
                              <Input 
                                readOnly={viewOnly}
                                type="number" 
                                className="w-32 h-8 text-right bg-white/5 border-none text-white font-bold rounded-none" 
                                value={formData.discountTotal} 
                                onChange={(e)=>updateField('discountTotal', Number(e.target.value))} 
                              />
                            )}
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Round Off Final Value</span>
                        <Switch disabled={viewOnly} checked={formData.isRoundOffActive} onCheckedChange={(v)=>updateField('isRoundOffActive', v)} />
                      </div>
                    </div>
                    <div className="space-y-6 pt-10 mt-auto">
                      <div className="bg-[#3B82F6] p-6 -mx-10 flex justify-between items-center text-white">
                        <span className="text-sm font-black uppercase tracking-widest ml-2">Grand Total</span>
                        <span className="text-4xl font-display font-black mr-2">₹ {netMatrixValue.toLocaleString()}</span>
                      </div>
                      <p className="text-[10px] font-black uppercase text-white leading-relaxed">{numberToWords(netMatrixValue)}</p>
                    </div>
                  </Card>

                  <div className="space-y-6 pt-4 pr-10">
                    <div className="flex flex-col items-end text-right space-y-6">
                      {uiSettings.signatorySignature ? (
                        <img src={uiSettings.signatorySignature} alt="Signature" className="h-20 w-auto object-contain" />
                      ) : (
                        <div className="h-20 w-48 border-2 border-dashed border-slate-100 flex items-center justify-center">
                            <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">SIGNATURE_NODE_EMPTY</span>
                        </div>
                      )}
                      <div className="w-64 border-t-2 border-[#001F3D] pt-2">
                          <p className="text-[10px] font-black uppercase text-[#001F3D] tracking-wider leading-none">Authorized Signatory</p>
                          {uiSettings.signatoryName && <p className="text-[11px] font-bold text-slate-700 uppercase mt-1.5">{uiSettings.signatoryName}</p>}
                          {uiSettings.signatoryDesignation && <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{uiSettings.signatoryDesignation}</p>}
                      </div>
                    </div>
                  </div>
               </div>
            </div>
          </div>
          <QuotationPrintDocument formData={formData} uiSettings={uiSettings} />
        </div>
      ) : (
        <div className="space-y-8 px-4">
          {activeTab === 'dashboard' ? (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                 <Card className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2rem] flex flex-col justify-between relative overflow-hidden group">
                   <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '40px 40px' }} />
                   <div>
                     <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.4em] mb-3">Institutional Yield</p>
                     <h3 className="text-3xl font-display font-black uppercase tracking-tight">Financial Health</h3>
                   </div>
                 </Card>
                 <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-2xl flex flex-col justify-between group hover:border-primary/20 transition-all">
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Quotation Pipeline</p>
                       <p className="text-2xl font-display font-black mt-1 text-primary">₹ {filteredRecords.reduce((acc, r) => acc + (Number(r.amount) || 0), 0).toLocaleString()}</p>
                    </Card>
                 </div>
               </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex justify-between items-end gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {activeTab}s</p><p className="text-2xl font-display font-black text-[#001F3D] dark:text-white">{filteredRecords.length}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Matrix Valuation</p><p className="text-2xl font-display font-black text-emerald-600">₹ {filteredRecords.reduce((acc, r) => acc + (Number(r.amount) || 0), 0).toLocaleString()}</p></Card>
                  </div>
                  <Button type="button" className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-none font-black uppercase text-[10px] shadow-xl flex gap-3 px-8" onClick={() => handleOpenForm(activeTab)}>
                    <Plus className="h-4 w-4" /> NEW {activeTab.toUpperCase()}
                  </Button>
              </div>

              <Card className="p-4 bg-white dark:bg-card border-slate-200 dark:border-border rounded-none flex gap-4 no-print">
                  <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="SEARCH LEDGER NODE..." className="h-12 pl-12 bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[10px] font-black uppercase" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
              </Card>

              {activeTab === 'quotation' ? (
                <div className="space-y-6">
                  <Tabs value={quotationSubTab} onValueChange={(v: any) => setQuotationSubTab(v)} className="w-full">
                    <TabsList className="bg-slate-100 p-1 rounded-none mb-6 h-12 inline-flex border border-slate-200">
                      <TabsTrigger value="active" className="rounded-none px-12 h-10 font-black text-[10px] uppercase data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">Active Quotations</TabsTrigger>
                      <TabsTrigger value="converted" className="rounded-none px-12 h-10 font-black text-[10px] uppercase data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">Converted Documents</TabsTrigger>
                    </TabsList>
                    <TabsContent value="active" className="m-0"><Card className="overflow-hidden border-none bg-white shadow-sm"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-8 py-5 text-[9px] font-black uppercase">Node</TableHead><TableHead className="text-[9px] font-black uppercase">Customer</TableHead><TableHead className="text-right text-[9px] font-black uppercase">Value</TableHead><TableHead className="text-center text-[9px] font-black uppercase">State</TableHead><TableHead className="text-right px-8 w-24"></TableHead></TableRow></TableHeader><TableBody>{filteredRecords.map(r => (
                      <TableRow key={r.id} className="h-24 border-b border-slate-50 group hover:bg-slate-50/50">
                        <TableCell className="px-8 font-code text-sm font-black text-primary">{r.number}</TableCell>
                        <TableCell className="font-black uppercase text-[#001F3D]">{r.customerName}</TableCell>
                        <TableCell className="text-right font-display font-black text-lg">₹ {r.amount?.toLocaleString()}</TableCell>
                        <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase">{r.status}</Badge></TableCell>
                        <TableCell className="text-right px-8">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64 rounded-none p-1 shadow-2xl border-slate-100">
                              <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r, true)} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Eye className="h-3.5 w-3.5" /> View Node</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /> Edit Node</DropdownMenuItem>
                              
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onSelect={() => handleConvert(r, 'invoice')} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Receipt className="h-3.5 w-3.5" /> Convert to Invoice</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleConvert(r, 'delivery_challan')} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Truck className="h-3.5 w-3.5" /> Convert to Challan</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleConvert(r, 'proforma')} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><FileCheck className="h-3.5 w-3.5" /> Convert to Proforma</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleCreateWorkOrder(r)} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Target className="h-3.5 w-3.5" /> Create Work Order</DropdownMenuItem>
                              
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onSelect={() => handleOpenDeleteProtocol(r)} className="text-[10px] font-bold uppercase gap-3 py-3 text-red-600 focus:bg-red-50 focus:text-red-700 cursor-pointer">
                                <Trash2 className="h-3.5 w-3.5" /> Delete Quotation
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}</TableBody></Table></Card></TabsContent>
                    <TabsContent value="converted" className="m-0"><Card className="overflow-hidden border-none bg-white shadow-sm"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-8 py-5 text-[9px] font-black uppercase">Source</TableHead><TableHead className="text-[9px] font-black uppercase">Customer</TableHead><TableHead className="text-[9px] font-black uppercase">Outcome</TableHead><TableHead className="text-right px-8 w-24"></TableHead></TableRow></TableHeader><TableBody>{filteredRecords.map(r => (
                      <TableRow key={r.id} className="h-24 border-b border-slate-50 group hover:bg-slate-50/50">
                        <TableCell className="px-8 font-code text-sm font-black text-slate-400">{r.number}</TableCell>
                        <TableCell className="font-black uppercase text-[#001F3D]">{r.customerName}</TableCell>
                        <TableCell><div className="flex flex-wrap gap-2">{(records || []).filter(other => other.quotationId === r.number).map(c => <Badge key={c.id} variant="outline" className="bg-emerald-50 text-emerald-700 text-[8px] uppercase">{c.type.replace('_', ' ')}: {c.number}</Badge>)}</div></TableCell>
                        <TableCell className="text-right px-8"><Button variant="ghost" size="icon" onClick={() => handleOpenForm(r.type, r, true)}><Eye className="h-4 w-4" /></Button></TableCell>
                      </TableRow>
                    ))}</TableBody></Table></Card></TabsContent>
                  </Tabs>
                </div>
              ) : (
                <Card className="overflow-hidden border-none bg-white shadow-sm"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-8 py-5 font-black text-[9px] uppercase">Node Identifier</TableHead><TableHead className="font-black text-[9px] uppercase">Identity Account</TableHead><TableHead className="text-right font-black text-[9px] uppercase">Net Value</TableHead><TableHead className="text-center font-black text-[9px] uppercase">State</TableHead><TableHead className="text-right px-8 font-black text-[9px] uppercase w-24"></TableHead></TableRow></TableHeader><TableBody>{filteredRecords.map(r => (
                  <TableRow key={r.id} className="h-24 border-b border-slate-50 group hover:bg-slate-50/50 transition-all">
                    <TableCell className="px-8 font-code text-sm font-black text-primary">{r.number}</TableCell>
                    <TableCell className="font-black text-[#001F3D] uppercase">{r.customerName}</TableCell>
                    <TableCell className="text-right font-display font-black text-lg">₹ {r.amount?.toLocaleString()}</TableCell>
                    <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase">{r.status}</Badge></TableCell>
                    <TableCell className="text-right px-8">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="h-9 w-9"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-64 rounded-none p-1 shadow-2xl border-slate-100">
                          <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r, true)} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Eye className="h-3.5 w-3.5" /> View Node</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase gap-3 py-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /> Edit Node</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => handleOpenDeleteProtocol(r)} className="text-[10px] font-bold uppercase gap-3 py-3 text-red-600 focus:bg-red-50 focus:text-red-700 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" /> {getDeleteLabel(r.type)}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}</TableBody></Table></Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECURE PURGE DIALOG */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
        setIsDeleteDialogOpen(open);
        if (!open) { setRecordToDelete(null); setDeleteStep(1); }
      }}>
        <DialogContent className="max-w-xl bg-white p-0 rounded-none overflow-hidden border-none shadow-2xl animate-in zoom-in-95">
           <DialogHeader className={cn("p-10 text-white flex flex-row items-center gap-6 rounded-none shrink-0", deleteStep === 3 ? "bg-red-600" : "bg-[#001F3D]")}>
              {deleteStep === 3 ? <AlertTriangle className="h-12 w-12" /> : <ShieldCheck className="h-12 w-12" />}
              <div>
                 <DialogTitle className="text-3xl font-display font-black uppercase tracking-tight">
                   {deleteStep === 3 ? 'FINAL DESTRUCTION' : 'SECURITY VERIFICATION'}
                 </DialogTitle>
                 <DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Institutional Data Protection Protocol</DialogDescription>
              </div>
           </DialogHeader>

           <div className="p-10 space-y-10">
              {deleteStep === 1 && (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <div className="p-8 bg-slate-50 border border-slate-100 rounded-none space-y-4">
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Protocol Identification</p>
                      <div className="space-y-2">
                         <h4 className="text-lg font-black text-[#001F3D] uppercase tracking-tight">{recordToDelete?.type?.replace('_', ' ')}: {recordToDelete?.number}</h4>
                         <p className="text-sm font-bold text-slate-600 uppercase">{recordToDelete?.customerName}</p>
                      </div>
                   </div>
                   <p className="text-sm font-medium text-slate-600 leading-relaxed">You are attempting to delete an existing business document. Please verify your identity before continuing.</p>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 rounded-none h-14 font-black uppercase text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Abort Protocol</Button>
                      <Button className="flex-1 bg-[#001F3D] text-white rounded-none h-14 font-black uppercase text-[10px] shadow-xl" onClick={() => setDeleteStep(2)}>Execute Verification</Button>
                   </div>
                </div>
              )}

              {deleteStep === 2 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                   <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Identity Security Key (Password)</Label>
                      <div className="relative">
                        <Input 
                          type={showDeletePassword ? "text" : "password"} 
                          className="h-16 bg-slate-50 border-none rounded-none text-center text-xl font-bold tracking-[0.5em]" 
                          placeholder="••••••••"
                          value={passwordAttempt} 
                          onChange={(e) => setPasswordAttempt(e.target.value)} 
                        />
                        <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-[#001F3D]">
                           {showDeletePassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 h-14 font-black uppercase text-[10px]" onClick={() => setDeleteStep(1)}>Protocol Back</Button>
                      <Button className="flex-1 bg-blue-600 text-white h-14 font-black uppercase text-[10px] shadow-xl" onClick={handleVerifyIdentityNode}>Authenticate Node</Button>
                   </div>
                </div>
              )}

              {deleteStep === 3 && (
                <div className="space-y-10 text-center animate-in zoom-in-95 duration-500">
                   <p className="text-lg font-bold text-slate-900 uppercase tracking-tight leading-snug">Are you absolutely certain you want to <span className="text-red-600">permanently destroy</span> this document node?</p>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsDeleteDialogOpen(false)}>Cancel Deletion</Button>
                      <Button className="flex-1 bg-red-600 text-white h-14 font-black uppercase text-[10px] shadow-2xl shadow-red-600/30" onClick={handleFinalDelete}>Destroy Record</Button>
                   </div>
                </div>
              )}
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

