import { 
  LayoutDashboard, 
  LineChart, 
  Activity, 
  Target, 
  Landmark, 
  Zap, 
  Building2, 
  Truck, 
  Box, 
  MessageCircleMore, 
  Star, 
  Archive, 
  ShoppingCart, 
  Layers, 
  Factory, 
  Calendar, 
  ShieldCheck, 
  Boxes, 
  ClipboardList, 
  Cpu, 
  Contact, 
  Briefcase, 
  MousePointer2, 
  Users, 
  Printer, 
  Settings, 
  BrainCircuit,
  Kanban,
  GraduationCap,
  PackageCheck,
  FileText,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  User,
  History,
  Calculator,
  LayoutGrid,
  Edit3,
  Trash2,
  CreditCard
} from 'lucide-react';

export type PermissionLevel = 'none' | 'read' | 'edit' | 'full';

export type ViewType = 
  | 'overview' | 'analytics' | 'activity' | 'sqcdp' 
  | 'institutional-intelligence' | 'operational-quick-links' | 'customer-master' | 'vendor-master' | 'product-master' | 'payments'
  | 'messages' | 'messages-important' | 'messages-archived'
  | 'orders' | 'order-details' | 'operations' | 'production-planner' | 'gantt' | 'quality' | 'inventory' | 'work-log'
  | 'machine-utilization' | 'my-portal' | 'hr'
  | 'experience-studio' | 'users' | 'user-detail' | 'print-templates' | 'settings'
  | 'smart-quote' | 'strategy-hub' | 'job-work'
  | 'payment-reports' | 'report-viewer' | 'profitability-intelligence' | 'manufacturing-intelligence' | 'receivables-intelligence' | 'payables-intelligence' | 'accounting-intelligence';

export interface ViewMetadata {
  title: string;
  category: string;
}

export interface SystemUser {
  id: string;
  username?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  role: string;
  dept: string;
  image?: string;
  reportingManager?: string;
  status: 'active' | 'offline' | 'suspended' | 'online';
  efficiency?: number;
  lastLogin?: string;
  permissions: Record<string, PermissionLevel>;
  actionPermissions?: Record<string, ActionPermissions>;
  leaveBalance?: {
    annual: number;
    sick: number;
    casual: number;
  };
  salary?: any;
  uiSettings?: any;
  password?: string;
  machineAccess?: string[];
  approvalLimit?: number;
}

export interface Order {
  id: string;
  customer: string;
  customerId?: string;
  customerCode?: string;
  startDate: string;
  endDate: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Draft' | 'Planning' | 'Production' | 'Inspection' | 'Dispatch' | 'Completed' | 'Delivered' | 'Active' | 'Pending' | 'Ready for Delivery' | 'Delayed';
  owner?: string;
  projectOwner?: string;
  progress: number;
  amountSpent?: string;
  targetBudget?: string;
  routing?: RoutingOperation[];
  items?: BillingLineItem[];
  poNumber?: string;
  poId?: string;
  quotationId?: string;
  jobWorkId?: string;
  typeOfWork?: string;
  workTypeCode?: string;
  deliveredAt?: string;
}

export interface RoutingOperation {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'Yet To Start' | 'In Progress' | 'Completed' | 'On Hold' | 'Cancelled' | 'NA' | 'WIP' | 'Pending' | 'Review Pending';
  progress: number;
  subTasks?: any[];
  responsiblePersonId?: string;
  responsiblePersonName?: string;
  remarks?: string;
}

export interface Machine {
  id: string;
  name: string;
  type: string;
  mcNumber: string;
  make: string;
  bedSize: string;
  costPerHour: number;
  load: number;
  status: string;
  image: string;
}

export interface Customer {
  id: string;
  name: string;
  shortCode?: string;
  address: string;
  contactNumber: string;
  gstNumber: string;
  contactPerson: string;
  type: string;
  email: string;
  location: string;
  totalOrders: number;
  status: string;
  shippingAddress?: string;
  pincode?: string;
  state?: string;
  creditDays?: string;
  creditLimit?: string;
  attachments?: any;
}

