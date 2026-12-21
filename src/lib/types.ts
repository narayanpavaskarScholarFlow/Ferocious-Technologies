
// ACCESS NODES MASTER REGISTRY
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
  FileText,
  Receipt,
  PackageCheck,
  FileCheck,
  ArrowDownLeft,
  ArrowUpRight,
  UserCheck,
  Kanban
} from 'lucide-react';

export type ToolStatus = 'active' | 'obsolete' | 'maintenance' | 'fault';

export type MachineCategory = 
  | 'Milling' 
  | 'Turning' 
  | 'Grinding' 
  | '3D Printing' 
  | 'EDM' 
  | 'Double Column Milling'
  | 'All';

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: Exclude<MachineCategory, 'All'>;
  tags: string[];
  imageUrl: string;
  status: ToolStatus;
  technicalId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Machine {
  id: string;
  name: string;
  type: Exclude<MachineCategory, 'All'>;
  mcNumber: string;
  make: string;
  bedSize: string;
  costPerHour: number;
  load: number;
  status: 'active' | 'maintenance' | 'fault' | 'Running' | 'Idle' | 'Maintenance' | 'Breakdown';
  image: string;
}

export type ViewType = 
  | 'overview' 
  | 'analytics'
  | 'activity'
  | 'approvals'
  | 'notifications'
  | 'sqcdp'
  | 'financial-hub'
  | 'institutional-intelligence'
  | 'operational-quick-links'
  | 'customer-master'
  | 'vendor-master'
  | 'product-master'
  | 'quotation'
  | 'customer-po'
  | 'sale-order'
  | 'sale-invoice'
  | 'purchase-order'
  | 'purchase-invoice'
  | 'delivery_challan'
  | 'payments'
  | 'credit-note'
  | 'debit-note'
  | 'orders' 
  | 'order-details'
  | 'operations' 
  | 'production-planner'
  | 'gantt'
  | 'shop-floor'
  | 'quality'
  | 'delivery'
  | 'inventory'
  | 'machine-utilization'
  | 'machine-load-plan'
  | 'tool-catalog'
  | 'tool-cards'
  | 'my-portal'
  | 'manpower'
  | 'training'
  | 'hr' 
  | 'salary'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'approval-matrix'
  | 'print-templates'
  | 'reports'
  | 'settings'
  | 'smart-quote'
  | 'strategy-hub'
  | 'job-work'
  | 'experience-studio'
  | 'business-planning'
  | 'dpr-generator'
  | 'financial-projections'
  | 'user-detail'
  | 'weekly-plan'
  | 'work-log'
  | 'billing'
  | 'messages'
  | 'messages-important'
  | 'messages-archived'
  | 'audit-trail'
  | 'access-matrix'
  | 'dash-billing' | 'dash-outstanding' | 'dash-po' | 'dash-production' | 'dash-health' | 'dash-ai' | 'dash-alerts' | 'dash-approvals' | 'dash-personnel' | 'dash-flow'
  | 'report-sales' | 'report-quality' | 'report-production' | 'report-dispatch' | 'report-machine' | 'report-financial'
  | 'approve-quotation' | 'approve-wo' | 'approve-dispatch' | 'approve-invoice' | 'approve-payment';

export interface ViewMetadata {
  title: string;
  category: string;
  description?: string;
  parent?: string;
}

export interface SubTask {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  machineId?: string;
  isCompleted?: boolean;
  status?: string;
}

export interface RoutingOperation {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
  status?: 'Yet To Start' | 'In Progress' | 'Completed' | 'On Hold' | 'Cancelled' | 'NA';
  responsiblePersonId?: string;
  responsiblePersonName?: string;
  department?: string;
  progress?: number;
  subTasks: SubTask[];
  remarks?: string;
}

export interface Order {
  id: string;
  customer: string;
  customerId?: string;
  customerCode?: string;
  workTypeCode?: string;
  poNumber?: string;
  poId?: string;
  quotationNumber?: string;
  quotationId?: string;
  jobWorkId?: string;
  typeOfWork?: string;
  startDate: string;
  endDate: string;
  priority: 'High' | 'Medium' | 'Low' | '1st Priority' | '2nd Priority' | '3rd Priority' | 'Very Important';
  status: 'Draft' | 'Planning' | 'Production' | 'Inspection' | 'Dispatch' | 'Completed' | 'Delivered' | 'Active' | 'Yet to start' | 'Pending';
  owner?: string;
  projectOwner?: string;
  progress?: number;
  amountSpent?: string;
  targetBudget?: string;
  routing?: RoutingOperation[];
  items?: BillingLineItem[];
  deliveredAt?: string;
}

