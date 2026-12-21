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

// --- DYNAMIC RENDERER BRIDGE ---

const DynamicA4Renderer = ({ record, layout, uiSettings }: { record: Partial<BillingRecord>, layout: PrintLayout, uiSettings: UISettings }) => {
  const totalAdditionalChargesValue = (record.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0);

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
      case 'docNumber': return <p className="font-code font-bold text-[#001F3D]">#{record.number?.split(' (PRO')[0] || record.id}</p>;
      case 'docDate': return <p className="font-bold text-slate-500 uppercase tracking-tighter">DATE: {record.date || record.startDate}</p>;
      case 'validityDate': return <p className="font-bold text-slate-500 uppercase tracking-tighter">VALID UNTIL: {record.dueDate || record.endDate || '---'}</p>;
      case 'billTo': return (
        <div className="space-y-1 text-slate-700 uppercase">
           <p className="text-[11px] font-black text-[#001F3D]">{record.customerName || record.customer}</p>
           <p className="text-[9px] font-medium leading-relaxed">{record.address}</p>
           <p className="text-[9px] font-black text-slate-900 mt-2">GST: {record.gstNumber || '---'}</p>
        </div>
      );
      case 'shipTo': return (
        <div className="space-y-1 text-slate-700 uppercase">
           <p className="text-[9px] font-medium leading-relaxed">{record.shipTo || record.address}</p>
        </div>
      );
      case 'productMatrix': 
        const isRevised = record.revisionNumber && parseInt(record.revisionNumber) > 0;
        return (
        <table className="w-full border-2 border-[#001F3D] border-collapse">
           <thead className="bg-[#001F3D] text-white">
              <tr className="text-[7px] font-black uppercase tracking-wider">
                 <th className="p-2 border-r border-white/10 text-center w-[10mm]">SR.</th>
                 <th className="p-2 border-r border-white/10 text-left">IDENTITY PROTOCOL & DESCRIPTION</th>
                 <th className="p-2 border-r border-white/10 text-center w-[20mm]">HSN/SAC</th>
                 <th className="p-2 border-r border-white/10 text-center w-[15mm]">GST %</th>
                 <th className="p-2 border-r border-white/10 text-center w-[12mm]">QTY</th>
                 {isRevised && <th className="p-2 border-r border-white/10 text-center w-[15mm]">DISCOUNT (%)</th>}
                 <th className="p-2 text-right w-[24mm] pr-4">RATE (₹)</th>
              </tr>
           </thead>
           <tbody>
              {(record.items || []).map((item, idx) => (
                <tr key={idx} className="border-t border-slate-100 text-[9px] font-bold break-inside-avoid">
                   <td className="text-center py-4 border-r border-slate-100 align-top text-slate-300">{idx+1}</td>
                   <td className="p-2 border-r border-slate-100">
                      <div className="flex flex-col gap-2 items-start">
                        <span className="text-[#001F3D] font-black uppercase leading-tight">{item.description}</span>
                        {item.imageUrl && (
                          <div className="w-[30mm] h-[25mm] bg-white border border-slate-100 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                            <img src={item.imageUrl} className="max-h-full max-w-full object-contain" alt="Product" />
                          </div>
                        )}
                        {item.note && <span className="text-[7px] text-slate-500 font-medium normal-case whitespace-pre-wrap leading-relaxed">{item.note}</span>}
                      </div>
                   </td>
                   <td className="text-center font-code py-4 border-r border-slate-100 text-slate-500 align-top">{item.hsn}</td>
                   <td className="text-center py-4 border-r border-slate-100 text-slate-500 align-top">{item.gstRate}%</td>
                   <td className="text-center py-4 border-r border-slate-100 text-[#001F3D] align-top">{item.qty}</td>
                   {isRevised && <td className="text-center py-4 border-r border-slate-100 text-primary align-top">{item.discount}%</td>}
                   <td className="text-right pr-4 py-4 text-[#001F3D] align-top">₹ {item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                </tr>
              ))}
           </tbody>
        </table>
      );
      case 'billingDetails': return (
        <div className="space-y-1.5 text-right w-full">
          <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
            <span>SUBTOTAL (EXCL. TAX)</span>
            <span className="text-slate-700">₹ {record.subTotal?.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
          </div>
          
          {record.revisionNumber && parseInt(record.revisionNumber) > 0 && record.discountTotal ? (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-rose-500">
              <span>DISCOUNT</span>
              <span>- ₹ {record.discountTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          ) : null}

          {record.taxableValue !== undefined && (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
              <span>TAXABLE VALUE</span>
              <span className="text-slate-700">₹ {record.taxableValue.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          )}

          {record.cgst !== undefined && record.cgst > 0 && (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
              <span>CGST</span>
              <span className="text-slate-700">₹ {record.cgst.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          )}
          {record.sgst !== undefined && record.sgst > 0 && (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
              <span>SGST</span>
              <span className="text-slate-700">₹ {record.sgst.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          )}
          {record.id?.startsWith('QT-') || record.type === 'quotation' ? (
            record.igst !== undefined && record.igst > 0 && (
              <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
                <span>IGST</span>
                <span className="text-slate-700">₹ {record.igst.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
              </div>
            )
          ) : null}

          {(record.additionalChargesList || []).map((charge, idx) => (
            <div key={idx} className="flex justify-between gap-10 text-[9px] font-medium text-slate-500 italic">
              <span>{charge.type} {charge.description ? `(${charge.description})` : ''}</span>
              <span className="text-slate-700">₹ {charge.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          ))}

          {totalAdditionalChargesValue > 0 && (
            <div className="flex justify-between gap-10 text-[9px] font-black text-[#001F3D] border-t border-dotted border-slate-200 pt-1">
              <span>TOTAL ADDITIONAL CHARGES</span>
              <span>₹ {totalAdditionalChargesValue.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          )}

          <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
            <span>GST MATRIX TOTAL</span>
            <span className="text-slate-700">₹ {record.taxTotal?.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
          </div>

          <div className="border-y-2 border-[#001F3D] py-2 flex justify-between gap-10 text-lg font-display font-black text-[#001F3D] bg-[#FFFDE7] px-4 -mx-4">
            <span>GRAND TOTAL</span>
            <span>₹ {record.amount?.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
          </div>

          <div className="pt-2 text-left">
            <p className="text-[7px] font-black uppercase text-slate-300 tracking-[0.2em]">Amount In Words</p>
            <p className="text-[9px] font-black uppercase text-[#001F3D] leading-relaxed">{numberToWords(record.amount || 0)}</p>
          </div>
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
      case 'watermark': return <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0" style={{ opacity: layout.sections.find(s => s.id === 'watermark')?.opacity ?? 0.05 }}><img src={record.companyLogo || uiSettings.brandLogo} className="w-[120mm]" /></div>;
      case 'footer': return <div className="w-full text-center py-4 border-t border-slate-100"><p className="text-[7px] font-bold text-slate-300 uppercase tracking-[0.5em]">{record.companyName} • Institutional Fidelity v2.4</p></div>;
      default: return null;
    }
  };

  // PIVOT FLOW LOGIC: Handle dynamic height shifts for multi-page documents
  const matrixSection = layout.sections.find(s => s.id === 'productMatrix');
  const pivotY = matrixSection?.y || 120;
  const matrixOrigHeight = matrixSection?.height || 50;
  const matrixBottom = pivotY + matrixOrigHeight;

  const topSections = layout.sections.filter(s => s.visible && s.id !== 'productMatrix' && s.id !== 'watermark' && s.id !== 'footer' && s.y < pivotY);
  const bottomSections = layout.sections.filter(s => s.visible && s.id !== 'productMatrix' && s.id !== 'watermark' && s.id !== 'footer' && s.y >= pivotY);
  const staticSections = layout.sections.filter(s => (s.id === 'watermark' || s.id === 'footer') && s.visible);

  return (
    <div className={cn("relative bg-white mx-auto flex flex-col", layout.orientation === 'landscape' ? "w-[297mm]" : "w-[210mm]")} style={{ minHeight: layout.orientation === 'landscape' ? '210mm' : '297mm' }}>
       <style dangerouslySetInnerHTML={{ __html: `
         @media print {
           table { width: 100%; border-collapse: collapse; }
           thead { display: table-header-group; }
           tr { break-inside: avoid; }
           .absolute { position: absolute !important; }
           .relative { position: relative !important; }
         }
       `}} />

       {/* Background / Static Nodes */}
       {staticSections.map(section => (
         <div 
           key={section.id} 
           className="absolute overflow-hidden"
           style={{ 
             left: `${section.x}mm`, top: `${section.y}mm`, width: `${section.width}mm`, height: `${section.height || 10}mm`,
             textAlign: section.textAlign, fontSize: `${section.fontSize}pt`, fontWeight: section.fontWeight,
             opacity: section.id === 'watermark' ? (section.opacity ?? 0.05) : 1, zIndex: section.id === 'watermark' ? 0 : 50
           }}
         >
            {getSectionContent(section.id)}
         </div>
       ))}

       {/* HEADER MATRIX (Static position block) */}
       <div className="relative w-full shrink-0" style={{ height: `${pivotY}mm` }}>
          {topSections.map(section => (
            <div 
              key={section.id} 
              className="absolute overflow-hidden"
              style={{ 
                left: `${section.x}mm`, top: `${section.y}mm`, width: `${section.width}mm`, height: `${section.height || 10}mm`,
                textAlign: section.textAlign, fontSize: `${section.fontSize}pt`, fontWeight: section.fontWeight
              }}
            >
              {getSectionContent(section.id)}
            </div>
          ))}
       </div>

       {/* DYNAMIC PRODUCT MATRIX (Relative flow block) */}
       {matrixSection && (
         <div 
           className="relative shrink-0" 
           style={{ 
             marginLeft: `${matrixSection.x}mm`, 
             width: `${matrixSection.width}mm`,
             minHeight: `${matrixSection.height}mm`,
             marginBottom: '10mm'
           }}
         >
            {getSectionContent('productMatrix')}
         </div>
       )}

       {/* FOOTER MATRIX (Follows dynamic matrix in flow) */}
       <div className="relative w-full flex-1">
          {bottomSections.map(section => (
            <div 
              key={section.id} 
              className="absolute overflow-hidden"
              style={{ 
                left: `${section.x}mm`, 
                top: `${section.y - matrixBottom}mm`, // Relative offset from original design matrix end
                width: `${section.width}mm`, 
                height: `${section.height || 10}mm`,
                textAlign: section.textAlign, 
                fontSize: `${section.fontSize}pt`, 
                fontWeight: section.fontWeight 
              }}
            >
              {getSectionContent(section.id)}
            </div>
          ))}
       </div>
    </div>
  );
};

// --- SUB-COMPONENTS ---

const RevisionHistoryDialog = ({ 
  historyBaseNumber, isHistoryOpen, setIsHistoryOpen, records, handleOpenForm 
}: { 
  historyBaseNumber: string | null, isHistoryOpen: boolean, setIsHistoryOpen: (b: boolean) => void, records: BillingRecord[], handleOpenForm: (type: string, record: BillingRecord) => void 
}) => {
  const revisions = useMemo(() => {
    if (!historyBaseNumber) return [];
    return records
      .filter(r => r.number === historyBaseNumber || r.parentNumber === historyBaseNumber)
      .sort((a, b) => parseInt(b.revisionNumber || '0') - parseInt(a.revisionNumber || '0'));
  }, [historyBaseNumber, records]);

  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="max-w-2xl bg-white border-none shadow-2xl rounded-none p-0 overflow-hidden">
        <DialogHeader className="p-8 bg-slate-900 text-white flex flex-row items-center gap-6 shrink-0">
          <RevisionIcon className="h-10 w-10 text-primary" />
          <div>
            <DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">Revision Matrix Hub</DialogTitle>
            <DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Audit Trail for {historyBaseNumber}</DialogDescription>
          </div>
        </DialogHeader>
        <ScrollArea className="max-h-[500px]">
           <div className="p-8 space-y-4">
              {revisions.map((rev) => (
                <div key={rev.id} className="p-5 border border-slate-100 rounded-none bg-slate-50/50 flex justify-between items-center hover:bg-white transition-all group">
                   <div>
                      <Badge className="bg-[#001F3D] text-white border-none rounded-none px-2 py-0.5 text-[8px] font-black uppercase mb-1">R{rev.revisionNumber || '00'}</Badge>
                      <p className="text-xs font-bold text-slate-700 uppercase">Valuation: ₹ {rev.amount?.toLocaleString()}</p>
                      <p className="text-[8px] text-slate-400 font-bold uppercase mt-1">Sync Date: {rev.date}</p>
                   </div>
                   <button 
                    className="h-9 px-4 rounded-none font-black uppercase text-[8px] gap-2 opacity-0 group-hover:opacity-100 border border-slate-200 flex items-center hover:bg-slate-50 transition-all" 
                    onClick={() => { handleOpenForm(rev.type, rev); setIsHistoryOpen(false); }}
                   >
                      Restore Matrix <ChevronRight className="h-3 w-3" />
                   </button>
                </div>
              ))}
           </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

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
  printRef,
  activeDesignerTemplate,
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
  printRef: React.RefObject<HTMLDivElement | null>;
  activeDesignerTemplate: PrintLayout | undefined;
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
                <div className="text-[8px] text-slate-500 max-w-[100mm] mt-4 font-medium uppercase leading-relaxed space-y-0.5">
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
                {!readOnly && <Button variant="ghost" size="sm" onClick={handleAddCharge} className="h-7 text-[8px] font-black uppercase text-primary gap-1.5 hover:bg-primary/10"><PlusCircle className="h-3.5 w-3.5" /> Add Charge</Button>}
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
                    <div className="pt-1.5 flex flex-wrap gap-x-4 gap-y-0.5">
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
                      <td className="p-2 border-r border-slate-100">
                        <div className="flex flex-col gap-2 items-start">
                            <p className="text-[10px] font-black uppercase text-[#001F3D] leading-tight">{item.description}</p>
                            {item.imageUrl && <div className="w-[30mm] h-[25mm] bg-white border p-0.5 shrink-0 flex items-center justify-center overflow-hidden"><img src={item.imageUrl} className="max-w-full max-h-full object-contain" alt="Product" /></div>}
                            {item.note && <p className="text-[7px] text-slate-500 font-medium normal-case whitespace-pre-wrap leading-relaxed">{item.note}</p>}
                        </div>
                      </td>
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] font-code font-bold text-slate-500">{item.hsn}</td>
                      <td className="p-2 border-r border-slate-100 text-center text-[10px] font-black">{item.qty}</td>
                      <td className="p-2 border-r border-slate-100 text-right text-[10px] font-bold">{item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] font-bold text-slate-400">{item.gstRate}%</td>
                      {showDiscount && <td className="p-2 border-r border-white/10 text-center text-[9px] font-bold text-primary">{item.discount}%</td>}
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
    </div>
  );
};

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
  jobWorks?: JobWork[];
  onNavigateToJobWork?: (id: string) => void;
  onNavigateToWorkOrder?: (data: any) => void;
}

export function BillingManagement({ 
  currentUser, customers, vendors, records, orders, users, inventory, products, permissions, 
  onSaveRecord, onDeleteRecord, uiSettings, initialTab = 'invoice',
  jobWorks = [], onNavigateToJobWork, onNavigateToWorkOrder
}: BillingManagementProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyBaseNumber, setHistoryBaseNumber] = useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<BillingRecord | null>(null);
  const [deleteStep, setDeleteStep] = useState(1);
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);

  const [formData, setFormData] = useState<Partial<BillingRecord>>({
    id: '', type: 'invoice', customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
    number: '', status: 'Pending', items: [], subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0,
    roundOff: 0, notes: '', terms: '', quotationId: '', poId: '', poNumber: '', referenceNumber: '', deliveryMode: '',
    placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
    revCharge: 'No', isRoundOffActive: false, tcsRate: 0, tcsAmount: 0
  });

  const activeDesignerTemplate = useMemo(() => {
    const docType = activeTab === 'invoice' ? 'invoice' : activeTab;
    return uiSettings.allLayouts?.find(l => l.documentType === docType && l.status === 'Active');
  }, [uiSettings.allLayouts, activeTab]);

  const totalQuotationVal = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total || 0), 0);
  }, [formData.items]);

  const totalTax = useMemo(() => {
    return (formData.items || []).reduce((acc, i) => acc + (i.total * (i.gstRate/100)), 0);
  }, [formData.items]);

  const totalAdditionalChargesValue = (formData.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0);

  const grandTotal = useMemo(() => {
    let total = totalQuotationVal + totalTax + totalAdditionalChargesValue;
    if (formData.isRoundOffActive) return Math.round(total);
    return total;
  }, [totalQuotationVal, totalTax, totalAdditionalChargesValue, formData.isRoundOffActive]);

  const showDiscount = activeTab === 'quotation' || activeTab === 'invoice';

  const handleOpenForm = (type: string, record?: BillingRecord) => {
    if (record) {
      setEditingRecordId(record.id);
      setFormData(record);
    } else {
      setEditingRecordId(null);
      const prefix = DOCUMENT_TYPES.find(t=>t.id===type)?.prefix || 'DOC';
      setFormData({
        id: `REC-${Date.now()}`, type, customerName: '', customerId: '', date: new Date().toISOString().split('T')[0],
        number: `${prefix}-${Date.now().toString().slice(-4)}`, status: 'Pending', 
        items: [{ id: '1', description: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage', gstRate: 18, total: 0 }],
        subTotal: 0, amount: 0, taxTotal: 0, discountTotal: 0, additionalCharges: 0, roundOff: 0, notes: '', terms: '', quotationId: '',
        placeOfSupply: '', shipTo: '', distanceEWay: '', challanNo: '', challanDate: '', lrNo: '', contactPerson: '', phoneNo: '', gstNumber: '',
        revCharge: 'No', isRoundOffActive: false, tcsRate: 0, tcsAmount: 0,
        companyName: uiSettings.erpCompanyName, companyTagline: uiSettings.erpTagline, companyAddress: uiSettings.erpAddress, companyGst: uiSettings.erpGstNumber, companyLogo: uiSettings.brandLogo, erpBankName: uiSettings.erpBankName, erpBankAccountNumber: uiSettings.erpBankAccountNumber, erpBankIFSC: uiSettings.erpBankIFSC, erpBankAccountHolder: uiSettings.erpBankAccountHolder, signatoryName: uiSettings.signatoryName, signatoryDesignation: uiSettings.signatoryDesignation, signatorySignature: uiSettings.signatorySignature
      });
    }
    setIsRecordFormOpen(true);
  };

  const executeSave = async () => {
    if (!formData.customerId || !formData.number) return;
    setIsSaving(true);
    const finalRecord = { ...formData, subTotal: totalQuotationVal, taxTotal: totalTax, amount: grandTotal } as BillingRecord;
    onSaveRecord(finalRecord);
    setIsSaving(false);
    setIsRecordFormOpen(false);
  };

  const handleExportPDF = async () => {
    const element = printRef.current;
    if (!element) return;
    setIsGeneratingPDF(true);
    element.classList.remove('hidden');
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${formData.number}.pdf`);
    } finally {
      element.classList.add('hidden');
      setIsGeneratingPDF(false);
    }
  };

  const handleVerifyPassword = () => {
    setIsVerifyingPassword(true);
    setTimeout(() => {
       if (passwordAttempt === 'admin123') {
          setDeleteStep(3);
       } else {
          toast({ variant: "destructive", title: "Auth Failed" });
       }
       setIsVerifyingPassword(false);
    }, 500);
  };

  const handleFinalDelete = () => {
    if (recordToDelete) {
       onDeleteRecord(recordToDelete.id);
       setIsDeleteModalOpen(false);
    }
  };

  const handleRegistryPrint = (record: BillingRecord) => {
    setFormData(record);
    setTimeout(async () => {
      const element = printRef.current;
      if (!element) return;
      element.classList.remove('hidden');
      window.print();
      element.classList.add('hidden');
    }, 100);
  };

  const handleRegistryExportPDF = (record: BillingRecord) => {
    setFormData(record);
    setTimeout(async () => {
      const element = printRef.current;
      if (!element) return;
      element.classList.remove('hidden');
      try {
        const canvas = await html2canvas(element, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${record.number}.pdf`);
      } finally {
        element.classList.add('hidden');
      }
    }, 100);
  };

  const handleOpenDelete = (r: BillingRecord) => {
    setRecordToDelete(r);
    setDeleteStep(1);
    setIsDeleteModalOpen(true);
  };

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const isTab = r.type === activeTab;
      if (!isTab) return false;
      const matchesSearch = (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [records, activeTab, searchTerm]);

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700">
      {isRecordFormOpen ? (
        <FullPageEditor 
          formData={formData} 
          setFormData={setFormData} 
          readOnly={permissions[activeTab] === 'read'} 
          isGeneratingPDF={isGeneratingPDF} 
          handleExportPDF={handleExportPDF} 
          handleSave={executeSave} 
          handleSaveAndPrint={() => { executeSave().then(handleExportPDF); }} 
          customers={customers} 
          products={products} 
          uiSettings={uiSettings} 
          activeTab={activeTab} 
          isSaving={isSaving} 
          totalQuotationVal={totalQuotationVal} 
          totalTax={totalTax} 
          totalAdditionalChargesValue={totalAdditionalChargesValue} 
          grandTotal={grandTotal} 
          showDiscount={showDiscount} 
          setIsHistoryOpen={setIsHistoryOpen} 
          setHistoryBaseNumber={setHistoryBaseNumber}
          printRef={printRef}
          activeDesignerTemplate={activeDesignerTemplate}
        />
      ) : (
        <div className="p-8 space-y-8 no-print">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-display font-black text-[#001F3D] uppercase">{activeTab.replace('_', ' ')} Registry</h3>
            <Button onClick={() => handleOpenForm(activeTab)} className="bg-[#001F3D] text-white rounded-none h-11 px-8 font-bold uppercase text-[10px] shadow-xl flex gap-3"><Plus className="h-4 w-4" /> NEW {activeTab.toUpperCase()}</Button>
          </div>
          <Card className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-none">
             <Table>
                <TableHeader className="bg-slate-50/50">
                   <TableRow>
                    <TableHead className="px-8 py-5 text-[10px] font-bold uppercase">Identity Node</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase">Customer</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase">Amount</TableHead>
                    <TableHead className="text-center text-[10px] font-bold uppercase">Status</TableHead>
                    <TableHead className="text-right px-8">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                   {filteredRecords.map(r => (
                     <TableRow key={r.id} className="h-20 hover:bg-slate-50/50 transition-all group">
                        <TableCell className="px-8 font-code font-bold text-primary">{r.number}</TableCell>
                        <TableCell className="font-bold text-slate-700 uppercase">{r.customerName}</TableCell>
                        <TableCell className="text-right font-display font-bold">₹ {r.amount?.toLocaleString()}</TableCell>
                        <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-bold uppercase">{r.status}</Badge></TableCell>
                        <TableCell className="text-right px-8">
                           <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-none hover:bg-slate-100">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                                <DropdownMenuItem onClick={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer">
                                  <Edit3 className="h-4 w-4" /> OPEN / EDIT
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleRegistryExportPDF(r)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer">
                                  <FileDown className="h-4 w-4" /> CONVERT TO PDF
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleRegistryPrint(r)} className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer">
                                  <Printer className="h-4 w-4" /> PRINT
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => onNavigateToWorkOrder?.(r)} 
                                  className="text-[10px] font-bold uppercase py-3 gap-3 cursor-pointer"
                                  disabled={r.type !== 'quotation'}
                                >
                                  <Plus className="h-4 w-4" /> CREATE WORK ORDER
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleOpenDelete(r)} className="text-[10px] font-bold uppercase py-3 gap-3 text-red-600 cursor-pointer">
                                  <Trash2 className="h-4 w-4" /> DELETE
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                           </DropdownMenu>
                        </TableCell>
                     </TableRow>
                   ))}
                </TableBody>
             </Table>
          </Card>
        </div>
      )}
      <RevisionHistoryDialog historyBaseNumber={historyBaseNumber} isHistoryOpen={isHistoryOpen} setIsHistoryOpen={setIsHistoryOpen} records={records} handleOpenForm={handleOpenForm} />
      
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
                    <div className="pt-1.5 flex flex-wrap gap-x-4 gap-y-0.5">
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
                      <td className="p-2 border-r border-slate-100">
                        <div className="flex flex-col gap-2 items-start">
                            <p className="text-[10px] font-black uppercase text-[#001F3D] leading-tight">{item.description}</p>
                            {item.imageUrl && <div className="w-[30mm] h-[25mm] bg-white border p-0.5 shrink-0 flex items-center justify-center overflow-hidden"><img src={item.imageUrl} className="max-w-full max-h-full object-contain" alt="Product" /></div>}
                            {item.note && <p className="text-[7px] text-slate-500 font-medium normal-case whitespace-pre-wrap leading-relaxed">{item.note}</p>}
                        </div>
                      </td>
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] font-code font-bold text-slate-500">{item.hsn}</td>
                      <td className="p-2 border-r border-slate-100 text-center text-[10px] font-black">{item.qty}</td>
                      <td className="p-2 border-r border-slate-100 text-right text-[10px] font-bold">{item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-2 border-r border-slate-100 text-center text-[9px] font-bold text-slate-400">{item.gstRate}%</td>
                      {showDiscount && <td className="p-2 border-r border-white/10 text-center text-[9px] font-bold text-primary">{item.discount}%</td>}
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
    </div>
  );
};
