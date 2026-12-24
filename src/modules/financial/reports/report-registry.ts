import { 
  FileText, 
  ShoppingCart, 
  Receipt, 
  Landmark, 
  TrendingUp, 
  Target, 
  Users, 
  Package, 
  Truck, 
  ShieldCheck, 
  ClipboardList, 
  LayoutGrid,
  BarChart3,
  PieChart,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  Zap,
  Hammer,
  History,
  FileBarChart,
  BookOpen,
  Factory,
  FileSignature,
  Box,
  Boxes
} from 'lucide-react';

export interface ReportDefinition {
  id: string;
  label: string;
  category: 'Sales' | 'Purchase' | 'Other' | 'GST';
  icon: any;
  priority?: number;
  description: string;
}

export const REPORT_REGISTRY: ReportDefinition[] = [
  // SALES REPORTS
  { id: 'sales-summary', label: '01. SALES REPORT', category: 'Sales', icon: FileText, description: 'Invoice-level revenue and settlement ledger.' },
  { id: 'sales-outstanding', label: '02. SALES OUTSTANDING', category: 'Sales', icon: Landmark, priority: 5, description: 'Customer-wise receivables and aging analysis.' },
  { id: 'sales-product', label: '03. SALES PRODUCT REPORT', category: 'Sales', icon: Package, description: 'Product-wise volume and contribution matrix.' },
  { id: 'inward-payment', label: '04. INWARD PAYMENT REPORT', category: 'Sales', icon: Receipt, description: 'Detailed log of customer receipts and bank syncs.' },

  // PURCHASE REPORTS
  { id: 'purchase-summary', label: '05. PURCHASE REPORT', category: 'Purchase', icon: ShoppingCart, description: 'Vendor procurement and liability ledger.' },
  { id: 'purchase-outstanding', label: '06. PURCHASE OUTSTANDING', category: 'Purchase', icon: Landmark, priority: 4, description: 'Vendor-wise payables and due date matrix.' },
  { id: 'purchase-product', label: '07. PURCHASE PRODUCT REPORT', category: 'Purchase', icon: Box, description: 'Raw material procurement volume analysis.' },
  { id: 'outward-payment', label: '08. OUTWARD PAYMENT REPORT', category: 'Purchase', icon: ArrowUpRight, description: 'Log of disbursements and vendor settlements.' },

  // OTHER REPORTS
  { id: 'other-doc', label: '09. OTHER DOCUMENT REPORT', category: 'Other', icon: FileText, description: 'Misc document transactions supported by ERP.' },
  { id: 'other-doc-product', label: '10. OTHER DOC PRODUCT REPORT', category: 'Other', icon: Package, description: 'Product-level details associated with supported miscellaneous documents.' },
  { id: 'company-ledger', label: '11. COMPANY LEDGER', category: 'Other', icon: History, priority: 6, description: 'Transactional audit trail with running balances.' },
  { id: 'company-outstanding', label: '12. COMPANY OUTSTANDING', category: 'Other', icon: Landmark, description: 'Consolidated receivables and payables due date matrix.' },
  { id: 'pl-summary', label: '13. PROFIT & LOSS REPORT', category: 'Other', icon: TrendingUp, description: 'Consolidated revenue vs expense matrix.' },
  { id: 'bill-wise-pl', label: '14. BILL WISE P&L', category: 'Other', icon: FileText, description: 'Transaction-level gross margin analysis.' },
  { id: 'product-pl', label: '15. PRODUCT WISE P&L', category: 'Other', icon: Zap, priority: 2, description: 'Product-level gross margin and cost analysis.' },
  { id: 'customer-pl', label: '16. CUSTOMER WISE P&L', category: 'Other', icon: Users, priority: 1, description: 'Identify profitable client nodes and margins.' },
  { id: 'day-wise-pl', label: '17. DAY WISE P&L', category: 'Other', icon: TrendingUp, description: 'Daily profitability performance matrix.' },
  { id: 'stock-report', label: '18. STOCK REPORT', category: 'Other', icon: Boxes, description: 'Inventory movement and valuation matrix.' },
  { id: 'manufacture-report', label: '19. MANUFACTURE REPORT', category: 'Other', icon: Factory, priority: 3, description: 'Work-order yield and manufacturing cost tracking.' },
  { id: 'product-report', label: '20. PRODUCT REPORT', category: 'Other', icon: Box, description: 'Master product registry and technical metadata.' },
  { id: 'daily-expenses', label: '21. DAILY EXPENSES', category: 'Other', icon: ArrowUpRight, description: 'Daily operational expenditure log.' },
  { id: 'other-income', label: '22. OTHER INCOME', category: 'Other', icon: ArrowDownLeft, description: 'Miscellaneous revenue and secondary income nodes.' },
  { id: 'daybook', label: '23. DAYBOOK', category: 'Other', icon: BookOpen, description: 'Daily chronological log of all transactions.' },

  // GST REPORTS
  { id: 'gstr1', label: '24. GSTR-1', category: 'GST', icon: FileBarChart, description: 'Sales GST summary for filing preparation.' },
  { id: 'gstr2b', label: '25. GSTR-2B', category: 'GST', icon: FileCheck, description: 'Purchase ITC reconciliation with official data.' },
  { id: 'gstr3b', label: '26. GSTR-3B', category: 'GST', icon: FileSignature, description: 'Consolidated GST liability and ITC summary.' },
];