export interface JobWork {
  id: string;
  quotationId: string;
  quotationNumber: string;
  customerName: string;
  customerId: string;
  items: BillingLineItem[];
  amount: number;
  date: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  orderId?: string;
  createdAt: string;
  updatedAt: string;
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
  drawingNumber?: string;
  revisionNumber?: string;
  material?: string;
  standardCost?: number;
  imageUrl?: string;
}

export interface AdditionalCharge {
  id: string;
  type: 'TRANSPORT' | 'PACKING' | 'LIFTING' | 'OTHER';
  description?: string;
  amount: number;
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
  drawingNumber?: string;
  revisionNumber?: string;
  category: string; 
  subCategory?: string;
  type: string; 
  status: 'Active' | 'Inactive';
  updatedAt: string;
  
  businessUnit: 'Manufacturing' | 'Electricals';
  brand?: string;
  launchDate?: string;
  
  internalPartNumber?: string;
  material?: string;
  materialGrade?: string;
  weight?: string;
  surfaceFinish?: string;
  tolerance?: string;
  application?: string;
  industry?: string;
  processRoute?: string;
  customerPartNumber?: string;
  
  machinesRequired?: string[]; 
  cycleTimeSec?: number;
  setupTimeMin?: number;
  inspectionTimeMin?: number;
  assemblyTimeMin?: number;
  
  standardCost?: number;
  currentCost?: number;
  sellingPrice?: number;
  marketPrice?: number;
  marginPercent?: number;
  profitPercent?: number;
  targetMarginPercent?: number;

  materialCost?: number;
  machiningCost?: number;
  toolingCost?: number;
  inspectionCost?: number;
  assemblyCost?: number;
  packagingCost?: number;
  
  annualRequirement?: number;
  potentialAnnualRequirement?: number;
  projectedDemand?: number;
  competitorProducts?: string;
  competitorPrice?: number;
  forecastGrowth?: string;
  targetIndustry?: string;
  targetCustomerType?: string;
  
  inHousePercent?: number;
  outsourcedPercent?: number;
  annualOutsourcingValue?: number;
  currentFYOutsourcing?: number;
  currentMonthOutsourcing?: number;
  outsourcingReason?: string[];
  mostOutsourcedProcess?: string;
  canManufactureInHouse?: boolean;
  preferredVendorId?: string;
  backupVendorId?: string;
  
  primaryVendorId?: string;
  leadTime?: number;
  moq?: number;
  paymentTerms?: string;
  vendorRating?: number;

  imageUrls?: string[];
  drawingUrls?: string[];
  modelUrls?: string[];
  datasheetUrls?: string[];
  catalogUrls?: string[];
  
  bom?: {
    id: string;
    componentId: string;
    name: string;
    qty: number;
    cost: number;
    supplier?: string;
    revision?: string;
    type: 'Purchased' | 'Manufactured' | 'Outsourced';
  }[];
  
  rejectedQty?: number;
  lifetimeRev?: number;
  finalProductScore?: number;
}

