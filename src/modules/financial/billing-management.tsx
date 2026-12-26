import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Plus,
  X,
  Trash2,
  Save, 
  Search,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Landmark,
  FileBadge,
  FileBarChart,
  DollarSign,
  Printer,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  ArrowLeft,
  Info,
  Zap,
  Send,
  ImageIcon,
  Lock,
  History as RevisionIcon,
  Loader2,
  FileDown,
  CircleDot,
  Upload,
  MoreVertical,
  Eye,
  EyeOff,
  FileSignature,
  Copy,
  Archive,
  Receipt,
  PlusCircle,
  ChevronRight,
  Plus as PlusIcon,
  Building2,
  TrendingUp,
  Target,
  History,
  Hammer,
  Wallet,
  Truck,
  Box,
  Package,
  ShoppingCart
} from 'lucide-react';
import { Customer, Vendor, BillingRecord, Order, SystemUser, PermissionLevel, UISettings, BillingLineItem, ProductMaster, AdditionalCharge, BillingTemplate, PrintLayout, JobWork, NumberSeries, InventoryItem } from '@/lib/types';
import { cn, getFinancialYear, formatDocNumber, erpRecoveryProtocol } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { DatePicker } from '@/components/ui/date-picker';
import { useFirestore, useFirebase, useMemoFirebase, useCollection } from '@/firebase';
import { doc, runTransaction, setDoc } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { parseISO, isValid, format, isAfter, startOfToday, differenceInDays } from 'date-fns';
import { calculateAgingBucket } from './reports/aging-utils';

const DOCUMENT_TYPES = [
  { id: 'quotation', label: 'QUOTATION', icon: Box, prefix: 'QT' },
  { id: 'proforma', label: 'PROFORMA', icon: FileCheck, prefix: 'PFI' },
  { id: 'invoice', label: 'SALE INV', icon: FileText, prefix: 'INV' },
  { id: 'purchase_invoice', label: 'PUR INV', icon: ShoppingCart, prefix: 'PI' },
  { id: 'delivery_challan', label: 'CHALLAN', icon: Truck, prefix: 'DC' },
  { id: 'purchase_order', label: 'PUR ORDER', icon: FileBadge, prefix: 'PO' },
  { id: 'sale_order', label: 'SALE ORDER', icon: FileBarChart, prefix: 'SO' },
  { id: 'credit_note', label: 'CR NOTE', icon: ArrowDownLeft, prefix: 'CN' },
  { id: 'debit_note', label: 'DB NOTE', icon: ArrowUpRight, prefix: 'DN' },
  { id: 'inward_payment', label: 'INWARD PAY', icon: ArrowDownLeft, prefix: 'REC' },
  { id: 'outward_payment', label: 'OUTWARD PAY', icon: ArrowUpRight, prefix: 'PAY' },
];

const DEFAULT_PREFIXES: Record<string, string> = {
  quotation: 'QT',
  invoice: 'INV',
  proforma: 'PFI',
  delivery_challan: 'DC',
  purchase_order: 'PO',
  sale_order: 'SO',
  purchase_invoice: 'PI',
  credit_note: 'CN',
  debit_note: 'DN',
  inward_payment: 'REC',
  outward_payment: 'PAY'
};

function numberToWords(num: number): string {
  if (num === 0) return "RUPEES ZERO ONLY";
  const single = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const double = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  function convert(n: number): string {
    if (n < 20) return single[n];
    if (n < 100) return double[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + single[n % 10] : "");
    if (n < 1000) return single[Math.floor(n / 100)] + " HUNDRED" + (n % 100 !== 0 ? " AND " + convert(n % 100) : "");
    if (n < 100000) return convert(Math.floor(n / 1000)) + " THOUSAND" + (n % 1000 !== 0 ? " " + convert(n % 1000) : "");
    if (n < 10000000) return convert(Math.floor(n / 100000)) + " LAKH" + (n % 100000 !== 0 ? " " + convert(n % 100000) : "");
    return convert(Math.floor(n / 10000000)) + " CRORE" + (n % 10000000 !== 0 ? " " + convert(n % 10000000) : "");
  }
  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);
  let result = "RUPEES " + convert(integerPart);
  if (decimalPart > 0) result += " AND " + convert(decimalPart) + " PAISE";
  return (result + " ONLY").trim().replace(/\s+/g, ' ');
}

