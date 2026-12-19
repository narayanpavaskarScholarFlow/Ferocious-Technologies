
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
  Maximize,
  Send,
  User,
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
  QrCode
} from 'lucide-react';
import { Customer, Vendor, BillingRecord, Order, SystemUser, PermissionLevel, UISettings, BillingLineItem, InventoryItem, ViewType, NumberSeries, ProductMaster, JobWork, BillingTemplate } from '@/lib/types';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, BarChart, Bar } from 'recharts';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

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
    if (n < 1000) return single[Math.floor(n / 100)] + " HUNDRED" + (n % 100 !== 0 ? " AND " + convert(n % 100) : "");
    if (n < 100000) convert(Math.floor(n / 1000)) + " THOUSAND" + (n % 1000 !== 0 ? " " + convert(n % 1000) : "");
    if (n < 10000000) convert(Math.floor(n / 100000)) + " LAKH" + (n % 100000 !== 0 ? " " + convert(n % 100000) : "");
    return convert(Math.floor(num)) + " RUPEES ONLY";
  }
  return (convert(Math.floor(num)) + " RUPEES ONLY").trim();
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
  jobWorks?: JobWork[];
  onNavigateToJobWork?: (id: string) => void;
  onNavigateToWorkOrder?: (data: any) => void;
}

