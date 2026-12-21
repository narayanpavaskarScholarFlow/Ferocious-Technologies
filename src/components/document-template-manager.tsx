"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Trash2, 
  Save, 
  ChevronRight, 
  CheckCircle2, 
  ZoomIn, 
  ZoomOut,
  X,
  RotateCcw,
  Layout,
  Settings2,
  Box,
  History,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Eye,
  Lock,
  Unlock,
  Undo,
  Redo,
  TableProperties,
  ShieldCheck,
  ShieldAlert,
  Send,
  FileCheck,
  FileBadge,
  Database,
  FileDown,
  Printer,
  Loader2,
  AlertTriangle,
  ImageIcon,
  Zap,
  Check,
  ChevronLeft,
  Bold,
  Italic,
  Baseline,
  Highlighter,
  Upload
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PrintLayout, LayoutElement, UISettings, TemplateStatus, BillingRecord, Customer, PermissionLevel, BillingLineItem } from '@/lib/types';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, doc } from 'firebase/firestore';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const DOCUMENT_TYPES = [
  { id: 'quotation', label: 'Quotation' },
  { id: 'invoice', label: 'Sales Invoice' },
  { id: 'proforma', label: 'Proforma Invoice' },
  { id: 'delivery_challan', label: 'Delivery Challan' },
  { id: 'purchase_order', label: 'Purchase Order' },
  { id: 'purchase_invoice', label: 'Purchase Invoice' },
  { id: 'order', label: 'Work Order' },
  { id: 'timeline', label: 'Production Timeline' },
];

const SECTION_LIBRARY = [
  { id: 'logo', label: 'Company Logo' },
  { id: 'companyInfo', label: 'Company Information' },
  { id: 'title', label: 'Document Title' },
  { id: 'docNumber', label: 'Document Number' },
  { id: 'docDate', label: 'Document Date' },
  { id: 'validityDate', label: 'Validity Date' },
  { id: 'billTo', label: 'Bill To Details' },
  { id: 'shipTo', label: 'Ship To Details' },
  { id: 'productMatrix', label: 'Product Matrix' },
  { id: 'billingDetails', label: 'Financial Summary' },
  { id: 'commercialTerms', label: 'Terms & Conditions' },
  { id: 'bankDetails', label: 'Bank Details' },
  { id: 'signature', label: 'Authorized Signature' },
  { id: 'watermark', label: 'Company Watermark' },
  { id: 'footer', label: 'Footer' },
];

const FONT_FAMILIES = [
  { name: 'Standard Sans', value: 'Inter' },
  { name: 'Space Grotesk', value: 'Space Grotesk' },
  { name: 'Source Code', value: 'Source Code Pro' },
  { name: 'Serif', value: 'serif' },
  { name: 'Monospace', value: 'monospace' },
  { name: 'Arial', value: 'Arial' },
  { name: 'Calibri', value: 'Calibri' },
  { name: 'Times New Roman', value: 'Times New Roman' },
];

function numberToWords(num: number): string {
  if (num === 0) return "ZERO RUPEES ONLY";
  const single = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const double = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  function convert(n: number): string {
    if (n < 20) return single[n];
    if (n < 100) return double[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + single[n % 10] : "");
    if (n < 1000) return single[Math.floor(n / 100)] + " HUNDRED" + (n % 100 !== 0 ? " AND " + convert(n % 100) : "");
    if (n < 100000) return convert(Math.floor(n / 1000)) + " THOUSAND" + (n % 1000 !== 0 ? " " + convert(n % 1000) : "");
    if (n < 10000000) return convert(Math.floor(n / 100000)) + " LAKH" + (n % 100000 !== 0 ? " " + convert(n % 100000) : "");
    return convert(Math.floor(num)) + " RUPEES ONLY";
  }
  return (convert(Math.floor(num)) + " RUPEES ONLY").trim().replace(/\s+/g, ' ');
}

const DEFAULT_ELEMENTS: LayoutElement[] = [
  { id: 'logo', label: 'Company Logo', x: 10, y: 10, width: 40, height: 40, fontSize: 12, fontWeight: 'normal', textAlign: 'left', visible: true, locked: false },
  { id: 'companyInfo', label: 'Company Information', x: 55, y: 10, width: 80, height: 40, fontSize: 9, fontWeight: 'normal', textAlign: 'left', visible: true, locked: false },
  { id: 'title', label: 'Document Title', x: 150, y: 10, width: 50, height: 10, fontSize: 18, fontWeight: 'bold', textAlign: 'right', visible: true, locked: false },
];