export interface BillingTemplate {
  id: string;
  name: string;
  code?: string;
  content: string;
  type: 'note' | 'terms';
  documentGroup?: string;
  isActive?: boolean;
  isDefault?: boolean;
  displayOrder?: number;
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
  note: string;
  itemName?: string;
  orderId?: string;
  receiverName?: string;
  paymentMethod?: 'Cash' | 'Bank Transfer';
  transactionDetails?: string;
  items?: BillingLineItem[];
  additionalChargesList?: AdditionalCharge[];
  subTotal?: number;
  taxTotal?: number;
  discountTotal?: number;
  transportationCharges?: number;
  packingCharges?: number;
  labourCharges?: number;
  paymentTerms?: string;
  dueDate?: string;
  placeOfSupply?: string;
  vehicleNo?: string;
  terms?: string;
  termsTemplateId?: string;
  termsTemplateName?: string;
  notesList?: string[];
  termsList?: string[];
  revCharge?: 'Yes' | 'No';
  address?: string;
  shipTo?: string;
  shipCity?: string;
  shipState?: string;
  shipPincode?: string;
  shippingSameAsBilling?: boolean;
  distanceEWay?: string;
  challanNo?: string;
  challanDate?: string;
  deliveryMode?: string;
  tcsRate?: number;
  tcsAmount?: number;
  roundOff?: number;
  isRoundOffActive?: boolean;
  isDiscountingActive?: boolean;
  contactPerson?: string;
  contactNumber?: string;
  gstNumber?: string;
  panNumber?: string;
  quotationId?: string;
  parentNumber?: string;
  revisionNumber?: string;
  revisionReason?: string;
  previousGrandTotal?: number;
  fy?: string;
  salesExecutive?: string;
  deliveryTerms?: string;
  cgst?: number;
  sgst?: number;
  igst?: number;
  taxableValue?: number;
  marginPercent?: number;
  estimatedProfit?: number;
  referenceNumber?: string;
  erpBankName?: string;
  erpBankAccountHolder?: string;
  erpBankAccountNumber?: string;
  erpBankIFSC?: string;
  erpBankBranch?: string;
  signatoryName?: string;
  signatoryDesignation?: string;
  signatorySignature?: string;

  // Header Snapshot fields
  companyLogo?: string;
  companyName?: string;
  companyTagline?: string;
  companyAddress?: string;
  companyAddress2?: string;
  companyCity?: string;
  companyState?: string;
  companyPinCode?: string;
  companyGst?: string;
  companyPan?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
}

export interface SQCDPData {
  category: 'S' | 'Q' | 'C' | 'D' | 'P';
  label: string;
  value: number;
  history: { date: string; value: number }[];
}

export interface Customer {
  id: string;
  name: string;
  shortCode?: string;
  address: string;
  addressLine2?: string;
  landmark?: string;
  city?: string;
  state?: string;
  pincode?: string;
  shippingAddress: string;
  shippingSameAsBilling?: boolean;
  contactNumber: string;
  gstNumber: string;
  contactPerson: string;
  type: 'Corporate' | 'Individual';
  companyType?: 'Customer' | 'Vendor' | 'Both';
  registrationType?: string;
  pan?: string;
  email: string;
  location: string;
  totalOrders: number;
  outstanding?: string;
  outstandingDays?: number;
  pendingPOs?: number;
  status?: 'Active' | 'Closed';
  creditDays?: string;
  creditLimit?: string;
  attachments?: {
    gstCert?: string;
    panCard?: string;
    tradeLicense?: string;
    nda?: string;
  };
}

export interface Vendor {
  id: string;
  name: string;
  type: string;
  activeOrders: number;
  rating: number;
  contact: string;
  address?: string;
  addressLine2?: string;
  landmark?: string;
  city?: string;
  shippingAddress?: string;
  email: string;
  gstNumber: string;
  pan?: string;
  registrationType?: string;
  status: 'Active' | 'Under Review' | 'Inactive';
}

