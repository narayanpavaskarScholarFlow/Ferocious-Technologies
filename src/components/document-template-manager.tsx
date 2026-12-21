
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
  const isRevised = record.revisionNumber && parseInt(record.revisionNumber) > 0;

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
        return (
        <table className="w-full border-2 border-[#001F3D] border-collapse">
           <thead className="bg-[#001F3D] text-white">
              <tr className="text-[7px] font-black uppercase tracking-wider">
                 <th className="p-2 border-r border-white/10 text-center w-[10mm]">SR.</th>
                 <th className="p-2 border-r border-white/10 text-left">IDENTITY PROTOCOL & DESCRIPTION</th>
                 <th className="p-2 border-r border-white/10 text-center w-[18mm]">HSN/SAC</th>
                 <th className="p-2 border-r border-white/10 text-center w-[12mm]">QTY</th>
                 <th className="p-2 border-r border-white/10 text-right w-[24mm] pr-2">RATE (₹)</th>
                 <th className="p-2 border-r border-white/10 text-center w-[12mm]">GST %</th>
                 {isRevised && <th className="p-2 border-r border-white/10 text-center w-[15mm]">DISCOUNT (%)</th>}
                 <th className="p-2 text-right w-[24mm] pr-4">TOTAL (₹)</th>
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
                   <td className="text-center py-4 border-r border-slate-100 text-[#001F3D] align-top">{item.qty}</td>
                   <td className="text-right pr-2 py-4 border-r border-slate-100 text-[#001F3D] align-top font-bold">₹ {item.price?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                   <td className="text-center py-4 border-r border-slate-100 text-slate-500 align-top">{item.gstRate}%</td>
                   {isRevised && <td className="text-center py-4 border-r border-slate-100 text-primary align-top">{item.discount}%</td>}
                   <td className="text-right pr-4 py-4 text-[#001F3D] align-top font-black">₹ {item.total?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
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
          
          {isRevised && record.discountTotal && record.discountTotal > 0 ? (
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
// ... rest of file OMITTED