export function BillingManagement({ 
  currentUser, customers, vendors, records, orders, users, inventory, products, permissions, 
  onSaveRecord, onDeleteRecord, uiSettings, initialTab = 'invoice',
  jobWorks, onNavigateToJobWork, onNavigateToWorkOrder
}: BillingManagementProps) {
  const { firestore: db, isOnline } = useFirebase();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyBaseNumber, setHistoryBaseNumber] = useState<string | null>(null);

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

  const [formData, setFormData] = useState<Partial<BillingRecord>>({
    id: '', type: 'invoice', customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
    number: '', status: 'Pending', items: [], subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0,
    roundOff: 0, notes: '', terms: '', termsTemplateId: '', quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
    placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
    revCharge: 'No', isRoundOffActive: false, tcsRate: 0, tcsAmount: 0, shippingSameAsBilling: true,
    revisionNumber: '00', parentNumber: '', dueDate: '',
    erpBankName: uiSettings.erpBankName,
    erpBankAccountHolder: uiSettings.erpBankAccountHolder,
    erpBankAccountNumber: uiSettings.erpBankAccountNumber,
    erpBankIFSC: uiSettings.erpBankIFSC,
    erpBankBranch: uiSettings.erpBankBranch,
    signatoryName: uiSettings.signatoryName,
    signatoryDesignation: uiSettings.signatoryDesignation,
    signatorySignature: uiSettings.autoApplySignature ? uiSettings.signatorySignature : '',

    // Branding snapshot
    companyLogo: uiSettings.brandLogo,
    companyName: uiSettings.erpCompanyName,
    companyTagline: uiSettings.erpTagline,
    companyAddress: uiSettings.erpAddress,
    companyAddress2: uiSettings.erpAddress2,
    companyCity: uiSettings.erpCity,
    companyState: uiSettings.erpState,
    companyPinCode: uiSettings.erpPinCode,
    companyGst: uiSettings.erpGstNumber,
    companyPan: uiSettings.erpPanNumber,
    companyPhone: uiSettings.erpContactNumber,
    companyEmail: uiSettings.erpEmail,
    companyWebsite: uiSettings.erpWebsite
  });

  const biMetrics = useMemo(() => {
    const targetDate = new Date();
    const mStart = startOfMonth(targetDate);
    const mEnd = endOfMonth(targetDate);
    const targetKey = format(targetDate, 'yyyy-MM');
    const monthlyBillingTarget = uiSettings.monthlyBillingTargets?.[targetKey] || 0;
    
    const monthInvoices = records.filter(r => r.type === 'invoice' && isWithinInterval(parseISO(r.date), { start: mStart, end: mEnd }));
    const actualBillingAchieved = monthInvoices.reduce((sum, r) => sum + (r.amount || 0), 0);
    const achievementPercent = monthlyBillingTarget > 0 ? (actualBillingAchieved / monthlyBillingTarget) * 100 : 0;
    
    const monthInward = records.filter(r => r.type === 'inward_payment' && isWithinInterval(parseISO(r.date), { start: mStart, end: mEnd }));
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
  }, [records, uiSettings.monthlyBillingTargets]);

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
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

  const handleOpenForm = (type: string, record?: BillingRecord) => {
    if (record) {
      setEditingRecordId(record.id);
      setFormData({
        ...record,
        shippingSameAsBilling: record.shippingSameAsBilling ?? (record.shipTo === record.address)
      });
    } else {
      setEditingRecordId(null);
      const fy = getFinancialYear();
      const seriesKey = `${type}_${fy}`;
      const series = uiSettings.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC' };
      const nextNum = (series.currentNumber || 0) + 1;
      const generatedNumber = formatDocNumber(series.prefix, nextNum, series.length, fy);

      // Identify default terms for this document group
      const defaultTemplate = (uiSettings.commercialTemplates || [])
        .find(t => t.documentGroup === type && t.isDefault && t.isActive !== false);

      setFormData({
        id: `REC-${Date.now()}`, type, customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
        number: generatedNumber, status: 'Draft', 
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage' as any, gstRate: 18, total: 0 }],
        subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0, roundOff: 0, notes: '', 
        terms: defaultTemplate?.content || '', 
        termsTemplateId: defaultTemplate?.id || '', 
        quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
        placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
        revCharge: 'No', isRoundOffActive: false, tcsRate: 0, tcsAmount: 0, shippingSameAsBilling: true,
        revisionNumber: '00', parentNumber: '', dueDate: '',
        erpBankName: uiSettings.erpBankName,
        erpBankAccountHolder: uiSettings.erpBankAccountHolder,
        erpBankAccountNumber: uiSettings.erpBankAccountNumber,
        erpBankIFSC: uiSettings.erpBankIFSC,
        erpBankBranch: uiSettings.erpBankBranch,
        signatoryName: uiSettings.signatoryName,
        signatoryDesignation: uiSettings.signatoryDesignation,
        signatorySignature: uiSettings.autoApplySignature ? uiSettings.signatorySignature : '',

        // New Branding Snapshot
        companyLogo: uiSettings.brandLogo,
        companyName: uiSettings.erpCompanyName,
        companyTagline: uiSettings.erpTagline,
        companyAddress: uiSettings.erpAddress,
        companyAddress2: uiSettings.erpAddress2,
        companyCity: uiSettings.erpCity,
        companyState: uiSettings.erpState,
        companyPinCode: uiSettings.erpPinCode,
        companyGst: uiSettings.erpGstNumber,
        companyPan: uiSettings.erpPanNumber,
        companyPhone: uiSettings.erpContactNumber,
        companyEmail: uiSettings.erpEmail,
        companyWebsite: uiSettings.erpWebsite
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleCreateRevision = async (source: BillingRecord) => {
    if (!isOnline) {
      toast({ variant: "destructive", title: "Offline Lock", description: "Revisions require a live server connection." });
      return;
    }
    try {
      await runTransaction(db, async (transaction) => {
        const baseNumber = source.parentNumber || source.number;
        const q = query(collection(db, 'billing'), where('parentNumber', '==', baseNumber));
        const snapshots = await getDocs(q);
        let maxRev = parseInt(source.revisionNumber || '0');
        snapshots.forEach(doc => {
          const revNum = parseInt(doc.data().revisionNumber || '0');
          if (revNum > maxRev) maxRev = revNum;
        });
        const nextRev = (maxRev + 1).toString().padStart(2, '0');
        const newNumber = `${baseNumber}/R${nextRev}`;
        const newId = `REC-REV-${Date.now()}`;
        const newRecord: BillingRecord = {
          ...source,
          id: newId,
          number: newNumber,
          revisionNumber: nextRev,
          parentNumber: baseNumber,
          status: 'Draft',
          date: new Date().toISOString().split('T')[0],
          previousGrandTotal: source.amount,
          revisionReason: 'Commercial Negotiation'
        };
        transaction.set(doc(db, 'billing', newId), newRecord);
      });
      toast({ title: "Revision Matrix Initialized", description: "A new draft has been created for negotiation." });
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Revision Protocol Failure", description: "Could not initialize revision node." });
    }
  };

  const handleSave = () => {
    if (readOnly) return;
    if (!formData.customerId || !formData.number) { 
      toast({ variant: "destructive", title: "Protocol Refused", description: "Identity and Document Number are mandatory." }); 
      return; 
    }
    onSaveRecord(formData as BillingRecord);
    toast({ title: "Ledger Synchronized", description: `${formData.type} committed to master matrix.` });
    setIsRecordFormOpen(false);
  };

  const handleExportPDF = async () => {
    if (!printRef.current) return;
    setIsGeneratingPDF(true);
    try {
      const element = printRef.current;
      element.classList.remove('hidden');
      const canvas = await html2canvas(element, { 
        scale: 2, 
        useCORS: true, 
        logging: false,
        windowWidth: 794, // 210mm at 96dpi
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${activeTab.toUpperCase()}_${formData.number}_R${formData.revisionNumber || '00'}.pdf`);
      element.classList.add('hidden');
      toast({ title: "Document Dispatched", description: "Professional PDF generated successfully." });
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "PDF Engine Fault", description: "Could not generate technical document." });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const RevisionHistoryDialog = () => {
    const history = useMemo(() => {
      if (!historyBaseNumber) return [];
      return records.filter(r => r.parentNumber === historyBaseNumber || r.number === historyBaseNumber)
                    .sort((a, b) => (parseInt(a.revisionNumber || '0') - parseInt(b.revisionNumber || '0')));
    }, [historyBaseNumber, records]);

    return (
      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="max-w-4xl bg-white border-none shadow-2xl rounded-[2rem] p-0 overflow-hidden">
          <DialogHeader className="p-8 bg-slate-900 text-white shrink-0">
             <div className="flex items-center gap-4">
                <RevisionIcon className="h-8 w-8 text-primary" />
                <div>
                   <DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">Revision Protocol History</DialogTitle>
                   <DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Audit Trail for {historyBaseNumber}</DialogDescription>
                </div>
             </div>
          </DialogHeader>
          <ScrollArea className="max-h-[500px]">
             <div className="p-8">
                <Table>
                   <TableHeader className="bg-slate-50">
                      <TableRow>
                         <TableHead className="px-6 py-4 font-black text-[9px] uppercase">Rev Node</TableHead>
                         <TableHead className="font-black text-[9px] uppercase">Identity Number</TableHead>
                         <TableHead className="font-black text-[9px] uppercase text-right">Grand Total</TableHead>
                         <TableHead className="font-black text-[9px] uppercase text-center">Status</TableHead>
                         <TableHead className="text-right px-6"></TableHead>
                      </TableRow>
                   </TableHeader>
                   <TableBody>
                      {history.map(rev => (
                        <TableRow key={rev.id} className="h-16 hover:bg-slate-50/50">
                           <TableCell className="px-6"><Badge variant="outline" className="font-code font-bold">R{rev.revisionNumber || '00'}</Badge></TableCell>
                           <TableCell className="font-bold text-[#001F3D] uppercase">{rev.number}</TableCell>
                           <TableCell className="text-right font-display font-bold">₹ {rev.amount.toLocaleString()}</TableCell>
                           <TableCell className="text-center"><Badge className="bg-slate-100 text-slate-500 border-none text-[8px] font-bold uppercase">{rev.status}</Badge></TableCell>
                           <TableCell className="text-right px-6">
                              <Button variant="ghost" size="icon" onClick={() => { handleOpenForm(rev.type, rev); setIsHistoryOpen(false); }}><Eye className="h-4 w-4" /></Button>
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

  const PrintMatrixNode = () => {
    if (!formData) return null;
    const items = formData.items || [];
    
    // Header logic matching Image 2
    const logo = formData.companyLogo || uiSettings.brandLogo;
    const cName = formData.companyName || uiSettings.erpCompanyName || 'DATUM AXIS TECH';
    const tagline = formData.companyTagline || uiSettings.erpTagline || 'FROM REFERENCE TO REALITY';
    const l1 = formData.companyAddress || uiSettings.erpAddress;
    const l2 = formData.companyAddress2 || uiSettings.erpAddress2;
    const city = formData.companyCity || uiSettings.erpCity;
    const state = formData.companyState || uiSettings.erpState;
    const pin = formData.companyPinCode || uiSettings.erpPinCode;
    const gst = formData.companyGst || uiSettings.erpGstNumber;
    const phone = formData.companyPhone || uiSettings.erpContactNumber;
    const email = formData.companyEmail || uiSettings.erpEmail;
    const web = formData.companyWebsite || uiSettings.erpWebsite;

    return (
      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-slate-900 p-0 m-0 font-sans">
        <div className="p-[10mm] relative min-h-[297mm] flex flex-col">
          {/* Watermark Node */}
          {logo && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] z-0">
               <img src={logo} alt="" className="w-[120mm] h-[120mm] object-contain grayscale" />
            </div>
          )}

          {/* Institutional Header (3-Column Matrix) */}
          <header className="relative z-10 flex justify-between items-start mb-6">
             <div className="flex gap-6 items-start">
                {logo && (
                  <div className="w-28 h-28 flex items-center justify-center shrink-0 border border-slate-100 p-2">
                     <img src={logo} alt="Logo" className="max-h-full max-w-full object-contain" />
                  </div>
                )}
                <div className="space-y-0.5">
                   <h1 className="text-xl font-black uppercase leading-none text-slate-950">{cName}</h1>
                   <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{tagline}</p>
                   <div className="text-[8px] text-slate-600 uppercase mt-3 leading-relaxed space-y-0.5">
                      <p>{l1}{l2 ? `, ${l2}` : ''}</p>
                      <p>{city}, {state} {pin}</p>
                      <p className="font-black text-slate-950 mt-1">GSTIN: {gst}</p>
                      <p className="mt-1">{phone}</p>
                      <div className="flex gap-2 items-center">
                         <span className="text-blue-600 font-bold">{web}</span>
                         <span className="text-slate-300">|</span>
                         <span>{email}</span>
                      </div>
                   </div>
                </div>
             </div>

             <div className="text-right flex flex-col items-end">
                <h2 className="text-sm font-black uppercase tracking-[0.2em] text-slate-950 mb-4">QUOTATION</h2>
                <div className="text-[9px] font-bold uppercase text-slate-400 space-y-1">
                   <p>DOCUMENT NO. : <span className="text-slate-900 font-code font-black">FY{getFinancialYear().slice(-5)}-{formData.number}</span></p>
                   <p>DOCUMENT DATE : <span className="text-slate-900">{formData.date}</span></p>
                   <p>VALID UNTIL : <span className="text-purple-600 font-black">{formData.dueDate || '---'}</span></p>
                </div>
             </div>
          </header>

          <div className="w-full h-px bg-slate-200 mb-6" />

          {/* Customer & Dispatch Nodes */}
          <div className="grid grid-cols-2 gap-10 mb-8 px-1">
             <div className="space-y-2">
                <div className="flex items-center gap-2">
                   <div className="w-1 h-3 bg-purple-500" />
                   <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Bill To / Customer Details</h4>
                </div>
                <div className="space-y-1">
                   <p className="text-xs font-black uppercase text-slate-950">{formData.customerName}</p>
                   <p className="text-[8px] font-bold text-slate-400 uppercase">GSTIN: {formData.gstNumber || '---'}</p>
                   <p className="text-[9px] text-slate-600 uppercase leading-relaxed pr-10">{formData.address}</p>
                </div>
             </div>
             <div className="space-y-2">
                <div className="flex items-center gap-2">
                   <div className="w-1 h-3 bg-purple-500" />
                   <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Ship To / Shipping Address</h4>
                </div>
                <div className="space-y-1">
                   <p className="text-[9px] text-slate-600 uppercase leading-relaxed">{formData.shipTo || formData.address}</p>
                </div>
             </div>
          </div>

          {/* Technical Product Matrix */}
          <div className="flex items-center gap-2 mb-3">
             <div className="w-1 h-3 bg-purple-500" />
             <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Technical Yield Matrix</h4>
          </div>

          <div className="border border-slate-200 overflow-hidden mb-8 flex-1">
             <table className="w-full border-collapse">
                <thead className="bg-[#1E293B] text-white">
                   <tr className="text-[8px] font-black uppercase tracking-widest text-center">
                      <th className="p-2 border-r border-white/10 w-10">SR.</th>
                      <th className="p-2 border-r border-white/10 text-left">Identity Protocol</th>
                      <th className="p-2 border-r border-white/10 w-24">HSN/SAC</th>
                      <th className="p-2 border-r border-white/10 w-12">QTY</th>
                      <th className="p-2 border-r border-white/10 w-16">UOM</th>
                      <th className="p-2 border-r border-white/10 w-24">RATE</th>
                      <th className="p-2 border-r border-white/10 w-16">GST %</th>
                      <th className="p-2 text-right pr-4 w-24">TOTAL</th>
                   </tr>
                </thead>
                <tbody>
                   {items.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-100 text-[9px] font-bold uppercase align-top">
                         <td className="p-3 border-r border-slate-100 text-center text-slate-300">{(idx + 1)}</td>
                         <td className="p-3 border-r border-slate-100">
                            <div className="space-y-2">
                               <p className="text-slate-900 font-black">{products.find(p=>p.id===item.productId)?.name || item.description}</p>
                               {item.imageUrl && (
                                 <div className="w-20 h-20 bg-slate-50 border border-slate-100 p-1 flex items-center justify-center overflow-hidden">
                                    <img src={item.imageUrl} className="max-h-full max-w-full object-contain" />
                                 </div>
                               )}
                               <p className="text-[8px] text-slate-500 font-medium normal-case leading-relaxed">{item.description}</p>
                            </div>
                         </td>
                         <td className="p-3 border-r border-slate-100 text-center font-code text-slate-400">{item.hsn}</td>
                         <td className="p-3 border-r border-slate-100 text-center text-slate-950 font-black">{item.qty}</td>
                         <td className="p-3 border-r border-slate-100 text-center text-slate-600">{item.unit}</td>
                         <td className="p-3 border-r border-slate-100 text-center text-slate-950">₹ {item.price.toLocaleString()}</td>
                         <td className="p-3 border-r border-slate-100 text-center text-slate-600">{item.gstRate}%</td>
                         <td className="p-3 text-right pr-4 text-slate-950 font-black">₹ {item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                   ))}
                </tbody>
             </table>
          </div>

          {/* Commercial & Summary Footer Matrix */}
          <div className="grid grid-cols-12 gap-8 mt-auto pt-6 border-t border-slate-50">
             <div className="col-span-7 space-y-8">
                <div className="space-y-3">
                   <div className="flex items-center gap-2">
                      <div className="w-1 h-3 bg-purple-500" />
                      <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Commercial Terms</h4>
                   </div>
                   <div className="text-[8px] text-slate-500 font-medium leading-relaxed whitespace-pre-wrap pl-3">
                      {formData.terms}
                   </div>
                </div>

                <div className="space-y-3">
                   <div className="flex items-center gap-2">
                      <div className="w-1 h-3 bg-purple-500" />
                      <h4 className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Settlement & Bank Details</h4>
                   </div>
                   <div className="grid grid-cols-2 gap-x-6 gap-y-3 pl-3">
                      <div className="space-y-0.5">
                         <p className="text-[7px] font-bold text-slate-300 uppercase">Bank Name</p>
                         <p className="text-[9px] font-black text-slate-700 uppercase">{formData.erpBankName}</p>
                      </div>
                      <div className="space-y-0.5">
                         <p className="text-[7px] font-bold text-slate-300 uppercase">A/C Identifier</p>
                         <p className="text-[9px] font-black text-slate-700 uppercase font-code">{formData.erpBankAccountNumber}</p>
                      </div>
                      <div className="space-y-0.5">
                         <p className="text-[7px] font-bold text-slate-300 uppercase">IFSC Protocol</p>
                         <p className="text-[9px] font-black text-slate-700 uppercase font-code">{formData.erpBankIFSC}</p>
                      </div>
                   </div>
                </div>
             </div>

             <div className="col-span-5 space-y-6">
                <div className="p-6 bg-slate-50/50 border border-slate-100 rounded-none space-y-4">
                   <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
                      <span>Taxable Value</span>
                      <span className="text-slate-600">₹ {formData.items?.reduce((acc, i) => acc + i.total, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                   </div>
                   <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
                      <span>Transport</span>
                      <span className="text-slate-600">₹ {(formData.additionalCharges || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                   </div>
                   <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
                      <span>GST Matrix</span>
                      <span className="text-slate-600">₹ {formData.items?.reduce((acc, i) => acc + (i.total * i.gstRate / 100), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                   </div>
                   
                   <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                      <span className="text-xs font-black uppercase text-slate-900">Grand Total</span>
                      <span className="text-2xl font-display font-black text-[#001F3D]">₹ {formData.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                   </div>
                </div>

                <div className="space-y-1.5 pl-4">
                   <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest">Transcription Protocol</p>
                   <p className="text-[8px] font-black uppercase text-slate-900 leading-tight">{numberToWords(formData.amount || 0)}</p>
                </div>

                <div className="pt-8 flex flex-col items-center gap-4">
                   {formData.status === 'Completed' && formData.signatorySignature ? (
                     <div className="h-16 flex items-center justify-center">
                        <img src={formData.signatorySignature} alt="Authorized Signature" className="max-h-full object-contain" />
                     </div>
                   ) : (
                     <div className="h-16 flex items-center justify-center opacity-10">
                        <Lock className="h-6 w-6 text-slate-400" />
                     </div>
                   )}
                   <div className="w-full h-px bg-slate-300" />
                   <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Authorized Signatory</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const FullPageEditor = () => {
    const totalQuotationVal = useMemo(() => {
      return (formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0);
    }, [formData.items]);

    const totalTax = useMemo(() => {
      return (formData.items || []).reduce((acc, i) => acc + (i.total * (i.gstRate/100)), 0);
    }, [formData.items]);

    const grandTotal = useMemo(() => {
      let total = totalQuotationVal + totalTax;
      total += (formData.additionalCharges || 0);
      total += (formData.tcsAmount || 0);
      total -= (formData.discountTotal || 0);
      if (formData.isRoundOffActive) {
        return Math.round(total);
      }
      return total;
    }, [totalQuotationVal, totalTax, formData.additionalCharges, formData.tcsAmount, formData.discountTotal, formData.isRoundOffActive]);

    const calculateLineTotal = (item: Partial<BillingLineItem>) => {
      const qty = item.qty || 0;
      const price = item.price || 0;
      const disc = item.discount || 0;
      const gross = qty * price;
      const discountAmt = item.discountType === 'percentage' ? (gross * disc / 100) : disc;
      return gross - discountAmt;
    };

    const handleUpdateItem = (idx: number, updates: Partial<BillingLineItem>) => {
      const newItems = [...(formData.items || [])];
      const updatedItem = { ...newItems[idx], ...updates };
      updatedItem.total = calculateLineTotal(updatedItem);
      newItems[idx] = updatedItem as BillingLineItem;
      setFormData({ ...formData, items: newItems });
    };

    const handleAddItem = () => {
      const newItem: BillingLineItem = {
        id: Math.random().toString(36).substr(2, 9),
        description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage', gstRate: 18, total: 0
      };
      setFormData({ ...formData, items: [...(formData.items || []), newItem] });
    };

    const handleRemoveItem = (idx: number) => {
      if (window.confirm("Are you sure you want to remove this item from the quotation?")) {
        const newItems = (formData.items || []).filter((_, i) => i !== idx);
        setFormData({ ...formData, items: newItems });
      }
    };

    const handleImageUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        if (file.size > IMAGE_SIZE_LIMIT) {
          toast({ variant: "destructive", title: "Matrix Overflow", description: "Technical attachment exceeds 200KB limit." });
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          handleUpdateItem(idx, { imageUrl: reader.result as string });
          toast({ title: "Attachment Cached", description: "Technical blueprint initialized for line item." });
        };
        reader.readAsDataURL(file);
      }
    };

    const canApprove = useMemo(() => {
      const isMaster = currentUser === 'admin-master-node' || currentUser === 'Master Admin';
      if (isMaster) return true;
      if (activeTab === 'quotation') {
        return permissions['approve-quotation'] === 'full' || permissions['billing'] === 'full';
      }
      return permissions['billing'] === 'full';
    }, [activeTab, permissions, currentUser]);

    // Header logic: pull from form snapshot (historical) or uiSettings (new)
    const logo = formData.companyLogo || uiSettings.brandLogo;
    const cName = formData.companyName || uiSettings.erpCompanyName;
    const tagline = formData.companyTagline || uiSettings.erpTagline;
    const l1 = formData.companyAddress || uiSettings.erpAddress;
    const l2 = formData.companyAddress2 || uiSettings.erpAddress2;
    const city = formData.companyCity || uiSettings.erpCity;
    const state = formData.companyState || uiSettings.erpState;
    const pin = formData.companyPinCode || uiSettings.erpPinCode;
    const gst = formData.companyGst || uiSettings.erpGstNumber;
    const phone = formData.companyPhone || uiSettings.erpContactNumber;
    const phone2 = formData.companyPhone2 || uiSettings.erpSecondaryContact;
    const email = formData.companyEmail || uiSettings.erpEmail;
    const web = formData.companyWebsite || uiSettings.erpWebsite;

    return (
      <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen animate-in fade-in duration-300 pb-20 font-body">
        <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => setIsRecordFormOpen(false)} className="text-white hover:bg-white/10 rounded-full h-10 w-10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                {formData.parentNumber ? `Revision ${formData.revisionNumber}` : 'Original Protocol'}
              </span>
              <h2 className="text-lg font-display font-bold uppercase leading-none">{activeTab.replace('_', ' ')} Registry</h2>
            </div>
          </div>
          <div className="flex gap-3">
             <Button variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-xl px-6 h-10 font-bold uppercase text-[9px] tracking-widest" onClick={() => setIsRecordFormOpen(false)}>Back</Button>
             <Button disabled={isGeneratingPDF} className="bg-[#00E5A8] hover:bg-emerald-600 text-[#001F3D] h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleExportPDF}>
               {isGeneratingPDF ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} EXPORT MATRIX
             </Button>
             {!readOnly && (
               <Button className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl" onClick={handleSave}>
                 <Save className="h-4 w-4 mr-2" /> Save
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
                         {l2 && <p>{l2}</p>}
                         <p>{city}, {state} {pin}</p>
                         {gst && <p className="font-black text-[#001F3D] pt-2">GSTIN: {gst}</p>}
                      </div>
                   </div>
                </div>
                <div className="text-right space-y-1 mt-2 md:mt-0 shrink-0">
                   <div className="space-y-0.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contact: <span className="text-slate-900">{phone || '---'}</span></p>
                      {phone2 && <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Alt: <span className="text-slate-900">{phone2}</span></p>}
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
                      setFormData({ 
                        ...formData, 
                        customerId: id, 
                        customerName: c?.name || '', 
                        contactPerson: c?.contactPerson || '', 
                        phoneNo: c?.contactNumber || '', 
                        gstNumber: c?.gstNumber || '',
                        address: c?.address || '',
                        shipTo: c?.shippingAddress || c?.address || '',
                        shippingSameAsBilling: true
                      }); 
                    }}>
                      <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                        <SelectValue placeholder="Identify Account..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                        {customers.map(c => <SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase py-3">{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400">GSTIN / Tax ID</Label>
                    <Input readOnly={readOnly} className="h-10 bg-slate-50 dark:bg-slate-900 border-none rounded-lg text-xs font-bold uppercase font-code" value={formData.gstNumber} onChange={(e)=>setFormData({...formData, gstNumber: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Primary Contact</Label>
                    <Input readOnly={readOnly} className="h-10 bg-slate-50 dark:bg-slate-900 border-none rounded-lg text-xs font-bold uppercase" value={formData.contactPerson} onChange={(e)=>setFormData({...formData, contactPerson: e.target.value})} />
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
                        setFormData({...formData, ...updates});
                      }} 
                      disabled={readOnly} 
                      className="scale-75"
                    />
                 </div>
               </div>
               <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Billing Destination</Label>
                    <Textarea 
                      readOnly={readOnly} 
                      className="bg-slate-50 border-none rounded-xl text-xs min-h-[60px] font-medium uppercase shadow-inner" 
                      value={formData.address} 
                      onChange={(e)=>{
                        const val = e.target.value;
                        const updates: any = { address: val };
                        if (formData.shippingSameAsBilling) updates.shipTo = val;
                        setFormData({...formData, ...updates});
                      }} 
                    />
                  </div>
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Dispatch Destination</Label>
                    <Textarea 
                      readOnly={readOnly || formData.shippingSameAsBilling} 
                      className={cn(
                        "border-none rounded-xl text-xs min-h-[60px] font-medium uppercase shadow-inner transition-all", 
                        formData.shippingSameAsBilling ? "bg-slate-100/50 text-slate-400" : "bg-slate-50 text-slate-700"
                      )} 
                      value={formData.shipTo} 
                      onChange={(e)=>setFormData({...formData, shipTo: e.target.value})} 
                    />
                  </div>
               </div>
            </Card>

            <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
               <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Document Metadata</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Doc. Number<span className="text-red-500">*</span></Label>
                    <Input readOnly={readOnly} className="h-10 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold text-center font-code" value={formData.number} onChange={(e)=>setFormData({...formData, number: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Issue Date</Label>
                    <DatePicker disabled={readOnly} value={formData.date} onChange={(val)=>setFormData({...formData, date: val})} className="h-10" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Valid Up To</Label>
                    <DatePicker disabled={readOnly} value={formData.dueDate} onChange={(val)=>setFormData({...formData, dueDate: val})} className="h-10" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400">Status Protocol</Label>
                    <Select disabled={readOnly} value={formData.status} onValueChange={(val)=> {
                      const updates: any = { status: val };
                      if (val === 'Completed' && uiSettings.autoApplySignature && !formData.signatorySignature) {
                          updates.signatorySignature = uiSettings.signatorySignature;
                      }
                      setFormData({...formData, ...updates});
                    }}>
                      <SelectTrigger className="h-10 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase shadow-inner"><SelectValue /></SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                        {formData.type === 'quotation' ? (
                          <>
                            <SelectItem value="Draft" className="text-[10px] font-bold uppercase py-2">Draft</SelectItem>
                            <SelectItem value="Pending Approval" className="text-[10px] font-bold uppercase py-2">Pending Approval</SelectItem>
                            <SelectItem value="Completed" className="text-[10px] font-bold uppercase py-2" disabled={!canApprove}>Completed</SelectItem>
                            {formData.status === 'Pending' && <SelectItem value="Pending" className="text-[10px] font-bold uppercase py-2">Pending (Legacy)</SelectItem>}
                          </>
                        ) : (
                          <>
                            <SelectItem value="Pending" className="text-[10px] font-bold uppercase py-2">Pending</SelectItem>
                            <SelectItem value="Authorized" className="text-[10px] font-bold uppercase py-2">Authorized</SelectItem>
                            <SelectItem value="Paid" className="text-[10px] font-bold uppercase py-2">Settled</SelectItem>
                          </>
                        )}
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
                    <th className="py-3 px-4 w-24 text-center border-r dark:border-border">DISCOUNT (%)</th>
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
                               {item.imageUrl ? (
                                 <img src={item.imageUrl} alt="" className="max-h-full max-w-full object-contain" />
                               ) : (
                                 <LucideImage className="h-6 w-6 text-slate-200" />
                               )}
                               {!readOnly && (
                                 <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center no-print">
                                    <label className="cursor-pointer">
                                       <Upload className="h-4 w-4 text-white" />
                                       <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(idx, e)} />
                                    </label>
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
                          <SelectContent className="rounded-xl shadow-2xl border-slate-100">
                             {products.map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase py-2">{p.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Textarea 
                          readOnly={readOnly}
                          placeholder="Technical specification / description..."
                          className="min-h-[80px] bg-white border-slate-100 text-[10px] font-medium leading-relaxed resize-none focus-visible:ring-primary/20"
                          value={item.description}
                          onChange={(e) => handleUpdateItem(idx, { description: e.target.value })}
                        />
                      </td>

                      <td className="p-4 border-r dark:border-border"><Input readOnly className="border-none bg-transparent h-10 text-center text-[10px] font-code" value={item.hsn} /></td>
                      
                      <td className="p-4 border-r dark:border-border">
                        <Input readOnly={readOnly} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner" value={item.qty} onChange={(e) => handleUpdateItem(idx, { qty: Number(e.target.value) })} />
                      </td>
                      
                      <td className="p-4 border-r dark:border-border">
                        <Input readOnly={readOnly} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner" value={item.price} onChange={(e) => handleUpdateItem(idx, { price: Number(e.target.value) })} />
                      </td>

                      <td className="p-4 border-r dark:border-border">
                        <Input readOnly={readOnly} type="number" className="h-10 bg-emerald-50 border-none rounded-lg text-center text-[11px] font-black shadow-inner text-emerald-700" value={item.discount} onChange={(e) => handleUpdateItem(idx, { discount: Number(e.target.value) })} />
                      </td>

                      <td className="p-4 border-r dark:border-border">
                        <Select disabled={readOnly} value={item.gstRate.toString()} onValueChange={(val)=> handleUpdateItem(idx, { gstRate: Number(val) })}>
                            <SelectTrigger className="border-none bg-transparent h-10 text-[10px] font-bold text-center"><SelectValue /></SelectTrigger>
                            <SelectContent className="rounded-xl"><SelectItem value="0">0%</SelectItem><SelectItem value="5">5%</SelectItem><SelectItem value="12">12%</SelectItem><SelectItem value="18">18%</SelectItem><SelectItem value="28">28%</SelectItem></SelectContent>
                         </Select>
                      </td>
                      
                      <td className="p-4 text-right text-[11px] font-black text-[#001F3D] py-6 border-r dark:border-border">₹ {item.total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      
                      <td className="p-4 text-center no-print">
                         {!readOnly && (
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500 transition-all" onClick={() => handleRemoveItem(idx)}>
                              <Trash2 className="h-4 w-4" />
                           </Button>
                         )}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#FFFDE7] dark:bg-slate-800/80 border-t-2 border-[#001F3D] dark:border-primary font-black text-[10px] uppercase text-[#001F3D] dark:text-primary">
                    <td colSpan={4} className="py-4 px-6 text-right border-r dark:border-border">Total Matrix Yield</td>
                    <td className="text-center border-r dark:border-border">{(formData.items || []).reduce((acc, i) => acc + i.qty, 0)}</td>
                    <td className="border-r dark:border-border"></td>
                    <td className="border-r dark:border-border"></td>
                    <td className="text-center border-r dark:border-border">---</td>
                    <td className="text-right px-6 border-r dark:border-border">₹ {totalQuotationVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="no-print"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
               <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-6">
                  <div className="flex items-center justify-between">
                     <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Commercial Terms</h3>
                     <Badge variant="outline" className="bg-slate-50 border-slate-100 text-slate-400 font-bold text-[8px] uppercase">Institutional_Standard</Badge>
                  </div>
                  
                  <div className="space-y-6">
                     <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Select Template Matrix</Label>
                        <Select 
                          disabled={readOnly} 
                          value={formData.termsTemplateId || 'manual'} 
                          onValueChange={(id) => {
                            if (id === 'manual') {
                              setFormData({ ...formData, termsTemplateId: 'manual' });
                            } else {
                              const template = uiSettings.commercialTemplates?.find(t => t.id === id);
                              if (template) {
                                setFormData({ 
                                  ...formData, 
                                  termsTemplateId: id, 
                                  terms: template.content 
                                });
                              }
                            }
                          }}
                        >
                           <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                              <SelectValue placeholder="Identify Commercial Template..." />
                           </SelectTrigger>
                           <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                              <SelectItem value="manual" className="text-[10px] font-bold uppercase py-3">Manual Override / Custom</SelectItem>
                              {uiSettings.commercialTemplates?.filter(t => t.type === 'terms' && (t.documentGroup === activeTab || !t.documentGroup) && t.isActive !== false).map(t => (
                                <SelectItem key={t.id} value={t.id} className="text-[10px] font-bold uppercase py-3">{t.name}</SelectItem>
                              ))}
                           </SelectContent>
                        </Select>
                     </div>

                     <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Terms & Conditions Detail</Label>
                        <Textarea 
                           readOnly={readOnly} 
                           className="min-h-[160px] bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-medium leading-relaxed shadow-inner" 
                           value={formData.terms || ""} 
                           onChange={(e)=>setFormData({...formData, terms: e.target.value, termsTemplateId: 'manual'})} 
                        />
                     </div>
                  </div>
               </Card>

               <Card className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-6">
                  <div className="flex items-center gap-3">
                    <Landmark className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Bank Settlement Protocol</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-900/50 p-6 rounded-lg border border-slate-100 dark:border-border shadow-inner">
                     <div className="space-y-1">
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Beneficiary Name</p>
                        <p className="text-[11px] font-black text-slate-900 dark:text-white uppercase">{formData.erpBankAccountHolder || '---'}</p>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Bank Name</p>
                        <p className="text-[11px] font-black text-slate-900 dark:text-white uppercase">{formData.erpBankName || '---'}</p>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Account Identifier</p>
                        <p className="text-[11px] font-black text-[#001F3D] dark:text-primary font-code">{formData.erpBankAccountNumber || '---'}</p>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">IFSC / Branch</p>
                        <p className="text-[11px] font-black text-slate-900 dark:text-white uppercase">{formData.erpBankIFSC || '---'} • {formData.erpBankBranch || '---'}</p>
                     </div>
                  </div>
               </Card>
            </div>
            
            <div className="lg:col-span-5 space-y-6">
               <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl">
                  <div className="space-y-4">
                     <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase"><span>Sub Total (Excl. Tax)</span><span>₹ {totalQuotationVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                     <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase"><span>GST Matrix Total</span><span>₹ {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                     <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-4 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary">
                        <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">Grand Total</span>
                        <span className="text-xl font-display font-black text-[#001F3D] dark:text-primary mr-4">₹ {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                     </div>
                     <div className="pt-4 space-y-1">
                        <p className="text-[9px] font-black uppercase text-slate-300 tracking-widest">Transcription</p>
                        <p className="text-[10px] font-black uppercase text-[#001F3D] dark:text-primary leading-tight">{numberToWords(grandTotal)}</p>
                     </div>
                  </div>
               </Card>

               <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl flex flex-col items-center text-center space-y-6 group">
                  <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Authorized Signatory</p>
                  <div className="h-24 w-full flex items-center justify-center border-2 border-dashed border-slate-100 dark:border-border rounded-xl relative overflow-hidden bg-slate-50/50">
                     {formData.status === 'Completed' ? (
                       formData.signatorySignature ? (
                         <img src={formData.signatorySignature} alt="Authorized Signature" className="max-h-full max-w-full object-contain p-2" />
                       ) : (
                         <span className="text-[9px] font-bold text-slate-300 uppercase">Seal Metadata Missing</span>
                       )
                     ) : (
                       <div className="flex flex-col items-center gap-2 opacity-30">
                          <Lock className="h-6 w-6 text-slate-400" />
                          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Signature Locked Pending Approval</span>
                       </div>
                     )}
                  </div>
                  <div className="space-y-1">
                     <p className="text-[12px] font-black uppercase text-[#001F3D] dark:text-white">{formData.signatoryName || '---'}</p>
                     <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{formData.signatoryDesignation || '---'}</p>
                  </div>
               </Card>
            </div>
          </div>
        </div>
        <PrintMatrixNode />
      </div>
    );
  };

  const AnalyticsView = () => (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="p-8 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2rem] flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '40px 40px' }} />
          <div>
            <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.4em] mb-3">Global Health Node</p>
            <h3 className="text-3xl font-display font-black uppercase tracking-tight">Institutional Yield</h3>
          </div>
          <div className="flex items-center gap-6 mt-10">
            <div className="relative h-24 w-24 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="40" stroke="rgba(255,255,255,0.05)" strokeWidth="8" fill="transparent" />
                <circle cx="48" cy="48" r="40" stroke="#00E5A8" strokeWidth="8" fill="transparent" strokeDasharray="251.2" strokeDashoffset={251.2 - (251.2 * biMetrics.healthScore / 100)} strokeLinecap="round" />
              </svg>
              <span className="absolute text-2xl font-display font-black">{biMetrics.healthScore}%</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-[#00E5A8]" /><span className="text-[10px] font-bold text-white/60">Performance</span></div>
              <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-blue-400" /><span className="text-[10px] font-bold text-white/60">Reliability</span></div>
            </div>
          </div>
        </Card>
        
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
           {[
             { label: 'MTD Billing', val: `₹ ${(biMetrics.actualBillingAchieved / 100000).toFixed(1)}L`, percent: biMetrics.achievementPercent, color: 'text-emerald-500' },
             { label: 'Collection Rate', val: `₹ ${(biMetrics.collected / 100000).toFixed(1)}L`, percent: biMetrics.collectionAchievement, color: 'text-blue-500' },
             { label: 'Target Deficit', val: `₹ ${((biMetrics.monthlyBillingTarget - biMetrics.actualBillingAchieved) / 100000).toFixed(1)}L`, percent: 100 - biMetrics.achievementPercent, color: 'text-orange-500' },
           ].map(item => (
             <Card key={item.label} className="p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-2xl flex flex-col justify-between group hover:border-primary/20 transition-all">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{item.label}</p>
                <p className={cn("text-2xl font-display font-black mt-1", item.color)}>{item.val}</p>
                <div className="mt-4 space-y-1.5">
                   <div className="flex justify-between items-center text-[7px] font-black uppercase"><span className="text-slate-400">Achievement</span><span className="text-slate-600">{Math.round(item.percent)}%</span></div>
                   <div className="h-1 bg-slate-50 dark:bg-slate-800 rounded-full overflow-hidden"><div className={cn("h-full", item.color.replace('text-', 'bg-'))} style={{ width: `${Math.min(item.percent, 100)}%` }} /></div>
                </div>
             </Card>
           ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700">
      {isRecordFormOpen ? <FullPageEditor /> : (
        <div className="space-y-8">
          {activeTab === 'dashboard' ? <AnalyticsView /> : 
           activeTab === 'product-master' ? <div className="space-y-8">
              <Card className="p-0 border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-2xl overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-slate-900 border-b">
                    <TableRow className="hover:bg-transparent"><TableHead className="px-8">Identity</TableHead><TableHead>Classification</TableHead><TableHead>HSN/SAC</TableHead><TableHead className="text-right px-8">Rate (₹)</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>{products.map(p => (
                    <TableRow key={p.id} className="h-20 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      <TableCell className="px-8"><div className="flex flex-col"><span className="text-sm font-bold uppercase">{p.name}</span><span className="text-[9px] text-slate-400 font-code">{p.code}</span></div></TableCell>
                      <TableCell><Badge variant="outline" className="text-[8px] uppercase">{p.type}</Badge></TableCell>
                      <TableCell className="font-code text-xs">{p.hsn}</TableCell>
                      <TableCell className="text-right px-8 font-display font-bold text-primary">₹ {p.saleRate.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}</TableBody>
                </Table>
              </Card>
           </div> : (
            <div className="space-y-8">
              <div className="flex justify-between items-end gap-4">
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-2xl"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {activeTab}s</p><p className="text-2xl font-display font-black text-[#001F3D] dark:text-white">{filteredRecords.length}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-2xl"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Valuation</p><p className="text-2xl font-display font-black text-emerald-600">₹ {filteredRecords.reduce((acc, r) => acc + (r.amount || 0), 0).toLocaleString()}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-2xl"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Protocol</p><p className="text-2xl font-display font-black text-orange-500">{filteredRecords.filter(r => r.status === 'Pending' || r.status === 'Draft' || r.status === 'Pending Approval').length}</p></Card>
                    <Card className="p-6 bg-white dark:bg-card border-none shadow-sm rounded-2xl"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Settled Nodes</p><p className="text-2xl font-display font-black text-blue-500">{filteredRecords.filter(r => r.status === 'Paid' || r.status === 'Authorized' || r.status === 'Completed').length}</p></Card>
                 </div>
                 {!readOnly && (
                   <Button className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 px-8" onClick={() => handleOpenForm(activeTab)}>
                      <Plus className="h-4 w-4" /> NEW {activeTab.toUpperCase()}
                   </Button>
                 )}
              </div>

              <Card className="p-4 bg-white dark:bg-card border-slate-200 dark:border-border rounded-2xl flex gap-4">
                 <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="SEARCH NUMBER OR CUSTOMER..." className="h-12 pl-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-[10px] font-black uppercase" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
                 <Button variant="outline" className="h-12 px-6 rounded-xl font-bold uppercase text-[9px] gap-2"><Download className="h-4 w-4" /> Export Ledger</Button>
              </Card>

              <Card className="overflow-hidden border-none bg-white dark:bg-card shadow-sm rounded-2xl">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-slate-900">
                    <TableRow className="hover:bg-transparent"><TableHead className="px-8 py-5 font-black text-[9px] uppercase">Document Node</TableHead><TableHead className="font-black text-[9px] uppercase">Identity Account</TableHead><TableHead className="text-right font-black text-[9px] uppercase">Grand Total</TableHead><TableHead className="text-center font-black text-[9px] uppercase">State</TableHead><TableHead className="text-right px-8 font-black text-[9px] uppercase">Action</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>{filteredRecords.map(r => (
                    <TableRow key={r.id} className="h-20 border-b border-slate-50 dark:border-border hover:bg-slate-50/30 transition-all group">
                      <TableCell className="px-8"><div className="flex flex-col"><span className="text-xs font-bold text-primary font-code">{r.number}</span><span className="text-[9px] text-slate-400 font-bold uppercase">{r.date}</span></div></TableCell>
                      <TableCell><span className="text-sm font-black text-[#001F3D] dark:text-white uppercase tracking-tight">{r.customerName}</span></TableCell>
                      <TableCell className="text-right font-display font-black text-sm px-6">₹ {r.amount?.toLocaleString()}</TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-black uppercase px-4 py-1.5 rounded-full border-slate-100">{r.status}</Badge></TableCell>
                      <TableCell className="text-right px-8">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                             <DropdownMenuItem onClick={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit3 className="h-4 w-4" /> Open / Edit</DropdownMenuItem>
                             {r.type === 'quotation' && (
                               <>
                                 <DropdownMenuItem onClick={() => handleCreateRevision(r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><RefreshCw className="h-4 w-4" /> Create Revision</DropdownMenuItem>
                                 <DropdownMenuItem onClick={() => { setHistoryBaseNumber(r.parentNumber || r.number); setIsHistoryOpen(true); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><RevisionIcon className="h-4 w-4" /> Revision History</DropdownMenuItem>
                               </>
                             )}
                             <DropdownMenuSeparator />
                             <DropdownMenuItem onClick={() => {
                                setFormData(r);
                                setTimeout(() => handleExportPDF(), 100);
                             }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><FileDown className="h-4 w-4" /> Export PDF</DropdownMenuItem>
                             <DropdownMenuSeparator />
                             <DropdownMenuItem onClick={() => onDeleteRecord(r.id)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}</TableBody>
                </Table>
              </Card>
            </div>
          )}
        </div>
      )}
      <RevisionHistoryDialog />
    </div>
  );
}