export interface Vendor {
  id: string;
  name: string;
  type: string;
  activeOrders: number;
  rating: number;
  contact: string;
  address: string;
  email: string;
  gstNumber: string;
  status: string;
  pan?: string;
  registrationType?: string;
  addressLine2?: string;
  landmark?: string;
  city?: string;
  shippingAddress?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankIFSC?: string;
  bankAccountHolder?: string;
  bankBranch?: string;
  accountType?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  unit: string;
  location: string;
  status: string;
}

export interface BillingRecord {
  id: string;
  type: string;
  customerName: string;
  customerId: string;
  date: string;
  number: string;
  amount: number;
  status: string;
  note?: string;
  items?: BillingLineItem[];
  subTotal?: number;
  taxTotal?: number;
  discountTotal?: number;
  additionalCharges?: number;
  roundOff?: number;
  notes?: string;
  terms?: string;
  quotationId?: string;
  poId?: string;
  poNumber?: string;
  referenceNumber?: string;
  deliveryMode?: string;
  placeOfSupply?: string;
  shipTo?: string;
  distanceEWay?: string;
  challanNo?: string;
  challanDate?: string;
  lrNo?: string;
  contactPerson?: string;
  phoneNo?: string;
  gstNumber?: string;
  revCharge?: string;
  isRoundOffActive?: boolean;
  tcsRate?: number;
  tcsAmount?: number;
  orderId?: string;
  paymentMethod?: string;
  dueDate?: string;
  revisionNumber?: string;
  parentNumber?: string;
  taxableValue?: number;
  companyName?: string;
  companyTagline?: string;
  companyAddress?: string;
  companyGst?: string;
  companyLogo?: string;
  erpBankName?: string;
  erpBankAccountNumber?: string;
  erpBankIFSC?: string;
  erpBankAccountHolder?: string;
  erpBankBranch?: string;
  signatoryName?: string;
  signatoryDesignation?: string;
  signatorySignature?: string;
  additionalChargesList?: any[];
  termsTemplateId?: string;
  termsTemplateName?: string;
  shippingSameAsBilling?: boolean;
  vendorQuotationUrl?: string;
  vendorQuotationName?: string;
  paymentType?: 'FULL' | 'PARTIAL' | 'ADVANCE' | 'FULL PAYMENT' | 'PARTIAL PAYMENT' | 'ADVANCE PAYMENT';
  transactionRef?: string;
  sourceDocType?: 'PURCHASE ORDER' | 'QUOTATION' | 'SALES INVOICE' | 'PROFORMA INVOICE' | 'WORK ORDER';
  sourceDocId?: string;
  sourceDocDate?: string;
  sourceDocTotal?: number;
  paymentRemarks?: string;
  dispatchType?: 'FINISHED_GOODS' | 'VENDOR_MATERIAL';
  recipientType?: 'CUSTOMER' | 'VENDOR';
  taxMode?: 'WITH_GST' | 'WITHOUT_GST';
}

export interface BillingLineItem {
  id: string;
  productId?: string;
  description: string;
  note?: string;
  hsn: string;
  qty: number;
  unit: string;
  price: number;
  discount: number;
  discountType: 'percentage' | 'amount';
  gstRate: number;
  total: number;
  imageUrl?: string;
  remarks?: string;
  sourceQty?: number;
}

export interface WorkLogEntry {
  id: string;
  resourceId: string;
  resourceName: string;
  operator: string;
  operatorId: string;
  date: string;
  shift: string;
  activity: string;
  duration: string;
  type: 'Production' | 'Setup' | 'Maintenance' | 'Idle';
  workOrderId?: string;
  status: 'Draft' | 'Submitted' | 'Approved';
  isOT?: boolean;
  otHours?: number;
  approvedBy?: string;
  approvedAt?: string;
}

