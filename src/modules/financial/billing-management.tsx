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
  FileBox,
  X,
  Trash2,
  Save,
  Search,
  Filter,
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
  Edit2,
  AlertTriangle,
  Fingerprint,
  EyeOff,
  Archive,
  FileDown,
  ImageIcon,
  MoreVertical,
  ChevronLeft
} from 'lucide-react';
import { Customer, Vendor, BillingRecord, Order, SystemUser, PermissionLevel, UISettings, BillingLineItem, InventoryItem, ViewType, NumberSeries, ProductMaster, BillingTemplate } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { DatePicker } from '@/components/ui/date-picker';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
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

const IMAGE_SIZE_LIMIT = 200000; // 200KB limit for base64 storage efficiency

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

  const prefix = num < 0 ? "NEGATIVE " : "";
  return (prefix + internalConvert(n) + " RUPEES ONLY").trim().toUpperCase();
}

interface BillingManagementProps {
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
  currentUser?: string | null;
}

export function BillingManagement({ 
  customers, vendors, records, orders, users, inventory, products = [], permissions, 
  onSaveRecord, onDeleteRecord, uiSettings, initialTab = 'invoice',
  currentUser
}: BillingManagementProps) {
  const db = useFirestore();
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<BillingRecord>>({
    id: '', type: 'invoice', customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
    number: '', status: 'Draft', items: [], subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0,
    roundOff: 0, notes: '', terms: '', quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
    placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
    revCharge: 'No', isRoundOffActive: false, isDiscountingActive: false, tcsRate: 0, tcsAmount: 0,
    notesList: [], termsList: [], dueDate: '', vehicleNo: ''
  });

  const termsRef = useRef<HTMLTextAreaElement>(null);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [viewOnly, setViewOnly] = useState(false);
  const [isTemplateManagerOpen, setIsTemplateManagerOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<BillingTemplate>>({ name: '', content: '', type: 'note' });
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<BillingRecord | null>(null);

  useEffect(() => {
    if (termsRef.current) {
      termsRef.current.style.height = 'auto';
      termsRef.current.style.height = `${termsRef.current.scrollHeight}px`;
    }
  }, [formData?.terms, isRecordFormOpen]);

  const templatesQuery = useMemoFirebase(() => collection(db, 'billing_templates'), [db]);
  const { data: allTemplates } = useCollection<BillingTemplate>(templatesQuery);

  const filteredRecords = useMemo(() => {
    return (records || []).filter(r => {
      const isTab = r.type === activeTab;
      if (!isTab) return false;
      const matchesSearch = (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [records, activeTab, searchTerm]);

  const totalTaxableValueLineItems = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => {
      const lineValue = (Number(i.qty || 0) * Number(i.price || 0)) - Number(i.discount || 0);
      return acc + lineValue;
    }, 0);
  }, [formData.items]);

  const totalTaxLiability = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => {
      const lineTaxable = (Number(i.qty || 0) * Number(i.price || 0)) - Number(i.discount || 0);
      const taxAmount = lineTaxable * (Number(i.gstRate || 0) / 100);
      return acc + taxAmount;
    }, 0);
  }, [formData.items]);

  const totalTaxableValueFinal = useMemo(() => {
    return totalTaxableValueLineItems + (Number(formData.additionalCharges) || 0);
  }, [totalTaxableValueLineItems, formData.additionalCharges]);

  const netMatrixValue = useMemo(() => {
    let total = totalTaxableValueFinal + totalTaxLiability;
    total += (Number(formData.tcsAmount) || 0);
    total -= (Number(formData.discountTotal) || 0);
    if (formData.isRoundOffActive) return Math.round(total);
    return total;
  }, [totalTaxableValueFinal, totalTaxLiability, formData.tcsAmount, formData.discountTotal, formData.isRoundOffActive]);

  const roundOffValue = useMemo(() => {
    if (!formData.isRoundOffActive) return 0;
    const exactTotal = totalTaxableValueFinal + totalTaxLiability + (Number(formData.tcsAmount) || 0) - (Number(formData.discountTotal) || 0);
    return Math.round(exactTotal) - exactTotal;
  }, [totalTaxableValueFinal, totalTaxLiability, formData.tcsAmount, formData.discountTotal, formData.isRoundOffActive]);

  const handleOpenForm = (type: string, record?: BillingRecord, readOnly = false) => {
    setViewOnly(readOnly);
    if (record) {
      setEditingRecordId(record.id);
      setFormData({
        ...record,
        isDiscountingActive: record.isDiscountingActive || (record.items || []).some(i => Number(i.discount || 0) > 0),
        notesList: record.notesList || [],
        termsList: record.termsList || []
      });
    } else {
      setEditingRecordId(null);
      const prefix = DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC';
      setFormData({
        id: `REC-${Date.now()}`, type, customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
        number: `${prefix}-${Date.now().toString().slice(-4)}`, status: 'Draft', 
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'amount', gstRate: 18, total: 0 }],
        subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0, roundOff: 0, notes: '', terms: '', quotationId: '',
        placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
        revCharge: 'No', isRoundOffActive: false, isDiscountingActive: false, tcsRate: 0, tcsAmount: 0,
        notesList: [], termsList: [], dueDate: '', vehicleNo: ''
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleConvert = (sourceRecord: BillingRecord, targetType: string) => {
    if (sourceRecord.status === 'Draft' || sourceRecord.status === 'Pending') {
      toast({
        variant: "destructive",
        title: "Protocol Blocked",
        description: "Draft quotations cannot be converted. Please finalize the quotation first."
      });
      return;
    }

    const targetDoc = DOCUMENT_TYPES.find(t => t.id === targetType);
    const prefix = targetDoc?.prefix || 'DOC';
    const newId = `REC-${Date.now()}`;
    const newNumber = `${prefix}-${Date.now().toString().slice(-4)}`;

    const convertedData: Partial<BillingRecord> = {
      ...sourceRecord,
      id: newId,
      type: targetType,
      number: newNumber,
      status: 'Draft',
      date: new Date().toISOString().split('T')[0],
      quotationId: sourceRecord.number,
      challanNo: targetType === 'delivery_challan' ? newNumber : undefined,
      challanDate: targetType === 'delivery_challan' ? new Date().toISOString().split('T')[0] : undefined,
    };

    setEditingRecordId(null);
    setFormData(convertedData);
    setActiveTab(targetType); 
    setIsRecordFormOpen(true);
    setViewOnly(false);
    
    toast({
      title: "Conversion Initialized",
      description: `Quotation ${sourceRecord.number} mapped to new ${targetDoc?.label || targetType} draft.`
    });
  };

  const handleSave = () => {
    if (!formData.customerId || !formData.number) { 
      toast({ variant: "destructive", title: "Protocol Refused", description: "Identity and Document Number are mandatory." }); 
      return; 
    }
    const finalRecord = { ...formData, status: 'Authorized', subTotal: totalTaxableValueLineItems, taxTotal: totalTaxLiability, amount: netMatrixValue, roundOff: roundOffValue } as BillingRecord;
    onSaveRecord(finalRecord);
    toast({ title: "Document Matrix Authorized" });
    setIsRecordFormOpen(false);
  };

  const handleSaveDraft = () => {
    const finalRecord = { ...formData, status: 'Draft', subTotal: totalTaxableValueLineItems, taxTotal: totalTaxLiability, amount: netMatrixValue, roundOff: roundOffValue } as BillingRecord;
    onSaveRecord(finalRecord);
    toast({ title: "Draft committed to registry." });
  };

  const handleConvertPDF = async () => {
    const element = document.getElementById('quotation-print-node');
    if (!element) return;
    
    toast({ title: "Initializing PDF Conversion..." });
    
    const originalClassName = element.className;
    const originalStyle = element.getAttribute('style') || '';
    
    element.classList.remove('hidden');
    element.style.position = 'fixed';
    element.style.left = '-9999px';
    element.style.top = '0';
    element.style.display = 'block';
    element.style.backgroundColor = '#ffffff';
    
    try {
      const canvas = await html2canvas(element, { 
        scale: 2, 
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      pdf.save(`${formData.type === 'quotation' ? 'Quotation' : 'Document'}_${formData.number || 'DOC'}.pdf`);
      toast({ title: "PDF Conversion Successful" });
    } catch (err) {
      console.error('PDF Generation Error:', err);
      toast({ variant: "destructive", title: "Conversion Failed", description: "Could not generate PDF matrix." });
    } finally {
      element.className = originalClassName;
      element.setAttribute('style', originalStyle);
    }
  };

  const handleAddItemNode = () => {
    const newItems = [...(formData.items || [])];
    newItems.push({ id: Date.now().toString(), description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'amount', gstRate: 18, total: 0 });
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleRemoveItemNode = (id: string) => {
    setFormData(prev => ({ ...prev, items: (prev.items || []).filter(i => i.id !== id) }));
  };

  const handleUpdateItemField = (idx: number, field: keyof BillingLineItem, value: any) => {
    const newItems = [...(formData.items || [])];
    const item = { ...newItems[idx], [field]: value };
    const lineTaxable = (Number(item.qty || 0) * Number(item.price || 0)) - Number(item.discount || 0);
    const lineTax = lineTaxable * (Number(item.gstRate || 0) / 100);
    item.total = lineTaxable + lineTax;
    newItems[idx] = item;
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleSaveTemplate = () => {
    if (!templateForm.name || !templateForm.content) return;
    setDocumentNonBlocking(doc(db, 'billing_templates', templateForm.id!), templateForm, { merge: true });
    setIsTemplateManagerOpen(false);
  };

  const applyTemplate = (type: 'note' | 'terms', templateId: string) => {
    const template = allTemplates?.find(t => t.id === templateId);
    if (template) {
      if (type === 'note') setFormData(prev => ({ ...prev, notes: template.content }));
      else setFormData(prev => ({ ...prev, terms: template.content }));
    }
  };

  const handleFinalDelete = () => {
    if (recordToDelete) {
      deleteDocumentNonBlocking(doc(db, 'billing', recordToDelete.id));
      toast({ variant: "destructive", title: "Record Node Purged" });
    }
    setIsDeleteDialogOpen(false);
  };

  const QuotationPrintDocument = ({ formData, uiSettings }: { formData: Partial<BillingRecord>, uiSettings: UISettings }) => {
    return (
      <div id="quotation-print-node" className="hidden print:block w-full bg-white text-black p-0 m-0 font-sans" style={{ width: '210mm', minHeight: '297mm' }}>
        <div style={{ padding: '10mm', width: '210mm', minHeight: '297mm' }} className="flex flex-col bg-white">
          {/* HEADER SECTION */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
             <div className="w-[60%] flex gap-4">
                {uiSettings.brandLogo && <div className="w-16 h-16 shrink-0 flex items-center justify-center"><img src={uiSettings.brandLogo} className="object-contain w-full h-full" /></div>}
                <div className="space-y-0.5">
                   <h1 className="text-base font-black uppercase tracking-tight leading-none">{uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                   <p className="font-bold text-slate-400 uppercase tracking-widest" style={{ fontSize: '10px', lineHeight: '2.0' }}>{uiSettings.erpTagline}</p>
                   <p className="font-medium text-slate-600 uppercase max-w-[280px]" style={{ fontSize: '11px', lineHeight: '2.0' }}>{uiSettings.erpAddress}</p>
                   <div className="flex gap-4 font-bold uppercase" style={{ fontSize: '11px', lineHeight: '2.0' }}>
                      <span>GSTIN: {uiSettings.erpGstNumber}</span>
                   </div>
                   <div className="font-bold text-slate-500 uppercase" style={{ fontSize: '11px', lineHeight: '2.0' }}>
                      {uiSettings.erpContactNumber} • {uiSettings.erpEmail}
                   </div>
                   {uiSettings.erpWebsite && <div className="font-bold text-primary uppercase" style={{ fontSize: '11px', lineHeight: '2.0' }}>{uiSettings.erpWebsite}</div>}
                </div>
             </div>
             <div className="w-[40%] text-right space-y-2">
                <h2 className="font-black text-[#001F3D] tracking-tighter leading-none" style={{ fontSize: '14px' }}>QUOTATION</h2>
                <div className="space-y-2 text-[9px] font-bold">
                   <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Quotation No.  :</span><span className="font-code">{formData.number}</span></div>
                   <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Quotation Date :</span><span>{formData.date}</span></div>
                   {formData.dueDate && <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Valid Until    :</span><span className="text-primary">{formData.dueDate}</span></div>}
                </div>
             </div>
          </div>

          {/* CUSTOMER SECTION */}
          <div className="grid grid-cols-2 gap-6 mb-4">
             <div className="space-y-1">
                <h3 className="text-[8px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-0.5">BILL TO / CUSTOMER DETAILS</h3>
                <div className="space-y-1">
                   <p className="text-[10px] font-black uppercase text-[#001F3D]" style={{ lineHeight: '1.5' }}>{formData.customerName}</p>
                   {formData.gstNumber && <p className="text-[7px] font-black text-slate-400 uppercase" style={{ lineHeight: '1.5' }}>GSTIN: {formData.gstNumber}</p>}
                   <p className="text-[9px] font-bold text-slate-600 uppercase mt-1 max-w-[300px]" style={{ lineHeight: '1.5' }}>{formData.address}</p>
                   {formData.contactPerson && <p className="text-[8px] font-bold text-slate-500 mt-1 uppercase" style={{ lineHeight: '1.5' }}>Attn: {formData.contactPerson}</p>}
                </div>
             </div>
             <div className="space-y-1">
                <h3 className="text-[8px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-0.5">SHIP TO / SHIPPING ADDRESS</h3>
                <div className="space-y-1">
                   <p className="text-[9px] font-bold text-slate-600 uppercase" style={{ lineHeight: '1.5' }}>{formData.shipTo}</p>
                </div>
             </div>
          </div>

          {/* PRODUCT TABLE */}
          <div className="mb-6">
             <div className="flex items-center gap-2 mb-2">
                <div className="w-0.5 h-3 bg-primary" />
                <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">TECHNICAL YIELD MATRIX</h4>
             </div>
             <div className="border border-slate-200 overflow-hidden">
                <table className="w-full border-collapse">
                   <thead className="bg-[#1E293B] text-white">
                      <tr className="text-[7px] font-black uppercase tracking-wider">
                         <th className="p-2 border-r border-white/10 w-8 text-center">SR.</th>
                         <th className="p-2 border-r border-white/10 text-left">IDENTITY PROTOCOL</th>
                         <th className="p-2 border-r border-white/10 w-16 text-center">HSN/SAC</th>
                         <th className="p-2 border-r border-white/10 w-10 text-center">QTY</th>
                         <th className="p-2 border-r border-white/10 w-10 text-center">UOM</th>
                         <th className="p-2 border-r border-white/10 w-24 text-right">RATE</th>
                         <th className="p-2 border-r border-white/10 w-10 text-center">GST %</th>
                         <th className="p-2 text-right w-24">TOTAL</th>
                      </tr>
                   </thead>
                   <tbody>
                      {formData.items?.map((item, i) => (
                         <tr key={i} className="border-b border-slate-200 last:border-0 text-[8px] break-inside-avoid">
                            <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-bold">{i + 1}</td>
                            <td className="p-4 border-r border-slate-200">
                               <div className="space-y-3">
                                  <p className="font-black uppercase text-[#001F3D]">{item.description}</p>
                                  {item.imageUrl && (
                                     <div className="w-24 h-24 border border-slate-100 p-1 bg-white">
                                        <img src={item.imageUrl} className="object-contain w-full h-full" />
                                     </div>
                                  )}
                               </div>
                            </td>
                            <td className="p-2 border-r border-slate-200 text-center font-code text-[7px]">{item.hsn}</td>
                            <td className="p-2 border-r border-slate-200 text-center font-black">{item.qty}</td>
                            <td className="p-2 border-r border-slate-200 text-center font-bold uppercase">{item.unit}</td>
                            <td className="p-2 border-r border-slate-200 text-right font-black">₹ {item.price?.toLocaleString()}</td>
                            <td className="p-2 border-r border-slate-200 text-center font-black">{item.gstRate}%</td>
                            <td className="p-2 text-right font-black">₹ {item.total?.toLocaleString()}</td>
                         </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>

          {/* BOTTOM SECTION */}
          <div className="grid grid-cols-[58%_42%] gap-6 mt-4">
             <div className="space-y-4">
                <div className="border border-slate-200 p-6 bg-white space-y-4">
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-0.5 h-3 bg-primary" />
                      <h4 className="text-[8px] font-black uppercase text-[#001F3D] tracking-widest">COMMERCIAL TERMS</h4>
                   </div>
                   <div className="text-[8px] font-bold text-slate-700 leading-normal uppercase whitespace-pre-wrap">
                      {formData.terms}
                   </div>
                </div>
                <div className="border border-slate-200 p-6 bg-white space-y-4">
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-0.5 h-3 bg-primary" />
                      <h4 className="text-[8px] font-black uppercase text-[#001F3D] tracking-widest">SETTLEMENT & BANK DETAILS</h4>
                   </div>
                   <div className="grid grid-cols-2 gap-y-3 gap-x-6 text-[8px] font-bold text-slate-700 uppercase">
                      <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">Bank Name</span>{uiSettings.erpBankName || '---'}</div>
                      <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">A/C Identifier</span>{uiSettings.erpBankAccountNumber || '---'}</div>
                      <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">IFSC Protocol</span>{uiSettings.erpBankIFSC || '---'}</div>
                      <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">UPI Matrix</span>{uiSettings.erpBankUPI || '---'}</div>
                   </div>
                </div>
             </div>
             <div className="flex flex-col">
                <div className="bg-[#1E293B] text-white p-6 space-y-3 shadow-xl">
                   <div className="flex justify-between text-[8px] font-bold uppercase opacity-60"><span>Taxable Value</span><span>₹ {totalTaxableValueLineItems.toLocaleString()}</span></div>
                   <div className="flex justify-between text-[8px] font-bold uppercase opacity-60"><span>Add. Charges</span><span>₹ {Number(formData.additionalCharges || 0).toLocaleString()}</span></div>
                   <div className="flex justify-between text-[8px] font-black text-primary uppercase border-t border-white/10 pt-1.5"><span>Net Taxable</span><span>₹ {totalTaxableValueFinal.toLocaleString()}</span></div>
                   <div className="flex justify-between text-[8px] font-bold uppercase opacity-60"><span>GST Matrix</span><span>₹ {totalTaxLiability.toLocaleString()}</span></div>
                   <div className="bg-[#3B82F6] p-4 -mx-6 my-2 flex justify-between items-center text-white">
                      <span className="text-[9px] font-black uppercase tracking-widest">Grand Total</span>
                      <span className="text-xl font-display font-black">₹ {netMatrixValue.toLocaleString()}</span>
                   </div>
                   <div className="pt-2 space-y-1">
                      <p className="text-[6px] font-black text-white/30 uppercase tracking-[0.2em] leading-none">Transcription Protocol</p>
                      <p className="text-[7px] font-black uppercase text-white leading-tight">{numberToWords(netMatrixValue)}</p>
                   </div>
                </div>
                <div className="mt-auto pt-10 flex flex-col items-end text-right">
                   {uiSettings.signatorySignature && (
                      <div className="h-16 w-32 relative mb-2 flex items-center justify-end">
                         <img src={uiSettings.signatorySignature} className="object-contain h-full w-full" />
                      </div>
                   )}
                   <div className="w-48 border-t border-slate-900 pt-1">
                      <p className="text-[8px] font-black uppercase text-slate-900 tracking-wider leading-none">Authorized Signatory</p>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700 font-body">
      {isRecordFormOpen ? (
        <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen animate-in fade-in duration-300 pb-20 font-body print:hidden">
          <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print">
            <div className="flex items-center gap-4">
              <button onClick={() => { setIsRecordFormOpen(false); setEditingRecordId(null); }} className="text-white hover:bg-white/10 h-10 w-10 flex items-center justify-center transition-all">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Transaction Matrix</span>
                <h2 className="text-lg font-display font-bold uppercase leading-none">{activeTab.replace('_', ' ')} Workspace</h2>
              </div>
            </div>
            <div className="flex gap-2">
              <Button className="bg-slate-700 hover:bg-slate-800 text-white h-10 px-6 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleSaveDraft}><Save className="h-4 w-4" /> Save Draft</Button>
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white h-10 px-6 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleConvertPDF}><FileDown className="h-4 w-4" /> Convert PDF</Button>
              <Button className="bg-slate-800 hover:bg-black text-white h-10 px-6 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Matrix</Button>
              {!viewOnly && <Button className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleSave}><CheckCircle2 className="h-4 w-4" /> Save</Button>}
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
                        <div className="flex items-center gap-2"><span className="text-[9px] font-black text-slate-400 uppercase tracking-widest min-w-[50px]">EMAIL:</span><span className="text-[11px] font-black text-primary lowercase">{uiSettings.erpEmail}</span></div>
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
                     <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">EXECUTION DATE:</span>
                        <div className="w-64 flex justify-end"><DatePicker disabled={viewOnly} value={formData.date} onChange={(val)=>setFormData(prev => ({...prev, date: val}))} className="h-10 border-none bg-white font-black text-right shadow-sm rounded-none uppercase text-[11px]" /></div>
                     </div>
                     <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">VALID UNTIL:</span>
                        <div className="w-64 flex justify-end"><DatePicker disabled={viewOnly} value={formData.dueDate} onChange={(val)=>setFormData(prev => ({...prev, dueDate: val}))} placeholder="SELECT VALIDITY" className="h-10 border-none bg-blue-50/50 font-black text-primary text-right shadow-sm rounded-none uppercase text-[11px]" /></div>
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">BILL TO ACCOUNT:</h3></div>
                  <div className="space-y-6 pl-4">
                     <Select disabled={viewOnly} value={formData.customerId} onValueChange={(id) => { 
                        const c = customers.find(x => x.id === id); 
                        setFormData(prev => ({ ...prev, customerId: id, customerName: c?.name || '', contactPerson: c?.contactPerson || '', phoneNo: c?.contactNumber || '', gstNumber: c?.gstNumber || '', address: c?.address || '', shipTo: c?.shippingAddress || c?.address || '' })); 
                     }}>
                        <SelectTrigger className="h-12 bg-white border-slate-200 rounded-none text-xs font-black uppercase shadow-sm w-full"><SelectValue placeholder="Identify Account Matrix..." /></SelectTrigger>
                        <SelectContent className="rounded-none">{customers.map(c => <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase rounded-none">{c.name}</SelectItem>)}</SelectContent>
                     </Select>
                     <div className="space-y-1">
                        <p className="font-black text-2xl text-[#001F3D] uppercase tracking-tight leading-none">{formData.customerName || 'IDENTIFY CUSTOMER ACCOUNT'}</p>
                        <div className="flex gap-2 mt-3">
                           <span className="text-slate-400 font-black uppercase text-[9px] tracking-widest">GSTIN NODE:</span>
                           <span className="text-[#001F3D] font-black text-xs font-code">{formData.gstNumber || '---'}</span>
                        </div>
                        <p className="text-[12px] text-slate-600 font-bold uppercase leading-relaxed pt-4 border-t border-slate-50 max-w-lg">{formData.address || 'ACCOUNT BILLING ADDRESS REQUIRED.'}</p>
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">DISPATCH DESTINATION:</h3></div>
                  <div className="bg-slate-50/30 border border-slate-100 p-2 ml-4 h-full">
                     <Textarea readOnly={viewOnly} placeholder="IDENTIFIED SHIPPING NODE..." className="bg-transparent border-none rounded-none text-[11px] font-bold h-full min-h-[140px] resize-none shadow-none leading-relaxed uppercase focus-visible:ring-0" value={formData.shipTo || ''} onChange={(e)=>setFormData(prev => ({...prev, shipTo: e.target.value}))} />
                  </div>
               </div>
            </div>

            <div className="space-y-6">
               <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Technical Yield Matrix</h3></div>
               <Card className="bg-white border-slate-200 shadow-sm rounded-none overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[8px] font-black uppercase text-slate-400">
                        <th className="py-4 px-4 w-12 text-center border-r border-white/5">SR.</th>
                        <th className="py-4 px-6 border-r border-white/5 min-w-[300px] text-white">IDENTITY PROTOCOL</th>
                        <th className="py-4 px-4 w-32 border-r border-white/5 text-center">HSN/SAC</th>
                        <th className="py-4 px-4 w-20 text-center border-r border-white/5">QTY.</th>
                        <th className="py-4 px-4 w-20 text-center border-r border-white/5">UOM</th>
                        <th className="py-4 px-4 w-32 text-center border-r border-white/5">RATE</th>
                        <th className="py-4 px-4 w-28 text-center border-r border-white/5">GST %</th>
                        <th className="py-4 px-8 w-40 text-right text-white">TOTAL</th>
                        <th className="py-4 px-4 w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(formData.items || []).map((item, idx) => (
                        <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                          <td className="text-center py-6 border-r border-slate-100 text-[10px] font-black text-slate-300">{idx + 1}</td>
                          <td className="p-6 border-r border-slate-100">
                             <div className="space-y-4">
                                 <Select disabled={viewOnly} value={item.productId} onValueChange={(pId) => {
                                   const p = (products || []).find(x => x.id === pId);
                                   if (p) {
                                     setFormData(prev => {
                                       const items = [...(prev.items || [])];
                                       const updatedItem = { ...items[idx], productId: pId, description: p.name, hsn: p.hsn, price: p.saleRate, gstRate: p.gstRate, unit: p.uom || 'Nos' };
                                       const lineTaxable = (Number(updatedItem.qty || 0) * Number(updatedItem.price || 0) - Number(updatedItem.discount || 0));
                                       updatedItem.total = lineTaxable + (lineTaxable * (Number(updatedItem.gstRate || 0) / 100));
                                       items[idx] = updatedItem;
                                       return { ...prev, items };
                                     });
                                   }
                                 }}><SelectTrigger className="border-none bg-slate-50 h-11 text-[11px] font-black uppercase rounded-none shadow-inner"><SelectValue placeholder="Identify Product Node..." /></SelectTrigger><SelectContent className="rounded-none">{products.map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase rounded-none">{p.name}</SelectItem>)}</SelectContent></Select>
                                 <div className="flex gap-6 items-start">
                                  {item.imageUrl ? (
                                    <div className="relative group shrink-0">
                                      <div className="h-32 w-32 border-2 border-slate-100 overflow-hidden bg-white shadow-inner"><img src={item.imageUrl} alt="" className="h-full w-full object-cover" /></div>
                                      {!viewOnly && <button onClick={() => handleUpdateItemField(idx, 'imageUrl', undefined)} className="absolute -top-2 -right-2 bg-red-600 text-white p-1 rounded-none shadow-xl opacity-0 group-hover:opacity-100 transition-all"><X className="h-3.5 w-3.5" /></button>}
                                    </div>
                                  ) : !viewOnly && (
                                    <div className="w-full"><input type="file" id={`item-img-${item.id}`} className="hidden" accept="image/*" onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        if (file.size > IMAGE_SIZE_LIMIT) {
                                          toast({ variant: "destructive", title: "Image Too Large", description: "Please use a photo under 200KB." });
                                          return;
                                        }
                                        const reader = new FileReader();
                                        reader.onloadend = () => handleUpdateItemField(idx, 'imageUrl', reader.result as string);
                                        reader.readAsDataURL(file);
                                      }
                                    }} /><label htmlFor={`item-img-${item.id}`} className="h-10 px-6 border-2 border-dashed border-slate-200 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:border-primary hover:text-primary transition-all cursor-pointer flex items-center gap-2"><Upload className="h-4 w-4" /> Link Visual Node</label></div>
                                  )}
                               </div>
                            </div>
                          </td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly className="border-none bg-transparent h-10 text-center text-[11px] font-code font-bold text-slate-500" value={item.hsn} /></td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-sm font-black text-[#001F3D]" value={item.qty} onChange={(e) => handleUpdateItemField(idx, 'qty', e.target.value)} /></td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly={viewOnly} className="border-none bg-transparent h-10 text-center text-[10px] font-bold uppercase text-slate-500" value={item.unit} onChange={(e) => handleUpdateItemField(idx, 'unit', e.target.value)} /></td>
                          <td className="border-r border-slate-100 text-center"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-sm font-black text-[#001F3D]" value={item.price} onChange={(e) => handleUpdateItemField(idx, 'price', e.target.value)} /></td>
                          <td className="border-r border-slate-100 text-center"><Select disabled={viewOnly} value={item.gstRate.toString()} onValueChange={(val)=> handleUpdateItemField(idx, 'gstRate', Number(val))}><SelectTrigger className="border-none bg-transparent h-10 text-[11px] font-black text-center"><SelectValue /></SelectTrigger><SelectContent className="rounded-none">{["0", "5", "12", "18", "28"].map(r => <SelectItem key={r} value={r} className="text-[10px] font-bold uppercase rounded-none">{r}%</SelectItem>)}</SelectContent></Select></td>
                          <td className="text-right px-8 text-sm font-black text-[#001F3D]">₹ {item.total?.toLocaleString()}</td>
                          <td className="text-center"><Button variant="ghost" size="icon" disabled={viewOnly || (formData.items?.length === 1)} className="h-10 w-10 text-slate-200 hover:text-red-600" onClick={() => handleRemoveItemNode(item.id)}><Trash2 className="h-4 w-4" /></Button></td>
                        </tr>
                      ))}
                      {!viewOnly && (
                        <tr className="bg-slate-50 border-t-2 border-[#001F3D]"><td colSpan={9} className="p-6 text-center"><Button variant="outline" onClick={handleAddItemNode} className="gap-3 h-12 px-12 text-[10px] font-black uppercase tracking-widest text-primary border-primary/20 hover:bg-primary/5 rounded-none shadow-sm"><Plus className="h-4 w-4" /> Append Sequence Node</Button></td></tr>
                      )}
                    </tbody>
                  </table>
               </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
               <div className="lg:col-span-7 space-y-6">
                  <Card className="p-8 border-slate-200 shadow-sm rounded-none flex flex-col space-y-6 bg-white">
                     <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Commercial Terms</h3></div>
                     <div className="space-y-4">
                        {!viewOnly && <Select onValueChange={(val) => applyTemplate('terms', val)}><SelectTrigger className="h-10 bg-slate-50 border-none rounded-none text-[10px] font-black uppercase shadow-inner"><SelectValue placeholder="Identify Template..." /></SelectTrigger><SelectContent className="rounded-none">{allTemplates?.filter(t => t.type === 'terms' && t.id && t.name).map(t => <SelectItem key={t.id} value={t.id!} className="text-[10px] font-bold uppercase rounded-none">{t.name}</SelectItem>)}</SelectContent></Select>}
                        <Textarea 
                          ref={termsRef}
                          readOnly={viewOnly} 
                          placeholder="Enter T&C node..." 
                          className="bg-slate-50 border-none rounded-none text-[11px] font-bold leading-relaxed shadow-inner resize-none overflow-hidden w-full uppercase" 
                          value={formData.terms || ''} 
                          onChange={(e) => setFormData(prev => ({ ...prev, terms: e.target.value }))} 
                        />
                     </div>
                  </Card>

                  <Card className="p-8 border-slate-200 shadow-sm rounded-none space-y-6 bg-white">
                     <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Settlement & Bank Details</h3></div>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 text-[11px] font-medium text-slate-500 pl-4">
                        <div className="flex flex-col gap-1"><span className="text-[9px] font-black uppercase text-slate-400 tracking-widest min-w-[80px]">Bank Name</span><span className="text-[#001F3D] font-black uppercase">{uiSettings.erpBankName || '---'}</span></div>
                        <div className="flex flex-col gap-1"><span className="text-[9px] font-black uppercase text-slate-400 tracking-widest min-w-[80px]">A/C Identifier</span><span className="text-[#001F3D] font-black uppercase">{uiSettings.erpBankAccountNumber || '---'}</span></div>
                        <div className="flex flex-col gap-1"><span className="text-[9px] font-black uppercase text-slate-400 tracking-widest min-w-[80px]">IFSC Protocol</span><span className="text-[#001F3D] font-black font-code uppercase">{uiSettings.erpBankIFSC || '---'}</span></div>
                        <div className="flex flex-col gap-1"><span className="text-[9px] font-black uppercase text-slate-400 tracking-widest min-w-[80px]">UPI Matrix</span><span className="text-[#001F3D] font-black font-code uppercase">{uiSettings.erpBankUPI || '---'}</span></div>
                     </div>
                    </Card>
                 </div>

                 <div className="lg:col-span-5 space-y-6 flex flex-col items-stretch">
                    <Card className="p-8 border-slate-200 shadow-xl rounded-none bg-slate-900 text-white flex flex-col justify-between">
                       <div className="space-y-4">
                          <div className="flex justify-between items-center text-[11px] font-bold text-white/40 uppercase"><span>Taxable Value</span><span>₹ {totalTaxableValueLineItems.toLocaleString()}</span></div>
                          <div className="flex justify-between items-center text-[11px] font-bold text-white/40 uppercase"><span>Add. Charges</span><div className="w-32"><Input type="number" readOnly={viewOnly} className="h-8 bg-white/5 border-none rounded-none text-right font-black text-[10px] text-white" value={formData.additionalCharges || 0} onChange={(e) => setFormData(prev => ({...prev, additionalCharges: Number(e.target.value)}))} /></div></div>
                          <div className="flex justify-between items-center text-[11px] font-black text-primary uppercase border-t border-white/5 pt-2"><span>Net Taxable</span><span>₹ {totalTaxableValueFinal.toLocaleString()}</span></div>
                          <div className="flex justify-between items-center text-[11px] font-bold text-white/40 uppercase"><span>GST Matrix</span><span>₹ {totalTaxLiability.toLocaleString()}</span></div>
                          <div className="flex flex-col gap-3 pt-4 border-t border-white/5">
                             <div className="flex items-center justify-between text-[11px] font-bold text-white/40 uppercase"><span>Discount Node</span><Switch disabled={viewOnly} checked={formData.isDiscountingActive} onCheckedChange={(v) => setFormData(prev => ({...prev, isDiscountingActive: v}))} className="scale-75 data-[state=checked]:bg-rose-500" /></div>
                             <div className="flex items-center justify-between text-[11px] font-bold text-white/40 uppercase"><span>Round Off</span><Switch disabled={viewOnly} checked={formData.isRoundOffActive} onCheckedChange={(v) => setFormData(prev => ({...prev, isRoundOffActive: v}))} className="scale-75 data-[state=checked]:bg-primary" /></div>
                          </div>
                       </div>
                       <div className="space-y-6 pt-10 mt-auto">
                          <div className="bg-primary p-6 -mx-8 flex justify-between items-center text-[#001F3D]"><span className="text-sm font-black uppercase tracking-widest">Grand Total</span><span className="text-3xl font-display font-black text-[#001F3D]">₹ {netMatrixValue.toLocaleString()}</span></div>
                          <div className="space-y-2"><p className="text-[8px] font-black text-white/20 tracking-[0.4em]">Transcription Protocol</p><p className="text-[10px] font-black uppercase text-white leading-relaxed">{numberToWords(netMatrixValue)}</p></div>
                       </div>
                    </Card>

                    <div className="flex flex-col items-end text-right min-w-[240px] space-y-2 pt-6 px-8">
                       {uiSettings.signatorySignature && <div className="h-16 w-32 mb-1 relative flex items-center justify-center"><img src={uiSettings.signatorySignature} alt="" className="max-h-full max-w-full object-contain" /></div>}
                       <div className="h-[1px] bg-[#001F3D] w-full mb-1" />
                       <div className="space-y-0.5"><p className="text-[10px] font-black uppercase text-[#001F3D] tracking-widest">{uiSettings.signatoryName || 'Authorized Signatory'}</p><p className="text-[8px] font-bold text-slate-500 uppercase">{uiSettings.signatoryDesignation}</p></div>
                    </div>
                 </div>
              </div>
            </div>
            <QuotationPrintDocument formData={formData} uiSettings={uiSettings} />
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex justify-between items-end gap-4 px-2">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                  <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {activeTab}s</p><p className="text-2xl font-display font-black text-[#001F3D] dark:text-white">{filteredRecords.length}</p></Card>
                  <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Matrix Valuation</p><p className="text-2xl font-display font-black text-emerald-600">₹ {filteredRecords.reduce((acc, r) => acc + (Number(r.amount) || 0), 0).toLocaleString()}</p></Card>
                  <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Protocols</p><p className="text-2xl font-display font-black text-orange-500">{filteredRecords.filter(r => r.status === 'Draft' || r.status === 'Pending').length}</p></Card>
                  <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Average Yield</p><p className="text-2xl font-display font-black text-blue-500">₹ {filteredRecords.length > 0 ? (filteredRecords.reduce((acc, r) => acc + (Number(r.amount) || 0), 0) / filteredRecords.length).toFixed(0) : 0}</p></Card>
                </div>
                <Button className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-none font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 px-8 transition-all" onClick={() => handleOpenForm(activeTab)}>
                  <Plus className="h-4 w-4" /> NEW {activeTab.toUpperCase()}
                </Button>
            </div>

            <Card className="p-4 bg-white dark:bg-card border-slate-200 dark:border-border rounded-none flex gap-4 no-print">
                <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="SEARCH LEDGER NODE..." className="h-12 pl-12 bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[10px] font-black uppercase shadow-inner" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
                <Button variant="outline" className="h-12 px-8 rounded-none font-bold uppercase text-[9px] tracking-widest border-slate-100 bg-white hover:bg-slate-50 gap-2"><Filter className="h-4 w-4" /> Filter Matrix</Button>
            </Card>

            <Card className="overflow-hidden border-none bg-white dark:bg-card shadow-sm rounded-none">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-slate-900">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-8 py-5 font-black text-[9px] uppercase">Node Identifier</TableHead>
                    <TableHead className="font-black text-[9px] uppercase">Identity Account</TableHead>
                    <TableHead className="text-right font-black text-[9px] uppercase">Net Value</TableHead>
                    <TableHead className="text-center font-black text-[9px] uppercase">State</TableHead>
                    <TableHead className="text-right px-8 font-black text-[9px] uppercase w-24"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{filteredRecords.map(r => (
                  <TableRow key={r.id} className="h-24 border-b border-slate-50 dark:border-border hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all group">
                    <TableCell className="px-8">
                      <div className="flex flex-col cursor-pointer" onClick={() => handleOpenForm(r.type, r, true)}>
                        <span className="text-sm font-black text-primary font-code">{r.number}</span>
                        <span className="text-[9px] text-slate-400 font-bold uppercase">{r.date}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-[15px] font-black text-[#001F3D] dark:text-white uppercase tracking-tight group-hover:text-primary transition-colors cursor-pointer" onClick={() => handleOpenForm(r.type, r, true)}>
                        {r.customerName}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-display font-black text-lg px-6">₹ {r.amount?.toLocaleString()}</TableCell>
                    <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase px-5 py-1.5 rounded-none border-slate-100">{r.status}</Badge></TableCell>
                    <TableCell className="text-right px-8">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9 rounded-none hover:bg-slate-100"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                          <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r, true)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer rounded-none"><Eye className="h-3.5 w-3.5" /> View Node</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /> Edit Node</DropdownMenuItem>
                          
                          {r.type === 'quotation' && (
                            <>
                              <DropdownMenuItem onSelect={() => handleConvert(r, 'invoice')} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer">
                                <Receipt className="h-3.5 w-3.5" /> Convert to Invoice
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleConvert(r, 'delivery_challan')} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer">
                                <Truck className="h-3.5 w-3.5" /> Convert to Delivery Challan
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleConvert(r, 'proforma')} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer">
                                <FileCheck className="h-3.5 w-3.5" /> Convert to Proforma Invoice
                              </DropdownMenuItem>
                            </>
                          )}

                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => { setRecordToDelete(r); setIsDeleteDialogOpen(true); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Purge Node</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
              {filteredRecords.length === 0 && (
                <div className="py-20 text-center opacity-10 flex flex-col items-center justify-center scale-125">
                   <Archive className="h-16 w-16 mb-4" />
                   <p className="text-lg font-display font-black uppercase tracking-widest">Matrix Ledger Null</p>
                </div>
              )}
            </Card>
          </div>
      )}

      {/* TEMPLATE MANAGER DIALOG */}
      <Dialog open={isTemplateManagerOpen} onOpenChange={setIsTemplateManagerOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-none p-10">
          <DialogHeader className="mb-8">
            <div className="p-3 bg-primary/10 rounded-none w-fit mb-4"><FileText className="h-6 w-6 text-primary" /></div>
            <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Protocol Lifecycle Node</DialogTitle>
            <DialogDescription className="text-xs text-slate-400 font-bold uppercase tracking-widest">Identify and define a reusable documentation template.</DialogDescription>
          </DialogHeader>
          <div className="space-y-8">
             <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Template Label</Label>
                <Input placeholder="e.g. Export Notes Matrix" className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs" value={templateForm.name} onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))} />
             </div>
             <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Curriculum Content</Label>
                <Textarea placeholder="Enter template data nodes..." className="min-h-[200px] bg-slate-50 border-none rounded-none text-xs font-bold leading-relaxed resize-none shadow-inner" value={templateForm.content} onChange={(e) => setTemplateForm(prev => ({ ...prev, content: e.target.value }))} />
             </div>
             <div className="flex gap-4 pt-6">
                <Button variant="ghost" className="flex-1 h-14 rounded-none font-bold uppercase text-[10px] text-slate-400" onClick={() => setIsTemplateManagerOpen(false)}>Abort</Button>
                <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-none font-bold uppercase text-[10px] tracking-widest shadow-xl" onClick={handleSaveTemplate}>Commit to Registry</Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => !open && setIsDeleteDialogOpen(false)}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 overflow-hidden rounded-none">
           <DialogHeader className="p-8 bg-red-600 text-white flex flex-row items-center gap-4 shrink-0 rounded-none">
              <Trash2 className="h-8 w-8" />
              <div>
                 <DialogTitle className="text-2xl font-display font-black uppercase">Secure Purge Protocol</DialogTitle>
                 <DialogDescription className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1">Data Safety Gate</DialogDescription>
              </div>
           </DialogHeader>
           <div className="p-10 space-y-10 text-center">
              <p className="text-sm font-bold text-slate-700 leading-relaxed">Confirm intent to permanently destroy this record node from the master ledger?</p>
              <div className="flex gap-4">
                 <Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Abort</Button>
                 <Button className="flex-1 bg-red-600 text-white rounded-none h-12 uppercase font-bold text-[10px]" onClick={handleFinalDelete}>Delete Permanently</Button>
              </div>
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


const QuotationPrintDocument = ({ formData, uiSettings }: { formData: Partial<BillingRecord>, uiSettings: UISettings }) => {
  return (
    <div id="quotation-print-node" className="hidden print:block w-full bg-white text-black p-0 m-0 font-sans" style={{ width: '210mm', minHeight: '297mm' }}>
      <div style={{ padding: '10mm', width: '210mm', minHeight: '297mm' }} className="flex flex-col bg-white">
        {/* HEADER SECTION */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
           <div className="w-[60%] flex gap-4">
              {uiSettings.brandLogo && <div className="w-16 h-16 shrink-0 flex items-center justify-center"><img src={uiSettings.brandLogo} className="object-contain w-full h-full" /></div>}
              <div className="space-y-0.5">
                 <h1 className="text-base font-black uppercase tracking-tight leading-none">{uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                 <p className="font-bold text-slate-400 uppercase tracking-widest" style={{ fontSize: '10px', lineHeight: '2.0' }}>{uiSettings.erpTagline}</p>
                 <p className="font-medium text-slate-600 uppercase max-w-[280px]" style={{ fontSize: '11px', lineHeight: '2.0' }}>{uiSettings.erpAddress}</p>
                 <div className="flex gap-4 font-bold uppercase" style={{ fontSize: '11px', lineHeight: '2.0' }}>
                    <span>GSTIN: {uiSettings.erpGstNumber}</span>
                 </div>
                 <div className="font-bold text-slate-500 uppercase" style={{ fontSize: '11px', lineHeight: '2.0' }}>
                    {uiSettings.erpContactNumber} • {uiSettings.erpEmail}
                 </div>
                 {uiSettings.erpWebsite && <div className="font-bold text-primary uppercase" style={{ fontSize: '11px', lineHeight: '2.0' }}>{uiSettings.erpWebsite}</div>}
              </div>
           </div>
           <div className="w-[40%] text-right space-y-2">
              <h2 className="font-black text-[#001F3D] tracking-tighter leading-none" style={{ fontSize: '14px' }}>QUOTATION</h2>
              <div className="space-y-2 text-[9px] font-bold">
                 <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Quotation No.  :</span><span className="font-code">{formData.number}</span></div>
                 <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Quotation Date :</span><span>{formData.date}</span></div>
                 {formData.dueDate && <div className="flex justify-end gap-2"><span className="text-slate-400 uppercase">Valid Until    :</span><span className="text-primary">{formData.dueDate}</span></div>}
              </div>
           </div>
        </div>

        {/* CUSTOMER SECTION */}
        <div className="grid grid-cols-2 gap-6 mb-4">
           <div className="space-y-1">
              <h3 className="text-[8px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-0.5">BILL TO / CUSTOMER DETAILS</h3>
              <div className="space-y-1" style={{ lineHeight: '1.5' }}>
                 <p className="text-[10px] font-black uppercase text-[#001F3D]">{formData.customerName}</p>
                 {formData.gstNumber && <p className="text-[7px] font-black text-slate-400 uppercase">GSTIN: {formData.gstNumber}</p>}
                 <p className="text-[9px] font-bold text-slate-600 uppercase mt-1 max-w-[300px]">{formData.address}</p>
                 {formData.contactPerson && <p className="text-[8px] font-bold text-slate-500 mt-1 uppercase">Attn: {formData.contactPerson}</p>}
              </div>
           </div>
           <div className="space-y-1">
              <h3 className="text-[8px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-0.5">SHIP TO / SHIPPING ADDRESS</h3>
              <div className="space-y-1" style={{ lineHeight: '1.5' }}>
                 <p className="text-[9px] font-bold text-slate-600 uppercase">{formData.shipTo}</p>
              </div>
           </div>
        </div>

        {/* PRODUCT TABLE */}
        <div className="mb-6">
           <div className="flex items-center gap-2 mb-2">
              <div className="w-0.5 h-3 bg-primary" />
              <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">TECHNICAL YIELD MATRIX</h4>
           </div>
           <div className="border border-slate-200 overflow-hidden">
              <table className="w-full border-collapse">
                 <thead className="bg-[#1E293B] text-white">
                    <tr className="text-[7px] font-black uppercase tracking-wider">
                       <th className="p-2 border-r border-white/10 w-8 text-center">SR.</th>
                       <th className="p-2 border-r border-white/10 text-left">IDENTITY PROTOCOL</th>
                       <th className="p-2 border-r border-white/10 w-16 text-center">HSN/SAC</th>
                       <th className="p-2 border-r border-white/10 w-10 text-center">QTY</th>
                       <th className="p-2 border-r border-white/10 w-10 text-center">UOM</th>
                       <th className="p-2 border-r border-white/10 w-24 text-right">RATE</th>
                       <th className="p-2 border-r border-white/10 w-10 text-center">GST %</th>
                       <th className="p-2 text-right w-24">TOTAL</th>
                    </tr>
                 </thead>
                 <tbody>
                    {formData.items?.map((item, i) => (
                       <tr key={i} className="border-b border-slate-200 last:border-0 text-[8px] break-inside-avoid">
                          <td className="p-2 border-r border-slate-200 text-center text-slate-400 font-bold">{i + 1}</td>
                          <td className="p-4 border-r border-slate-200">
                             <div className="space-y-3">
                                <p className="font-black uppercase text-[#001F3D]">{item.description}</p>
                                {item.imageUrl && (
                                   <div className="w-24 h-24 border border-slate-100 p-1 bg-white">
                                      <img src={item.imageUrl} className="object-contain w-full h-full" />
                                   </div>
                                )}
                             </div>
                          </td>
                          <td className="p-2 border-r border-slate-200 text-center font-code text-[7px]">{item.hsn}</td>
                          <td className="p-2 border-r border-slate-200 text-center font-black">{item.qty}</td>
                          <td className="p-2 border-r border-slate-200 text-center font-bold uppercase">{item.unit}</td>
                          <td className="p-2 border-r border-slate-200 text-right font-black">₹ {item.price?.toLocaleString()}</td>
                          <td className="p-2 border-r border-slate-200 text-center font-black">{item.gstRate}%</td>
                          <td className="p-2 text-right font-black">₹ {item.total?.toLocaleString()}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>

        {/* BOTTOM SECTION */}
        <div className="grid grid-cols-[58%_42%] gap-6 mt-4">
           <div className="space-y-4">
              <div className="border border-slate-200 p-6 bg-white space-y-4">
                 <div className="flex items-center gap-2 mb-2">
                    <div className="w-0.5 h-3 bg-primary" />
                    <h4 className="text-[8px] font-black uppercase text-[#001F3D] tracking-widest">COMMERCIAL TERMS</h4>
                 </div>
                 <div className="text-[8px] font-bold text-slate-700 leading-normal uppercase whitespace-pre-wrap">
                    {formData.terms}
                 </div>
              </div>
              <div className="border border-slate-200 p-6 bg-white space-y-4">
                 <div className="flex items-center gap-2 mb-2">
                    <div className="w-0.5 h-3 bg-primary" />
                    <h4 className="text-[8px] font-black uppercase text-[#001F3D] tracking-widest">SETTLEMENT & BANK DETAILS</h4>
                 </div>
                 <div className="grid grid-cols-2 gap-y-3 gap-x-6 text-[8px] font-bold text-slate-700 uppercase">
                    <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">Bank Name</span>{uiSettings.erpBankName || '---'}</div>
                    <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">A/C Identifier</span>{uiSettings.erpBankAccountNumber || '---'}</div>
                    <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">IFSC Protocol</span>{uiSettings.erpBankIFSC || '---'}</div>
                    <div><span className="text-[6px] text-slate-400 block uppercase tracking-tighter mb-0.5">UPI Matrix</span>{uiSettings.erpBankUPI || '---'}</div>
                 </div>
              </div>
           </div>
           <div className="flex flex-col">
              <div className="bg-[#1E293B] text-white p-6 space-y-3 shadow-xl">
                 <div className="flex justify-between text-[8px] font-bold uppercase opacity-60"><span>Taxable Value</span><span>₹ {totalTaxableValueLineItems.toLocaleString()}</span></div>
                 <div className="flex justify-between text-[8px] font-bold uppercase opacity-60"><span>Add. Charges</span><span>₹ {Number(formData.additionalCharges || 0).toLocaleString()}</span></div>
                 <div className="flex justify-between text-[8px] font-black text-primary uppercase border-t border-white/10 pt-1.5"><span>Net Taxable</span><span>₹ {totalTaxableValueFinal.toLocaleString()}</span></div>
                 <div className="flex justify-between text-[8px] font-bold uppercase opacity-60"><span>GST Matrix</span><span>₹ {totalTaxLiability.toLocaleString()}</span></div>
                 <div className="bg-[#3B82F6] p-4 -mx-6 my-2 flex justify-between items-center text-white">
                    <span className="text-[9px] font-black uppercase tracking-widest">Grand Total</span>
                    <span className="text-xl font-display font-black">₹ {netMatrixValue.toLocaleString()}</span>
                 </div>
                 <div className="pt-2 space-y-1">
                    <p className="text-[6px] font-black text-white/30 uppercase tracking-[0.2em] leading-none">Transcription Protocol</p>
                    <p className="text-[7px] font-black uppercase text-white leading-tight">{numberToWords(netMatrixValue)}</p>
                 </div>
              </div>
              <div className="mt-auto pt-10 flex flex-col items-end text-right">
                 {uiSettings.signatorySignature && (
                    <div className="h-16 w-32 relative mb-2 flex items-center justify-end">
                       <img src={uiSettings.signatorySignature} className="object-contain h-full w-full" />
                    </div>
                 )}
                 <div className="w-48 border-t border-slate-900 pt-1">
                    <p className="text-[8px] font-black uppercase text-slate-900 tracking-wider leading-none">Authorized Signatory</p>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};
