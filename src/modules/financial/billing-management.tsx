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
  LayoutGrid,
  X,
  Trash2,
  Calendar,
  Save,
  Search,
  Filter,
  FileBarChart,
  Edit3,
  Edit2,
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
  MoreHorizontal,
  MoreVertical,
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
  MoreHorizontal as Dots,
  Maximize2,
  Send,
  User,
  History,
  Contact,
  CreditCard,
  FileSpreadsheet,
  Users,
  Eye,
  Fingerprint,
  EyeOff,
  AlertTriangle,
  Archive,
  Image as ImageIcon,
  Globe,
  Mail,
  Phone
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
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, BarChart, Bar, Cell } from 'recharts';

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

function numberToWords(num: number): string {
  if (num === 0) return "ZERO RUPEES ONLY";
  const single = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const double = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  
  function convert(n: number): string {
    const whole = Math.floor(n);
    
    function internalConvert(val: number): string {
      if (val < 20) return single[val];
      if (val < 100) return double[Math.floor(val / 10)] + (val % 10 !== 0 ? " " + single[val % 10] : "");
      if (val < 1000) return single[Math.floor(val / 100)] + " HUNDRED" + (val % 100 !== 0 ? " AND " + internalConvert(val % 100) : "");
      if (val < 100000) return internalConvert(Math.floor(val / 1000)) + " THOUSAND" + (val % 1000 !== 0 ? " " + internalConvert(val % 1000) : "");
      if (val < 10000000) return internalConvert(Math.floor(val / 100000)) + " LAKH" + (val % 100000 !== 0 ? " " + internalConvert(val % 100000) : "");
      return internalConvert(Math.floor(val / 10000000)) + " CRORE" + (val % 10000000 !== 0 ? " " + internalConvert(val % 10000000) : "");
    }
    
    return (internalConvert(whole) + " RUPEES ONLY").trim().toUpperCase();
  }
  return convert(num);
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
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [viewOnly, setViewOnly] = useState(false);

  const templatesQuery = useMemoFirebase(() => collection(db, 'billing_templates'), [db]);
  const { data: allTemplates } = useCollection<BillingTemplate>(templatesQuery);
  const [isTemplateManagerOpen, setIsTemplateManagerOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<BillingTemplate>>({ name: '', content: '', type: 'note' });

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1);
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<BillingRecord | null>(null);

  const [formData, setFormData] = useState<Partial<BillingRecord>>({
    id: '', type: 'invoice', customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
    number: '', status: 'Draft', items: [], subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0,
    roundOff: 0, notes: '', terms: '', quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
    placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
    revCharge: 'No', isRoundOffActive: false, isDiscountingActive: false, tcsRate: 0, tcsAmount: 0,
    notesList: [], termsList: [], dueDate: ''
  });

  const biMetrics = useMemo(() => {
    const targetDate = new Date();
    const mStart = startOfMonth(targetDate);
    const mEnd = endOfMonth(targetDate);
    const targetKey = format(targetDate, 'yyyy-MM');
    const monthlyBillingTarget = uiSettings?.monthlyBillingTargets?.[targetKey] || 0;
    
    const monthInvoices = (records || []).filter(r => r.type === 'invoice' && isWithinInterval(parseISO(r.date), { start: mStart, end: mEnd }));
    const actualBillingAchieved = monthInvoices.reduce((sum, r) => sum + (r.amount || 0), 0);
    const achievementPercent = monthlyBillingTarget > 0 ? (actualBillingAchieved / monthlyBillingTarget) * 100 : 0;
    
    const monthInward = (records || []).filter(r => r.type === 'inward_payment' && isWithinInterval(parseISO(r.date), { start: mStart, end: mEnd }));
    const totalCollected = monthInward.reduce((acc, r) => acc + (r.amount || 0), 0);
    const collectionAchievement = actualBillingAchieved > 0 ? (totalCollected / actualBillingAchieved) * 100 : 100;

    const healthScore = Math.min(100, Math.round((achievementPercent * 0.4) + (collectionAchievement * 0.4) + (90 * 0.2)));

    return { 
      monthlyBillingTarget, 
      actualBillingAchieved, 
      achievementPercent, 
      healthScore, 
      collected: totalCollected,
      collectionAchievement
    };
  }, [records, uiSettings?.monthlyBillingTargets]);

  const filteredRecords = useMemo(() => {
    return (records || []).filter(r => {
      const isTab = r.type === activeTab;
      if (!isTab) return false;
      const matchesSearch = (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [records, activeTab, searchTerm]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const calculateFYNode = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (!isValid(date)) return 'FY26-27';
    const month = date.getMonth(); 
    const year = date.getFullYear();
    const startYear = month < 3 ? year - 1 : year; 
    return `FY${startYear.toString().slice(-2)}-${(startYear + 1).toString().slice(-2)}`;
  };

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
      const today = new Date().toISOString().split('T')[0];
      const fy = calculateFYNode(today);
      
      let finalNumber = `${prefix}-${Date.now().toString().slice(-4)}`;
      if (type === 'quotation') {
        const fyQuotes = (records || []).filter(r => r.type === 'quotation' && calculateFYNode(r.date) === fy);
        const lastNum = fyQuotes.reduce((max, r) => {
          const parts = r.number.split('/');
          const seq = parseInt(parts[parts.length - 1]) || 0;
          return Math.max(max, seq);
        }, 0);
        finalNumber = `QUO/${fy}/${(lastNum + 1).toString().padStart(4, '0')}`;
      }

      setFormData({
        id: `REC-${Date.now()}`, type, customerName: '', customerId: '', date: today,
        number: finalNumber, status: 'Draft', 
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'amount', gstRate: 18, total: 0 }],
        subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0, roundOff: 0, notes: '', terms: '', quotationId: '',
        placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
        revCharge: 'No', isRoundOffActive: false, isDiscountingActive: false, tcsRate: 0, tcsAmount: 0,
        notesList: [], termsList: [], dueDate: ''
      });
    }
    setIsRecordFormOpen(true);
  };

  const totalTaxableValueLineItems = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (Number(i.qty) * Number(i.price) - Number(i.discount || 0)), 0);
  }, [formData.items]);

  const totalTaxLiability = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => {
      const lineTaxable = (Number(i.qty) * Number(i.price) - Number(i.discount || 0));
      return acc + (lineTaxable * (Number(i.gstRate || 0) / 100));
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

  const handleSave = () => {
    if (!formData.customerId || !formData.number) { 
      toast({ variant: "destructive", title: "Protocol Refused", description: "Identity and Document Number are mandatory." }); 
      return; 
    }
    
    const finalRecord = {
      ...formData,
      subTotal: totalTaxableValueLineItems,
      taxTotal: totalTaxLiability,
      amount: netMatrixValue,
      roundOff: roundOffValue
    } as BillingRecord;

    onSaveRecord(finalRecord);
    toast({ title: "Ledger Synchronized", description: `${formData.type} committed to master matrix.` });
    setIsRecordFormOpen(false);
  };

  const handleAddItemNode = () => {
    const newItems = [...(formData.items || [])];
    newItems.push({ id: Date.now().toString(), description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'amount', gstRate: 18, total: 0 });
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleRemoveItemNode = (id: string) => {
    const newItems = (formData.items || []).filter(item => item.id !== id);
    setFormData(prev => ({ ...prev, items: newItems }));
    toast({ title: "Node Purged", description: "Item removed from execution matrix." });
  };

  const handleUpdateItemField = (idx: number, field: keyof BillingLineItem, value: any) => {
    const newItems = [...(formData.items || [])];
    const item = { ...newItems[idx], [field]: value };
    const lineTaxable = (Number(item.qty) * Number(item.price) - Number(item.discount || 0));
    const lineTax = lineTaxable * (Number(item.gstRate || 0) / 100);
    item.total = lineTaxable + lineTax;
    newItems[idx] = item;
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const handleItemImageUpload = useCallback((idx: number, file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({ variant: "destructive", title: "File Size Protocol Error", description: "Image node exceeds 2MB payload threshold." });
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      handleUpdateItemField(idx, 'imageUrl', reader.result as string);
      toast({ title: "Visual Node Linked", description: "Product image committed to line item." });
    };
    reader.readAsDataURL(file);
  }, [formData.items, toast]);

  const handleOpenDelete = (record: BillingRecord) => {
    setRecordToDelete(record);
    setDeleteStep(1);
    setPasswordAttempt('');
    setShowDeletePassword(false);
    setTimeout(() => setIsDeleteDialogOpen(true), 0);
  };

  const handleVerifyPassword = () => {
    const isMasterAdmin = currentUser?.toLowerCase() === 'master admin';
    let isMatch = isMasterAdmin ? passwordAttempt === 'admin123' : users.find(u => u.name === currentUser || u.email === currentUser || u.username === currentUser)?.password === passwordAttempt;
    if (isMatch) setDeleteStep(3);
    else toast({ variant: "destructive", title: "Authentication Failed", description: "Incorrect Password" });
  };

  const handleFinalDelete = () => {
    if (recordToDelete) onDeleteRecord(recordToDelete.id);
    setIsDeleteDialogOpen(false);
    setRecordToDelete(null);
    setDeleteStep(1);
  };

  const handleOpenTemplateManager = (type: 'note' | 'terms', templateId?: string) => {
    if (templateId) {
      const existing = allTemplates?.find(t => t.id === templateId);
      if (existing) setTemplateForm(existing);
    } else {
      setTemplateForm({ id: `TMP-${Date.now()}`, name: '', content: '', type });
    }
    setIsTemplateManagerOpen(true);
  };

  const handleSaveTemplate = () => {
    if (!templateForm.name || !templateForm.content) {
      toast({ variant: "destructive", title: "Protocol Refused", description: "Template Name and Content are required." });
      return;
    }
    setDocumentNonBlocking(doc(db, 'billing_templates', templateForm.id!), templateForm, { merge: true });
    toast({ title: "Protocol Synchronized", description: `${templateForm.name} committed to master curriculum.` });
    setIsTemplateManagerOpen(false);
  };

  const handleDeleteTemplate = (id: string) => {
    deleteDocumentNonBlocking(doc(db, 'billing_templates', id));
    toast({ variant: "destructive", title: "Protocol Purged", description: "Template removed from global directory." });
  };

  const applyTemplate = (type: 'note' | 'terms', templateId: string) => {
    const template = allTemplates?.find(t => t.id === templateId);
    if (template) {
      if (type === 'note') setFormData(prev => ({ ...prev, notes: template.content }));
      else setFormData(prev => ({ ...prev, terms: template.content }));
      toast({ title: "Template Applied", description: `Matrix populated with ${template.name}.` });
    }
  };

  const FullPageEditor = () => {
    return (
      <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen animate-in fade-in duration-300 pb-20 font-body print:bg-white print:p-0">
        <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print rounded-none">
          <div className="flex items-center gap-4">
            <button onClick={() => { setIsRecordFormOpen(false); setEditingRecordId(null); }} className="text-white hover:bg-white/10 rounded-none h-10 w-10 flex items-center justify-center transition-all">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary">Transaction Matrix</span>
              <h2 className="text-lg font-display font-bold uppercase leading-none">{activeTab.replace('_', ' ')} Registry</h2>
            </div>
          </div>
          <div className="flex gap-3">
            <Button className="bg-[#10b981] hover:bg-emerald-600 text-white h-10 px-8 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-3" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Matrix</Button>
            {!viewOnly && <Button className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-none text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-3" onClick={handleSave}><Save className="h-4 w-4" /> Save</Button>}
          </div>
        </div>

        <div className="max-w-[1400px] mx-auto w-full p-6 space-y-6 print:p-0 print:max-w-none">
          <div className="hidden print:flex justify-between items-start border-b-2 border-[#001F3D] pb-8 mb-10">
             <div className="space-y-1">
                <h1 className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tighter">{uiSettings.erpCompanyName || 'DATUM AXIS'}</h1>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.3em]">{uiSettings.erpTagline || 'Precision Tool Room & VMC Solutions'}</p>
                <div className="text-[8px] font-bold text-slate-400 mt-2">{uiSettings.erpAddress || 'Plot No. 45, Phase II, Industrial Estate, Pune, MH 411026'}</div>
             </div>
             <div className="text-right">
                <h2 className="text-4xl font-display font-black text-[#001F3D] uppercase tracking-tight">{formData.type?.replace('_', ' ')}</h2>
                <div className="space-y-1 mt-4">
                   <p className="text-[10px] font-bold uppercase text-slate-400">Node Identifier: <span className="text-[#001F3D] font-code">{formData.number}</span></p>
                   <p className="text-[10px] font-bold uppercase text-slate-400">Temporal Node: <span className="text-[#001F3D] font-code">{formData.date}</span></p>
                </div>
             </div>
          </div>

          {/* PROFESSIONAL QUOTATION HEADER */}
          <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none grid grid-cols-1 md:grid-cols-2 gap-12 print:border-none print:shadow-none print:p-0 print:gap-20">
            {/* Left Side: Company & Customer Details */}
            <div className="space-y-10">
              {/* Institutional Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Issuer: {uiSettings.erpCompanyName || 'DATUM AXIS'}</h3>
                </div>
                <div className="text-[11px] text-slate-600 space-y-1 font-medium">
                  <p className="uppercase leading-relaxed">{uiSettings.erpAddress || 'Plot No. 45, Phase II, Industrial Estate, Pune, MH 411026'}</p>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">GSTIN:</span> <span className="text-[#001F3D] font-bold">{uiSettings.erpGstNumber || '27AAAAF0000A1Z5'}</span></p>
                    <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">PAN:</span> <span className="text-[#001F3D] font-bold">{uiSettings.erpPanNumber || '---'}</span></p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">Contact:</span> <span className="text-[#001F3D] font-bold">{uiSettings.erpContactNumber || '+91 98765 43210'}</span></p>
                    <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">Email:</span> <span className="text-primary font-bold lowercase">{uiSettings.erpEmail || 'contact@datum-axis.com'}</span></p>
                  </div>
                </div>
              </div>

              {/* Customer Master Details */}
              <div className="space-y-4 pt-6 border-t border-slate-100">
                <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Bill To Account:</h3>
                </div>
                <div className="text-[11px] text-slate-600 space-y-1 font-medium">
                  <div className="flex items-center gap-3 mb-2 print:hidden">
                    <Select disabled={viewOnly} value={formData.customerId} onValueChange={(id) => { 
                      const c = customers.find(x => x.id === id); 
                      setFormData(prev => ({ ...prev, customerId: id, customerName: c?.name || '', contactPerson: c?.contactPerson || '', phoneNo: c?.contactNumber || '', gstNumber: c?.gstNumber || '', address: c?.address || '', shipTo: c?.shippingAddress || c?.address || '' })); 
                    }}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none rounded-none text-xs font-black uppercase shadow-none w-full">
                        <SelectValue placeholder="Identify Account Matrix..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        {customers.map(c => <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase rounded-none">{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="font-black text-sm text-[#001F3D] uppercase">{formData.customerName || 'IDENTIFY CUSTOMER ACCOUNT'}</p>
                  <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">GSTIN Node:</span> <span className="text-[#001F3D] font-bold">{formData.gstNumber || '---'}</span></p>
                  <p className="uppercase leading-relaxed pt-1">{formData.address || 'Account billing address required.'}</p>
                </div>
              </div>
            </div>

            {/* Right Side: Document info & Shipping */}
            <div className="space-y-10">
              {/* Document Registry info */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Document Node Registry</h3>
                </div>
                <div className="grid grid-cols-2 gap-y-3 text-[11px] font-medium border border-slate-100 p-5 bg-slate-50/50">
                  <span className="text-slate-400 uppercase font-black text-[9px]">Quotation ID:</span>
                  <span className="text-[#001F3D] font-black font-code">{formData.number}</span>
                  
                  <span className="text-slate-400 uppercase font-black text-[9px]">Execution Date:</span>
                  <div className="print:hidden">
                    <DatePicker disabled={viewOnly} value={formData.date} onChange={(val)=>setFormData(prev => ({...prev, date: val}))} className="h-7 border-none bg-white font-bold" />
                  </div>
                  <span className="hidden print:inline text-[#001F3D] font-black">{formData.date}</span>

                  <span className="text-slate-400 uppercase font-black text-[9px]">Valid Until:</span>
                  <div className="print:hidden">
                    <DatePicker disabled={viewOnly} value={formData.dueDate} onChange={(val)=>setFormData(prev => ({...prev, dueDate: val}))} placeholder="SELECT VALIDITY" className="h-7 border-none bg-blue-50/50 font-black text-primary" />
                  </div>
                  <span className="hidden print:inline text-primary font-black">{formData.dueDate || '---'}</span>
                </div>
              </div>

              {/* Shipping Address Hub */}
              <div className="space-y-4 pt-6 border-t border-slate-100">
                <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Dispatch Destination:</h3>
                </div>
                <div className="text-[11px] text-slate-600 space-y-3 font-medium">
                  <div className="print:hidden">
                    <Textarea 
                      readOnly={viewOnly} 
                      placeholder="Identified shipping node..." 
                      className="bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[11px] min-h-[100px] resize-none shadow-inner leading-relaxed uppercase" 
                      value={formData.shipTo || ''} 
                      onChange={(e)=>setFormData(prev => ({...prev, shipTo: e.target.value}))} 
                    />
                  </div>
                  <p className="hidden print:block text-[10px] text-[#001F3D] font-bold uppercase leading-relaxed">{formData.shipTo || 'IDENTIFY SHIPPING DESTINATION'}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none overflow-hidden print:border-none print:shadow-none">
            <div className="p-4 border-b border-slate-50 dark:border-border bg-slate-50/50 print:bg-slate-100">
              <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest print:text-[8px]">Product / Service Execution Matrix</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-border text-[8px] font-black uppercase text-slate-400">
                    <th className="py-3 px-4 w-12 text-center border-r dark:border-border">SR.</th>
                    <th className="py-3 px-4 border-r dark:border-border min-w-[300px]">PRODUCT / SERVICE IDENTITY</th>
                    <th className="py-3 px-4 w-32 border-r dark:border-border">HSN/SAC</th>
                    <th className="py-3 px-4 w-20 text-center border-r dark:border-border">QTY.</th>
                    <th className="py-3 px-4 w-20 text-center border-r dark:border-border">UOM</th>
                    <th className="py-3 px-4 w-32 text-center border-r dark:border-border">RATE</th>
                    {formData.isDiscountingActive && (
                      <th className="py-3 px-4 w-32 text-center border-r dark:border-border">DISCOUNT</th>
                    )}
                    <th className="py-3 px-4 w-32 text-center border-r dark:border-border">TAX (GST)</th>
                    <th className="py-3 px-4 w-32 text-right border-r dark:border-border">TOTAL</th>
                    <th className="py-3 px-4 w-12 text-center no-print">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {(formData.items || []).map((item, idx) => (
                    <tr key={item.id} className="border-b border-slate-100 dark:border-border hover:bg-slate-50/50">
                      <td className="text-center py-4 border-r dark:border-border text-[10px] font-bold text-slate-400 print:py-2 print:text-[8px]">{idx + 1}</td>
                      <td className="p-4 border-r dark:border-border">
                        <div className="space-y-2">
                           <div className="print:hidden">
                             <Select disabled={viewOnly} value={item.productId} onValueChange={(pId) => {
                               const p = (products || []).find(x => x.id === pId);
                               if (p) {
                                 setFormData(prev => {
                                   const items = [...(prev.items || [])];
                                   const updatedItem = {
                                     ...items[idx],
                                     productId: pId,
                                     description: p.name,
                                     hsn: p.hsn,
                                     price: p.saleRate,
                                     gstRate: p.gstRate,
                                     unit: p.uom || 'Nos'
                                   };
                                   const lineTaxable = (Number(updatedItem.qty) * Number(updatedItem.price) - Number(updatedItem.discount || 0));
                                   const lineTax = lineTaxable * (Number(updatedItem.gstRate || 0) / 100);
                                   updatedItem.total = lineTaxable + lineTax;
                                   items[idx] = updatedItem;
                                   return { ...prev, items };
                                 });
                               }
                             }}>
                               <SelectTrigger className="border-none bg-slate-50 dark:bg-slate-900 h-10 text-[10px] font-black uppercase rounded-none focus:ring-primary/20 shadow-inner">
                                 <SelectValue placeholder="Identify Product Node..." />
                               </SelectTrigger>
                               <SelectContent className="rounded-none">
                                 {(products || []).length > 0 ? (
                                    products.map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase rounded-none">{p.name}</SelectItem>)
                                 ) : (
                                    <div className="p-4 text-center text-[10px] font-bold uppercase text-slate-400">No Products Discovered</div>
                                 )}
                               </SelectContent>
                             </Select>
                           </div>
                           <div className="hidden print:block text-[9px] font-black uppercase text-[#001F3D]">{item.description}</div>
                           <Textarea readOnly={viewOnly} placeholder="Item Notes..." className="min-h-[60px] bg-transparent border-slate-100 dark:border-border rounded-none text-[9px] font-medium leading-relaxed resize-none shadow-none print:hidden" value={item.note || ''} onChange={(e) => handleUpdateItemField(idx, 'note', e.target.value)} />
                           <div className="hidden print:block text-[8px] text-slate-500 italic mt-1">{item.note}</div>
                           
                           <div className="mt-4 flex flex-col gap-3 no-print">
                              {item.imageUrl ? (
                                <div className="relative group w-fit">
                                  <div className="h-24 w-24 border border-slate-200 dark:border-border overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
                                    <img src={item.imageUrl} alt="Product" className="h-full w-full object-cover" />
                                  </div>
                                  {!viewOnly && (
                                    <button 
                                      onClick={() => handleUpdateItemField(idx, 'imageUrl', undefined)}
                                      className="absolute -top-2 -right-2 bg-red-600 text-white p-1 rounded-none shadow-lg opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              ) : !viewOnly && (
                                <div className="relative">
                                  <input 
                                    type="file" 
                                    id={`item-image-upload-${item.id}`} 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={(e) => handleItemImageUpload(idx, e.target.files?.[0] || null)}
                                  />
                                  <Button 
                                    variant="ghost" 
                                    className="h-10 px-4 border border-dashed border-slate-200 dark:border-border text-[9px] font-black uppercase tracking-widest text-primary hover:bg-primary/5 rounded-none flex gap-2"
                                    asChild
                                  >
                                    <label htmlFor={`item-image-upload-${item.id}`} className="cursor-pointer">
                                      <Upload className="h-3.5 w-3.5" /> Attach Visual Spec
                                    </label>
                                  </Button>
                                </div>
                              )}
                           </div>
                           {item.imageUrl && (
                             <div className="hidden print:block mt-2">
                                <img src={item.imageUrl} alt="" className="max-h-24 object-contain border border-slate-100" />
                             </div>
                           )}
                        </div>
                      </td>
                      <td className="border-r dark:border-border"><Input readOnly className="border-none bg-transparent h-10 text-center text-[10px] font-code print:text-[8px]" value={item.hsn} /></td>
                      <td className="border-r dark:border-border"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-[10px] font-black print:text-[8px]" value={item.qty} onChange={(e) => handleUpdateItemField(idx, 'qty', e.target.value)} /></td>
                      <td className="border-r dark:border-border"><Input readOnly={viewOnly} className="border-none bg-transparent h-10 text-center text-[10px] font-bold uppercase print:text-[8px]" value={item.unit} onChange={(e) => handleUpdateItemField(idx, 'unit', e.target.value)} /></td>
                      <td className="border-r dark:border-border"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-[10px] font-black print:text-[8px]" value={item.price} onChange={(e) => handleUpdateItemField(idx, 'price', e.target.value)} /></td>
                      {formData.isDiscountingActive && (
                        <td className="border-r dark:border-border"><Input readOnly={viewOnly} type="number" className="border-none bg-transparent h-10 text-center text-[10px] font-black text-rose-600 print:text-[8px]" value={item.discount} onChange={(e) => handleUpdateItemField(idx, 'discount', e.target.value)} /></td>
                      )}
                      <td className="border-r dark:border-border">
                        <div className="print:hidden">
                          <Select disabled={viewOnly} value={item.gstRate.toString()} onValueChange={(val)=> handleUpdateItemField(idx, 'gstRate', Number(val))}>
                              <SelectTrigger className="border-none bg-transparent h-10 text-[10px] font-bold text-center shadow-none"><SelectValue /></SelectTrigger>
                              <SelectContent className="rounded-none"><SelectItem value="0" className="rounded-none text-[10px] font-bold uppercase">0%</SelectItem><SelectItem value="5" className="rounded-none text-[10px] font-bold uppercase">5%</SelectItem><SelectItem value="12" className="rounded-none text-[10px] font-bold uppercase">12%</SelectItem><SelectItem value="18" className="rounded-none text-[10px] font-bold uppercase">18%</SelectItem><SelectItem value="28" className="rounded-none text-[10px] font-bold uppercase">28%</SelectItem></SelectContent>
                          </Select>
                        </div>
                        <div className="hidden print:block text-center text-[8px] font-bold">{item.gstRate}%</div>
                      </td>
                      <td className="text-right px-6 text-[10px] font-black print:text-[9px] print:px-2 border-r dark:border-border">₹ {item.total?.toLocaleString()}</td>
                      <td className="text-center no-print">
                         <Button 
                           variant="ghost" 
                           size="icon" 
                           disabled={viewOnly || (formData.items?.length === 1)} 
                           className="h-8 w-8 text-slate-300 hover:text-red-600 transition-colors"
                           onClick={() => handleRemoveItemNode(item.id)}
                         >
                           <Trash2 className="h-3.5 w-3.5" />
                         </Button>
                      </td>
                    </tr>
                  ))}
                  {!viewOnly && (
                    <tr className="bg-slate-50 dark:bg-slate-900 border-t-2 border-[#001F3D] font-black text-[10px] uppercase text-[#001F3D] dark:text-primary no-print">
                      <td colSpan={formData.isDiscountingActive ? 10 : 9} className="p-4 text-center"><Button variant="ghost" onClick={handleAddItemNode} className="gap-2 text-[9px] font-black uppercase tracking-widest text-primary hover:bg-primary/5 rounded-none"><Plus className="h-3.5 w-3.5" /> Append Matrix Node</Button></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 no-print">
            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Notes Protocol</h3>
                  {!viewOnly && (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5" onClick={() => handleOpenTemplateManager('note')}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {!viewOnly && (
                  <div className="flex gap-2">
                    <Select onValueChange={(val) => applyTemplate('note', val)}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none rounded-none text-[10px] font-bold uppercase shadow-inner">
                        <SelectValue placeholder="Identify Template..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        {allTemplates?.filter(t => t.type === 'note').map(t => (
                          <div key={t.id} className="flex items-center justify-between group px-1">
                            <SelectItem value={t.id} className="text-[10px] font-bold uppercase rounded-none flex-1">{t.name}</SelectItem>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={(e) => { e.preventDefault(); handleOpenTemplateManager('note', t.id); }} className="p-2 text-slate-400 hover:text-primary"><Edit3 className="h-3 w-3" /></button>
                              <button onClick={(e) => { e.preventDefault(); handleDeleteTemplate(t.id); }} className="p-2 text-slate-400 hover:text-red-500"><Trash2 className="h-3 w-3" /></button>
                            </div>
                          </div>
                        ))}
                        {(!allTemplates || allTemplates.filter(t => t.type === 'note').length === 0) && (
                          <div className="p-4 text-center text-[10px] font-bold uppercase text-slate-300">No Templates Defined</div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <Textarea 
                  readOnly={viewOnly} 
                  placeholder="Enter quotation notes, delivery info, special instructions..." 
                  className="min-h-[160px] bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[11px] font-bold leading-relaxed shadow-inner resize-none"
                  value={formData.notes || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
            </Card>

            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-none space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-l-4 border-primary pl-4">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Commercial Terms</h3>
                  {!viewOnly && (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5" onClick={() => handleOpenTemplateManager('terms')}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {!viewOnly && (
                  <div className="flex gap-2">
                    <Select onValueChange={(val) => applyTemplate('terms', val)}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none rounded-none text-[10px] font-bold uppercase shadow-inner">
                        <SelectValue placeholder="Identify Template..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        {allTemplates?.filter(t => t.type === 'terms').map(t => (
                          <div key={t.id} className="flex items-center justify-between group px-1">
                            <SelectItem value={t.id} className="text-[10px] font-bold uppercase rounded-none flex-1">{t.name}</SelectItem>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={(e) => { e.preventDefault(); handleOpenTemplateManager('terms', t.id); }} className="p-2 text-slate-400 hover:text-primary"><Edit3 className="h-3 w-3" /></button>
                              <button onClick={(e) => { e.preventDefault(); handleDeleteTemplate(t.id); }} className="p-2 text-slate-400 hover:text-red-500"><Trash2 className="h-3 w-3" /></button>
                            </div>
                          </div>
                        ))}
                        {(!allTemplates || allTemplates.filter(t => t.type === 'terms').length === 0) && (
                          <div className="p-4 text-center text-[10px] font-bold uppercase text-slate-300">No Templates Defined</div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <Textarea 
                  readOnly={viewOnly} 
                  placeholder="Enter quotation Terms & Conditions..." 
                  className="min-h-[160px] bg-slate-50 dark:bg-slate-900 border-none rounded-none text-[11px] font-bold leading-relaxed shadow-inner resize-none"
                  value={formData.terms || ''} 
                  onChange={(e) => setFormData(prev => ({ ...prev, terms: e.target.value }))}
                />
              </div>
            </Card>

            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-none">
              <div className="space-y-4">
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Taxable Value</span><span>₹ {totalTaxableValueLineItems.toLocaleString()}</span></div>
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase">
                  <span>Add Additional Charge</span>
                  <div className="w-32"><Input type="number" readOnly={viewOnly} className="h-8 bg-slate-50 dark:bg-slate-900 border-none rounded-none text-right font-black text-[10px]" value={formData.additionalCharges || 0} onChange={(e) => setFormData(prev => ({...prev, additionalCharges: Number(e.target.value)}))} /></div>
                </div>
                <div className="flex justify-between items-center text-[11px] font-black text-[#001F3D] dark:text-white uppercase border-t border-slate-100 dark:border-border pt-2"><span>Total Taxable Value</span><span>₹ {totalTaxableValueFinal.toLocaleString()}</span></div>
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Total Tax</span><span>₹ {totalTaxLiability.toLocaleString()}</span></div>
                <div className="flex flex-col gap-4 pt-4 border-t border-slate-100 dark:border-border">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
                    <div className="flex items-center gap-2">
                      <span>Commercial Discount</span>
                      <Switch disabled={viewOnly} checked={formData.isDiscountingActive} onCheckedChange={(v) => setFormData(prev => ({...prev, isDiscountingActive: v}))} className="scale-75" />
                    </div>
                    {formData.isDiscountingActive && <span className="text-rose-600">Active Node</span>}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
                    <div className="flex items-center gap-2"><span>Round Off</span><Switch disabled={viewOnly} checked={formData.isRoundOffActive} onCheckedChange={(v) => setFormData(prev => ({...prev, isRoundOffActive: v}))} className="scale-75" /></div>
                    <span>₹ {roundOffValue.toLocaleString()}</span>
                  </div>
                </div>
                <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-4 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary">
                  <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">Grand Total</span>
                  <span className="text-xl font-display font-black text-[#001F3D] dark:text-primary mr-4">₹ {netMatrixValue.toLocaleString()}</span>
                </div>
                <div className="pt-4 space-y-2">
                  <p className="text-[8px] font-black uppercase text-slate-300 tracking-[0.3em]">Total in Words</p>
                  <p className="text-[9px] font-black uppercase text-[#001F3D] dark:text-primary leading-relaxed">{numberToWords(netMatrixValue)}</p>
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none no-print">
             <div className="flex items-center gap-4 border-l-4 border-primary pl-4 mb-8">
                <Building2 className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-display font-bold text-[#001F3D] uppercase">Institutional Profile (DATUM AXIS)</h3>
             </div>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Registered Name</p><p className="text-xs font-black uppercase text-[#001F3D]">{uiSettings.erpCompanyName || 'DATUM AXIS'}</p></div>
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">GSTIN Protocol</p><p className="text-xs font-black font-code text-slate-700">{uiSettings.erpGstNumber || '27AAAAF0000A1Z5'}</p></div>
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">PAN Registry</p><p className="text-xs font-black font-code text-slate-700">{uiSettings.erpPanNumber || '---'}</p></div>
                <div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Network Contact</p><p className="text-xs font-black text-slate-700">{uiSettings.erpContactNumber || '+91 98765 43210'}</p></div>
             </div>
          </Card>

          <div className="hidden print:grid grid-cols-1 gap-8 mt-10">
             <div className="grid grid-cols-2 gap-20">
                <div className="space-y-6">
                   {formData.notes && (
                     <div className="space-y-2">
                       <h3 className="text-[10px] font-black uppercase text-slate-400 border-b pb-1">Notes</h3>
                       <p className="text-[9px] text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">{formData.notes}</p>
                     </div>
                   )}
                   {formData.terms && (
                     <div className="space-y-2">
                       <h3 className="text-[10px] font-black uppercase text-slate-400 border-b pb-1">Terms & Conditions</h3>
                       <p className="text-[9px] text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">{formData.terms}</p>
                     </div>
                   )}
                </div>
                <div className="space-y-2">
                   <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase"><span>Taxable Value</span><span>₹ {totalTaxableValueLineItems.toLocaleString()}</span></div>
                   <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase"><span>Add. Charges</span><span>₹ {Number(formData.additionalCharges || 0).toLocaleString()}</span></div>
                   <div className="flex justify-between items-center text-[9px] font-black text-[#001F3D] uppercase border-t pt-1"><span>Total Taxable</span><span>₹ {totalTaxableValueFinal.toLocaleString()}</span></div>
                   <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase"><span>Total Tax</span><span>₹ {totalTaxLiability.toLocaleString()}</span></div>
                   <div className="bg-slate-100 p-2 flex justify-between items-center border-y border-slate-300 mt-2">
                      <span className="text-[10px] font-black uppercase text-[#001F3D]">Grand Total</span>
                      <span className="text-sm font-display font-black text-[#001F3D]">₹ {netMatrixValue.toLocaleString()}</span>
                   </div>
                   <div className="pt-2">
                      <p className="text-[7px] font-black uppercase text-slate-300 tracking-[0.2em]">Total in Words</p>
                      <p className="text-[8px] font-black uppercase text-[#001F3D] leading-tight">{numberToWords(netMatrixValue)}</p>
                   </div>
                </div>
             </div>
          </div>

          <div className="hidden print:grid grid-cols-1 gap-12 pt-24 border-t border-slate-100">
             <div className="grid grid-cols-2 gap-20">
                <div className="space-y-4">
                   <h4 className="text-[10px] font-black uppercase text-[#001F3D] border-b pb-2">Institutional Identification (Issuer)</h4>
                   <div className="grid grid-cols-1 gap-2">
                      <p className="text-[10px] font-black uppercase text-[#001F3D]">{uiSettings.erpCompanyName || 'DATUM AXIS'}</p>
                      <p className="text-[8px] text-slate-500 font-medium leading-relaxed uppercase">{uiSettings.erpAddress || 'Plot No. 45, Phase II, Industrial Estate, Pune, MH 411026'}</p>
                      <div className="flex gap-4">
                         <span className="text-[8px] font-bold text-slate-700">GST: {uiSettings.erpGstNumber || '27AAAAF0000A1Z5'}</span>
                         <span className="text-[8px] font-bold text-slate-700">PAN: {uiSettings.erpPanNumber || '---'}</span>
                      </div>
                      <div className="flex gap-4">
                         <span className="text-[8px] font-bold text-slate-700">{uiSettings.erpEmail || 'contact@datum-axis.com'}</span>
                         <span className="text-[8px] font-bold text-slate-700">{uiSettings.erpWebsite || 'www.datum-axis.com'}</span>
                      </div>
                   </div>
                </div>
                <div className="flex flex-col justify-end text-center">
                   <div className="h-[1px] bg-slate-900 w-full mb-2" />
                   <p className="text-[9px] font-black uppercase text-[#001F3D]">Authorized Signatory</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const AnalyticsView = () => (
    <div className="space-y-6 animate-in fade-in duration-500 px-2">
      <div className="flex justify-end items-center gap-4 mb-2">
         <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Protocol Active: {format(new Date(), 'dd MMM yyyy')}</span>
         <Button className="h-10 bg-[#001F3D] text-white rounded-none font-bold uppercase text-[10px] tracking-widest gap-2">
            Refresh Hub <RefreshCw className="h-3.5 w-3.5" />
         </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none flex flex-col justify-between">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Sales Performance</p>
            <p className="text-4xl font-display font-black text-[#001F3D]">₹ {biMetrics.actualBillingAchieved.toLocaleString()}</p>
            <div className="h-2 bg-slate-50 rounded-none overflow-hidden">
               <div className="h-full bg-emerald-500" style={{ width: biMetrics.achievementPercent > 0 ? `${Math.min(biMetrics.achievementPercent, 100)}%` : '0%' }} />
            </div>
         </Card>

         <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none flex flex-col justify-between">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Collection Efficiency</p>
            <p className="text-4xl font-display font-black text-[#001F3D]">{biMetrics.collectionAchievement.toFixed(1)}%</p>
            <div className="h-2 bg-slate-50 rounded-none overflow-hidden">
               <div className="h-full bg-blue-500" style={{ width: `${Math.min(biMetrics.collectionAchievement, 100)}%` }} />
            </div>
         </Card>

         <Card className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-none flex flex-col justify-between group overflow-hidden">
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 0)', backgroundSize: '30px 30px' }} />
            <div className="space-y-4 relative z-10">
               <div className="flex justify-between items-center"><p className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">Institutional Health</p><p className="text-xl font-display font-black text-emerald-400">{biMetrics.healthScore}%</p></div>
               <div className="flex justify-between items-center"><p className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">Target Yield</p><p className="text-xl font-display font-black text-blue-400">₹ {biMetrics.monthlyBillingTarget.toLocaleString()}</p></div>
            </div>
         </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <Card className="p-10 bg-white border-slate-200 shadow-xl rounded-none h-64 flex flex-col items-center justify-center opacity-20">
            <Target className="h-12 w-12 mb-4" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Receivables Matrix Idle</p>
         </Card>
         <Card className="p-10 bg-white border-slate-200 shadow-xl rounded-none h-64 flex flex-col items-center justify-center opacity-20">
            <TrendingUp className="h-12 w-12 mb-4" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Revenue Pipeline Synchronizing...</p>
         </Card>
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700 font-body">
      {isRecordFormOpen ? <FullPageEditor /> : (
        <div className="space-y-8">
          {activeTab === 'dashboard' ? <AnalyticsView /> : (
            <div className="space-y-8">
              <div className="flex justify-between items-end gap-4 px-2">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {activeTab}s</p><p className="text-2xl font-display font-black text-[#001F3D] dark:text-white">{filteredRecords.length}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Matrix Valuation</p><p className="text-2xl font-display font-black text-emerald-600">₹ {filteredRecords.reduce((acc, r) => acc + (r.amount || 0), 0).toLocaleString()}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Protocols</p><p className="text-2xl font-display font-black text-orange-500">{filteredRecords.filter(r => r.status === 'Draft' || r.status === 'Pending').length}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-none"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Average Yield</p><p className="text-2xl font-display font-black text-blue-500">₹ {filteredRecords.length > 0 ? (filteredRecords.reduce((acc, r) => acc + (r.amount || 0), 0) / filteredRecords.length).toFixed(0) : 0}</p></Card>
                  </div>
                  <Button className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-none font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 px-8 transition-all hover:scale-[1.02]" onClick={() => handleOpenForm(activeTab)}>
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
                      <TableCell className="px-8" onSelect={(e) => { e.preventDefault(); setTimeout(() => handleOpenForm(r.type, r, true), 10); }}>
                        <div className="flex flex-col cursor-pointer"><span className="text-sm font-black text-primary font-code">{r.number}</span><span className="text-[9px] text-slate-400 font-bold uppercase">{r.date}</span></div>
                      </TableCell>
                      <TableCell onSelect={(e) => { e.preventDefault(); setTimeout(() => handleOpenForm(r.type, r, true), 10); }}><span className="text-[15px] font-black text-[#001F3D] dark:text-white uppercase tracking-tight group-hover:text-primary transition-colors cursor-pointer">{r.customerName}</span></TableCell>
                      <TableCell className="text-right font-display font-black text-lg px-6">₹ {r.amount?.toLocaleString()}</TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase px-5 py-1.5 rounded-none border-slate-100">{r.status}</Badge></TableCell>
                      <TableCell className="text-right px-8">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9 rounded-none hover:bg-slate-100"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setTimeout(() => handleOpenForm(r.type, r, true), 10); }} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer rounded-none"><Eye className="h-3.5 w-3.5 text-slate-400" /> View Node</DropdownMenuItem>
                            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setTimeout(() => handleOpenForm(r.type, r), 10); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /> Edit Node</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleOpenDelete(r); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 focus:bg-red-50 focus:text-red-700 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Purge Node</DropdownMenuItem>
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
        </div>
      )}

      {/* TEMPLATE MANAGER DIALOG */}
      <Dialog open={isTemplateManagerOpen} onOpenChange={setIsTemplateManagerOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-none p-10">
          <DialogHeader className="mb-8">
            <div className="p-3 bg-primary/10 rounded-none w-fit mb-4"><FileText className="h-6 w-6 text-primary" /></div>
            <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Master Protocol Registry</DialogTitle>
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

      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
        setIsDeleteDialogOpen(open);
        if (!open) {
          setShowDeletePassword(false);
          setPasswordAttempt('');
          setDeleteStep(1);
        }
      }}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 overflow-hidden rounded-none">
           <DialogHeader className="p-8 bg-red-600 text-white flex flex-row items-center gap-4 shrink-0 rounded-none">
              <Trash2 className="h-8 w-8" />
              <div>
                 <DialogTitle className="text-2xl font-display font-black uppercase">Secure Purge Protocol</DialogTitle>
                 <DialogDescription className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1">Data Safety Gate</DialogDescription>
              </div>
           </DialogHeader>

           <div className="p-10 space-y-10">
              {deleteStep === 1 && (
                <div className="space-y-6 animate-in fade-in duration-500">
                   <p className="text-sm font-bold text-slate-700 leading-relaxed">Confirm intent to permanently destroy this record node from the master ledger?</p>
                   <div className="p-6 bg-slate-50 rounded-none border border-slate-100 space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Record Identifier</p>
                      <h4 className="text-lg font-black text-[#001F3D] uppercase leading-tight">{recordToDelete?.number}</h4>
                      <p className="text-xs font-bold text-slate-400 uppercase">{recordToDelete?.customerName}</p>
                   </div>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Abort</Button>
                      <Button className="flex-1 bg-[#001F3D] text-white rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setDeleteStep(2)}>Confirm Intent</Button>
                   </div>
                </div>
              )}

              {deleteStep === 2 && (
                <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                   <div className="flex items-center gap-4 p-5 bg-blue-50 border border-blue-100 rounded-none">
                      <Fingerprint className="h-6 w-6 text-blue-600" />
                      <p className="text-xs font-bold text-blue-700 uppercase leading-relaxed">Authentication required to authorize destructive action.</p>
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Authentication Key</Label>
                      <div className="relative">
                        <input 
                          type={showDeletePassword ? "text" : "password"} 
                          placeholder="••••••••" 
                          className="flex h-14 w-full bg-slate-50 border-none rounded-none text-center font-bold text-lg shadow-inner pr-14 focus-visible:outline-none"
                          value={passwordAttempt}
                          onChange={(e) => setPasswordAttempt(e.target.value)}
                        />
                        <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors">
                          {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                   </div>
                   <div className="flex gap-4">
                      <Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setDeleteStep(1)}>Back</Button>
                      <Button className="flex-1 bg-blue-600 text-white rounded-none h-12 uppercase font-bold text-[10px]" onClick={handleVerifyPassword}>Authorize Purge</Button>
                   </div>
                </div>
              )}

              {deleteStep === 3 && (
                <div className="space-y-8 animate-in zoom-in-95 duration-500">
                   <div className="flex flex-col items-center text-center gap-6">
                      <div className="p-6 bg-red-50 rounded-none animate-pulse"><AlertTriangle className="h-14 w-14 text-red-600" /></div>
                      <div className="space-y-2">
                         <h4 className="text-xl font-display font-black text-red-600 uppercase">Final Destruction Warning</h4>
                         <p className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-relaxed px-6">This action cannot be undone. All node metadata will be permanently purged.</p>
                      </div>
                   </div>
                   <div className="flex gap-4 pt-4">
                      <Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                      <Button className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-none h-12 uppercase font-black text-[10px] tracking-widest shadow-xl" onClick={handleFinalDelete}>Delete Permanently</Button>
                   </div>
                </div>
              )}
           </div>
           
           <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
              <p className="text-[8px] font-bold text-slate-300 uppercase tracking-[0.5em]">{uiSettings.erpCompanyName || 'DATUM AXIS'} Security v2.4</p>
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