export interface WorkLogEntry {
  id: string;
  resourceId: string;
  resourceName: string;
  operator: string;
  operatorId: string;
  date: string;
  shift: 'Morning' | 'Evening' | 'Night';
  activity: string;
  duration: string;
  type: 'Production' | 'Maintenance' | 'Idle' | 'Setup';
  workOrderId?: string;
  status: 'Draft' | 'Submitted' | 'Approved';
  approvedBy?: string;
  approvedAt?: string;
  isOT?: boolean;
  otHours?: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  unit: string;
  location: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export type PermissionLevel = 'read' | 'edit' | 'full' | 'none';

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

export interface UserLeaveBalance {
  annual: number;
  sick: number;
  casual: number;
}

export interface SalarySlip {
  id: string;
  userId: string;
  month: string;
  year: number;
  generatedDate: string;
  netPay: number;
  status: 'Published' | 'Pending';
}

export interface SalaryStructure {
  basePay: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  otRate: number;
  panNumber: string;
  bankAccount: string;
  ifscCode: string;
}

export interface NumberSeries {
  prefix: string;
  startingNumber: number;
  currentNumber: number;
  length: number;
  fyFormat: 'YYYY' | 'YY-YY' | 'NONE';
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

export interface DropdownOption {
  id: string;
  module: string;
  page: string;
  field: string;
  label: string;
  value: string;
  displayOrder: number;
  status: 'Active' | 'Inactive';
}

export interface UISettings {
  theme?: 'light' | 'dark';
  fontSize: number;
  tableDensity: 'compact' | 'standard' | 'comfortable';
  borderRadius: number;
  primaryColor: string;
  sidebarMode: 'slim' | 'full';
  cardShadow: 'none' | 'sm' | 'xl';
  labelCase: 'uppercase' | 'capitalize';
  headerAlignment: 'left' | 'center';
  customTitles: Record<string, string>;
  woPrefix: string;
  woNextNumber: number;
  brandLogo?: string;
  logoSize: number;
  numberSeries?: Record<string, NumberSeries>;
  monthlyBillingTargets?: Record<string, number>;
  dashboardLayout?: 'executive' | 'compact' | 'focused';
  widgetVisibility?: Record<string, boolean>;
  currencySymbol?: string;
  taxLabel?: string;
  woDefaultView?: 'list' | 'kanban';
  showOperationsInWO?: boolean;
  enableNotifications?: boolean;
  notificationTone?: 'none' | 'subtle' | 'industrial';
  sidebarAutoCollapse?: boolean;
  erpCompanyName?: string;
  erpTagline?: string;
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
  erpAdditionalInfo?: string;
  signatoryName?: string;
  signatoryDesignation?: string;
  signatorySignature?: string;
  autoApplySignature?: boolean;
  publishedLayouts?: Record<string, PrintLayout>;
  allLayouts?: PrintLayout[];
  commercialTemplates?: BillingTemplate[];
  billingTableSettings?: {
    colWidths: {
      description: number;
      hsn: number;
      qty: number;
      unit: number;
      price: number;
      discount: number;
      gst: number;
      total: number;
    };
    rowHeight: number;
  };
  erpBankName?: string;
  erpBankAccountHolder?: string;
  erpBankAccountNumber?: string;
  erpBankIFSC?: string;
  erpBankBranch?: string;
}

export interface SystemUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  dept: string;
  image?: string;
  phone?: string;
  reportingManager?: string;
  permissions: Record<string, PermissionLevel>;
  actionPermissions?: Record<string, ActionPermissions>;
  lastLogin: string;
  lastPasswordChange?: string;
  status: 'online' | 'offline' | 'active' | 'break' | 'off';
  shift?: 'Morning' | 'Evening' | 'Night';
  efficiency?: number;
  leaveBalance?: UserLeaveBalance;
  salary?: SalaryStructure;
  uiSettings?: UISettings;
  machineAccess?: string[];
  approvalLimit?: number;
}

export interface QualityReport {
  id: string;
  workOrderId: string;
  drawingId: string;
  drawingName: string;
  drawingFile?: string; 
  dimensions: DimensionRecord[];
  checks: Record<string, string>;
  status: 'Draft' | 'Review Pending' | 'Released';
  verdict: 'Pass' | 'Fail' | 'Pending';
  inspector: string;
  releasedAt?: string;
  createdAt: string;
  updatedAt: string;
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
  status: 'OK' | 'NOT OK' | 'NA' | 'Pending';
  remark: string;
}

export interface ProductionBatch {
  id: string;
  orderId: string;
  partName: string;
  machineId: string;
  machineName: string;
  operatorId: string;
  operatorName: string;
  targetQty: number;
  actualQty: number;
  scrapQty: number;
  cycleTimeSec: number;
  cavities: number;
  status: 'Running' | 'Paused' | 'Completed' | 'Setup';
  startTime: string;
  endTime?: string;
  lastSync: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface Training {
  id: string;
  title: string;
  description: string;
  department: string;
  durationHours: number;
  impactScore: number;
  materialsUrl?: string;
  videoUrl?: string;
  quiz?: QuizQuestion[];
}

export interface TrainingAssignment {
  id: string;
  trainingId: string;
  trainingTitle: string;
  userId: string;
  userName: string;
  assignedDate: string;
  targetDate: string;
  completionDate?: string;
  status: 'Assigned' | 'In-Progress' | 'Completed' | 'Overdue' | 'Failed';
  score?: number;
}

export interface UserLeave {
  id: string;
  userId: string;
  userName: string;
  type: 'Annual' | 'Sick' | 'Casual';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  isPlannedMatrix?: boolean;
  plannedMonth?: string;
}

export interface Letterhead {
  id: string;
  name: string;
  logoUrl?: string;
  companyName: string;
  tagline?: string;
  address: string;
  gstNumber?: string;
  panNumber?: string;
  contactNumber: string;
  email: string;
  website?: string;
  qrCodeUrl?: string;
  headerLayout: 1 | 2 | 3 | 4;
  footerNotes?: string;
  bankDetails?: {
    bankName: string;
    accountNo: string;
    ifscCode: string;
    branch: string;
  };
  signatory?: {
    name: string;
    designation: string;
    sealUrl?: string;
  };
}

export interface PrintTemplate {
  id: string;
  name: string;
  documentType: string;
  layout: 'classic' | 'corporate' | 'industrial' | 'compact';
  letterheadId: string;
  isDefault: boolean;
}

export interface LayoutElement {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  fontSize: number;
  fontFamily?: string;
  fontWeight: string;
  fontStyle?: string;
  textAlign: 'left' | 'center' | 'right';
  visible: boolean;
  color?: string;
  backgroundColor?: string;
  bgOpacity?: number;
  borderColor?: string;
  borderWidth?: number;
  lineHeight?: number;
  letterSpacing?: number;
  padding?: { top: number; right: number; bottom: number; left: number };
  margin?: { top: number; right: number; bottom: number; left: number };
  locked?: boolean;
  opacity?: number;
}

export type TemplateStatus = 'Draft' | 'Published' | 'Active' | 'Archived';

export interface PrintLayout {
  id: string;
  name: string;
  documentType: string;
  orientation: 'portrait' | 'landscape';
  sections: LayoutElement[];
  isPublished: boolean;
  isDraft: boolean;
  status?: TemplateStatus;
  version: number;
  publishedBy?: string;
  publishedDate?: string;
  activatedBy?: string;
  activatedDate?: string;
  margins?: { top: number; right: number; bottom: number; left: number };
  dateScale?: 'daily' | 'weekly' | 'monthly';
  fitToOnePage?: boolean;
  columnWidths?: Record<string, number>;
  rowHeights?: Record<string, number>;
}

export interface SystemActivity {
  id: string;
  type: 'usage' | 'ai_update' | 'alert' | 'maintenance';
  message: string;
  timestamp: string;
  user?: string;
  severity: 'low' | 'medium' | 'high';
}

export interface CatalogFilter {
  search: string;
  category: string;
  status: 'all' | ToolStatus;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: 'group' | 'private';
  participants: string[]; 
  lastMessage?: string;
  lastMessageTime?: string;
  isImportant?: boolean;
  isArchived?: boolean;
}

export interface ExperienceStudioConfig {
  id: string;
  module: string;
  page: string;
  layout: {
    sections: {
      id: string;
      label: string;
      visible: boolean;
      collapsed: boolean;
      order: number;
      width: 'full' | 'half' | 'third';
      fields: {
        id: string;
        label: string;
        visible: boolean;
        required: boolean;
        readOnly: boolean;
        tooltip?: string;
        order: number;
      }[];
    }[];
  };
  status: 'Draft' | 'Pending Review' | 'Approved' | 'Published' | 'Archived';
  version: number;
  updatedBy: string;
  updatedAt: string;
  isLocked: boolean;
}

export const ACCESS_NODES: { id: string; label: string; category: string; icon: any }[] = [
  { id: 'overview', label: 'Dashboard', category: 'COMMAND CENTER', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', category: 'COMMAND CENTER', icon: LineChart },
  { id: 'activity', label: 'Performance Hub', category: 'COMMAND CENTER', icon: Activity },
  { id: 'sqcdp', label: 'Quality Metrics', category: 'COMMAND CENTER', icon: Target },
  { id: 'institutional-intelligence', label: 'Institutional Intelligence', category: 'FINANCIAL HUB', icon: Landmark },
  { id: 'operational-quick-links', label: 'Operational Quick Links', category: 'FINANCIAL HUB', icon: Zap },
  { id: 'customer-master', label: 'Customers', category: 'FINANCIAL HUB', icon: Building2 },
  { id: 'vendor-master', label: 'Vendors', category: 'FINANCIAL HUB', icon: Truck },
  { id: 'product-master', label: 'Products', category: 'FINANCIAL HUB', icon: Box },
  { id: 'payments', label: 'Payments', category: 'FINANCIAL HUB', icon: Landmark },
  { id: 'messages', label: 'Inbox', category: 'MESSAGING', icon: MessageCircleMore },
  { id: 'messages-important', label: 'Important', category: 'MESSAGING', icon: Star },
  { id: 'messages-archived', label: 'Archived', category: 'MESSAGING', icon: Archive },
  { id: 'orders', label: 'Work Orders', category: 'PRODUCTION HUB', icon: ShoppingCart },
  { id: 'operations', label: 'Work Order Planner', category: 'PRODUCTION HUB', icon: Layers },
  { id: 'production-planner', label: 'Production Planner', category: 'PRODUCTION HUB', icon: Factory },
  { id: 'gantt', label: 'Timeline', category: 'PRODUCTION HUB', icon: Calendar },
  { id: 'quality', label: 'Quality', category: 'PRODUCTION HUB', icon: ShieldCheck },
  { id: 'inventory', label: 'Inventory', category: 'PRODUCTION HUB', icon: Boxes },
  { id: 'work-log', label: 'Work Logs', category: 'PRODUCTION HUB', icon: ClipboardList },
  { id: 'machine-utilization', label: 'Assets', category: 'RESOURCE HUB', icon: Cpu },
  { id: 'my-portal', label: 'Self Service', category: 'RESOURCE HUB', icon: Contact },
  { id: 'hr', label: 'HR Admin', category: 'RESOURCE HUB', icon: Briefcase },
  { id: 'experience-studio', label: 'Experience Studio', category: 'ADMINISTRATION', icon: MousePointer2 },
  { id: 'users', label: 'User Ledger', category: 'ADMINISTRATION', icon: Users },
  { id: 'print-templates', label: 'Designer', category: 'ADMINISTRATION', icon: Printer },
  { id: 'settings', label: 'Control Center', category: 'ADMINISTRATION', icon: Settings },
  { id: 'smart-quote', label: 'AI Quoting', category: 'STRATEGIC HUB', icon: BrainCircuit },
  { id: 'strategy-hub', label: 'Strategy Hub', category: 'STRATEGIC HUB', icon: Target },
];

export const STAGE2_TABS: Record<string, { id: string; label: string }[]> = {
  'orders': [
    { id: 'orders-ledger', label: 'Master Ledger' },
    { id: 'orders-initialize', label: 'Initialize Order' },
    { id: 'orders-view', label: 'View Work Order' },
    { id: 'orders-edit', label: 'Edit Work Order' },
  ],
  'operations': [
    { id: 'operations-status', label: 'Operations Status' },
    { id: 'operations-matrix', label: 'Execution Control Matrix' },
    { id: 'operations-routing', label: 'Routing & Sequential Planning' },
  ],
  'quality': [
    { id: 'quality-assigned', label: 'Assigned QC Tasks' },
    { id: 'quality-inspection', label: 'Inspection Views' },
    { id: 'quality-review', label: 'Review Sections' },
  ],
  'operational-quick-links': [
    { id: 'quick-quotation', label: 'Quotation Workspace' },
    { id: 'quick-jobwork', label: 'Matrix Node / Job Work' },
    { id: 'quick-docs', label: 'Commercial Documents' },
  ],
  'settings': [
    { id: 'settings-profile', label: 'My Identity' },
    { id: 'settings-users', label: 'Identity Ledger' },
    { id: 'settings-matrix', label: 'Access Matrix Hub' },
    { id: 'settings-numbering', label: 'Sequence Matrix' },
    { id: 'settings-dropdowns', label: 'Dropdown Master' },
    { id: 'settings-branding', label: 'Institutional Branding' },
    { id: 'settings-templates', label: 'Commercial Templates' },
    { id: 'settings-designer', label: 'Print Layout Designer' },
  ],
};