const DynamicA4Renderer = ({ record, layout, uiSettings }: { record: Partial<BillingRecord>, layout: PrintLayout, uiSettings: UISettings }) => {
  const isRevisedState = (parseInt(record.revisionNumber || '0', 10) > 0) || (record.status === 'Revised');
  const isDraft = record.status === 'Draft';
  const showDiscount = isRevisedState && !isDraft;
  const isGstApplicable = record.taxMode !== 'WITHOUT_GST';
  const isDeliveryChallan = record.type === 'delivery_challan';
  const isPaymentDoc = record.type === 'inward_payment' || record.type === 'outward_payment';

  const getSectionContent = (id: string) => {
    switch (id) {
      case 'logo': return <div className="w-full h-full flex items-center justify-center p-2">{(record.companyLogo || uiSettings.brandLogo) && <img src={record.companyLogo || uiSettings.brandLogo} className="max-h-full max-w-full object-contain" alt="Logo" />}</div>;
      case 'companyInfo': return (
        <div className="space-y-0.5 leading-tight uppercase font-bold text-slate-700">
           <p className="text-[1.2em] font-black text-[#001F3D]">{record.companyName || uiSettings.erpCompanyName}</p>
           <p className="text-[0.7em] text-primary">{record.companyTagline || uiSettings.erpTagline}</p>
           <p className="text-[0.7em] text-slate-500 mt-1 whitespace-pre-wrap">{record.companyAddress || uiSettings.erpAddress}</p>
           <p className="text-[0.7em] text-slate-900 mt-1">GSTIN: {record.companyGst || uiSettings.erpGstNumber}</p>
        </div>
      );
      case 'title': return <h2 className="font-display font-black uppercase text-[#001F3D]">{isDeliveryChallan ? 'DELIVERY CHALLAN' : record.type?.replace('_', ' ')}</h2>;
      case 'docNumber': return <p className="font-code font-bold text-[#001F3D]">#{record.number}</p>;
      case 'docDate': return <p className="font-bold text-slate-500 uppercase tracking-tighter">DATE: {record.date || record.startDate}</p>;
      case 'validityDate': 
        if (isDeliveryChallan) return <p className="font-bold text-slate-500 uppercase tracking-tighter">REF DATE: {record.sourceDocDate || '---'}</p>;
        return <p className="font-bold text-slate-500 uppercase tracking-tighter">VALID UNTIL: {record.dueDate || record.endDate || '---'}</p>;
      case 'billTo': return (
        <div className="space-y-1 text-slate-700 uppercase">
           <p className="text-[11px] font-black text-[#001F3D]">{record.customerName || record.customer}</p>
           <p className="text-[9px] font-medium leading-relaxed whitespace-pre-wrap">{record.address}</p>
           <p className="text-[9px] font-black text-slate-900 mt-2">GST: {record.gstNumber || '---'}</p>
        </div>
      );
      case 'shipTo': return (
        <div className="space-y-1 text-slate-700 uppercase">
           <p className="text-[11px] font-black text-[#001F3D]">Shipping Address</p>
           <p className="text-[9px] font-medium leading-relaxed whitespace-pre-wrap">{record.shipTo || record.address}</p>
        </div>
      );
      case 'productMatrix': 
        return (
        <table className="w-full border-2 border-[#001F3D] border-collapse">
           <thead className="bg-[#001F3D] text-white">
              <tr className="text-[7px] font-black uppercase tracking-wider">
                 <th className="p-2 border-r border-white/10 text-center w-[10mm]">SR.</th>
                 <th className="p-2 border-r border-white/10 text-left">DESCRIPTION</th>
                 <th className="p-2 border-r border-white/10 text-center w-[18mm]">HSN/SAC</th>
                 <th className="p-2 border-r border-white/10 text-center w-[12mm]">QTY</th>
                 {!isDeliveryChallan && (
                   <>
                     <th className="p-2 border-r border-white/10 text-right w-[24mm] pr-2">RATE (₹)</th>
                     {isGstApplicable && <th className="p-2 border-r border-white/10 text-center w-[12mm]">GST %</th>}
                     {showDiscount && <th className="p-2 border-r border-white/10 text-center w-[15mm]">DISCOUNT (%)</th>}
                     <th className="p-2 text-right w-[24mm] pr-4">TOTAL (₹)</th>
                   </>
                 )}
                 {isDeliveryChallan && <th className="p-2 text-left">REMARKS</th>}
              </tr>
           </thead>
           <tbody>
              {(record.items || []).map((item, idx) => (
                <tr key={idx} className="border-t border-slate-100 text-[9px] font-bold break-inside-avoid">
                   <td className="text-center py-4 border-r border-slate-100 align-top text-slate-300">{idx+1}</td>
                   <td className="p-2 border-r border-slate-100">
                      <div className="flex flex-col gap-1 items-start">
                        <span className="text-[#001F3D] font-black uppercase leading-tight">{item.description}</span>
                        {item.note && <span className="text-[7px] text-slate-500 font-medium normal-case whitespace-pre-wrap leading-relaxed">{item.note}</span>}
                        {item.imageUrl && (
                          <div className="mt-2 w-[30mm] h-[20mm] border border-slate-100 p-1 flex items-center justify-center">
                            <img src={item.imageUrl} className="max-h-full max-w-full object-contain" alt="Product" />
                          </div>
                        )}
                      </div>
                   </td>
                   <td className="text-center font-code py-4 border-r border-slate-100 text-slate-500 align-top">{item.hsn}</td>
                   <td className="text-center py-4 border-r border-slate-100 text-[#001F3D] align-top">{item.qty}</td>
                   {!isDeliveryChallan && (
                     <>
                       <td className="text-right pr-2 py-4 border-r border-slate-100 text-[#001F3D] align-top font-bold">₹ {item.price?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                       {isGstApplicable && <td className="text-center py-4 border-r border-slate-100 text-slate-500 align-top">{item.gstRate}%</td>}
                       {showDiscount && <td className="text-center py-4 border-r border-slate-100 text-primary align-top">{item.discount}%</td>}
                       <td className="text-right pr-4 py-4 text-[#001F3D] align-top font-black">₹ {item.total?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                     </>
                   )}
                   {isDeliveryChallan && <td className="p-2 align-top text-[8px] text-slate-500 normal-case">{item.remarks || '---'}</td>}
                </tr>
              ))}
           </tbody>
        </table>
      );
      case 'billingDetails': 
        if (isDeliveryChallan) return null;
        if (isPaymentDoc) {
          return (
            <div className="space-y-1.5 text-right w-full">
              <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400 uppercase">
                <span>SOURCE DOC TOTAL</span>
                <span className="text-slate-700">₹ {record.sourceDocTotal?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400 uppercase">
                <span>PREVIOUSLY SETTLED</span>
                <span className="text-slate-700">₹ {record.previouslyProcessedAmount?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="border-y-2 border-[#001F3D] py-2 flex justify-between gap-10 text-lg font-display font-black text-[#001F3D] bg-[#FFFDE7] px-4 -mx-4">
                <span>{record.type === 'inward_payment' ? 'RECEIVED AMOUNT' : 'PAYMENT AMOUNT'}</span>
                <span>₹ {record.amount?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="flex justify-between gap-10 text-[10px] font-bold text-rose-500 uppercase">
                <span>REMAINING BALANCE</span>
                <span className="text-slate-700">₹ {record.remainingBalance?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
              </div>
              <div className="pt-2 text-left">
                <p className="text-[7px] font-black text-slate-300 tracking-[0.2em]">Amount In Words</p>
                <p className="text-[9px] font-black uppercase text-[#001F3D] leading-relaxed">{numberToWords(record.amount || 0)}</p>
              </div>
            </div>
          );
        }
        return (
        <div className="space-y-1.5 text-right w-full">
          <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400 uppercase">
            <span>SUBTOTAL (GROSS)</span>
            <span className="text-slate-700">₹ {record.subTotal?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
          </div>
          {showDiscount && record.discountTotal && record.discountTotal > 0 && (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-rose-500">
              <span>DISCOUNT</span>
              <span>- ₹ {record.discountTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
          )}
          <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400 uppercase">
            <span>TAXABLE VALUE</span>
            <span className="text-slate-700">₹ {record.taxableValue?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
          </div>
          {isGstApplicable && (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-500 uppercase">
              <span>GST MATRIX TOTAL</span>
              <span className="text-slate-700">₹ {record.taxTotal?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
          )}
          <div className="border-y-2 border-[#001F3D] py-2 flex justify-between gap-10 text-lg font-display font-black text-[#001F3D] bg-[#FFFDE7] px-4 -mx-4">
            <span>GRAND TOTAL</span>
            <span>₹ {record.amount?.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
          </div>
          <div className="pt-2 text-left">
            <p className="text-[7px] font-black text-slate-300 tracking-[0.2em]">Amount In Words</p>
            <p className="text-[9px] font-black uppercase text-[#001F3D] leading-relaxed">{numberToWords(record.amount || 0)}</p>
          </div>
        </div>
      );
      case 'commercialTerms': return (
        <div className="space-y-1">
           <h4 className="text-[10px] font-black uppercase tracking-widest text-[#001F3D] border-l-4 border-primary pl-2 mb-1">TERMS & CONDITIONS</h4>
           <div className="text-[9px] text-slate-500 whitespace-pre-wrap leading-relaxed">{record.terms || 'Standard industrial terms apply.'}</div>
        </div>
      );
      case 'bankDetails': 
        if (isDeliveryChallan || record.type === 'purchase_order' || record.type === 'outward_payment' || record.type === 'inward_payment') return null;
        return (
        <div className="space-y-1">
           <h4 className="text-[10px] font-black uppercase tracking-widest text-[#001F3D] border-l-4 border-emerald-500 pl-2 mb-1">BANK SETTLEMENT MATRIX</h4>
           <div className="text-[9px] text-slate-700 font-bold uppercase">
              <p>{record.erpBankName || uiSettings.erpBankName}</p>
              <p>A/C: {record.erpBankAccountNumber || uiSettings.erpBankAccountNumber}</p>
              <p>IFSC: {record.erpBankIFSC || uiSettings.erpBankIFSC}</p>
              <p>Branch: {record.erpBankBranch || uiSettings.erpBankBranch}</p>
           </div>
        </div>
      );
      case 'signature': return (
        <div className="flex flex-col items-center gap-2">
           {!isDeliveryChallan && (record.signatorySignature || uiSettings.signatorySignature) ? <img src={record.signatorySignature || uiSettings.signatorySignature} className="max-h-16 object-contain" alt="Signatory" /> : <div className="h-16 w-32 border-2 border-dashed border-slate-100 flex items-center justify-center text-[7px] font-black text-slate-200 uppercase tracking-widest">Authorized Signature & Stamp</div>}
           <div className="text-center"><p className="text-[10px] font-black uppercase">{isDeliveryChallan ? '' : (record.signatoryName || uiSettings.signatoryName)}</p><p className="text-[8px] font-bold text-slate-400 uppercase">{isDeliveryChallan ? 'Authorized Signature & Stamp' : (record.signatoryDesignation || uiSettings.signatoryDesignation || 'Authorized Signatory')}</p></div>
        </div>
      );
      case 'watermark': return (
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-0"
          style={{ opacity: layout.sections.find(s => s.id === 'watermark')?.opacity || 0.05 }}
        >
          <img src={record.companyLogo || uiSettings.brandLogo} className="w-[120mm] h-[120mm] object-contain grayscale opacity-10" alt="Watermark" />
        </div>
      );
      case 'footer': return <div className="w-full text-center py-4 border-t border-slate-100"><p className="text-[7px] font-bold text-slate-300 uppercase tracking-[0.5em]">{record.companyName || uiSettings.erpCompanyName} • Institutional Fidelity v2.4</p></div>;
      default: return null;
    }
  };

  const matrixSection = layout.sections.find(s => s.id === 'productMatrix');
  const pivotY = matrixSection?.y || 120;
  const matrixOrigHeight = matrixSection?.height || 50;
  const matrixBottom = pivotY + matrixOrigHeight;
  const topSections = layout.sections.filter(s => s.visible && s.id !== 'productMatrix' && s.id !== 'watermark' && s.id !== 'footer' && s.y < pivotY);
  const bottomSections = layout.sections.filter(s => s.visible && s.id !== 'productMatrix' && s.id !== 'watermark' && s.id !== 'footer' && s.y >= pivotY);
  const staticSections = layout.sections.filter(s => (s.id === 'watermark' || s.id === 'footer') && s.visible);

  return (
    <div className={cn("relative bg-white mx-auto flex flex-col", layout.orientation === 'landscape' ? "w-[297mm]" : "w-[210mm]")} style={{ minHeight: layout.orientation === 'landscape' ? '210mm' : '297mm' }}>
       {staticSections.map(section => (
         <div 
           key={section.id} 
           className="absolute overflow-hidden"
           style={{ 
             left: `${section.x}mm`, top: `${section.y}mm`, width: `${section.width}mm`, height: `${section.height || 10}mm`,
             textAlign: section.textAlign, fontSize: `${section.fontSize}pt`, fontWeight: section.fontWeight,
             opacity: section.id === 'watermark' ? (section.opacity || 0.05) : 1, zIndex: section.id === 'watermark' ? 0 : 50
           }}
         >
            {getSectionContent(section.id)}
         </div>
       ))}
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
       <div className="relative w-full flex-1">
          {bottomSections.map(section => (
            <div 
              key={section.id} 
              className="absolute overflow-hidden"
              style={{ 
                left: `${section.x}mm`, 
                top: `${section.y - matrixBottom}mm`, 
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

const RevisionHistoryDialog = ({ 
  historyBaseNumber, isHistoryOpen, setIsHistoryOpen, records
}: { 
  historyBaseNumber: string | null, isHistoryOpen: boolean, setIsHistoryOpen: (b: boolean) => void, records: BillingRecord[]
}) => {
  const revisions = useMemo(() => {
    if (!historyBaseNumber) return [];
    return records
      .filter(r => r.number === historyBaseNumber || r.parentNumber === historyBaseNumber)
      .sort((a, b) => parseInt(b.revisionNumber || '0') - parseInt(a.revisionNumber || '0'));
  }, [historyBaseNumber, records]);

  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="max-w-md w-full bg-white border-none shadow-2xl rounded-none p-0 overflow-hidden">
        <DialogHeader className="p-6 bg-slate-900 text-white flex flex-row items-center gap-4 shrink-0">
          <RevisionIcon className="h-8 w-8 text-primary" />
          <div>
            <DialogTitle className="text-xl font-display font-black uppercase tracking-tight">Revision History</DialogTitle>
            <DialogDescription className="text-white/40 font-bold uppercase text-[8px] tracking-widest mt-1">{historyBaseNumber}</DialogDescription>
          </div>
          <button type="button" onClick={() => setIsHistoryOpen(false)} className="ml-auto text-white/20 hover:text-white hover:bg-white/10 rounded-full h-8 w-8 flex items-center justify-center transition-all">
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">
           <div className="p-6 space-y-3">
              {revisions.map((rev) => (
                <div key={rev.id} className="p-4 border border-slate-100 rounded-none bg-slate-50/30 flex justify-between items-center hover:bg-slate-50 transition-all">
                   <div className="space-y-1">
                      <div className="flex items-center gap-2 mb-1">
                         <Badge className="bg-[#001F3D] text-white border-none rounded-none px-1.5 py-0.5 text-[7px] font-black uppercase">R{rev.revisionNumber || '00'}</Badge>
                         <span className="text-[10px] font-bold text-slate-400 uppercase">{rev.status}</span>
                      </div>
                      <p className="text-xs font-black text-slate-700 uppercase tracking-tight">₹ {rev.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">{rev.date}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-[8px] font-bold text-slate-300 uppercase tracking-tighter font-code">#{rev.number}</p>
                   </div>
                </div>
              ))}
              {revisions.length === 0 && (
                <div className="py-12 text-center opacity-20">
                   <Archive className="h-10 w-10 mx-auto mb-2" />
                   <p className="text-[9px] font-bold uppercase">No history node detected</p>
                </div>
              )}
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
  onCreateRevision,
  customers,
  vendors,
  products,
  uiSettings,
  activeTab,
  isSaving,
  totalBaseVal,
  totalDiscountVal,
  totalQuotationVal,
  totalTax,
  totalAdditionalChargesValue,
  grandTotal,
  showDiscount,
  setIsHistoryOpen,
  setHistoryBaseNumber,
  printRef,
  activeDesignerTemplate,
  onBack,
  isExisting,
  billingRecords,
  purchaseOrders,
  quotations,
  salesInvoices,
  proformaInvoices,
  orders,
  previouslyProcessedAmount,
  remainingBalance
}: {
  formData: Partial<BillingRecord>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<BillingRecord>>>;
  readOnly: boolean;
  isGeneratingPDF: boolean;
  handleExportPDF: () => void;
  handleSave: () => void;
  handleSaveAndPrint: () => void;
  onCreateRevision?: () => void;
  customers: Customer[];
  vendors: Vendor[];
  products: ProductMaster[];
  uiSettings: UISettings;
  activeTab: string;
  isSaving: boolean;
  totalBaseVal: number;
  totalDiscountVal: number;
  totalQuotationVal: number;
  totalTax: number;
  totalAdditionalChargesValue: number;
  grandTotal: number;
  showDiscount: boolean;
  setIsHistoryOpen: (b: boolean) => void;
  setHistoryBaseNumber: (s: string | null) => void;
  printRef: React.RefObject<HTMLDivElement | null>;
  activeDesignerTemplate: PrintLayout | undefined;
  onBack: () => void;
  isExisting: boolean;
  billingRecords: BillingRecord[];
  purchaseOrders: BillingRecord[];
  quotations: BillingRecord[];
  salesInvoices: BillingRecord[];
  proformaInvoices: BillingRecord[];
  orders: Order[];
  previouslyProcessedAmount: number;
  remainingBalance: number;
}) => {
  const {toast} = useToast();
  const [isConfirmCloseOpen, setIsConfirmCloseOpen] = useState(false);

  // Logic Flags
  const isRevised = useMemo(() => (parseInt(formData.revisionNumber || '0') > 0), [formData.revisionNumber]);
  const isAccountPayable = activeTab === 'outward_payment';
  const isAccountReceivable = activeTab === 'inward_payment';
  const isPurchaseInvoice = activeTab === 'purchase_invoice';
  const isProforma = activeTab === 'proforma';
  const isSalesInvoice = activeTab === 'invoice';
  const isDeliveryChallan = activeTab === 'delivery_challan';
  const isGstApplicable = formData.taxMode !== 'WITHOUT_GST';

  const handleCloseAttempt = () => {
    erpRecoveryProtocol();
    onBack();
  };

  const availableSourceDocs = useMemo(() => {
    if (isDeliveryChallan) {
      if (!formData.customerId) return [];
      if (formData.dispatchType === 'VENDOR_MATERIAL') {
        return orders.filter(o => o.customerId === formData.customerId).map(o => ({
          id: o.id,
          number: o.id,
          date: o.startDate,
          amount: 0,
          items: o.items || [],
          customerName: o.customer
        }));
      } else {
        return salesInvoices.filter(r => r.customerId === formData.customerId);
      }
    }
    if (isAccountPayable) {
      if (!formData.customerId) return [];
      const base = formData.sourceDocType === 'PURCHASE ORDER' ? purchaseOrders : quotations;
      return base.filter(r => r.customerId === formData.customerId || r.customerName === formData.customerName);
    }
    if (isAccountReceivable) {
      if (!formData.customerId) return [];
      const base = formData.sourceDocType === 'SALES INVOICE' ? salesInvoices : proformaInvoices;
      return base.filter(r => r.customerId === formData.customerId || r.customerName === formData.customerName);
    }
    if (isPurchaseInvoice) {
      if (!formData.customerId) return [];
      return quotations.filter(r => r.customerId === formData.customerId || r.customerName === formData.customerName);
    }
    if (isProforma) {
      if (!formData.customerId) return [];
      return quotations.filter(r => r.customerId === formData.customerId || r.customerName === formData.customerName);
    }
    if (isSalesInvoice) {
      if (!formData.customerId) return [];
      const base = formData.sourceDocType === 'PROFORMA INVOICE' ? proformaInvoices : quotations;
      return base.filter(r => r.customerId === formData.customerId || r.customerName === formData.customerName);
    }
    return [];
  }, [isAccountPayable, isAccountReceivable, isPurchaseInvoice, isProforma, isSalesInvoice, isDeliveryChallan, formData.customerId, formData.sourceDocType, formData.dispatchType, purchaseOrders, quotations, salesInvoices, proformaInvoices, orders]);

  const handleSourceDocSelection = (docId: string) => {
    const docItem = availableSourceDocs.find(d => d.id === docId);
    if (docItem) {
      const updates: any = {
        sourceDocId: docItem.id,
        referenceNumber: docItem.number,
        sourceDocDate: docItem.date,
        sourceDocTotal: docItem.amount,
        items: (docItem.items || []).map((i: any) => ({
          ...i,
          sourceQty: i.qty,
          total: isDeliveryChallan ? 0 : i.total,
          price: isDeliveryChallan ? 0 : i.price,
          gstRate: isDeliveryChallan ? 0 : i.gstRate,
        })), 
        subTotal: isDeliveryChallan ? 0 : (docItem.subTotal || 0),
        taxableValue: isDeliveryChallan ? 0 : (docItem.taxableValue || 0),
        taxTotal: isDeliveryChallan ? 0 : (docItem.taxTotal || 0),
        additionalChargesList: isDeliveryChallan ? [] : JSON.parse(JSON.stringify(docItem.additionalChargesList || [])),
      };
      
      if (isAccountReceivable && formData.sourceDocType === 'PROFORMA INVOICE') {
        updates.paymentType = 'ADVANCE PAYMENT';
      }

      if (formData.paymentType === 'FULL PAYMENT') {
        updates.amount = (docItem.amount || 0) - previouslyProcessedAmount;
      }

      setFormData(prev => ({ ...prev, ...updates }));
      toast({ title: "Source Node Synchronized", description: `Matrix imported from ${docItem.number}.` });
    }
  };

  const handleUpdateItem = (idx: number, updates: Partial<BillingLineItem>) => {
    if (readOnly || (formData.sourceDocId && !isDeliveryChallan)) return; 
    const newItems = [...(formData.items || [])];
    const updatedItem = {...newItems[idx], ...updates};
    
    if (!isDeliveryChallan) {
      let baseTotal = (updatedItem.qty || 0) * (updatedItem.price || 0);
      let discountAmt = 0;
      if (updatedItem.discount > 0) {
        if (updatedItem.discountType === 'percentage') discountAmt = baseTotal * (updatedItem.discount / 100);
        else discountAmt = updatedItem.discount;
      }
      updatedItem.total = baseTotal - discountAmt;
    } else {
      updatedItem.total = 0;
      updatedItem.price = 0;
      updatedItem.gstRate = 0;
    }
    
    newItems[idx] = updatedItem as BillingLineItem;
    setFormData(prev => ({...prev, items: newItems}));
  };

  const handleAddItem = () => {
    if (readOnly || formData.sourceDocId) return;
    const newItem: BillingLineItem = { id: Math.random().toString(36).substr(2, 9), description: '', note: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage' as any, gstRate: 18, total: 0 };
    setFormData(prev => ({...prev, items: [...(prev.items || []), newItem]}));
  };

  const handleRemoveItem = (idx: number) => {
    if (readOnly || formData.sourceDocId) return;
    const newItems = (formData.items || []).filter((_, i) => i !== idx);
    setFormData(prev => ({...prev, items: newItems}));
  };

  const handleAddCharge = () => {
    if (readOnly || formData.sourceDocId) return;
    const newCharge: AdditionalCharge = { id: Math.random().toString(36).substr(2, 9), type: 'TRANSPORT', amount: 0 };
    setFormData(prev => ({ ...prev, additionalChargesList: [...(prev.additionalChargesList || []), newCharge] }));
  };

  const handleUpdateCharge = (idx: number, updates: Partial<AdditionalCharge>) => {
    if (readOnly || formData.sourceDocId) return;
    const newCharges = [...(formData.additionalChargesList || [])];
    newCharges[idx] = {...newCharges[idx], ...updates};
    setFormData(prev => ({ ...prev, additionalChargesList: newCharges }));
  };

  const handleRemoveCharge = (idx: number) => {
    if (readOnly || formData.sourceDocId) return;
    const newCharges = (formData.additionalChargesList || []).filter((_, i) => i !== idx);
    setFormData(prev => ({ ...prev, additionalChargesList: newCharges }));
  };

  const activeQuotationTemplates = useMemo(() => {
    let lookupTab = activeTab;
    return (uiSettings.commercialTemplates || []).filter(t => t.documentGroup === lookupTab && t.type === 'terms' && t.isActive !== false);
  }, [uiSettings.commercialTemplates, activeTab]);

  return (
    <div className="flex flex-col bg-[#F8FAFC] dark:bg-slate-950 min-h-screen pb-20 font-body">
      <div className="sticky top-0 z-50 bg-[#001F3D] text-white px-6 h-14 flex items-center justify-between shadow-lg no-print">
        <div className="flex items-center gap-4">
          <button type="button" onClick={handleCloseAttempt} className="text-white hover:bg-white/10 rounded-full h-10 w-10 flex items-center justify-center transition-all"><ArrowLeft className="h-5 w-5" /></button>
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary">
              {readOnly ? 'VIEW ONLY' : isRevised ? `REVISION R${formData.revisionNumber ?? '00'}` : 'ORIGINAL PROTOCOL R00'}
            </span>
            <h2 className="text-lg font-display font-bold uppercase leading-none">{activeTab.replace('_', ' ')} {readOnly ? 'Visibility' : 'Editor'}</h2>
          </div>
        </div>
        <div className="flex gap-3">
          {parseInt(formData.revisionNumber || '0') === 0 && !readOnly && isExisting && (
            <Button className="bg-primary text-slate-900 h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={onCreateRevision}><Copy className="h-4 w-4" /> Create Revision</Button>
          )}
          {parseInt(formData.revisionNumber || '0') > 0 && <Button variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-xl px-6 h-10 font-bold uppercase text-[9px] tracking-widest" onClick={() => { setHistoryBaseNumber(formData.parentNumber || formData.number || null); setIsHistoryOpen(true); }}><RevisionIcon className="h-4 w-4 mr-2" /> History</Button>}
          <Button disabled={isGeneratingPDF} className="bg-white/10 border-white/20 text-white h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleExportPDF}>{isGeneratingPDF ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} PDF</Button>
          {!readOnly && (
            <>
              <Button disabled={isSaving} className="bg-[#00E5A8] hover:bg-emerald-600 text-[#001F3D] h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl flex gap-2" onClick={handleSaveAndPrint}>{isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Printer className="h-4 w-4" />} Save & Print</Button>
              <Button disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-8 rounded-xl text-[10px] uppercase font-black tracking-widest shadow-xl" onClick={handleSave}>{isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />} Save</Button>
            </>
          )}
          <Button className="bg-[#001F3D] hover:bg-[#002d4f] text-white h-10 px-8 rounded-xl text-[10px] font-black uppercase shadow-xl flex gap-3" onClick={handleCloseAttempt}><X className="h-4 w-4" /> Close</Button>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full p-6 space-y-6 no-print">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">
              {isAccountPayable || activeTab === 'purchase_order' || activeTab === 'purchase_invoice' || (isDeliveryChallan && formData.dispatchType === 'VENDOR_MATERIAL') ? 'Vendor Identity' : 'Customer Identity'}
            </h3>
            {isAccountPayable || activeTab === 'purchase_order' || activeTab === 'purchase_invoice' || (isDeliveryChallan && formData.dispatchType === 'VENDOR_MATERIAL') ? (
              <Select disabled={readOnly} value={formData.customerId || ''} onValueChange={id => { 
                const v = vendors.find(x => x.id === id); 
                setFormData(prev => ({ 
                  ...prev, 
                  customerId: id, 
                  customerName: v?.name || '', 
                  contactPerson: v?.contact || '', 
                  phoneNo: v?.contact || '', 
                  gstNumber: v?.gstNumber || '', 
                  address: v?.address || '', 
                  shipTo: v?.shippingAddress || v?.address || '',
                  shippingSameAsBilling: true,
                  sourceDocId: '', 
                  referenceNumber: ''
                })); 
              }}>
                <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                  <SelectValue placeholder="Identify Partner..." />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                  {vendors.filter(v => v.name).map(v => (
                    <SelectItem key={v.id} value={v.id} className="text-[10px] font-bold uppercase py-3">{v.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Select disabled={readOnly} value={formData.customerId || ''} onValueChange={id => { const c = customers.find(x => x.id === id); setFormData(prev => ({ ...prev, customerId: id, customerName: c?.name || '', contactPerson: c?.contactPerson || '', phoneNo: c?.contactNumber || '', gstNumber: c?.gstNumber || '', address: c?.address || '', shipTo: c?.shippingAddress || c?.address || '', shippingSameAsBilling: true, sourceDocId: '', referenceNumber: '' })); }}>
                <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase shadow-inner"><SelectValue placeholder="Identify Account..." /></SelectTrigger>
                <SelectContent className="rounded-xl border-slate-100 shadow-2xl">{customers.filter(c => c.name).map(c => (<SelectItem key={c.id} value={c.id} className="text-[10px] font-bold uppercase py-3">{c.name}</SelectItem>))}</SelectContent>
              </Select>
            )}
          </Card>

          {isAccountPayable || isAccountReceivable || isPurchaseInvoice || isProforma || isSalesInvoice || isDeliveryChallan ? (
            <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
               <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Source Document Node</h3>
               <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                       <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Source Type</Label>
                       {isPurchaseInvoice || isProforma ? (
                         <Input readOnly className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase" value="QUOTATION" />
                       ) : isDeliveryChallan ? (
                         <Select disabled={readOnly} value={formData.dispatchType ?? 'FINISHED_GOODS'} onValueChange={(v: any) => setFormData(prev => ({ ...prev, dispatchType: v, recipientType: v === 'FINISHED_GOODS' ? 'CUSTOMER' : 'VENDOR', sourceDocType: v === 'FINISHED_GOODS' ? 'SALES INVOICE' : 'WORK ORDER', sourceDocId: '', referenceNumber: '', customerId: '' }))}>
                            <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase">
                               <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                               <SelectItem value="FINISHED_GOODS" className="text-[10px] font-bold uppercase">FINISHED GOODS</SelectItem>
                               <SelectItem value="VENDOR_MATERIAL" className="text-[10px] font-bold uppercase">VENDOR MATERIAL</SelectItem>
                            </SelectContent>
                         </Select>
                       ) : (
                         <Select disabled={readOnly || !formData.customerId} value={formData.sourceDocType ?? ''} onValueChange={(val: any) => setFormData(prev => ({ ...prev, sourceDocType: val, sourceDocId: '', referenceNumber: '' }))}>
                            <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase">
                               <SelectValue placeholder="Select type..." />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                               {isAccountPayable ? (
                                 <>
                                   <SelectItem value="PURCHASE ORDER" className="text-[10px] font-bold uppercase">PURCHASE ORDER</SelectItem>
                                   <SelectItem value="QUOTATION" className="text-[10px] font-bold uppercase">QUOTATION</SelectItem>
                                 </>
                               ) : isAccountReceivable ? (
                                 <>
                                   <SelectItem value="SALES INVOICE" className="text-[10px] font-bold uppercase">SALES INVOICE</SelectItem>
                                   <SelectItem value="PROFORMA INVOICE" className="text-[10px] font-bold uppercase">PROFORMA INVOICE</SelectItem>
                                 </>
                               ) : isSalesInvoice ? (
                                 <>
                                   <SelectItem value="QUOTATION" className="text-[10px] font-bold uppercase">QUOTATION</SelectItem>
                                   <SelectItem value="PROFORMA INVOICE" className="text-[10px] font-bold uppercase">PROFORMA INVOICE</SelectItem>
                                 </>
                               ) : null}
                            </SelectContent>
                         </Select>
                       )}
                    </div>
                    <div className="space-y-1">
                       <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Reference DOC #</Label>
                       <Select disabled={readOnly || (!formData.sourceDocType && !isPurchaseInvoice && !isProforma && !isDeliveryChallan)} value={formData.sourceDocId ?? ''} onValueChange={handleSourceDocSelection}>
                          <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase font-code">
                             <SelectValue placeholder="Select doc..." />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                             {availableSourceDocs.map(d => (
                               <SelectItem key={d.id} value={d.id} className="text-[10px] font-bold uppercase py-2">
                                  {d.number} {d.amount > 0 ? `(₹${d.amount?.toLocaleString('en-IN')})` : ''}
                                </SelectItem>
                             ))}
                          </SelectContent>
                       </Select>
                    </div>
                  </div>
                  {formData.sourceDocId && (
                    <div className="p-3 bg-primary/5 rounded-xl border border-primary/10 flex justify-between items-center">
                       <div className="flex flex-col">
                          <span className="text-8px] font-black text-slate-400 uppercase">Source Date</span>
                          <span className="text-xs font-black text-[#001F3D]">{formData.sourceDocDate ?? '---'}</span>
                       </div>
                       {!isPurchaseInvoice && !isProforma && !isSalesInvoice && !isDeliveryChallan && (
                         <div className="flex flex-col text-right">
                            <span className="text-[8px] font-black text-slate-400 uppercase">{isAccountPayable ? 'Paid Till Date' : 'Received Till Date'}</span>
                            <span className="text-xs font-black text-rose-500">₹ {(previouslyProcessedAmount ?? 0).toLocaleString('en-IN')}</span>
                         </div>
                       )}
                    </div>
                  )}
               </div>
            </Card>
          ) : (
            <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Address Matrix</h3>
                <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">Same as Billing</span>
                  <Switch checked={formData.shippingSameAsBilling ?? true} onCheckedChange={v => { const updates: any = {shippingSameAsBilling: v}; if (v) updates.shipTo = formData.address; setFormData(prev => ({...prev, ...updates})); }} disabled={readOnly} className="scale-75" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Billing Address</Label>
                  <Textarea readOnly={readOnly} className="bg-slate-50 border-none rounded-xl text-xs min-h-[80px] font-medium uppercase shadow-inner" value={formData.address ?? ''} onChange={e => { const val = e.target.value; const updates: any = {address: val}; if (formData.shippingSameAsBilling) updates.shipTo = val; setFormData(prev => ({...prev, ...updates})); }} />
                </div>
                {!formData.shippingSameAsBilling && (
                  <div className="space-y-1">
                    <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Shipping Address</Label>
                    <Textarea readOnly={readOnly} className="bg-slate-50 border-none rounded-xl text-xs min-h-[80px] font-medium uppercase shadow-inner" value={formData.shipTo ?? ''} onChange={e => setFormData(prev => ({...prev, shipTo: e.target.value}))} />
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card className="lg:col-span-4 p-6 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-6">Document Metadata</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-x-6 gap-y-4">
              <div className="md:col-span-1 flex items-center"><Label className="text-[9px] font-bold uppercase text-slate-400">{isAccountPayable || isAccountReceivable ? 'Receipt DOC #' : isDeliveryChallan ? 'Challan DOC #' : 'Doc #'}</Label></div>
              <div className="md:col-span-3"><Input readOnly className="h-10 bg-slate-50 border-none rounded-xl font-code text-xs" value={formData.number ?? ''} /></div>
              
              <div className="md:col-span-1 flex items-center"><Label className="text-[9px] font-bold uppercase text-slate-400">Date</Label></div>
              <div className="md:col-span-3"><DatePicker disabled={readOnly} value={formData.date ?? new Date().toISOString().split('T')[0]} onChange={val => { const updates: any = { date: val }; if (activeTab === 'purchase_order' || activeTab === 'purchase_invoice') { const d = new Date(val); if (!isNaN(d.getTime())) { d.setDate(d.getDate() + 30); updates.dueDate = d.toISOString().split('T')[0]; } } setFormData(prev => ({ ...prev, ...updates })); }} className="h-10" /></div>
              
              {isAccountPayable || isAccountReceivable || isPurchaseInvoice || isProforma || isSalesInvoice || isDeliveryChallan ? (
                <>
                  <div className="md:col-span-1 flex items-center"><Label className="text-[9px] font-bold uppercase text-slate-400">Source Reference #</Label></div>
                  <div className="md:col-span-3"><Input readOnly placeholder="Identify source doc..." className="h-10 bg-slate-50 border-none rounded-xl font-code text-xs text-primary" value={formData.referenceNumber ?? ''} /></div>
                </>
              ) : (
                <>
                  <div className="md:col-span-1 flex items-center"><Label className="text-[9px] font-bold uppercase text-slate-400">Validity Date</Label></div>
                  <div className="md:col-span-3"><DatePicker disabled={readOnly} value={formData.dueDate ?? ''} onChange={val => setFormData(prev => ({...prev, dueDate: val}))} className="h-10" /></div>
                  <div className="md:col-span-1 flex items-center"><Label className="text-[9px] font-bold uppercase text-slate-400">Status Node</Label></div>
                  <div className="md:col-span-3">
                    <Select disabled={readOnly} value={formData.status ?? 'Draft'} onValueChange={val => setFormData(prev => ({...prev, status: val}))}>
                       <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase"><SelectValue /></SelectTrigger>
                       <SelectContent className="rounded-xl"><SelectItem value="Draft" className="text-[10px] font-bold uppercase">DRAFT</SelectItem><SelectItem value="Revised" className="text-[10px] font-bold uppercase">REVISED</SelectItem></SelectContent>
                    </Select>
                  </div>
                </>
              )}

              <div className="md:col-span-1 flex items-center"><Label className="text-[10px] font-black uppercase text-slate-400">GST Type</Label></div>
              <div className="md:col-span-3">
                <Select disabled={readOnly} value={formData.taxMode ?? 'WITH_GST'} onValueChange={(val: any) => setFormData(prev => ({ ...prev, taxMode: val }))}>
                  <SelectTrigger className="h-10 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-[10px] font-bold uppercase shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl">
                    <SelectItem value="WITH_GST" className="text-[10px] font-bold uppercase py-2">WITH GST (TAXABLE)</SelectItem>
                    <SelectItem value="WITHOUT_GST" className="text-[10px] font-bold uppercase py-2">WITHOUT GST (NIL/EXEMPT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </div>

        <Card className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center no-print">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Product Matrix {formData.sourceDocId && '(Imported Node)'}</h3>
            {!readOnly && !formData.sourceDocId && <Button variant="ghost" size="sm" className="h-8 text-[8px] font-black uppercase text-primary gap-1.5" onClick={handleAddItem}><PlusCircle className="h-3.5 w-3.5" /> Append Item</Button>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-border text-[8px] font-black uppercase text-slate-400">
                  <th className="py-3 px-4 w-12 text-center border-r dark:border-border">SR.</th>
                  <th className="py-3 px-4 border-r dark:border-border">PRODUCT & DESCRIPTION</th>
                  <th className="py-3 px-4 w-24 border-r dark:border-border">HSN/SAC</th>
                  <th className="py-3 px-4 w-20 text-center border-r dark:border-border">QTY.</th>
                  {!isDeliveryChallan && (
                    <>
                      <th className="py-3 px-4 w-32 text-center border-r dark:border-border">RATE</th>
                      {isGstApplicable && <th className="py-3 px-4 w-20 text-center border-r dark:border-border">GST %</th>}
                      {showDiscount && <th className="py-3 px-4 w-24 text-center border-r dark:border-border">DISCOUNT</th>}
                      <th className="py-3 px-4 w-32 text-right">TOTAL</th>
                    </>
                  )}
                  {isDeliveryChallan && <th className="py-3 px-4 text-left">REMARKS</th>}
                  <th className="py-3 px-4 w-16 text-center no-print"></th>
                </tr>
              </thead>
              <tbody>
                {(formData.items || []).map((item, idx) => (
                  <tr key={item.id} className="border-b border-slate-100 dark:border-border hover:bg-slate-50/50 align-top">
                    <td className="text-center py-6 border-r dark:border-border text-[10px] font-bold text-slate-300">{idx + 1}</td>
                    <td className="p-4 border-r dark:border-border space-y-4">
                      <Select disabled={readOnly || !!formData.sourceDocId} value={item.productId ?? ''} onValueChange={pId => { const p = products.find(x => x.id === pId); handleUpdateItem(idx, { productId: pId, description: p?.name || '', note: p?.description || '', hsn: p?.hsn || '', price: p?.saleRate || 0, imageUrl: p?.imageUrls?.[0] || p?.imageUrl || '', gstRate: p?.gstRate || 18, unit: p?.uom || 'Nos' }); }}>
                        <SelectTrigger className="border-none bg-slate-50 h-10 text-[11px] font-black uppercase rounded-lg shadow-inner"><SelectValue placeholder="Identify Product..." /></SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-100 shadow-2xl">{products.filter(p => p.name).map(p => <SelectItem key={p.id} value={p.id} className="text-[10px] font-bold uppercase py-2">{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                      
                      <div className="flex gap-4 items-start">
                        <div className="flex-1 space-y-2">
                           <Input readOnly={readOnly || !!formData.sourceDocId} placeholder="Part Name" className="h-9 bg-white border-slate-100 text-[10px] font-bold uppercase" value={item.description ?? ''} onChange={e => handleUpdateItem(idx, {description: e.target.value})} />
                           <Textarea readOnly={readOnly || !!formData.sourceDocId} placeholder="Description" className="min-h-[60px] bg-white border-slate-100 text-[10px] font-medium resize-none" value={item.note ?? ''} onChange={e => handleUpdateItem(idx, {note: e.target.value})} />
                        </div>
                        
                        <div className="shrink-0">
                          <div className={cn(
                            "w-[140px] h-[140px] border-2 border-dashed rounded-xl overflow-hidden relative group transition-all",
                            item.imageUrl ? "border-slate-100 bg-white" : "border-slate-200 bg-slate-50 hover:border-primary/50"
                          )}>
                            {item.imageUrl ? (
                              <>
                                <img src={item.imageUrl} alt="Product" className="w-full h-full object-contain" />
                                {!readOnly && !formData.sourceDocId && (
                                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                                     <label htmlFor={`item-img-${item.id}`} className="cursor-pointer text-[8px] font-bold text-white uppercase hover:text-primary transition-colors">Replace</label>
                                     <button type="button" onClick={() => handleUpdateItem(idx, {imageUrl: ''})} className="text-[8px] font-bold text-red-400 uppercase hover:text-red-300 transition-colors">Remove</button>
                                  </div>
                                )}
                              </>
                            ) : (
                              <label htmlFor={`item-img-${item.id}`} className={cn(
                                "w-full h-full flex flex-col items-center justify-center gap-1 cursor-pointer",
                                (readOnly || !!formData.sourceDocId) && "cursor-default"
                              )}>
                                <ImageIcon className="h-5 w-5 text-slate-300" />
                                <span className="text-[7px] font-bold text-slate-400 uppercase text-center px-1">Upload Image</span>
                              </label>
                            )}
                            
                            {!readOnly && !formData.sourceDocId && (
                              <input 
                                type="file" 
                                id={`item-img-${item.id}`} 
                                className="hidden" 
                                accept="image/*" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    if (file.size > 5 * 1024 * 1024) {
                                      toast({ variant: "destructive", title: "File too large", description: "Maximum allowed size is 5MB." });
                                      return;
                                    }
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      handleUpdateItem(idx, { imageUrl: reader.result as string });
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }} 
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 border-r dark:border-border"><Input readOnly className="border-none bg-transparent h-10 text-center text-[10px] font-code" value={item.hsn ?? ''} /></td>
                    <td className="p-4 border-r dark:border-border">
                      <div className="space-y-1">
                        <Input readOnly={readOnly && !isDeliveryChallan} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black" value={item.qty ?? 0} onChange={e => handleUpdateItem(idx, {qty: Number(e.target.value)})} />
                        <Input readOnly={readOnly && !isDeliveryChallan} className="h-6 bg-transparent border-none text-[8px] font-bold text-center text-slate-400 uppercase" value={item.unit ?? ''} onChange={e => handleUpdateItem(idx, {unit: e.target.value})} placeholder="UNIT" />
                      </div>
                      {isDeliveryChallan && item.sourceQty !== undefined && (
                        <p className="text-[8px] font-bold text-slate-400 uppercase text-center mt-1">Source: {item.sourceQty}</p>
                      )}
                    </td>
                    {!isDeliveryChallan && (
                      <>
                        <td className="p-4 border-r dark:border-border"><Input readOnly={readOnly || !!formData.sourceDocId} type="number" className="h-10 bg-slate-50 border-none rounded-lg text-center text-[11px] font-black" value={item.price ?? 0} onChange={e => handleUpdateItem(idx, {price: Number(e.target.value)})} /></td>
                        {isGstApplicable && (
                          <td className="p-4 border-r dark:border-border">
                            <Select disabled={readOnly || !!formData.sourceDocId} value={(item.gstRate ?? 18).toString()} onValueChange={(val)=>handleUpdateItem(idx, {gstRate: Number(val)})}>
                              <SelectTrigger className="h-9 border-none bg-slate-50 rounded-lg text-[10px] font-bold"><SelectValue /></SelectTrigger>
                              <SelectContent><SelectItem value="0">0%</SelectItem><SelectItem value="5">5%</SelectItem><SelectItem value="12">12%</SelectItem><SelectItem value="18">18%</SelectItem><SelectItem value="28">28%</SelectItem></SelectContent>
                            </Select>
                          </td>
                        )}
                        {showDiscount && (
                          <td className="p-4 border-r dark:border-border">
                            <div className="flex flex-col gap-1">
                              <Input readOnly={readOnly || !!formData.sourceDocId} type="number" className="h-9 bg-slate-50 border-none rounded-lg text-center text-[10px] font-bold" value={item.discount ?? 0} onChange={e => handleUpdateItem(idx, {discount: Number(e.target.value)})} />
                              <Select disabled={readOnly || !!formData.sourceDocId} value={item.discountType ?? 'percentage'} onValueChange={(val: any) => handleUpdateItem(idx, {discountType: val})}>
                                <SelectTrigger className="h-6 border-none bg-transparent text-[8px] font-bold uppercase"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-lg shadow-xl">
                                  <SelectItem value="percentage">%</SelectItem>
                                  <SelectItem value="amount">Amt</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </td>
                        )}
                        <td className="p-4 text-right text-[11px] font-black text-[#001F3D] py-6 border-r dark:border-border">₹ {(item.total ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </>
                    )}
                    {isDeliveryChallan && <td className="p-4"><Textarea readOnly={readOnly} placeholder="Technical remarks..." className="min-h-[80px] bg-slate-50 border-none rounded-lg text-[10px] font-medium" value={item.remarks ?? ''} onChange={e => handleUpdateItem(idx, {remarks: e.target.value})} /></td>}
                    <td className="p-4 text-center no-print">{!readOnly && !formData.sourceDocId && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-4 w-4" /></Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 no-print">
          <div className="col-span-12 lg:col-span-7 space-y-6">
            {isAccountPayable || isAccountReceivable ? (
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-[2.5rem] space-y-8">
                 <div className="flex items-center gap-3 border-b pb-4">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary"><Wallet className="h-5 w-5" /></div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-[#001F3D]">{isAccountPayable ? 'Vendor Payment Matrix' : 'Customer Payment Matrix'}</h3>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                       <Label className="text-[10px] font-bold uppercase text-slate-400">Payment Classification</Label>
                       <Select disabled={readOnly} value={formData.paymentType ?? 'FULL PAYMENT'} onValueChange={(v: any) => setFormData(prev => ({ ...prev, paymentType: v, amount: v === 'FULL PAYMENT' && prev.sourceDocTotal ? (prev.sourceDocTotal - previouslyProcessedAmount) : (prev.amount ?? 0) }))}>
                          <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase shadow-inner"><SelectValue /></SelectTrigger>
                          <SelectContent className="rounded-xl">
                             <SelectItem value="FULL PAYMENT" className="text-[10px] font-bold uppercase py-2">FULL SETTLEMENT</SelectItem>
                             <SelectItem value="PARTIAL PAYMENT" className="text-[10px] font-bold uppercase py-2">PARTIAL PAYMENT</SelectItem>
                             <SelectItem value="ADVANCE PAYMENT" className="text-[10px] font-bold uppercase py-2">ADVANCE RECEIPT</SelectItem>
                          </SelectContent>
                       </Select>
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[10px] font-bold uppercase text-slate-400">Payment Mode</Label>
                       <Select disabled={readOnly} value={formData.paymentMethod ?? 'BANK TRANSFER'} onValueChange={(v) => setFormData(prev => ({ ...prev, paymentMethod: v }))}>
                          <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase shadow-inner"><SelectValue /></SelectTrigger>
                          <SelectContent className="rounded-xl">
                             {['BANK TRANSFER', 'NEFT', 'RTGS', 'IMPS', 'UPI', 'CHEQUE', 'CASH'].map(m => <SelectItem key={m} value={m} className="text-[10px] font-bold uppercase py-2">{m}</SelectItem>)}
                          </SelectContent>
                       </Select>
                    </div>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                       <Label className="text-[10px] font-bold uppercase text-slate-400">Transaction Reference (UTR/Cheque)</Label>
                       <Input disabled={readOnly} placeholder="e.g. UTR-XXXX" className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold font-code" value={formData.transactionRef ?? ''} onChange={(e) => setFormData(prev => ({ ...prev, transactionRef: e.target.value }))} />
                    </div>
                    <div className="space-y-3">
                       <Label className="text-[10px] font-bold uppercase text-slate-400">{isAccountPayable ? 'Payment Amount' : 'Received Amount'}</Label>
                       <div className="relative">
                          <Input disabled={readOnly || formData.paymentType === 'FULL PAYMENT'} type="number" placeholder="0.00" className="h-12 bg-slate-50 border-none rounded-xl text-lg font-display font-bold text-emerald-600 pl-10 shadow-inner" value={formData.amount ?? 0} onChange={(e) => setFormData(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))} />
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                       </div>
                    </div>
                 </div>
                 <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase text-slate-400">Node Remarks</Label>
                    <Textarea disabled={readOnly} placeholder="Operational context..." className="min-h-[80px] bg-slate-50 border-none rounded-xl text-xs font-medium" value={formData.paymentRemarks ?? ''} onChange={(e) => setFormData(prev => ({ ...prev, paymentRemarks: e.target.value }))} />
                 </div>
              </Card>
            ) : isPurchaseInvoice ? (
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-[2.5rem] space-y-8">
                 <div className="flex items-center gap-3 border-b pb-4">
                    <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Landmark className="h-5 w-5" /></div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-[#001F3D]">Vendor Bank Details</h3>
                 </div>
                 {formData.customerId ? (
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                      <div className="space-y-1.5"><Label className="text-[9px] font-bold uppercase text-slate-400">Bank Name</Label><p className="text-xs font-bold text-slate-700 uppercase">{vendors.find(v=>v.id===formData.customerId)?.bankName || 'Vendor Bank Details Not Available'}</p></div>
                      <div className="space-y-1.5"><Label className="text-[9px] font-bold uppercase text-slate-400">Account Holder</Label><p className="text-xs font-bold text-slate-700 uppercase">{vendors.find(v=>v.id===formData.customerId)?.bankAccountHolder || 'Not Available'}</p></div>
                      <div className="space-y-1.5"><Label className="text-[9px] font-bold uppercase text-slate-400">Account Number</Label><p className="text-xs font-bold text-slate-700 uppercase font-code">{vendors.find(v=>v.id===formData.customerId)?.bankAccountNumber || 'Not Available'}</p></div>
                      <div className="space-y-1.5"><Label className="text-[9px] font-bold uppercase text-slate-400">IFSC Code</Label><p className="text-xs font-bold text-slate-700 uppercase font-code">{vendors.find(v=>v.id===formData.customerId)?.bankIFSC || 'Not Available'}</p></div>
                      <div className="space-y-1.5"><Label className="text-[9px] font-bold uppercase text-slate-700 uppercase">{vendors.find(v=>v.id===formData.customerId)?.bankBranch || 'Not Available'}</p></div>
                      <div className="space-y-1.5"><Label className="text-[9px] font-bold uppercase text-slate-700 uppercase">{vendors.find(v=>v.id===formData.customerId)?.accountType || 'Not Available'}</Label></div>
                   </div>
                 ) : (
                   <div className="py-10 text-center opacity-30 flex flex-col items-center">
                      <ShieldAlert className="h-8 w-8 mb-4 text-slate-300" />
                      <p className="text-[10px] font-bold uppercase">Select vendor to initialize bank matrix</p>
                   </div>
                 )}
              </Card>
            ) : (
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-8">
                <div className="flex justify-between items-center border-b pb-4">
                  <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary"><FileSignature className="h-5 w-5" /></div>
                      <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">Commercial Terms</h3>
                  </div>
                  <Select disabled={readOnly} value={formData.termsTemplateId ?? ''} onValueChange={(val) => { const template = activeQuotationTemplates.find(t => t.id === val); if (template) setFormData(prev => ({...prev, terms: template.content, termsTemplateId: val, termsTemplateName: template.name})); }}>
                      <SelectTrigger className="h-9 w-64 bg-slate-50 border-none rounded-lg text-[9px] font-black uppercase shadow-inner"><SelectValue placeholder="SELECT TEMPLATE MATRIX" /></SelectTrigger>
                      <SelectContent className="rounded-xl shadow-2xl">{activeQuotationTemplates.map(t => <SelectItem key={t.id} value={t.id} className="text-[9px] font-bold uppercase py-2">{t.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl shadow-inner min-h-[100px] p-4"><Textarea readOnly={readOnly} className="min-h-[120px] bg-transparent border-none text-[10px] font-medium leading-relaxed resize-none p-0" value={formData.terms ?? ''} onChange={e => setFormData(prev => ({...prev, terms: e.target.value}))} /></div>
              </Card>
            )}

            {!isAccountPayable && !isAccountReceivable && !isPurchaseInvoice && activeTab !== 'purchase_order' && !isDeliveryChallan && (
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-sm rounded-xl space-y-8">
                 <div className="flex items-center gap-3 border-b pb-4">
                    <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Landmark className="h-5 w-5" /></div>
                    <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">Settlement Matrix</h3>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                    <div className="space-y-1.5 w-fit">
                      <Label className="text-[9px] font-bold uppercase text-slate-400">Bank Name</Label>
                      <Input 
                        readOnly 
                        className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase text-slate-600 cursor-not-allowed shadow-inner max-w-[300px] px-6" 
                        value={uiSettings.erpBankName || formData.erpBankName || '—'} 
                      />
                    </div>
                    <div className="space-y-1.5 w-fit">
                      <Label className="text-[9px] font-bold uppercase text-slate-400">Account Holder</Label>
                      <Input 
                        readOnly 
                        className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase text-slate-600 cursor-not-allowed shadow-inner max-w-[300px] px-6" 
                        value={uiSettings.erpBankAccountHolder || formData.erpBankAccountHolder || '—'} 
                      />
                    </div>
                    <div className="space-y-1.5 w-fit">
                      <Label className="text-[9px] font-bold uppercase text-slate-400">Account Number</Label>
                      <Input 
                        readOnly 
                        className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold font-code text-slate-600 cursor-not-allowed shadow-inner max-w-[300px] px-6" 
                        value={uiSettings.erpBankAccountNumber || formData.erpBankAccountNumber || '—'} 
                      />
                    </div>
                    <div className="space-y-1.5 w-fit">
                      <Label className="text-[9px] font-bold uppercase text-slate-400">IFSC Code</Label>
                      <Input 
                        readOnly 
                        className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold font-code uppercase text-slate-600 cursor-not-allowed shadow-inner max-w-[300px] px-6" 
                        value={uiSettings.erpBankIFSC || formData.erpBankIFSC || '—'} 
                      />
                    </div>
                 </div>
              </Card>
            )}
          </div>

          <div className="col-span-12 lg:col-span-5 space-y-6">
            {!isDeliveryChallan && (
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl space-y-6">
                <div className="flex items-center justify-between border-b pb-4">
                  <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest flex items-center gap-2">
                    <Receipt className="h-4 w-4" /> 
                    {isAccountPayable || isAccountReceivable ? 'Payment Architecture' : 'Billing Summary'}
                  </h3>
                  {!readOnly && !formData.sourceDocId && (
                    <Button variant="ghost" size="sm" onClick={handleAddCharge} className="h-7 text-[8px] font-black uppercase text-primary gap-1.5">
                      <PlusCircle className="h-3.5 w-3.5" /> Add Charge
                    </Button>
                  )}
                </div>
                
                {!(isAccountPayable || isAccountReceivable) && (
                  <div className="space-y-4">
                    {(formData.additionalChargesList || []).map((charge, cIdx) => (
                      <div key={charge.id || cIdx} className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-5">
                          <Select disabled={readOnly || !!formData.sourceDocId} value={charge.type ?? 'TRANSPORT'} onValueChange={(val: any)=>handleUpdateCharge(cIdx, {type: val})}>
                            <SelectTrigger className="h-9 text-[10px] bg-slate-50 border-none rounded-lg"><SelectValue /></SelectTrigger>
                            <SelectContent className="rounded-lg shadow-xl">
                              <SelectItem value="TRANSPORT" className="text-[10px] font-bold uppercase">TRANSPORT</SelectItem>
                              <SelectItem value="PACKING" className="text-[10px] font-bold uppercase">PACKING</SelectItem>
                              <SelectItem value="LIFTING" className="text-[10px] font-bold uppercase">LIFTING</SelectItem>
                              <SelectItem value="OTHER" className="text-[10px] font-bold uppercase">OTHER</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="col-span-5">
                          <Input disabled={readOnly || !!formData.sourceDocId} className="h-9 text-[10px] bg-slate-50 border-none rounded-lg text-center font-bold" type="number" value={charge.amount ?? 0} onChange={e => handleUpdateCharge(cIdx, {amount: Number(e.target.value)})} />
                        </div>
                        <div className="col-span-2">
                          <Button disabled={readOnly || !!formData.sourceDocId} variant="ghost" size="icon" onClick={() => handleRemoveCharge(cIdx)}><X className="h-4 w-4 text-red-500" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isAccountPayable || isAccountReceivable ? (
                  <div className="space-y-4 pt-4">
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase">
                      <span>INVOICE GRAND TOTAL</span>
                      <span>₹ {(formData.sourceDocTotal ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase">
                      <span>PREVIOUS VALID RECEIPTS</span>
                      <span>₹ {(previouslyProcessedAmount ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-6 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary shadow-inner">
                      <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">{isAccountReceivable ? 'RECEIVED AMOUNT' : 'PAYMENT AMOUNT'}</span>
                      <span className="text-2xl font-display font-black text-[#001F3D] dark:text-primary mr-4">₹ {(formData.amount ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="pt-4 border-t space-y-4">
                        <div className="flex justify-between items-center text-rose-600 font-bold text-[11px] uppercase tracking-widest">
                          <span>PENDING PAYMENT BALANCE</span>
                          <span>₹ {(remainingBalance ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-rose-500" style={{ width: `${Math.max(0, Math.min(100, (remainingBalance / (formData.sourceDocTotal || 1)) * 100))}%` }} />
                        </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 pt-4">
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase">
                      <span>SUBTOTAL (GROSS)</span>
                      <span>₹ {(totalBaseVal ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                    </div>
                    {showDiscount && (
                      <div className="flex justify-between items-center text-[11px] font-bold text-rose-400 uppercase tracking-widest">
                        <span>TOTAL DISCOUNT (-)</span>
                        <span>- ₹ {(totalDiscountVal ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-50 uppercase">
                      <span>TAXABLE VALUE (NET)</span>
                      <span>₹ {(totalQuotationVal ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                    </div>
                    {isGstApplicable && (
                      <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase">
                        <span>GST MATRIX</span>
                        <span>₹ {(totalTax ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                      </div>
                    )}
                    <div className="bg-[#FFFDE7] dark:bg-slate-800/80 p-6 -mx-8 flex justify-between items-center border-y-2 border-[#001F3D] dark:border-primary shadow-inner">
                      <span className="text-sm font-black uppercase text-[#001F3D] dark:text-primary ml-4">GRAND TOTAL</span>
                      <span className="text-2xl font-display font-black text-[#001F3D] dark:text-primary mr-4">₹ {(grandTotal ?? 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                    </div>
                    <div className="pt-4 space-y-1 animate-in fade-in duration-500">
                      <p className="text-[9px] font-black uppercase text-slate-300 tracking-[0.2em]">Amount in Words</p>
                      <p className="text-[14px] font-bold uppercase text-slate-500 leading-relaxed whitespace-pre-wrap">
                        {numberToWords(grandTotal || 0)}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            )}

            <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2xl space-y-8">
               <div className="flex items-center gap-3 border-b pb-4">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary"><ShieldCheck className="h-5 w-5" /></div>
                  <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">Authorized Signatory</h3>
               </div>
               <div className="flex flex-col items-center gap-6 text-center">
                  <div className="relative group w-full h-32 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-center p-4">
                     {!isDeliveryChallan && (formData.signatorySignature || uiSettings.signatorySignature) ? (
                        <img src={formData.signatorySignature || uiSettings.signatorySignature} className="max-h-full max-w-full object-contain" alt="Signatory" />
                     ) : (
                        <div className="flex flex-col items-center gap-2 opacity-20"><FileSignature className="h-10 w-10" /><span className="text-[8px] font-black uppercase tracking-widest">{isDeliveryChallan ? 'Authorized Signature & Stamp' : 'No Signature'}</span></div>
                     )}
                  </div>
                  <div className="space-y-1">
                     <p className="text-[11px] font-black uppercase text-[#001F3D]">{isDeliveryChallan ? '' : (formData.signatoryName || uiSettings.signatoryName || 'UNSET')}</p>
                     <p className="text-[8px] font-bold text-slate-400 uppercase">{isDeliveryChallan ? 'Authorized Signature & Stamp' : (formData.signatoryDesignation || uiSettings.signatoryDesignation || 'Authorized Signatory')}</p>
                  </div>
               </div>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={isConfirmCloseOpen} onOpenChange={setIsConfirmCloseOpen}>
        <DialogContent className="max-w-md bg-white p-0 rounded-none overflow-hidden border-none shadow-2xl">
          <DialogHeader className="p-10 bg-[#001F3D] text-white flex flex-row items-center gap-6">
            <AlertTriangle className="h-12 w-12 text-amber-500" />
            <DialogTitle className="text-2xl font-display font-black uppercase">Unsaved Changes</DialogTitle>
          </DialogHeader>
          <div className="p-10 space-y-8">
            <p className="text-sm font-medium text-slate-600">Discard unsaved changes and close this document?</p>
            <div className="flex gap-4">
              <Button variant="ghost" className="flex-1 rounded-none h-14 font-black uppercase text-[10px] text-slate-400" onClick={() => setIsConfirmCloseOpen(false)}>Cancel</Button>
              <Button className="flex-1 bg-red-600 text-white rounded-none h-14 font-black uppercase text-[10px] shadow-lg shadow-red-600/20" onClick={() => { erpRecoveryProtocol(); onBack(); }}>Discard & Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black font-sans p-0 m-0 print-matrix z-[1000] print:block print:relative print:z-auto">
        {activeDesignerTemplate ? (
          <DynamicA4Renderer record={formData} layout={activeDesignerTemplate} uiSettings={uiSettings} />
        ) : (
          <div className="p-[8mm] space-y-6 relative bg-white min-h-[297mm] flex flex-col">
            <header className="flex justify-between items-start border-b-2 border-[#001F3D] pb-5">
              <div className="flex gap-6 items-start">
                {(formData.companyLogo || uiSettings.brandLogo) && <img src={formData.companyLogo || uiSettings.brandLogo} className="w-20 h-20 object-contain" alt="" />}
                <div className="space-y-1">
                  <h1 className="text-xl font-black uppercase leading-none text-[#001F3D]">{formData.companyName || uiSettings.erpCompanyName}</h1>
                  <p className="text-[8px] font-bold text-primary uppercase tracking-[0.3em] mt-1">{formData.companyTagline || uiSettings.erpTagline}</p>
                </div>
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-black uppercase text-[#001F3D]">{formData.type === 'delivery_challan' ? 'DELIVERY CHALLAN' : formData.type?.replace('_', ' ')}</h2>
                <p className="text-xs font-bold text-primary font-code uppercase">#{formData.number}</p>
              </div>
            </header>
            <div className="border border-slate-200 mt-10">
               <table className="w-full border-collapse">
                  <thead className="bg-[#001F3D] text-white">
                     <tr className="text-[7px] font-black uppercase tracking-wider">
                        <th className="p-2 text-center w-[10mm]">SR.</th>
                        <th className="p-2 text-left">DESCRIPTION</th>
                        <th className="p-2 text-center w-[18mm]">HSN</th>
                        <th className="p-2 text-center w-[12mm]">QTY</th>
                        {formData.type !== 'delivery_challan' && (
                          <>
                            <th className="p-2 text-right w-[24mm] pr-2">RATE</th>
                            {isGstApplicable && <th className="p-2 text-center w-[12mm]">GST</th>}
                            <th className="p-2 text-right w-[24mm] pr-4">TOTAL</th>
                          </>
                        )}
                        {formData.type === 'delivery_challan' && <th className="p-2 text-left">REMARKS</th>}
                     </tr>
                  </thead>
                  <tbody>
                     {(formData.items || []).map((item, idx) => (
                       <tr key={item.id} className="border-b border-slate-100 align-top">
                         <td className="p-2 text-center text-[9px] text-slate-400">{idx + 1}</td>
                         <td className="p-2 font-bold text-[10px] uppercase text-[#001F3D]">{item.description}</td>
                         <td className="p-2 text-center text-[9px] font-code">{item.hsn}</td>
                         <td className="p-2 text-center text-[#001F3D]">{item.qty}</td>
                         {formData.type !== 'delivery_challan' && (
                           <>
                             <td className="p-2 text-right pr-2 text-[#001F3D] font-bold">₹ {item.price?.toLocaleString()}</td>
                             {isGstApplicable && <td className="p-2 text-center text-[9px]">{item.gstRate}%</td>}
                             <td className="p-2 text-right pr-4 text-[10px] font-black text-[#001F3D]">₹ {item.total?.toLocaleString()}</td>
                           </>
                         )}
                         {formData.type === 'delivery_challan' && <td className="p-2 text-[8px] text-slate-500 italic">{item.remarks || '---'}</td>}
                       </tr>
                     ))}
                  </tbody>
               </table>
            </div>
            <div className="mt-auto pt-20 flex justify-end">
               <div className="w-64 text-center space-y-6">
                  {uiSettings?.signatorySignature && <img src={uiSettings.signatorySignature} alt="Signature" className="h-16 mx-auto object-contain" />}
                  <div className="border-t-2 border-slate-900 pt-1">
                     <p className="text-[9px] font-black uppercase text-[#001F3D] leading-none">Authorized Signatory</p>
                     <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{uiSettings?.signatoryName}</p>
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export function BillingManagement({ 
  currentUser, customers, vendors, records, orders, users, inventory, products, permissions, 
  onSaveRecord, onDeleteRecord, uiSettings, initialTab = 'invoice',
  jobWorks = [], onNavigateToJobWork, onNavigateToWorkOrder, enableReports = false
}: {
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
  enableReports?: boolean;
}) {
  const db = useFirestore();
  const { isOnline } = useFirebase();
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  const [activeView, setActiveView] = useState<'ledger' | 'reports' | 'outstanding'>(enableReports ? 'reports' : 'ledger');
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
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
  const [formData, setFormData] = useState<Partial<BillingRecord>>({});
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const isGstApplicable = formData.taxMode !== 'WITHOUT_GST';

  const purchaseOrders = useMemo(() => (records || []).filter(r => r.type === 'purchase_order'), [records]);
  const quotations = useMemo(() => (records || []).filter(r => r.type === 'quotation'), [records]);
  const salesInvoices = useMemo(() => (records || []).filter(r => r.type === 'invoice'), [records]);
  const proformaInvoices = useMemo(() => (records || []).filter(r => r.type === 'proforma'), [records]);

  const showDiscount = useMemo(() => {
    const type = formData.type || initialTab;
    const isApplicableType = ['quotation', 'invoice', 'proforma', 'purchase_invoice', 'purchase_order', 'sale_order'].includes(type);
    const isRevisionState = (parseInt(formData.revisionNumber || '0', 10) > 0) || (formData.status === 'Revised');
    const isDraft = formData.status === 'Draft';
    return isApplicableType && isRevisionState && !isDraft;
  }, [formData.type, formData.revisionNumber, formData.status, initialTab]);

  const totals = useMemo(() => {
    const items = formData.items || [];
    let totalBase = 0;
    let totalQuotation = 0;
    let totalTaxAmt = 0;

    items.forEach(item => {
      const base = (item.qty || 0) * (item.price || 0);
      let disc = 0;
      if (showDiscount && item.discount > 0) {
        if (item.discountType === 'percentage') disc = base * (item.discount / 100);
        else disc = item.discount;
      }
      const net = base - disc;
      totalBase += base;
      totalQuotation += net;
      
      if (formData.taxMode !== 'WITHOUT_GST') {
        totalTaxAmt += net * ((item.gstRate || 0) / 100);
      }
    });

    const addCharges = (formData.additionalChargesList || []).reduce((acc, c) => acc + (c.amount || 0), 0);
    let grand = totalQuotation + totalTaxAmt + addCharges;
    if (formData.isRoundOffActive) grand = Math.round(grand);

    return { totalBase, totalQuotation, totalTaxAmt, addCharges, grand };
  }, [formData.items, formData.additionalChargesList, formData.isRoundOffActive, formData.taxMode, showDiscount]);

  const previouslyProcessedAmount = useMemo(() => {
    if (!formData.sourceDocId) return 0;
    const paymentType = formData.type;
    return (records || [])
      .filter(r => r.type === paymentType && r.sourceDocId === formData.sourceDocId && r.id !== formData.id && (r.status === 'Paid' || r.status === 'Authorized' || r.status === 'Completed'))
      .reduce((acc, r) => acc + (r.amount || 0), 0);
  }, [formData.sourceDocId, formData.type, formData.id, records]);

  const remainingBalance = useMemo(() => {
    if (!formData.sourceDocTotal) return 0;
    return formData.sourceDocTotal - previouslyProcessedAmount - (formData.amount || 0);
  }, [formData.sourceDocTotal, previouslyProcessedAmount, formData.amount]);

  const activeDesignerTemplate = useMemo(() => {
    const docType = initialTab === 'invoice' ? 'invoice' : initialTab;
    return uiSettings.allLayouts?.find(l => l.documentType === docType && l.status === 'Active');
  }, [uiSettings.allLayouts, initialTab]);

  const handleOpenForm = (type: string, record?: BillingRecord, isView: boolean = false) => {
    setIsViewMode(isView);
    if (record) {
      setEditingRecordId(record.id);
      setFormData(record);
    } else {
      setEditingRecordId(null);
      const fy = getFinancialYear();
      const seriesKey = `${type}_${fy}`;
      const series = uiSettings.numberSeries?.[seriesKey];
      let initialNumber = "";
      if (series) {
         const fyRecords = (records || []).filter(r => r.type === type && (r.number || '').startsWith(fy));
         let maxSerial = series.currentNumber || 0;
         fyRecords.forEach(r => {
           const parts = (r.number || '').split(series.separator || '-');
           const serial = parseInt(parts[parts.length - 1]);
           if (!isNaN(serial) && serial > maxSerial) maxSerial = serial;
         });
         initialNumber = formatDocNumber(series.prefix, maxSerial + 1, series.length, fy);
      } else {
         initialNumber = "PENDING_ALLOCATION";
      }

      const initialDate = new Date().toISOString().split('T')[0];
      let initialDueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      if (type === 'purchase_order' || type === 'outward_payment' || type === 'inward_payment' || type === 'purchase_invoice') {
        const d = new Date();
        d.setDate(d.getDate() + 30);
        initialDueDate = d.toISOString().split('T')[0];
      }

      setFormData({
        id: `REC-${Date.now()}`, type, customerName: '', customerId: '', date: initialDate,
        dueDate: initialDueDate,
        number: initialNumber, status: 'Draft', revisionNumber: '0',
        taxMode: 'WITH_GST',
        items: [{ id: '1', description: '', note: '', hsn: '', qty: 1, unit: 'Nos', price: 0, discount: 0, discountType: 'percentage', gstRate: 18, total: 0 }],
        additionalChargesList: [], terms: '', companyName: uiSettings.erpCompanyName || '', 
        companyTagline: uiSettings.erpTagline || '', companyAddress: uiSettings.erpAddress || '', 
        companyGst: uiSettings.erpGstNumber || '', companyLogo: uiSettings.brandLogo || '', 
        erpBankName: uiSettings.erpBankName || '', erpBankAccountNumber: uiSettings.erpBankAccountNumber || '', 
        erpBankIFSC: uiSettings.erpBankIFSC || '', erpBankAccountHolder: uiSettings.erpBankAccountHolder || '', 
        erpBankBranch: uiSettings.erpBankBranch || '', signatoryName: uiSettings.signatoryName || '', 
        signatoryDesignation: uiSettings.signatoryDesignation || '', signatorySignature: uiSettings.signatorySignature || '',
        paymentType: 'FULL PAYMENT', paymentMethod: 'BANK TRANSFER', amount: 0,
        dispatchType: 'FINISHED_GOODS', recipientType: 'CUSTOMER',
        sourceDocType: type === 'inward_payment' ? 'SALES INVOICE' : type === 'purchase_invoice' || type === 'proforma' ? 'QUOTATION' : (type === 'invoice' ? 'QUOTATION' : (type === 'delivery_challan' ? 'SALES INVOICE' : 'WORK ORDER'))
      });
    }
    setIsRecordFormOpen(true);
  };

  const handleSave = async () => {
    if (!formData.customerId || !formData.number || isSaving) return;
    if (!isOnline) {
      toast({ variant: "destructive", title: "Offline Error", description: "Operation requires a live connection." });
      return;
    }
    setIsSaving(true);
    try {
      const isPaymentType = formData.type === 'inward_payment' || formData.type === 'outward_payment';
      const finalAmount = isPaymentType ? (formData.amount || 0) : totals.grand;

      if (!editingRecordId) {
        const fy = getFinancialYear();
        const seriesKey = `${formData.type}_${fy}`;
        const masterAdmin = users.find(u => u.role === 'Master Admin' || u.id === 'admin-master-node' || u.role === 'Super Master Admin');
        if (!masterAdmin) throw new Error("Administrative node not identified.");
        
        await runTransaction(db, async (transaction) => {
          const adminRef = doc(db, 'users', masterAdmin.id);
          const adminDoc = await transaction.get(adminRef);
          let settings: UISettings = { ...uiSettings };
          if (adminDoc.exists()) {
             settings = { ...settings, ...(adminDoc.data()?.uiSettings || {}) };
          }
          const currentNumberSeries = settings.numberSeries || {};
          let series = currentNumberSeries[seriesKey];
          if (!series) {
            const defaultPrefix = DEFAULT_PREFIXES[formData.type || ''] || 'DOC';
            series = { prefix: defaultPrefix, startingNumber: 1, currentNumber: 0, length: 3, fyFormat: 'YY-YY', separator: '-', resetEveryFY: true, manualOverride: false } as any;
          }
          let nextSerial = (series!.currentNumber || 0) + 1;
          const finalDocNumber = formatDocNumber(series!.prefix, nextSerial, series!.length, fy);
          const finalRecord = { 
            ...formData, 
            number: finalDocNumber, 
            subTotal: totals.totalBase, 
            discountTotal: totals.totalBase - totals.totalQuotation, 
            taxableValue: totals.totalQuotation, 
            taxTotal: totals.totalTaxAmt, 
            amount: finalAmount, 
            previouslyProcessedAmount, 
            remainingBalance, 
            updatedAt: new Date().toISOString(),
            erpBankName: uiSettings.erpBankName || formData.erpBankName,
            erpBankAccountHolder: uiSettings.erpBankAccountHolder || formData.erpBankAccountHolder,
            erpBankAccountNumber: uiSettings.erpBankAccountNumber || formData.erpBankAccountNumber,
            erpBankIFSC: uiSettings.erpBankIFSC || formData.erpBankIFSC,
            erpBankBranch: uiSettings.erpBankBranch || formData.erpBankBranch,
          } as BillingRecord;
          transaction.set(doc(db, 'billing', finalRecord.id!), finalRecord, { merge: true });
          transaction.update(adminRef, { [`uiSettings.numberSeries.${seriesKey}`]: { ...series, currentNumber: nextSerial } });
        });
        toast({ title: "Ledger Synchronized" });
      } else {
        const finalRecord = { 
          ...formData, 
          subTotal: totals.totalBase, 
          discountTotal: totals.totalBase - totals.totalQuotation, 
          taxableValue: totals.totalQuotation, 
          taxTotal: totals.totalTaxAmt, 
          amount: finalAmount, 
          previouslyProcessedAmount, 
          remainingBalance, 
          updatedAt: new Date().toISOString(),
          erpBankName: uiSettings.erpBankName || formData.erpBankName,
          erpBankAccountHolder: uiSettings.erpBankAccountHolder || formData.erpBankAccountHolder,
          erpBankAccountNumber: uiSettings.erpBankAccountNumber || formData.erpBankAccountNumber,
          erpBankIFSC: uiSettings.erpBankIFSC || formData.erpBankIFSC,
          erpBankBranch: uiSettings.erpBankBranch || formData.erpBankBranch,
        } as BillingRecord;
        onSaveRecord(finalRecord);
        toast({ title: "Matrix Updated" });
      }
      setIsRecordFormOpen(false);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Persistence Failure", description: err.message });
    } finally { 
      setIsSaving(false);
      erpRecoveryProtocol();
    }
  };

  const handleExportPDF = async (record?: BillingRecord) => {
    const data = record || formData;
    const element = document.getElementById('quotation-print-matrix');
    if (!element || !data.number) return;
    setIsGeneratingPDF(true); 
    element.classList.remove('hidden');
    const originalFormData = formData;
    if (record) setFormData(record);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      const canvas = await html2canvas(element, { scale: 2 });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${data.number}.pdf`);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Export Error', description: 'Conversion protocol failed.' });
    } finally { 
      element.classList.add('hidden'); 
      setIsGeneratingPDF(false); 
      if (record) setFormData(originalFormData);
      erpRecoveryProtocol();
    }
  };

  const handlePrint = async (record?: BillingRecord) => {
    const data = record || formData;
    const element = document.getElementById('quotation-print-matrix');
    if (!element) return;
    element.classList.remove('hidden');
    const originalFormData = formData;
    if (record) setFormData(record);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      window.print();
    } finally {
      element.classList.add('hidden');
      if (record) setFormData(originalFormData);
      erpRecoveryProtocol();
    }
  };

  const handleCreateRevision = () => {
    if (!editingRecordId || !formData.id) return;
    const currentRevNum = parseInt(formData.revisionNumber || '0', 10);
    const nextRevNum = (currentRevNum + 1).toString();
    const newId = `REC-${Date.now()}`;
    const baseNumber = formData.parentNumber || (formData.number || '').split('/R')[0];
    const newDocNumber = `${baseNumber}/R${nextRevNum}`;
    const revisedRecord: Partial<BillingRecord> = { ...formData, id: newId, number: newDocNumber, parentNumber: baseNumber, revisionNumber: nextRevNum, status: 'Revised', date: new Date().toISOString().split('T')[0], updatedAt: new Date().toISOString() };
    onSaveRecord(revisedRecord as BillingRecord);
    setEditingRecordId(newId);
    setFormData(revisedRecord);
    toast({ title: "Revision Initialized" });
  };

  const handleVerifyPassword = () => {
    setIsVerifyingPassword(true);
    setTimeout(() => {
      const userRecord = users.find(u => u.id === currentUser || u.name === currentUser);
      const isMatch = (userRecord && userRecord.password === passwordAttempt) || (currentUser === 'admin-master-node' && passwordAttempt === 'admin123');
      if (isMatch) setDeleteStep(3);
      else toast({ variant: "destructive", title: "Verification Failed" });
      setIsVerifyingPassword(false);
    }, 800);
  };

  const handleFinalDelete = async () => {
    if (recordToDelete) {
      try {
        await onDeleteRecord(recordToDelete.id);
        toast({ title: "Ledger Node Purged" });
      } finally {
        setIsDeleteModalOpen(false);
        setRecordToDelete(null);
        setDeleteStep(1);
        setPasswordAttempt('');
        erpRecoveryProtocol();
      }
    }
  };

  const filteredRecords = useMemo(() => {
    const tabRecords = (records || []).filter(r => r.type === initialTab);
    const familyMap: Record<string, BillingRecord> = {};
    tabRecords.forEach(record => {
      const rootNumber = record.parentNumber || (record.number || '').split('/R')[0];
      if (!rootNumber) return;
      const existing = familyMap[rootNumber];
      if (!existing || parseInt(record.revisionNumber || '0') > parseInt(existing.revisionNumber || '0')) familyMap[rootNumber] = record;
    });
    return Object.values(familyMap).filter(r => (r.number || '').toLowerCase().includes(searchTerm.toLowerCase()) || (r.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()));
  }, [records, initialTab, searchTerm]);

  const outstandingInvoices = useMemo(() => {
    if (initialTab !== 'inward_payment') return [];
    return (records || [])
      .filter(r => r.type === 'invoice')
      .map(invoice => {
        const totalReceived = (records || [])
          .filter(r => r.type === 'inward_payment' && r.sourceDocId === invoice.id && (r.status === 'Paid' || r.status === 'Authorized' || r.status === 'Completed'))
          .reduce((acc, r) => acc + (r.amount || 0), 0);
        const pending = (invoice.amount || 0) - totalReceived;
        const dueDate = invoice.dueDate ? parseISO(invoice.dueDate) : null;
        const today = startOfToday();
        const daysOverdue = (dueDate && pending > 0 && isAfter(today, dueDate)) ? differenceInDays(today, dueDate) : 0;
        let paymentStatus = 'UNPAID';
        if (pending <= 0) paymentStatus = 'PAID';
        else if (totalReceived > 0) paymentStatus = 'PARTIALLY PAID';
        if (pending > 0 && daysOverdue > 0) paymentStatus = 'OVERDUE';
        return { ...invoice, totalReceived, pending, daysOverdue, paymentStatus };
      })
      .filter(invoice => invoice.pending > 0 && (searchTerm === '' || invoice.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || invoice.number.toLowerCase().includes(searchTerm.toLowerCase())));
  }, [records, initialTab, searchTerm]);

  const outstandingKPIs = useMemo(() => {
    const totalOutstanding = outstandingInvoices.reduce((acc, i) => acc + i.pending, 0);
    const totalOverdue = outstandingInvoices.filter(i => i.daysOverdue > 0).reduce((acc, i) => acc + i.pending, 0);
    const unpaidCount = outstandingInvoices.filter(i => i.totalReceived === 0).length;
    const partiallyPaidCount = outstandingInvoices.filter(i => i.totalReceived > 0).length;
    return { totalOutstanding, totalOverdue, unpaidCount, partiallyPaidCount };
  }, [outstandingInvoices]);

  const metrics = useMemo(() => {
    const tabFiltered = (records || []).filter(r => r.type === initialTab);
    const valuation = tabFiltered.reduce((acc, r) => acc + (r.amount || 0), 0);
    const pending = tabFiltered.filter(r => r.status === 'Draft' || r.status === 'Pending').length;
    const settled = tabFiltered.filter(r => r.status === 'Paid' || r.status === 'Authorized' || r.status === 'Completed').length;
    return { total: filteredRecords.length, valuation, pending, settled };
  }, [records, filteredRecords, initialTab]);

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in duration-700">
      {isRecordFormOpen ? (
        <FullPageEditor 
          formData={formData} setFormData={setFormData} readOnly={isViewMode || permissions[initialTab] === 'read'} 
          isGeneratingPDF={isGeneratingPDF} handleExportPDF={() => handleExportPDF()} handleSave={handleSave} 
          handleSaveAndPrint={() => { handleSave().then(() => handleExportPDF()); }} onCreateRevision={handleCreateRevision} 
          customers={customers} vendors={vendors} products={products} uiSettings={uiSettings} activeTab={initialTab} 
          isSaving={isSaving} totalBaseVal={totals.totalBase} totalDiscountVal={totals.totalBase - totals.totalQuotation}
          totalQuotationVal={totals.totalQuotation} totalTax={totals.totalTaxAmt} totalAdditionalChargesValue={totals.addCharges} 
          grandTotal={totals.grand} showDiscount={showDiscount} setIsHistoryOpen={setIsHistoryOpen} 
          setHistoryBaseNumber={setHistoryBaseNumber} printRef={printRef} activeDesignerTemplate={activeDesignerTemplate} 
          onBack={() => setIsRecordFormOpen(false)} isExisting={!!editingRecordId} billingRecords={records}
          purchaseOrders={purchaseOrders} quotations={quotations} salesInvoices={salesInvoices}
          proformaInvoices={proformaInvoices} orders={orders} previouslyProcessedAmount={previouslyProcessedAmount}
          remainingBalance={remainingBalance}
        />
      ) : (
        <div className="p-8 space-y-8 no-print">
          <Tabs value={activeView} onValueChange={(v: any) => setActiveView(v)} className="w-full">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
              {((initialTab !== 'quotation' && initialTab !== 'invoice' && initialTab !== 'purchase_order' && initialTab !== 'delivery_challan' && initialTab !== 'proforma' && initialTab !== 'purchase_invoice' && initialTab !== 'sale_order' && initialTab !== 'credit_note' && initialTab !== 'debit_note' && initialTab !== 'outward_payment' && initialTab !== 'inward_payment') || enableReports) ? (
                <TabsList className="bg-slate-100 p-1.5 rounded-full h-12 inline-flex border border-slate-200 shadow-sm gap-1">
                  {enableReports && <TabsTrigger value="reports" className="rounded-full px-8 h-10 font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm">Reports Hub</TabsTrigger>}
                  <TabsTrigger value="ledger" className="rounded-full px-8 h-10 font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm">Ledger Hub</TabsTrigger>
                  {initialTab === 'inward_payment' && <TabsTrigger value="outstanding" className="rounded-full px-8 h-10 font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm">Outstanding Matrix</TabsTrigger>}
                </TabsList>
              ) : <div />}
              
              {activeView === 'ledger' && (
                <Button onClick={() => handleOpenForm(initialTab)} className="rounded-none h-11 px-8 font-bold uppercase text-[10px] shadow-xl flex gap-3 bg-[#001F3D] text-white hover:bg-black">
                  <PlusIcon className="h-4 w-4" /> NEW {initialTab.toUpperCase()}
                </Button>
              )}
            </div>

            <TabsContent value="ledger" className="m-0 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-6 bg-white border-none shadow-sm rounded-2xl group hover:border-primary transition-all cursor-default">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total {initialTab}s</p>
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-display font-black text-[#001F3D]">{metrics.total}</p>
                    <div className="p-2 bg-slate-50 rounded-xl group-hover:bg-primary/10 transition-colors"><FileText className="h-4 w-4 text-slate-300 group-hover:text-primary" /></div>
                  </div>
                </Card>
                <Card className="p-6 bg-white border-none shadow-sm rounded-2xl group hover:border-emerald-500 transition-all cursor-default">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Valuation</p>
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-display font-black text-emerald-600">₹ {metrics.valuation.toLocaleString('en-IN')}</p>
                    <div className="p-2 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors"><DollarSign className="h-4 w-4 text-emerald-300 group-hover:text-emerald-600" /></div>
                  </div>
                </Card>
                <Card className="p-6 bg-white border-none shadow-sm rounded-2xl group hover:border-orange-500 transition-all cursor-default">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Protocol</p>
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-display font-black text-orange-500">{metrics.pending}</p>
                    <div className="p-2 bg-orange-50 rounded-xl group-hover:bg-orange-100 transition-colors"><Clock className="h-4 w-4 text-orange-300 group-hover:text-orange-600" /></div>
                  </div>
                </Card>
                <Card className="p-6 bg-white border-none shadow-sm rounded-2xl group hover:border-blue-500 transition-all cursor-default">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Settled Nodes</p>
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-display font-black text-blue-500">{metrics.settled}</p>
                    <div className="p-2 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors"><ShieldCheck className="h-4 w-4 text-blue-300 group-hover:text-blue-600" /></div>
                  </div>
                </Card>
              </div>

              <Card className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-none">
                <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row items-center gap-4">
                  <div className="relative w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input placeholder="Search ledger..." className="pl-9 h-10 bg-white border-slate-200 text-xs font-bold uppercase" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                  </div>
                </div>
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="px-8 py-5 text-[10px] font-bold uppercase">Identity Node</TableHead>
                      <TableHead className="font-bold text-[10px] uppercase">Entity Name</TableHead>
                      <TableHead className="text-right text-[10px] font-bold uppercase">Amount</TableHead>
                      <TableHead className="text-center text-[10px] font-bold uppercase">Status</TableHead>
                      <TableHead className="text-right px-8">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecords.map(r => (
                      <TableRow key={r.id} className="h-20 hover:bg-slate-50/50 transition-all group">
                        <TableCell className="px-8 font-code font-bold text-sm text-primary uppercase">#{r.number}</TableCell>
                        <TableCell className="font-bold text-slate-700 uppercase">{r.customerName}</TableCell>
                        <TableCell className="text-right font-display font-bold">₹ {r.amount?.toLocaleString('en-IN')}</TableCell>
                        <TableCell className="text-center"><Badge variant="outline" className="text-[8px] font-bold uppercase">{r.status}</Badge></TableCell>
                        <TableCell className="text-right px-8">
                          <DropdownMenu onOpenChange={(o) => !o && erpRecoveryProtocol()}>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                              <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r, true)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Eye className="h-4 w-4" /> VIEW</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleOpenForm(r.type, r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit3 className="h-4 w-4" /> OPEN / EDIT</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handleExportPDF(r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><FileDown className="h-4 w-4" /> CONVERT TO PDF</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handlePrint(r)} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Printer className="h-4 w-4" /> PRINT</DropdownMenuItem>
                              {r.type === 'quotation' && (
                                <DropdownMenuItem onSelect={() => {
                                    onNavigateToWorkOrder?.({
                                      customer: r.customerName,
                                      customerId: r.customerId,
                                      quotationId: r.id,
                                      quotationNumber: r.number,
                                      items: r.items,
                                      targetBudget: r.amount?.toString()
                                    });
                                }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><PlusCircle className="h-4 w-4" /> CREATE WORK ORDER</DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onSelect={() => { setRecordToDelete(r); setDeleteStep(1); setIsDeleteModalOpen(true); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"><Trash2 className="h-4 w-4" /> DELETE</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="outstanding" className="m-0 space-y-10 animate-in fade-in duration-500">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none flex flex-col justify-between group hover:border-rose-500 transition-all">
                  <div className="flex justify-between items-start mb-4">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Outstanding</p>
                     <div className="p-2 bg-rose-50 rounded-lg text-rose-600"><Landmark className="h-4 w-4" /></div>
                  </div>
                  <p className="text-2xl font-display font-black text-rose-600">₹ {outstandingKPIs.totalOutstanding.toLocaleString('en-IN')}</p>
                </Card>
                <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none flex flex-col justify-between group hover:border-red-600 transition-all">
                  <div className="flex justify-between items-start mb-4">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Overdue Protocol</p>
                     <div className="p-2 bg-red-50 rounded-lg text-red-600"><ShieldAlert className="h-5 w-5" /></div>
                  </div>
                  <p className="text-2xl font-display font-black text-red-600">₹ {outstandingKPIs.totalOverdue.toLocaleString('en-IN')}</p>
                </Card>
                <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none flex flex-col justify-between group hover:border-orange-500 transition-all">
                  <div className="flex justify-between items-start mb-4">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Unpaid Nodes</p>
                     <div className="p-2 bg-orange-50 rounded-lg text-orange-600"><Receipt className="h-4 w-4" /></div>
                  </div>
                  <p className="text-2xl font-display font-black text-orange-600">{outstandingKPIs.unpaidCount}</p>
                </Card>
                <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-none flex flex-col justify-between group hover:border-blue-500 transition-all">
                  <div className="flex justify-between items-start mb-4">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Partial Settlement</p>
                     <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><TrendingUp className="h-4 w-4" /></div>
                  </div>
                  <p className="text-2xl font-display font-black text-blue-600">{outstandingKPIs.partiallyPaidCount}</p>
                </Card>
              </div>

              <Card className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-none">
                 <div className="p-8 border-b bg-slate-50/50 flex justify-between items-center">
                    <h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Receivables Matrix</h3>
                    <div className="relative w-80"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="Filter Matrix..." className="pl-10 h-11 bg-white border-slate-200 rounded-none text-xs font-bold uppercase" value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} /></div>
                 </div>
                 <div className="overflow-x-auto">
                    <Table>
                       <TableHeader className="bg-slate-50/50">
                          <TableRow>
                             <TableHead className="px-8 py-5 text-[9px] font-bold uppercase text-slate-400">Identity Account</TableHead>
                             <TableHead className="text-[9px] font-bold uppercase text-slate-400">Invoice Node</TableHead>
                             <TableHead className="text-right text-[9px] font-bold uppercase text-slate-400">Grand Total</TableHead>
                             <TableHead className="text-right text-[9px] font-bold uppercase text-slate-400">Total Received</TableHead>
                             <TableHead className="text-right text-[9px] font-bold uppercase text-rose-500">Outstanding</TableHead>
                             <TableHead className="text-center text-[9px] font-bold uppercase text-slate-400">Overdue</TableHead>
                             <TableHead className="text-center text-[9px] font-bold uppercase text-slate-400">State</TableHead>
                             <TableHead className="text-right px-8"></TableHead>
                          </TableRow>
                       </TableHeader>
                       <TableBody>
                          {outstandingInvoices.map(invoice => (
                             <TableRow key={invoice.id} className="h-20 border-slate-50 hover:bg-slate-50/30 transition-all group">
                                <TableCell className="px-8 font-black text-sm text-[#001F3D] uppercase truncate max-w-[200px]">{invoice.customerName}</TableCell>
                                <TableCell><div className="flex flex-col"><span className="text-xs font-bold text-primary font-code uppercase">#{invoice.number}</span><span className="text-[8px] text-slate-400 font-bold uppercase">{invoice.date}</span></div></TableCell>
                                <TableCell className="text-right font-display font-bold">₹ {invoice.amount?.toLocaleString('en-IN')}</TableCell>
                                <TableCell className="text-right font-display font-bold text-emerald-600">₹ {invoice.totalReceived?.toLocaleString('en-IN')}</TableCell>
                                <TableCell className="text-right font-display font-black text-rose-600">₹ {invoice.pending?.toLocaleString('en-IN')}</TableCell>
                                <TableCell className="text-center">
                                   <Badge className={cn(
                                     "text-[8px] font-bold uppercase px-3",
                                     calculateAgingBucket(invoice.dueDate, invoice.amount) === 'Not Due' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                   )}>{calculateAgingBucket(invoice.dueDate, invoice.amount)}</Badge>
                                </TableCell>
                                <TableCell className="text-center">
                                   <Badge variant="outline" className="text-[8px] font-bold uppercase">{invoice.paymentStatus}</Badge>
                                </TableCell>
                                <TableCell className="text-right px-8">
                                   <DropdownMenu onOpenChange={(o) => !o && erpRecoveryProtocol()}>
                                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="w-56 rounded-none shadow-2xl">
                                         <DropdownMenuItem onSelect={() => { setSelectedOrderId(invoice.id); handleOpenForm('inward_payment'); }} className="text-[9px] font-bold uppercase py-3 gap-3 cursor-pointer"><PlusCircle className="h-4 w-4" /> Record Payment</DropdownMenuItem>
                                         <DropdownMenuItem onSelect={() => { setHistoryBaseNumber(invoice.number); setIsHistoryOpen(true); }} className="text-[9px] font-bold uppercase py-3 gap-3 cursor-pointer"><History className="h-4 w-4" /> View Receipt History</DropdownMenuItem>
                                         <DropdownMenuSeparator />
                                         <DropdownMenuItem onSelect={() => handleOpenForm('invoice', invoice as BillingRecord, true)} className="text-[9px] font-bold uppercase py-3 gap-3 cursor-pointer"><Eye className="h-4 w-4" /> View Source Invoice</DropdownMenuItem>
                                      </DropdownMenuContent>
                                   </DropdownMenu>
                                </TableCell>
                             </TableRow>
                          ))}
                          {outstandingInvoices.length === 0 && (
                            <TableRow>
                               <TableCell colSpan={8} className="h-64 text-center opacity-30">
                                  <ShieldCheck className="h-16 w-16 mx-auto mb-4" />
                                  <p className="text-xs font-bold uppercase">All Receivables Synchronized</p>
                               </TableCell>
                            </TableRow>
                          )}
                       </TableBody>
                    </Table>
                 </div>
              </Card>
            </TabsContent>

            <TabsContent value="reports" className="m-0">
               <div className="col-span-full py-20 text-center opacity-30">
                  <FileBarChart className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-sm font-black uppercase">Reports Matrix Loading...</p>
               </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
      <RevisionHistoryDialog historyBaseNumber={historyBaseNumber} isHistoryOpen={isHistoryOpen} setIsHistoryOpen={setIsHistoryOpen} records={records} />
      <Dialog open={isDeleteModalOpen} onOpenChange={o => { if (!o) { setIsDeleteModalOpen(false); erpRecoveryProtocol(); } }}>
        <DialogContent className="max-w-md bg-white p-0 rounded-none overflow-hidden border-none shadow-2xl">
          <DialogHeader className={cn("p-10 text-white flex flex-row items-center gap-6", deleteStep === 3 ? "bg-red-600" : "bg-[#001F3D]")}>
            {deleteStep === 3 ? <AlertTriangle className="h-12 w-12" /> : <ShieldCheck className="h-12 w-12" />}
            <DialogTitle className="text-2xl font-display font-black uppercase">{deleteStep === 3 ? 'DESTRUCTION' : 'SECURITY VERIFICATION'}</DialogTitle>
          </DialogHeader>
          <div className="p-10 space-y-8">
            {deleteStep === 1 && (
              <div className="space-y-6">
                <Label className="text-[10px] font-black uppercase text-slate-500">PASSWORD</Label>
                <div className="relative">
                  <Input type={showDeletePassword ? "text" : "password"} className="h-16 bg-slate-50 border-none rounded-none text-center text-xl font-bold" value={passwordAttempt} onChange={e => setPasswordAttempt(e.target.value)} />
                  <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
                    {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button className="w-full h-14 bg-[#001F3D] text-white rounded-none" onClick={handleVerifyPassword} disabled={isVerifyingPassword || !passwordAttempt}>
                  {isVerifyingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : 'VERIFY'}
                </Button>
              </div>
            )}
            {deleteStep === 3 && (
              <div className="text-center space-y-6">
                <p className="text-lg font-bold uppercase">Confirm deletion of {recordToDelete?.number}?</p>
                <div className="flex gap-4">
                  <Button variant="ghost" className="flex-1 rounded-none h-12" onClick={() => { setIsDeleteModalOpen(false); erpRecoveryProtocol(); }}>CANCEL</Button>
                  <Button className="flex-1 bg-red-600 text-white rounded-none h-12 uppercase font-bold" onClick={handleFinalDelete}>CONFIRM DELETE</Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div id="quotation-print-matrix" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black font-sans p-0 m-0 print-matrix z-[1000] print:block print:relative print:z-auto">
        {activeDesignerTemplate ? (
          <DynamicA4Renderer record={formData} layout={activeDesignerTemplate} uiSettings={uiSettings} />
        ) : (
          <div className="p-[8mm] space-y-6 relative bg-white min-h-[297mm] flex flex-col">
            <header className="flex justify-between items-start border-b-2 border-[#001F3D] pb-5">
              <div className="flex gap-6 items-start">
                {(formData.companyLogo || uiSettings.brandLogo) && <img src={formData.companyLogo || uiSettings.brandLogo} className="w-20 h-20 object-contain" alt="" />}
                <div className="space-y-1">
                  <h1 className="text-xl font-black uppercase leading-none text-[#001F3D]">{formData.companyName || uiSettings.erpCompanyName}</h1>
                  <p className="text-[8px] font-bold text-primary uppercase tracking-[0.3em] mt-1">{formData.companyTagline || uiSettings.erpTagline}</p>
                </div>
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-black uppercase text-[#001F3D]">{formData.type === 'delivery_challan' ? 'DELIVERY CHALLAN' : formData.type?.replace('_', ' ')}</h2>
                <p className="text-xs font-bold text-primary font-code uppercase">#{formData.number}</p>
              </div>
            </header>
            <div className="border border-slate-200 mt-10">
               <table className="w-full border-collapse">
                  <thead className="bg-[#001F3D] text-white">
                     <tr className="text-[7px] font-black uppercase tracking-wider">
                        <th className="p-2 text-center w-[10mm]">SR.</th>
                        <th className="p-2 text-left">DESCRIPTION</th>
                        <th className="p-2 text-center w-[18mm]">HSN</th>
                        <th className="p-2 text-center w-[12mm]">QTY</th>
                        {formData.type !== 'delivery_challan' && (
                          <>
                            <th className="p-2 text-right w-[24mm] pr-2">RATE</th>
                            {isGstApplicable && <th className="p-2 text-center w-[12mm]">GST</th>}
                            <th className="p-2 text-right w-[24mm] pr-4">TOTAL</th>
                          </>
                        )}
                        {formData.type === 'delivery_challan' && <th className="p-2 text-left">REMARKS</th>}
                     </tr>
                  </thead>
                  <tbody>
                     {(formData.items || []).map((item, idx) => (
                       <tr key={item.id} className="border-b border-slate-100 align-top">
                         <td className="p-2 text-center text-[9px] text-slate-400">{idx + 1}</td>
                         <td className="p-2 font-bold text-[10px] uppercase text-[#001F3D]">{item.description}</td>
                         <td className="p-2 text-center text-[9px] font-code">{item.hsn}</td>
                         <td className="p-2 text-center text-[#001F3D]">{item.qty}</td>
                         {formData.type !== 'delivery_challan' && (
                           <>
                             <td className="p-2 text-right pr-2 text-[#001F3D] font-bold">₹ {item.price?.toLocaleString()}</td>
                             {isGstApplicable && <td className="p-2 text-center text-[9px]">{item.gstRate}%</td>}
                             <td className="p-2 text-right pr-4 text-[10px] font-black text-[#001F3D]">₹ {item.total?.toLocaleString()}</td>
                           </>
                         )}
                         {formData.type === 'delivery_challan' && <td className="p-2 text-[8px] text-slate-500 italic">{item.remarks || '---'}</td>}
                       </tr>
                     ))}
                  </tbody>
               </table>
            </div>
            <div className="mt-auto pt-20 flex justify-end">
               <div className="w-64 text-center space-y-6">
                  {uiSettings?.signatorySignature && <img src={uiSettings.signatorySignature} alt="Signature" className="h-16 mx-auto object-contain" />}
                  <div className="border-t-2 border-slate-900 pt-1">
                     <p className="text-[9px] font-black uppercase text-[#001F3D] leading-none">Authorized Signatory</p>
                     <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{uiSettings?.signatoryName}</p>
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