export interface QualityReport {
  id: string;
  workOrderId: string;
  drawingId: string;
  drawingName: string;
  dimensions: DimensionRecord[];
  checks: Record<string, string>;
  status: 'Draft' | 'Review Pending' | 'Released';
  verdict: 'Pass' | 'Fail' | 'Pending';
  inspector: string;
  releasedAt?: string;
  createdAt: string;
  updatedAt: string;
  drawingFile?: string;
}

export interface DimensionRecord {
  id: string;
  balloonNo: string;
  typeOfDim: string;
  instrument: string;
  target: string;
  tolerance: string;
  upperLimit: string;
  lowerLimit: string;
  actual: string;
  status: 'OK' | 'NOT OK' | 'Pending';
  remark: string;
}

export interface UserLeave {
  id: string;
  userId: string;
  userName: string;
  startDate: string;
  endDate: string;
  type: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface SalarySlip {
  id: string;
  userId: string;
  month: string;
  year: number;
  generatedDate: string;
  netPay: number;
  status: string;
}

export interface TrainingAssignment {
  id: string;
  trainingId: string;
  trainingTitle: string;
  userId: string;
  userName: string;
  assignedDate: string;
  targetDate: string;
  status: 'Assigned' | 'In-Progress' | 'Completed' | 'Overdue';
  completionDate?: string;
  score?: number;
}

export interface Training {
  id: string;
  title: string;
  description: string;
  department: string;
  durationHours: number;
  materialsUrl?: string;
  videoUrl?: string;
  quiz?: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface UISettings {
  theme: 'light' | 'dark';
  fontSize: number;
  tableDensity: 'compact' | 'standard' | 'loose';
  borderRadius: number;
  primaryColor: string;
  sidebarMode: 'full' | 'slim';
  cardShadow: 'none' | 'sm' | 'md' | 'lg';
  labelCase: 'uppercase' | 'normal';
  headerAlignment: 'left' | 'center';
  customTitles: Record<string, string>;
  woPrefix: string;
  woNextNumber: number;
  logoSize: number;
  dashboardLayout: string;
  currencySymbol: string;
  taxLabel: string;
  erpCompanyName: string;
  erpTagline: string;
  erpAddress?: string;
  erpAddress2?: string;
  erpCity?: string;
  erpState?: string;
  erpPinCode?: string;
  erpCountry?: string;
  erpGstNumber?: string;
  erpPanNumber?: string;
  erpContactNumber?: string;
  erpSecondaryContact?: string;
  erpEmail?: string;
  erpWebsite?: string;
  erpEmailPassword?: string;
  erpSmtpHost?: string;
  erpSmtpPort?: number;
  erpBankName?: string;
  erpBankAccountNumber?: string;
  erpBankIFSC?: string;
  erpBankAccountHolder?: string;
  erpBankBranch?: string;
  signatoryName?: string;
  signatoryDesignation?: string;
  signatorySignature?: string;
  brandLogo?: string;
  enableNotifications: boolean;
  autoApplySignature: boolean;
  billingTableSettings: {
    colWidths: Record<string, number>;
    rowHeight: number;
  };
  allLayouts?: PrintLayout[];
  commercialTemplates?: BillingTemplate[];
  numberSeries?: Record<string, NumberSeries>;
  monthlyBillingTargets?: Record<string, number>;
}

export interface BillingTemplate {
  id: string;
  name: string;
  code: string;
  content: string;
  documentGroup: string;
  isActive: boolean;
  isDefault: boolean;
  displayOrder: number;
  type: 'terms' | 'footer' | 'email';
}

export interface PrintLayout {
  id: string;
  name: string;
  documentType: string;
  orientation: 'portrait' | 'landscape';
  sections: LayoutElement[];
  isPublished: boolean;
  isDraft: boolean;
  status?: 'Published' | 'Active' | 'Archived' | 'Draft';
  version: number;
  publishedBy?: string;
  publishedDate?: string;
  activatedBy?: string;
  activatedDate?: string;
}

export interface LayoutElement {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: string;
  textAlign?: 'left' | 'center' | 'right';
  visible: boolean;
  locked: boolean;
  opacity?: number;
  color?: string;
}

export interface NumberSeries {
  prefix: string;
  startingNumber: number;
  currentNumber: number;
  length: number;
  fyFormat: 'YYYY' | 'YY-YY' | 'None';
  separator: string;
  resetEveryFY: boolean;
  manualOverride: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
}

export interface ProductMaster {
  id: string;
  code: string;
  name: string;
  description: string;
  hsn: string;
  gstRate: number;
  uom: string;
  saleRate: number;
  purchaseRate: number;
  status: 'Active' | 'Inactive';
  businessUnit: string;
  type: string;
  category: string;
  subCategory?: string;
  drawingNumber?: string;
  revisionNumber?: string;
  customerPartNumber?: string;
  internalPartNumber?: string;
  material?: string;
  materialGrade?: string;
  weight?: string;
  tolerance?: string;
  surfaceFinish?: string;
  application?: string;
  industry?: string;
  machinesRequired?: string[];
  cycleTimeSec?: number;
  setupTimeMin?: number;
  inspectionTimeMin?: number;
  assemblyTimeMin?: number;
  materialCost?: number;
  machiningCost?: number;
  toolingCost?: number;
  inspectionCost?: number;
  assemblyCost?: number;
  packagingCost?: number;
  standardCost?: number;
  sellingPrice?: number;
  marketPrice?: number;
  marginPercent?: number;
  annualRequirement?: number;
  targetIndustry?: string;
  competitorProducts?: string;
  competitorPrice?: number;
  forecastGrowth?: string;
  outsourcedPercent?: number;
  annualOutsourcingValue?: number;
  outsourcingReason?: string[];
  bom?: any[];
  imageUrls?: string[];
  imageUrl?: string;
  updatedAt?: string;
}

export interface JobWork {
  id: string;
  customerName: string;
  customerId: string;
  quotationId: string;
  quotationNumber: string;
  orderId?: string | null;
  status: string;
  amount: number;
  items: any[];
  updatedAt: string;
}

export interface ActionPermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  print: boolean;
  exportPdf: boolean;
  assignTask: boolean;
  reassignTask: boolean;
  viewOwn: boolean;
  viewDept: boolean;
  viewAll: boolean;
  manageConfig: boolean;
}

export interface AdditionalCharge {
  id: string;
  type: 'TRANSPORT' | 'PACKING' | 'LIFTING' | 'OTHER';
  amount: number;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: 'group' | 'private';
  participants: string[];
  lastMessage?: string;
  lastMessageTime?: string;
  isArchived?: boolean;
  isImportant?: boolean;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface DropdownOption {
  id: string;
  module: string;
  page: string;
  field: string;
  label: string;
  value: string;
  status: 'Active' | 'Inactive';
  displayOrder: number;
  updatedAt: string;
}

export const ACCESS_NODES: { id: ViewType | string; label: string; category: string; icon: any }[] = [
  { id: 'overview', label: 'Command Matrix', category: 'Strategic Hub', icon: LayoutDashboard },
  { id: 'agile', label: 'Agile Kanban', category: 'Strategic Hub', icon: Kanban },
  { id: 'smart-quote', label: 'AI Quoting Assistant', category: 'Strategic Hub', icon: BrainCircuit },
  { id: 'sqcdp', label: 'Performance Analytics', category: 'Strategic Hub', icon: LineChart },
  { id: 'team-matrix', label: 'My Team Matrix', category: 'Strategic Hub', icon: Users },
  { id: 'orders', label: 'Master Orders', category: 'Production Management', icon: ShoppingCart },
  { id: 'production-planner', label: 'Mass Production', category: 'Production Management', icon: Factory },
  { id: 'gantt', label: 'Visual Timeline', category: 'Production Management', icon: LayoutGrid },
  { id: 'operations', label: 'Operational Spreadsheet', category: 'Production Management', icon: Layers },
  { id: 'weekly-plan', label: 'Master Schedule', category: 'Production Management', icon: Calendar },
  { id: 'work-log', label: 'Daily Work Logs', category: 'Production Management', icon: ClipboardList },
  { id: 'quality', label: 'Quality Hub', category: 'Quality Hub', icon: ShieldCheck },
  { id: 'training', label: 'Training Matrix', category: 'Quality Hub', icon: GraduationCap },
  { id: 'delivery', label: 'Dispatch Ledger', category: 'Commercial Operations', icon: PackageCheck },
  { id: 'customer-orders', label: 'Customer Identity', category: 'Commercial Operations', icon: Contact },
  { id: 'inventory', label: 'Stock Ledger', category: 'Commercial Operations', icon: Boxes },
  { id: 'billing', label: 'Financial Hub (Main)', category: 'Commercial Operations', icon: CreditCard },
  { id: 'billing-quotation', label: 'Financial: Quotation', category: 'Commercial Operations', icon: FileText },
  { id: 'billing-invoice', label: 'Financial: Invoice', category: 'Commercial Operations', icon: Receipt },
  { id: 'billing-po', label: 'Financial: Purchase Order', category: 'Commercial Operations', icon: ShoppingCart },
  { id: 'billing-dc', label: 'Financial: Delivery Challan', category: 'Commercial Operations', icon: PackageCheck },
  { id: 'billing-proforma', label: 'Financial: Proforma', category: 'Commercial Operations', icon: Building2 },
  { id: 'billing-inward', label: 'Financial: Inward', category: 'Commercial Operations', icon: ArrowDownLeft },
  { id: 'billing-outward', label: 'Financial: Outward', category: 'Commercial Operations', icon: ArrowUpRight },
  { id: 'billing-bank', label: 'Financial: Bank Ledger', category: 'Commercial Operations', icon: Landmark },
  { id: 'billing-edit', label: 'Financial: Global Edit', category: 'Commercial Operations', icon: Edit3 },
  { id: 'billing-delete', label: 'Financial: Global Delete', category: 'Commercial Operations', icon: Trash2 },
  { id: 'vendor-master', label: 'Supply Chain Partner', category: 'Commercial Operations', icon: Truck },
  { id: 'machine-utilization', label: 'Asset Fleet', category: 'Resources & Assets', icon: Cpu },
  { id: 'hr', label: 'HR Command Hub', category: 'Resources & Assets', icon: Users },
  { id: 'settings', label: 'Control Center', category: 'System Governance', icon: Settings },
];

export const STAGE2_TABS: Record<string, {id: string, label: string}[]> = {
  'mod-cc': [
    { id: 'overview', label: 'Overview' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'activity', label: 'Activity' },
    { id: 'sqcdp', label: 'SQCDP' },
  ],
  'mod-fh': [
    { id: 'institutional-intelligence', label: 'Institutional Intelligence' },
    { id: 'operational-quick-links', label: 'Quick Links' },
    { id: 'customer-master', label: 'Customer Master' },
    { id: 'vendor-master', label: 'Vendor Master' },
    { id: 'product-master', label: 'Product Registry' },
    { id: 'payments', label: 'Payments' },
  ],
  'mod-ph': [
    { id: 'orders', label: 'Work Orders' },
    { id: 'operations', label: 'Work Order Planner' },
    { id: 'production-planner', label: 'Production Planner' },
    { id: 'gantt', label: 'Timeline' },
    { id: 'quality', label: 'Quality' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'work-log', label: 'Work Logs' },
  ],
  'mod-rh': [
    { id: 'machine-utilization', label: 'Assets' },
    { id: 'my-portal', label: 'Self Service' },
    { id: 'hr', label: 'HR Admin' },
  ],
};