const MODULE_TO_DOCTYPE_MAP: Record<string, string> = {
  'quotations': 'quotation',
  'orders': 'order',
  'billing': 'invoice',
  'customers': 'quotation',
  'vendors': 'purchase_order',
  'products': 'quotation',
  'production': 'order',
  'quality': 'quotation',
  'hr': 'quotation',
  'reports': 'timeline',
  'settings': 'quotation'
};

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
          {record.igst !== undefined && record.igst > 0 && (
            <div className="flex justify-between gap-10 text-[10px] font-bold text-slate-400">
              <span>IGST</span>
              <span className="text-slate-700">₹ {record.igst.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
          )}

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
           <h4 className="text-[10px] font-black uppercase tracking-widest text-[#001F3D] border-l-4 border-primary pl-2 mb-1">TERMS & CONDITIONS</h4>
           <div className="text-[9px] text-slate-500 whitespace-pre-wrap leading-relaxed">{record.terms || 'Standard industrial terms apply.'}</div>
        </div>
      );
      case 'bankDetails': return (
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
           {record.signatorySignature || uiSettings.signatorySignature ? <img src={record.signatorySignature || uiSettings.signatorySignature} className="max-h-16 object-contain" /> : <div className="h-10 w-20 border-2 border-dashed border-slate-100" />}
           <div className="text-center"><p className="text-[10px] font-black uppercase">{record.signatoryName || uiSettings.signatoryName}</p><p className="text-[8px] font-bold text-slate-400 uppercase">Authorized Signatory</p></div>
        </div>
      );
      case 'watermark': return (
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-0"
          style={{ opacity: layout.sections.find(s => s.id === 'watermark')?.opacity ?? 0.05 }}
        >
          <img src={record.companyLogo || uiSettings.brandLogo} className="w-[100mm]" />
        </div>
      );
      case 'footer': return <div className="w-full text-center py-4 border-t border-slate-100"><p className="text-[7px] font-bold text-slate-300 uppercase tracking-[0.5em]">{record.companyName || uiSettings.erpCompanyName} • Institutional Fidelity v2.4</p></div>;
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

       {/* HEADER MATRIX */}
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

       {/* DYNAMIC PRODUCT MATRIX */}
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

       {/* FOOTER MATRIX */}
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

export function DocumentTemplateManager({ 
  activeModule,
  uiSettings, 
  onSaveLayout, 
  onDeleteLayout,
  onPublishLayout,
  onActivateLayout
}: { 
  activeModule?: string,
  uiSettings: UISettings, 
  onSaveLayout: (layout: PrintLayout) => void,
  onDeleteLayout: (id: string) => void,
  onPublishLayout: (layout: PrintLayout) => void,
  onActivateLayout?: (layout: PrintLayout) => void
}) {
  const db = useFirestore();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  
  const [selectedDocType, setSelectedDocType] = useState('quotation');
  const [zoom, setZoom] = useState(0.8);
  const [activeLayoutId, setActiveLayoutId] = useState<string | null>(null);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [isGeneratingTest, setIsGeneratingTest] = useState(false);
  const [history, setHistory] = useState<PrintLayout[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  useEffect(() => {
    if (activeModule && MODULE_TO_DOCTYPE_MAP[activeModule]) {
      setSelectedDocType(MODULE_TO_DOCTYPE_MAP[activeModule]);
    }
  }, [activeModule]);

  // ES-16: Dynamic Preview Matrix Resolver
  const previewQuery = useMemoFirebase(() => {
    if (!db) return null;
    if (selectedDocType === 'order' || selectedDocType === 'timeline') {
      return query(collection(db, 'orders'), orderBy('endDate', 'desc'));
    }
    return query(collection(db, 'billing'), where('type', '==', selectedDocType), orderBy('date', 'desc'));
  }, [db, selectedDocType]);

  const { data: previewRecords } = useCollection<any>(previewQuery);

  const activeQuoteData = useMemo(() => {
    if (!previewRecords || !selectedQuoteId) return null;
    return previewRecords.find(r => r.id === selectedQuoteId) || null;
  }, [previewRecords, selectedQuoteId]);

  // ES-16: Automated Preview Record Allocation
  useEffect(() => {
    if (previewRecords && previewRecords.length > 0) {
      const isStillValid = previewRecords.some(r => r.id === selectedQuoteId);
      if (!isStillValid) {
        setSelectedQuoteId(previewRecords[0].id);
      }
    } else {
      setSelectedQuoteId(null);
    }
  }, [previewRecords, selectedDocType, selectedQuoteId]);

  const docLayouts = useMemo(() => {
    return uiSettings.allLayouts?.filter(l => l.documentType === selectedDocType) || [];
  }, [uiSettings.allLayouts, selectedDocType]);

  const [localLayout, setLocalLayout] = useState<PrintLayout>({
    id: 'temp',
    name: 'New Template',
    documentType: 'quotation',
    orientation: 'portrait',
    sections: DEFAULT_ELEMENTS,
    isPublished: false,
    isDraft: true,
    status: 'Draft',
    version: 1,
    margins: { top: 10, right: 10, bottom: 10, left: 10 }
  });

  const pushToHistory = useCallback((layout: PrintLayout) => {
    const newHistory = history.slice(0, historyIndex + 1);
    if (newHistory.length >= 50) newHistory.shift();
    newHistory.push(JSON.parse(JSON.stringify(layout)));
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setLocalLayout(JSON.parse(JSON.stringify(prev)));
      setHistoryIndex(historyIndex - 1);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setLocalLayout(JSON.parse(JSON.stringify(next)));
      setHistoryIndex(historyIndex + 1);
    }
  };

  useEffect(() => {
    const active = docLayouts.find(l => l.status === 'Active') || docLayouts.find(l => l.isPublished) || docLayouts[0];
    if (active) {
      const layout = { ...active, margins: active.margins || { top: 10, right: 10, bottom: 10, left: 10 } };
      setLocalLayout(layout);
      setActiveLayoutId(active.id);
      setHistory([JSON.parse(JSON.stringify(layout))]);
      setHistoryIndex(0);
    }
  }, [selectedDocType, docLayouts]);

  const activeElement = useMemo(() => 
    localLayout.sections.find(s => s.id === activeElementId),
    [localLayout, activeElementId]
  );

  const handleUpdateElement = (id: string, updates: Partial<LayoutElement>) => {
    const section = localLayout.sections.find(s => s.id === id);
    if (section?.locked && (updates.x !== undefined || updates.y !== undefined || updates.width !== undefined || updates.height !== undefined)) {
      return;
    }
    const newLayout = {
      ...localLayout,
      sections: localLayout.sections.map(s => s.id === id ? { ...s, ...updates } : s)
    };
    setLocalLayout(newLayout);
  };

  const handleUpdateElementFinal = (id: string, updates: Partial<LayoutElement>) => {
    const newLayout = {
      ...localLayout,
      sections: localLayout.sections.map(s => s.id === id ? { ...s, ...updates } : s)
    };
    setLocalLayout(newLayout);
    pushToHistory(newLayout);
  };

  const [isInteracting, setIsInteracting] = useState<{ type: 'drag' | 'resize'; id: string; startX: number; startY: number; startValX: number; startValY: number; startW: number; startH: number } | null>(null);

  const onMouseDown = (e: React.MouseEvent, id: string, type: 'drag' | 'resize') => {
    e.stopPropagation();
    const section = localLayout.sections.find(s => s.id === id);
    if (section?.locked) return;
    setActiveElementId(id);
    setIsInteracting({
      type, id, startX: e.clientX, startY: e.clientY,
      startValX: section?.x || 0, startValY: section?.y || 0,
      startW: section?.width || 0, startH: section?.height || 0
    });
  };

  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!isInteracting) return;
    const { type, id, startX, startY, startValX, startValY, startW, startH } = isInteracting;
    const mmPerPx = 1 / (3.78 * zoom);
    const dx = (e.clientX - startX) * mmPerPx;
    const dy = (e.clientY - startY) * mmPerPx;
    const snap = 1;
    const roundToSnap = (val: number) => Math.round(val / snap) * snap;
    if (type === 'drag') {
      handleUpdateElement(id, { x: roundToSnap(startValX + dx), y: roundToSnap(startValY + dy) });
    } else if (type === 'resize') {
      handleUpdateElement(id, { width: Math.max(10, roundToSnap(startW + dx)), height: Math.max(5, roundToSnap(startH + dy)) });
    }
  }, [isInteracting, zoom]);

  const onMouseUp = useCallback(() => {
    if (isInteracting) {
      pushToHistory(localLayout);
      setIsInteracting(null);
    }
  }, [isInteracting, localLayout, pushToHistory]);

  useEffect(() => {
    if (isInteracting) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isInteracting, onMouseMove, onMouseUp]);

  const overflowAlerts = useMemo(() => {
    const pageWidth = localLayout.orientation === 'portrait' ? 210 : 297;
    const pageHeight = localLayout.orientation === 'portrait' ? 297 : 210;
    const { top, right, bottom, left } = localLayout.margins || { top: 10, right: 10, bottom: 10, left: 10 };
    return localLayout.sections.filter(s => s.visible).some(s => {
      return s.x < left || s.y < top || (s.x + s.width) > (pageWidth - right) || (s.y + (s.height || 0)) > (pageHeight - bottom);
    });
  }, [localLayout]);

  const handleTestPDF = async () => {
    if (!selectedQuoteId || !activeQuoteData) {
      toast({ variant: "destructive", title: "Identity Node Missing", description: "Please select a quotation from Live Data Sync." });
      return;
    }
    setIsGeneratingTest(true);
    setTimeout(async () => {
      const element = printRef.current;
      if (!element) { setIsGeneratingTest(false); return; }
      try {
        element.classList.remove('hidden');
        const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: localLayout.orientation === 'landscape' ? 'l' : 'p', unit: 'mm', format: 'a4' });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`TEST_LAYOUT_${localLayout.documentType.toUpperCase()}.pdf`);
        element.classList.add('hidden');
        toast({ title: "Test Document Transmitted" });
      } catch (err) {
        toast({ variant: "destructive", title: "PDF Protocol Error" });
      } finally {
        setIsGeneratingTest(false);
      }
    }, 500);
  };

  const handleRequestActivation = () => {
    if (!localLayout.isPublished) {
       toast({ variant: "destructive", title: "Activation Protocol Refused", description: "Template must be Published before it can be assigned to live production nodes." });
       return;
    }
    onActivateLayout?.(localLayout);
  };

  const handleAddOrSelectSection = (item: typeof SECTION_LIBRARY[0]) => {
    const existingSection = localLayout.sections.find(s => s.id === item.id);
    
    if (existingSection) {
      setActiveElementId(item.id);
      toast({ title: "Focus Transfer", description: `${item.label} matrix node selected on canvas.` });
    } else {
      const ns: LayoutElement = {
        id: item.id, 
        label: item.label, 
        x: 20, 
        y: 20, 
        width: 100, 
        height: 20, 
        fontSize: 10, 
        fontWeight: 'normal', 
        textAlign: 'left' as const, 
        visible: true, 
        locked: false,
        opacity: item.id === 'watermark' ? 0.05 : 1,
        fontFamily: 'Inter',
        fontStyle: 'normal',
        bgOpacity: 0
      };
      const newLayout = {
        ...localLayout, 
        sections: [...localLayout.sections, ns]
      };
      setLocalLayout(newLayout);
      setActiveElementId(item.id);
      pushToHistory(newLayout);
      toast({ title: "Node Appended", description: `${item.label} successfully initialized on A4 matrix.` });
    }
  };

  const handleRemoveSection = (id: string) => {
    const isRequired = ['logo', 'title', 'companyInfo'].includes(id);
    if (isRequired) {
      toast({ variant: "destructive", title: "Core Node Lock", description: "Institutional identity nodes are mandatory for this document matrix." });
      return;
    }

    const newLayout = {
      ...localLayout,
      sections: localLayout.sections.filter(s => s.id !== id)
    };
    setLocalLayout(newLayout);
    setActiveElementId(null);
    pushToHistory(newLayout);
    toast({ title: "Node Purged", description: "Section removed from current draft matrix." });
  };

  return (
    <div className="flex h-full bg-slate-50 border border-slate-200 rounded-[2.5rem] overflow-hidden font-body shadow-inner relative" onClick={() => setActiveElementId(null)}>
      {/* SIDEBAR */}
      <aside className="w-full md:w-[280px] bg-white border-r border-slate-200 flex flex-col shrink-0 no-print" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-50 space-y-6">
           <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Document Node</Label>
              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                 <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase"><SelectValue /></SelectTrigger>
                 <SelectContent className="rounded-xl shadow-2xl">{DOCUMENT_TYPES.map(doc => <SelectItem key={doc.id} value={doc.id} className="text-xs font-bold uppercase">{doc.label}</SelectItem>)}</SelectContent>
              </Select>
           </div>
           
           <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                <Database className="h-3 w-3" /> Live Data Sync
              </Label>
              <Select value={selectedQuoteId || ''} onValueChange={setSelectedQuoteId}>
                <SelectTrigger className="h-10 bg-blue-50/50 border-none rounded-xl text-[10px] font-black uppercase shadow-sm">
                  <SelectValue placeholder="Identify Preview Record..." />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-2xl border-slate-100">
                  {previewRecords?.map(r => (
                    <SelectItem key={r.id} value={r.id} className="text-[10px] font-bold uppercase py-2">
                      #{r.number || r.id} - {r.customerName || r.customer}
                    </SelectItem>
                  ))}
                  {(!previewRecords || previewRecords.length === 0) && (
                    <div className="p-4 text-center text-[10px] font-bold uppercase text-slate-400 italic">No Records Discovered</div>
                  )}
                </SelectContent>
              </Select>
           </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-8 space-y-10">
            {activeElement ? (
              <div className="space-y-8 animate-in slide-in-from-left-2 duration-300">
                <header className="flex flex-col gap-4 border-b pb-4">
                  <button 
                    onClick={() => setActiveElementId(null)}
                    className="flex items-center gap-2 text-[10px] font-black text-primary uppercase tracking-widest hover:translate-x-[-4px] transition-transform"
                  >
                    <ChevronLeft className="h-3 w-3" /> BACK TO DOCUMENT NODE
                  </button>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary"><Settings2 className="h-4 w-4" /></div>
                      <h3 className="text-xs font-black uppercase text-slate-900">{activeElement.label}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        className="p-2 rounded-lg text-slate-300 hover:text-red-500 transition-all"
                        onClick={() => handleRemoveSection(activeElement.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button className={cn("p-2 rounded-lg transition-all", activeElement.locked ? "text-red-500 bg-red-50" : "text-slate-300")} onClick={() => handleUpdateElementFinal(activeElement.id, { locked: !activeElement.locked })}>
                        {activeElement.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </header>

                <div className="space-y-6">
                  {/* POSITION & DIMENSIONS */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-slate-400">Pos X (mm)</Label><Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.x} onChange={(e) => handleUpdateElementFinal(activeElement.id, { x: Number(e.target.value) })} /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-slate-400">Pos Y (mm)</Label><Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.y} onChange={(e) => handleUpdateElementFinal(activeElement.id, { y: Number(e.target.value) })} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-slate-400">Width (mm)</Label><Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.width} onChange={(e) => handleUpdateElementFinal(activeElement.id, { width: Number(e.target.value) })} /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-slate-400">Height (mm)</Label><Input type="number" className="h-10 bg-slate-50 border-none rounded-xl font-bold" value={activeElement.height} onChange={(e) => handleUpdateElementFinal(activeElement.id, { height: Number(e.target.value) })} /></div>
                  </div>

                  {/* FONT STYLE */}
                  <div className="space-y-3 pt-4 border-t">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Typography Node</Label>
                    <Select value={activeElement.fontFamily || 'Inter'} onValueChange={(v) => handleUpdateElementFinal(activeElement.id, { fontFamily: v })}>
                      <SelectTrigger className="h-10 bg-slate-50 border-none rounded-xl text-[10px] font-bold uppercase"><SelectValue /></SelectTrigger>
                      <SelectContent className="rounded-xl shadow-2xl">
                        {FONT_FAMILIES.map(f => <SelectItem key={f.value} value={f.value} className="text-xs font-bold uppercase">{f.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                       <Button 
                         variant="outline" 
                         size="sm" 
                         className={cn("flex-1 h-9 rounded-xl font-black uppercase text-[8px] gap-2 transition-all", activeElement.fontWeight === 'bold' ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200 text-slate-400")}
                         onClick={() => handleUpdateElementFinal(activeElement.id, { fontWeight: activeElement.fontWeight === 'bold' ? 'normal' : 'bold' })}
                       >
                         <Bold className="h-3 w-3" /> BOLD
                       </Button>
                       <Button 
                         variant="outline" 
                         size="sm" 
                         className={cn("flex-1 h-9 rounded-xl font-black uppercase text-[8px] gap-2 transition-all", activeElement.fontStyle === 'italic' ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200 text-slate-400")}
                         onClick={() => handleUpdateElementFinal(activeElement.id, { fontStyle: activeElement.fontStyle === 'italic' ? 'normal' : 'italic' })}
                       >
                         <Italic className="h-3 w-3" /> ITALIC
                       </Button>
                    </div>
                  </div>

                  {/* FONT SIZE */}
                  <div className="space-y-3 pt-2">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Scale Node (PT)</Label>
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border">
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { fontSize: Math.max(6, activeElement.fontSize - 1) })} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg text-[#001F3D] transition-colors"><X className="h-3 w-3 rotate-45" /></button>
                       <Input 
                         type="number" 
                         className="flex-1 border-none bg-transparent h-8 text-center text-xs font-black p-0 focus-visible:ring-0" 
                         value={activeElement.fontSize} 
                         onChange={(e) => handleUpdateElementFinal(activeElement.id, { fontSize: Number(e.target.value) })} 
                       />
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { fontSize: Math.min(36, activeElement.fontSize + 1) })} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg text-primary transition-colors"><Plus className="h-3 w-3" /></button>
                    </div>
                  </div>

                  {/* TEXT ALIGNMENT */}
                  <div className="space-y-3 pt-4 border-t">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Alignment Node</Label>
                    <div className="flex bg-slate-100 p-1 rounded-xl border gap-1">
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { textAlign: 'left' })} className={cn("flex-1 h-8 flex items-center justify-center rounded-lg transition-all", activeElement.textAlign === 'left' ? "bg-white shadow-sm text-primary" : "text-slate-400 hover:bg-white/50")}><AlignLeft className="h-4 w-4" /></button>
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { textAlign: 'center' })} className={cn("flex-1 h-8 flex items-center justify-center rounded-lg transition-all", activeElement.textAlign === 'center' ? "bg-white shadow-sm text-primary" : "text-slate-400 hover:bg-white/50")}><AlignCenter className="h-4 w-4" /></button>
                       <button onClick={() => handleUpdateElementFinal(activeElement.id, { textAlign: 'right' })} className={cn("flex-1 h-8 flex items-center justify-center rounded-lg transition-all", activeElement.textAlign === 'right' ? "bg-white shadow-sm text-primary" : "text-slate-400 hover:bg-white/50")}><AlignRight className="h-4 w-4" /></button>
                    </div>
                  </div>

                  {/* BACKGROUND TRANSPARENCY */}
                  {activeElement.id !== 'watermark' && (
                    <div className="space-y-4 pt-6 border-t">
                       <div className="flex justify-between items-center px-1">
                          <Label className="text-[9px] font-black uppercase text-slate-400">Background Transparency</Label>
                          <span className="text-[10px] font-code font-bold text-primary">{activeElement.bgOpacity || 0}%</span>
                       </div>
                       <div className="flex items-center gap-4">
                          <Slider 
                            className="flex-1"
                            value={[activeElement.bgOpacity || 0]} 
                            min={0} max={100} step={1} 
                            onValueChange={(val) => handleUpdateElementFinal(activeElement.id, { bgOpacity: val[0] })} 
                          />
                          <Input 
                            type="number" 
                            className="w-16 h-8 bg-slate-50 border-none rounded-lg text-center text-[10px] font-bold shadow-inner" 
                            value={activeElement.bgOpacity || 0}
                            onChange={(e) => handleUpdateElementFinal(activeElement.id, { bgOpacity: Number(e.target.value) })}
                          />
                       </div>
                    </div>
                  )}

                  {/* WATERMARK SPECIFIC */}
                  {activeElement.id === 'watermark' && (
                    <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border">
                      <div className="flex justify-between items-center">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Watermark Opacity</Label>
                        <span className="text-[10px] font-bold font-code text-primary">{Math.round((activeElement.opacity || 0) * 100)}%</span>
                      </div>
                      <Slider 
                        value={[(activeElement.opacity || 0) * 100]} 
                        min={0} 
                        max={15} 
                        step={1} 
                        onValueChange={(val) => handleUpdateElementFinal(activeElement.id, { opacity: val[0] / 100 })}
                      />
                      <p className="text-[8px] font-bold text-slate-400 uppercase text-center mt-2 italic">Subtle visibility (3-7% recommended)</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                <Card className="p-6 bg-slate-50 border-none rounded-3xl space-y-4 shadow-inner">
                  <div className="flex justify-between items-center"><span className="text-[9px] font-bold text-slate-400 uppercase">Status Node</span><Badge className={cn("rounded-none text-[8px] font-black uppercase px-3 py-1", localLayout.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500')}>{localLayout.status || 'Draft'}</Badge></div>
                  <Button disabled={localLayout.status === 'Active'} className="w-full h-11 bg-[#001F3D] text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg" onClick={handleRequestActivation}>
                    {localLayout.status === 'Active' ? <CheckCircle2 className="mr-2 h-4 w-4" /> : <Zap className="mr-2 h-4 w-4" />} {localLayout.status === 'Active' ? 'ACTIVE_PROTOCOL' : 'ACTIVATE_LAYOUT'}
                  </Button>
                </Card>
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Section Matrix</p>
                  <div className="grid grid-cols-1 gap-2">
                    {SECTION_LIBRARY.map(item => {
                      const exists = localLayout.sections.some(s => s.id === item.id);
                      return (
                        <button 
                          key={item.id} 
                          onClick={() => handleAddOrSelectSection(item)} 
                          className={cn(
                            "w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all", 
                            exists ? "bg-primary/5 border-primary/20 shadow-sm" : "bg-white border-slate-50 hover:border-primary/20"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-xl transition-all", exists ? "bg-primary text-white" : "bg-primary/5 text-primary")}>
                              {exists ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            </div>
                            <span className="text-[11px] font-bold uppercase text-slate-700">{item.label}</span>
                          </div>
                          {exists && <Badge className="bg-primary/10 text-primary border-none text-[7px] font-black uppercase px-2 tracking-tighter">ON_CANVAS</Badge>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-8 border-t border-slate-50 bg-slate-50/50 space-y-4">
          <div className="grid grid-cols-2 gap-3">
             <Button variant="outline" className="h-12 bg-white rounded-xl font-black uppercase text-[10px] tracking-widest" onClick={() => onSaveLayout(localLayout)}><Save className="h-4 w-4 mr-2" /> Draft</Button>
             <Button className="h-12 bg-blue-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl" onClick={() => onPublishLayout(localLayout)}><FileCheck className="h-4 w-4 mr-2" /> Publish</Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
             <Button variant="outline" disabled={isGeneratingTest} className="h-12 border-slate-200 bg-white text-slate-600 rounded-xl font-black uppercase text-[10px] gap-2" onClick={handleTestPDF}>
               {isGeneratingTest ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} TEST PDF
             </Button>
             <Button variant="outline" className="h-12 border-slate-200 bg-white text-slate-600 rounded-xl font-black uppercase text-[10px] gap-2" onClick={() => window.print()}>
               <Printer className="h-4 w-4" /> TEST PRINT
             </Button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-200/50" onClick={() => setActiveElementId(null)}>
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-20 no-print" onClick={(e) => e.stopPropagation()}>
          <div className="flex bg-slate-100 p-1 rounded-xl border">
             <button onClick={(e) => { e.stopPropagation(); setZoom(Math.max(0.2, zoom - 0.1)); }} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg"><ZoomOut className="h-4 w-4" /></button>
             <div className="w-16 flex items-center justify-center text-[10px] font-black font-code text-slate-500">{Math.round(zoom * 100)}%</div>
             <button onClick={(e) => { e.stopPropagation(); setZoom(Math.min(1.5, zoom + 0.1)); }} className="h-8 w-8 flex items-center justify-center hover:bg-white rounded-lg"><ZoomIn className="h-4 w-4" /></button>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl ml-4">
             <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={(e) => { e.stopPropagation(); undo(); }} disabled={historyIndex <= 0}><Undo className="h-4 w-4" /></Button>
             <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={(e) => { e.stopPropagation(); redo(); }} disabled={historyIndex >= history.length - 1}><Redo className="h-4 w-4" /></Button>
          </div>
          <div className="flex items-center gap-4">
             {overflowAlerts && <div className="flex items-center gap-2 text-red-500 bg-red-50 px-4 h-9 rounded-xl border border-red-100 animate-pulse"><AlertTriangle className="h-4 w-4" /><span className="text-[9px] font-black uppercase tracking-widest">Bounds Overflow</span></div>}
             <Badge className="bg-slate-900 text-white border-none px-4 py-1.5 rounded-full font-black text-[9px] uppercase tracking-widest">A4_MATRIX_SANDBOX</Badge>
          </div>
        </header>

        <div 
          className="flex-1 overflow-auto p-2 scrollbar-hide relative flex justify-center"
        >
          <div 
            ref={canvasRef}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "bg-white shadow-[0_50px_100px_-20px_rgba(0,0,0,0.2)] relative origin-top transition-all duration-700 border border-slate-300",
              localLayout.orientation === 'landscape' ? "w-[297mm] h-[210mm]" : "w-[210mm] h-[297mm]"
            )}
            style={{ transform: `scale(${zoom})` }}
          >
             <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-0" style={{ backgroundImage: 'radial-gradient(#000 1.5px, transparent 0)', backgroundSize: '10mm 10mm' }} />
             <div className="absolute inset-[10mm] border border-dashed border-primary/20 pointer-events-none z-0" />

             {localLayout.sections.filter(s => s.visible).map(section => (
               <div 
                 key={section.id} 
                 onMouseDown={(e) => onMouseDown(e, section.id, 'drag')}
                 onClick={(e) => { e.stopPropagation(); setActiveElementId(section.id); }}
                 className={cn(
                   "absolute border-2 transition-all overflow-hidden",
                   activeElementId === section.id ? "border-primary ring-8 ring-primary/5 z-40" : "border-slate-100 hover:border-primary/40 bg-white",
                   section.locked ? "cursor-not-allowed" : "cursor-move"
                 )}
                 style={{ 
                   left: `${section.x}mm`, 
                   top: `${section.y}mm`, 
                   width: `${section.width}mm`, 
                   height: `${section.height || 10}mm`,
                   textAlign: section.textAlign, 
                   fontSize: `${section.fontSize}pt`, 
                   fontWeight: section.fontWeight,
                   fontFamily: section.fontFamily || 'Inter',
                   fontStyle: section.fontStyle || 'normal',
                 }}
               >
                  {/* Background Layer with isolated transparency control */}
                  <div 
                    className="absolute inset-0 -z-10" 
                    style={{ 
                        backgroundColor: section.backgroundColor || 'transparent',
                        opacity: section.id === 'watermark' ? (section.opacity ?? 0.05) : (1 - (section.bgOpacity || 0) / 100)
                    }} 
                  />

                  {!section.locked && activeElementId === section.id && (
                    <div onMouseDown={(e) => onMouseDown(e, section.id, 'resize')} className="absolute bottom-0 right-0 h-4 w-4 bg-primary cursor-nwse-resize flex items-center justify-center text-white"><div className="w-1.5 h-1.5 border-b border-r border-white" /></div>
                  )}
                  <div className="absolute top-1 left-1 flex items-center gap-1.5 z-20 no-print">
                     <Badge className={cn("rounded-none text-[7px] font-black uppercase tracking-tighter h-3.5 px-1", activeElementId === section.id ? "bg-primary" : "bg-slate-900")}>{section.label}</Badge>
                  </div>
                  <div className="w-full h-full relative z-10 pointer-events-none">
                     {activeQuoteData ? (
                       <DynamicA4Renderer record={activeQuoteData} layout={localLayout} uiSettings={uiSettings} />
                     ) : (
                       <div className="flex items-center justify-center h-full text-[8px] font-bold uppercase opacity-30 tracking-widest">{section.id}_NODE</div>
                     )}
                  </div>
               </div>
             ))}
          </div>
        </div>
      </main>

      <div id="designer-test-print-node" ref={printRef} className="hidden fixed left-0 top-0 w-[210mm] min-h-[297mm] bg-white text-black p-0 m-0 z-[1000] print:block print:relative print:z-auto">
        {activeQuoteData ? (
          <DynamicA4Renderer record={activeQuoteData} layout={localLayout} uiSettings={uiSettings} />
        ) : (
          <div className="p-20 text-center opacity-30 h-full flex flex-col items-center justify-center">
             <ShieldAlert className="h-10 w-10 mb-4" />
             <p className="text-sm font-bold uppercase">Please select a quotation for print preview.</p>
          </div>
        )}
      </div>
    </div>
  );
}
