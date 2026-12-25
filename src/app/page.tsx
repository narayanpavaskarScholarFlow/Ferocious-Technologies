"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { SidebarNav } from '@/components/sidebar-nav';
import { ViewType, WorkLogEntry as WorkLogEntryType, SystemUser, Customer, Order, Machine, Vendor, InventoryItem, BillingRecord, PermissionLevel, UISettings, TrainingAssignment, QualityReport, UserLeave, SalarySlip, ViewMetadata, ProductMaster, AuditLog, JobWork, ACCESS_NODES, STAGE2_TABS } from '@/lib/types';
import { PERMISSION_ORDER } from '@/lib/utils';

// DYNAMIC LOADING FOR HEAVY MODULE NODES
const ShopFloorOverview = dynamic(() => import('@/modules/command-center/shop-floor-overview').then(m => m.ShopFloorOverview), { ssr: false });
const AnalyticsDashboard = dynamic(() => import('@/modules/command-center/analytics-dashboard').then(m => m.AnalyticsDashboard), { ssr: false });
const ShopFloorSQCDP = dynamic(() => import('@/modules/command-center/shop-floor-sqcdp').then(m => m.ShopFloorSQCDP), { ssr: false });
const ActivityFeed = dynamic(() => import('@/modules/command-center/activity-feed').then(m => m.ActivityFeed), { ssr: false });

const InstitutionalIntelligence = dynamic(() => import('@/modules/financial/institutional-intelligence').then(m => m.InstitutionalIntelligence), { ssr: false });
const OperationalQuickLinks = dynamic(() => import('@/modules/financial/operational-quick-links').then(m => m.OperationalQuickLinks), { ssr: false });
const CustomerOrders = dynamic(() => import('@/modules/financial/customer-orders').then(m => m.CustomerOrders), { ssr: false });
const VendorManagement = dynamic(() => import('@/modules/financial/vendor-management').then(m => m.VendorManagement), { ssr: false });
const ProductRegistry = dynamic(() => import('@/modules/financial/product-registry').then(m => m.ProductRegistry), { ssr: false });
const BillingManagement = dynamic(() => import('@/modules/financial/billing-management').then(m => m.BillingManagement), { ssr: false });

const ShopFloorOrders = dynamic(() => import('@/modules/production/shop-floor-orders').then(m => m.ShopFloorOrders), { ssr: false });
const OrderDetails = dynamic(() => import('@/modules/production/order-details').then(m => m.OrderDetails), { ssr: false });
const OperationsStatus = dynamic(() => import('@/modules/production/operations-status').then(m => m.OperationsStatus), { ssr: false });
const ProductionPlanner = dynamic(() => import('@/modules/production/production-planner').then(m => m.ProductionPlanner), { ssr: false });
const ProductionGantt = dynamic(() => import('@/modules/production/production-gantt').then(m => m.ProductionGantt), { ssr: false });
const QualityManagement = dynamic(() => import('@/modules/production/quality-management').then(m => m.QualityManagement), { ssr: false });
const DispatchLedger = dynamic(() => import('@/modules/production/dispatch-ledger').then(m => m.DispatchLedger), { ssr: false });
const InventoryManagement = dynamic(() => import('@/modules/production/inventory-management').then(m => m.InventoryManagement), { ssr: false });
const WeeklyPlan = dynamic(() => import('@/modules/production/weekly-plan').then(m => m.WeeklyPlan), { ssr: false });
const WorkLogEntry = dynamic(() => import('@/modules/production/work-log-entry').then(m => m.WorkLogEntry), { ssr: false });

const MachineUtilization = dynamic(() => import('@/modules/resources/machine-utilization').then(m => m.MachineUtilization), { ssr: false });
const PersonnelPortal = dynamic(() => import('@/modules/resources/personnel-portal').then(m => m.PersonnelPortal), { ssr: false });
const HRManagement = dynamic(() => import('@/modules/resources/hr-management').then(m => m.HRManagement), { ssr: false });

const MessagingHub = dynamic(() => import('@/modules/messaging/messaging-hub').then(m => m.MessagingHub), { ssr: false });

const UserManagement = dynamic(() => import('@/modules/administration/user-management').then(m => m.UserManagement), { ssr: false });
const UserDetailView = dynamic(() => import('@/modules/administration/user-detail-view').then(m => m.UserDetailView), { ssr: false });
const ProfileSettings = dynamic(() => import('@/modules/administration/profile-settings').then(m => m.ProfileSettings), { ssr: false });
const ExperienceStudio = dynamic(() => import('@/modules/administration/experience-studio').then(m => m.ExperienceStudio), { ssr: false });

const SmartQuotingAssistant = dynamic(() => import('@/modules/strategic/smart-quoting-assistant').then(m => m.SmartQuotingAssistant), { ssr: false });
const LoanProjectHub = dynamic(() => import('@/modules/strategic/loan-project-hub').then(m => m.LoanProjectHub), { ssr: false });
const JobWorkHub = dynamic(() => import('@/modules/strategic/job-work-hub').then(m => m.JobWorkHub), { ssr: false });

import { LoginScreen } from '@/components/login-screen';
import { Toaster } from '@/components/ui/toaster';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, User as UserIcon, ChevronRight, Menu, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useToast } from '@/hooks/use-toast';

import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
  useAuth,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
  FirebaseClientProvider,
  initiateAnonymousSignIn,
  useFirebase
} from '@/firebase';
import { collection, doc, query, orderBy, limit } from 'firebase/firestore';

const DEFAULT_UI_SETTINGS: UISettings = {
  theme: 'light',
  fontSize: 13,
  tableDensity: 'compact',
  borderRadius: 0,
  primaryColor: '221.2 83.2% 53.3%',
  sidebarMode: 'full',
  cardShadow: 'sm',
  labelCase: 'uppercase',
  headerAlignment: 'left',
  customTitles: {},
  woPrefix: 'WO-',
  woNextNumber: 1001,
  logoSize: 32,
  dashboardLayout: 'executive',
  currencySymbol: '₹',
  taxLabel: 'GST',
  erpCompanyName: 'DATUM AXIS',
  erpTagline: 'Advanced Tool Management Platform',
  enableNotifications: true,
  autoApplySignature: true,
  billingTableSettings: {
    colWidths: { description: 400, hsn: 112, qty: 96, unit: 112, price: 160, discount: 96, gst: 96, total: 192 },
    rowHeight: 40,
  }
};

const VIEW_CONFIG: Record<ViewType | string, ViewMetadata> = {
  overview: { title: 'Executive Dashboard', category: 'Command Center' },
  analytics: { title: 'Analytics Dashboard', category: 'Command Center' },
  activity: { title: 'Performance Hub', category: 'Command Center' },
  sqcdp: { title: 'Quality Metrics', category: 'Command Center' },
  'institutional-intelligence': { title: 'Institutional Intelligence', category: 'Financial Hub' },
  'operational-quick-links': { title: 'Operational Quick Links', category: 'Financial Hub' },
  'customer-master': { title: 'Customer Master', category: 'Financial Hub' },
  'vendor-master': { title: 'Vendor Master', category: 'Financial Hub' },
  'product-master': { title: 'Product Registry', category: 'Financial Hub' },
  quotation: { title: 'Quotation Ledger', category: 'Financial Hub' },
  'sale-invoice': { title: 'Sales Invoice Ledger', category: 'Financial Hub' },
  'purchase-order': { title: 'Purchase Order Ledger', category: 'Financial Hub' },
  payments: { title: 'Payment Ledger', category: 'Financial Hub' },
  messages: { title: 'Inbox Matrix', category: 'Messaging Hub' },
  'messages-important': { title: 'Critical Protocols', category: 'Messaging Hub' },
  'messages-archived': { title: 'Legacy Archives', category: 'Messaging Hub' },
  orders: { title: 'Work Orders', category: 'Production Hub' },
  'order-details': { title: 'Order Identity', category: 'Production Hub' },
  operations: { title: 'Operations Status', category: 'Production Hub' },
  'production-planner': { title: 'Production Planner', category: 'Production Hub' },
  gantt: { title: 'Production Timeline', category: 'Production Hub' },
  quality: { title: 'Quality Control', category: 'Production Hub' },
  delivery: { title: 'Dispatch Ledger', category: 'Production Hub' },
  inventory: { title: 'Inventory Ledger', category: 'Production Hub' },
  'machine-utilization': { title: 'Asset Management', category: 'Resource Hub' },
  'my-portal': { title: 'Employee Portal', category: 'Resource Hub' },
  hr: { title: 'Employee Management', category: 'Resource Hub' },
  users: { title: 'User Directory', category: 'Administration' },
  'experience-studio': { title: 'Experience Studio', category: 'Administration' },
  'print-templates': { title: 'Document Designer', category: 'Administration' },
  settings: { title: 'System Settings', category: 'Administration' },
  'smart-quote': { title: 'AI Quoting Assistant', category: 'Strategic Hub' },
  'strategy-hub': { title: 'Loan Project Hub', category: 'Strategic Hub' },
  'job-work': { title: 'Job Work Matrix', category: 'Strategic Hub' },
};

function IndustrialERPInternal() {
  const { firestore: db, auth, user, isUserLoading, isOnline } = useFirebase();
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  
  const [currentView, setCurrentView] = useState<ViewType>('overview');
  const [selectedDetailUserId, setSelectedDetailUserId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedJobWorkId, setSelectedJobWorkId] = useState<string | null>(null);
  const [uiSettings, setUISettings] = useState<UISettings>(DEFAULT_UI_SETTINGS);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [prefilledWorkOrder, setPrefilledWorkOrder] = useState<any>(null);
  const [orderSearchTerm, setOrderSearchTerm] = useState('');

  // CRITICAL: Ensure users query re-subscribes when auth state changes (user.uid).
  // This allows the ledger to refresh with authorized permissions after sign-in.
  const usersQuery = useMemoFirebase(() => collection(db, 'users'), [db, user?.uid]);
  const { data: usersData, isLoading: isUsersLoading } = useCollection<SystemUser>(usersQuery);

  const currentUserData = useMemo(() => {
    if (!user) return null;
    const allUsers = usersData || [];
    
    // 1. Auth UID Match (Standard)
    const authMatch = allUsers.find(u => u.id === user.uid);
    if (authMatch) return authMatch.status === 'suspended' ? null : authMatch;

    // 2. Legacy Session Token Fallback (for existing sessions)
    const erpId = typeof window !== 'undefined' ? localStorage.getItem('jayasimha_user') : null;
    if (erpId) {
      const match = allUsers.find(u => u.id === erpId);
      if (match) return match.status === 'suspended' ? null : match;
    }
    return null;
  }, [user, usersData]);

  // FIDELITY PROTOCOL: Automatic Body Cleanup on View Transition
  useEffect(() => {
    document.body.style.pointerEvents = 'auto';
    document.body.style.overflow = 'auto';
    document.documentElement.style.pointerEvents = 'auto';
    document.documentElement.style.overflow = 'auto';
  }, [currentView]);

  // IDENTITY PROTOCOL: Session Token Synchronization
  useEffect(() => {
    if (user?.uid) {
      localStorage.setItem('jayasimha_user', user.uid);
    }
  }, [user]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const masterAdmin = usersData?.find(u => u.role === 'Master Admin' || u.id === 'admin-master-node');
    if (masterAdmin?.uiSettings) {
      setUISettings(prev => ({ ...prev, ...masterAdmin.uiSettings }));
    }
  }, [usersData]);

  // Queries for dynamic data
  const ordersQuery = useMemoFirebase(() => collection(db, 'orders'), [db]);
  const customersQuery = useMemoFirebase(() => collection(db, 'customers'), [db]);
  const machinesQuery = useMemoFirebase(() => collection(db, 'machines'), [db]);
  const vendorsQuery = useMemoFirebase(() => collection(db, 'vendors'), [db]);
  const inventoryQuery = useMemoFirebase(() => collection(db, 'inventory'), [db]);
  const billingQuery = useMemoFirebase(() => collection(db, 'billing'), [db]);
  const logsQuery = useMemoFirebase(() => collection(db, 'work_logs'), [db]);
  const reportsQuery = useMemoFirebase(() => collection(db, 'quality_reports'), [db]);
  const leavesQuery = useMemoFirebase(() => collection(db, 'leaves'), [db]);
  const slipsQuery = useMemoFirebase(() => collection(db, 'salary_slips'), [db]);
  const assignmentsQuery = useMemoFirebase(() => collection(db, 'training_assignments'), [db]);
  const productsQuery = useMemoFirebase(() => collection(db, 'products'), [db]);
  const auditQuery = useMemoFirebase(() => query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(100)), [db]);
  const jobWorksQuery = useMemoFirebase(() => collection(db, 'job_work'), [db]);

  const { data: orders } = useCollection<Order>(ordersQuery);
  const { data: customers } = useCollection<Customer>(customersQuery);
  const { data: machines } = useCollection<Machine>(machinesQuery);
  const { data: vendors } = useCollection<Vendor>(vendorsQuery);
  const { data: inventory } = useCollection<InventoryItem>(inventoryQuery);
  const { data: billing } = useCollection<BillingRecord>(billingQuery);
  const { data: logs } = useCollection<WorkLogEntryType>(logsQuery);
  const { data: reports } = useCollection<QualityReport>(reportsQuery);
  const { data: leaves } = useCollection<UserLeave>(leavesQuery);
  const { data: slips } = useCollection<SalarySlip>(slipsQuery);
  const { data: assignments } = useCollection<TrainingAssignment>(assignmentsQuery);
  const { data: products } = useCollection<ProductMaster>(productsQuery);
  const { data: auditLogs } = useCollection<AuditLog>(auditQuery as any);
  const { data: jobWorks } = useCollection<JobWork>(jobWorksQuery);

  const addAuditEntry = useCallback((action: string, details: string) => {
    const entryId = `AUDIT-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const entry: AuditLog = {
      id: entryId,
      timestamp: new Date().toISOString(),
      user: currentUserData?.name || user?.email || 'System',
      action,
      details
    };
    setDocumentNonBlocking(doc(db, 'audit_logs', entryId), entry, { merge: true });
  }, [db, currentUserData, user]);

  const isSuperAdmin = useMemo(() => {
    return currentUserData?.role === 'Super Master Admin' || currentUserData?.role === 'Master Admin';
  }, [currentUserData]);

  const isMasterAdmin = useMemo(() => {
    return isSuperAdmin || currentUserData?.role === 'Master Admin';
  }, [isSuperAdmin, currentUserData]);

  const effectivePermissions = useMemo(() => {
    const resolved: Record<string, PermissionLevel> = {};

    if (isMasterAdmin || isSuperAdmin) {
      if (ACCESS_NODES) ACCESS_NODES.forEach(n => resolved[n.id] = 'full');
      if (STAGE2_TABS) Object.values(STAGE2_TABS).flat().forEach(t => resolved[t.id] = 'full');
      if (VIEW_CONFIG) Object.keys(VIEW_CONFIG).forEach(k => resolved[k] = 'full');
      return resolved;
    }

    const raw = currentUserData?.permissions || {};
    if (ACCESS_NODES) {
      ACCESS_NODES.forEach(node => {
        resolved[node.id] = raw[node.id] || 'none';
      });
    }

    if (STAGE2_TABS) {
      Object.entries(STAGE2_TABS).forEach(([parentId, children]) => {
        const parentLevel = resolved[parentId] || 'none';
        const pIdx = PERMISSION_ORDER.indexOf(parentLevel);
        children.forEach(child => {
          const childRaw = raw[child.id];
          if (!childRaw) {
            resolved[child.id] = parentLevel;
          } else {
            const cIdx = PERMISSION_ORDER.indexOf(childRaw);
            resolved[child.id] = PERMISSION_ORDER[Math.min(pIdx, cIdx)];
          }
        });
      });
    }
    return resolved;
  }, [isMasterAdmin, isSuperAdmin, currentUserData]);

  const isAuthorizedToView = useMemo(() => {
    if (!currentUserData) return false;
    if (isMasterAdmin || isSuperAdmin) return true;
    if (['overview', 'settings', 'my-portal', 'messages', 'messages-important', 'messages-archived'].includes(currentView)) return true;
    const level = effectivePermissions[currentView];
    return level && level !== 'none';
  }, [effectivePermissions, currentView, isMasterAdmin, isSuperAdmin, currentUserData]);

  const handleLogout = useCallback(() => {
    auth.signOut();
    localStorage.removeItem('jayasimha_user');
  }, [auth]);

  const handleSaveCustomer = useCallback((c: Customer) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Business writes disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'customers', c.id), c, { merge: true });
    addAuditEntry('CUSTOMER_SYNC', `Updated profile matrix for node: ${c.name}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleSaveVendor = useCallback((v: Vendor) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Business writes disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'vendors', v.id), v, { merge: true });
    addAuditEntry('VENDOR_SYNC', `Updated supply chain node: ${v.name}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleDeleteVendor = useCallback((id: string) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Destructive operations disabled." }); return; }
    const v = vendors?.find(x => x.id === id);
    deleteDocumentNonBlocking(doc(db, 'vendors', id));
    addAuditEntry('VENDOR_PURGE', `Permanently destroyed supply chain node: ${id} - ${v?.name || 'Unknown'}`);
  }, [db, addAuditEntry, vendors, isOnline, toast]);

  const handleSaveRecord = useCallback((r: BillingRecord) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Financial writes disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'billing', r.id), r, { merge: true });
    addAuditEntry('FINANCIAL_SYNC', `Authorized ${r.type} node: ${r.number} for ${r.customerName}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleDeleteRecord = useCallback((id: string) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Financial purge disabled." }); return; }
    deleteDocumentNonBlocking(doc(db, 'billing', id));
    addAuditEntry('FINANCIAL_PURGE', `Permanently destroyed record node: ${id}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleSaveOrder = useCallback((o: Order) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Production writes disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'orders', o.id), o, { merge: true });
    addAuditEntry('PRODUCTION_COMMIT', `Synchronized Work Order thread: #${o.id}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleSaveItem = useCallback((i: InventoryItem) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Inventory writes disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'inventory', i.id), i, { merge: true });
    addAuditEntry('INVENTORY_SYNC', `Updated stock node: ${i.name} (Qty: ${i.quantity})`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleSaveUser = useCallback((u: SystemUser) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Identity sync disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'users', u.id), u, { merge: true });
    addAuditEntry('IDENTITY_SYNC', `Modified personnel identity matrix: ${u.name}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleDeleteUser = useCallback((id: string) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Identity revocation disabled." }); return; }
    deleteDocumentNonBlocking(doc(db, 'users', id));
    addAuditEntry('IDENTITY_REVOKE', `Terminated access node for identity: ${id}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleSaveProduct = useCallback((p: ProductMaster) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Product registry sync disabled." }); return; }
    setDocumentNonBlocking(doc(db, 'products', p.id), p, { merge: true });
    addAuditEntry('PRODUCT_SYNC', `Synchronized product node: ${p.code} - ${p.name}`);
  }, [db, addAuditEntry, isOnline, toast]);

  const handleDeleteProduct = useCallback((id: string) => {
    if (!isOnline) { toast({ variant: "destructive", title: "Offline Mode", description: "Product purge disabled." }); return; }
    const p = products?.find(x => x.id === id);
    deleteDocumentNonBlocking(doc(db, 'products', id));
    addAuditEntry('PRODUCT_PURGE', `Permanently destroyed product node: ${id} - ${p?.name || 'Unknown'}`);
  }, [db, addAuditEntry, products, isOnline, toast]);

  const handleNavigateToWorkOrder = useCallback((data: any) => {
    if (data.id && !data.items) {
      setOrderSearchTerm(data.id);
      setCurrentView('orders');
    } else {
      setOrderSearchTerm('');
      setPrefilledWorkOrder(data);
      setCurrentView('order-details');
    }
  }, []);

  const handleViewChange = useCallback((v: ViewType) => {
    setCurrentView(v);
    setIsMobileMenuOpen(false);
    if (v !== 'orders') {
      setOrderSearchTerm('');
    }
  }, []);

  // AUTH GATEKEEPER: Unified initialization check.
  // We wait for auth initialization, and if a user is present, we wait for profile mapping to arrive.
  const isInitializing = !mounted || isUserLoading || (user && isUsersLoading);

  if (isInitializing) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#020617] text-white font-body">
        <RefreshCw className="h-8 w-8 text-primary animate-spin mb-4" />
        <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Initialising Terminal Matrix...</p>
      </div>
    );
  }

  // AUTH GATEKEEPER: Unauthenticated or Mapping Failure
  if (!user || !currentUserData) {
    return (
      <>
        <LoginScreen 
          onLogin={(idToken) => { 
            // 1. Identify valid identity token in local ledger
            localStorage.setItem('jayasimha_user', idToken); 
            // 2. Initiate session carrier (Anonymous Auth)
            initiateAnonymousSignIn(auth); 
          }} 
          users={usersData || []} 
          brandLogo={uiSettings.brandLogo} 
        />
        <Toaster />
      </>
    );
  }

  const currentViewMetadata = VIEW_CONFIG[currentView] || { title: 'Unknown Page', category: 'Hub' };

  return (
    <div className={cn("flex h-screen text-[#0F172A] font-body overflow-hidden transition-colors duration-500", uiSettings.theme === 'dark' ? 'bg-[#020617] dark' : 'bg-[#F8FAFC]')}>
      <div className={cn("hidden lg:block shrink-0 transition-all duration-300 no-print", uiSettings.sidebarMode === 'slim' ? "w-20" : "w-64")}>
        <SidebarNav 
          currentView={currentView} 
          onViewChange={handleViewChange} 
          permissions={effectivePermissions} 
          isSlim={uiSettings.sidebarMode === 'slim'}
          userRole={currentUserData.role}
          brandLogo={uiSettings.brandLogo}
          logoSize={uiSettings.logoSize}
          customTitles={uiSettings.customTitles}
        />
      </div>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
        {!isOnline && (
          <div className="bg-red-600 text-white text-center py-1 flex items-center justify-center gap-3 animate-in slide-in-from-top duration-300 z-[100] shadow-xl">
             <WifiOff className="h-4 w-4 animate-pulse" />
             <span className="text-[10px] font-black uppercase tracking-[0.2em]">Offline Mode - Business Writes Temporarily Disabled</span>
          </div>
        )}

        <header className="h-16 bg-white dark:bg-card border-b border-slate-200 dark:border-border shrink-0 px-4 md:px-8 flex items-center justify-between z-50 no-print">
          <div className="flex items-center gap-4">
            <div className="lg:hidden">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Menu className="h-6 w-6 text-slate-400" />
                </SheetTrigger>
                <SheetContent side="left" className="p-0 border-none w-72 bg-[#1E293B]">
                  <SheetHeader className="sr-only">
                    <SheetTitle>Navigation Menu</SheetTitle>
                    <SheetDescription>Access ERP modules and configuration nodes.</SheetDescription>
                  </SheetHeader>
                  <SidebarNav 
                    currentView={currentView} 
                    onViewChange={handleViewChange} 
                    permissions={effectivePermissions} 
                    userRole={currentUserData.role}
                    brandLogo={uiSettings.brandLogo}
                    logoSize={uiSettings.logoSize}
                    customTitles={uiSettings.customTitles}
                    isMobile
                  />
                </SheetContent>
              </Sheet>
            </div>
            
            <div className="flex flex-col">
               <div className="flex items-center gap-2 text-[8px] md:text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]">
                  <span className="hidden sm:inline">{currentViewMetadata.category}</span>
                  <ChevronRight className="h-2 w-2 hidden sm:inline" />
                  <span className="text-blue-600 truncate">{currentViewMetadata.title}</span>
               </div>
               <h2 className="text-lg md:text-xl font-display font-bold text-slate-900 dark:text-white uppercase tracking-tight leading-none">{currentViewMetadata.title}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-6">
             <div className="text-right hidden sm:block">
                <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-none">{currentUserData.name}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">{currentUserData.role}</p>
             </div>
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                   <Avatar className="h-8 w-8 md:h-9 md:w-9 border border-slate-200 dark:border-border cursor-pointer hover:ring-4 ring-blue-50 transition-all rounded-none">
                      <AvatarImage src={currentUserData.image} className="rounded-none" />
                      <AvatarFallback className="bg-slate-100 text-slate-400 text-[10px] font-bold rounded-none">DA</AvatarFallback>
                   </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 p-1 rounded-none shadow-2xl border-slate-100 dark:border-border">
                   <DropdownMenuItem onClick={() => handleViewChange('settings')} className="text-xs gap-2 rounded-none"><UserIcon className="h-3.5 w-3.5" /> Profile Settings</DropdownMenuItem>
                   <DropdownMenuSeparator />
                   <DropdownMenuItem onClick={handleLogout} className="text-xs gap-2 text-red-600 rounded-none"><LogOut className="h-3.5 w-3.5" /> Sign Out</DropdownMenuItem>
                </DropdownMenuContent>
             </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto w-full p-4 md:p-8 scrollbar-hide print:p-0 print:overflow-visible relative">
          <div className="max-w-[1600px] mx-auto h-full print:max-w-none print:w-full">
            {!isAuthorizedToView ? (
              <div className="h-full flex flex-col items-center justify-center opacity-30 text-center py-20">
                <ShieldAlert className="h-16 w-16 mb-6 text-slate-300" />
                <p className="text-xl font-display font-bold uppercase tracking-tight text-[#001F3D]">Access Protocol Restricted</p>
                <p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">Unauthorized Terminal Access Detected</p>
              </div>
            ) : (
              <>
                {currentView === 'overview' && <ShopFloorOverview orders={orders || []} reports={reports || []} logs={logs || []} machines={machines || []} inventory={inventory || []} billing={billing || []} permissions={effectivePermissions} isMasterAdmin={isMasterAdmin} />}
                {currentView === 'analytics' && <AnalyticsDashboard orders={orders || []} billing={billing || []} reports={reports || []} logs={logs || []} machines={machines || []} users={usersData || []} />}
                {currentView === 'sqcdp' && <ShopFloorSQCDP orders={orders || []} reports={reports || []} logs={logs || []} users={usersData || []} assignments={assignments || []} />}
                {currentView === 'activity' && <ActivityFeed orders={orders || []} billing={billing || []} reports={reports || []} assignments={assignments || []} users={usersData || []} logs={logs || []} leaves={leaves || []} currentUser={currentUserData.id} />}
                {currentView === 'institutional-intelligence' && <InstitutionalIntelligence records={billing || []} customers={customers || []} orders={orders || []} logs={logs || []} />}
                {currentView === 'operational-quick-links' && <OperationalQuickLinks currentUser={currentUserData.id} customers={customers || []} vendors={vendors || []} records={billing || []} orders={orders || []} users={usersData || []} inventory={inventory || []} products={products || []} permissions={effectivePermissions} onSaveRecord={handleSaveRecord} onDeleteRecord={handleDeleteRecord} uiSettings={uiSettings} onNavigateToWorkOrder={handleNavigateToWorkOrder} jobWorks={jobWorks || []} onNavigateToJobWork={(id) => { setSelectedJobWorkId(id); handleViewChange('job-work'); }} />}
                {currentView === 'customer-master' && <CustomerOrders customers={customers || []} vendors={vendors || []} billing={billing || []} orders={orders || []} users={usersData || []} currentUser={currentUserData.id} onSaveCustomer={handleSaveCustomer} onSaveVendor={handleSaveVendor} />}
                {currentView === 'vendor-master' && <VendorManagement vendors={vendors || []} billing={billing || []} orders={orders || []} machines={machines || []} onSaveVendor={handleSaveVendor} onDeleteVendor={handleDeleteVendor} currentUser={currentUserData.id} users={usersData || []} />}
                {currentView === 'product-master' && <ProductRegistry products={products || []} vendors={vendors || []} machines={machines || []} users={usersData || []} billing={billing || []} orders={orders || []} currentUser={currentUserData.id} onSaveProduct={handleSaveProduct} onDeleteProduct={handleDeleteProduct} />}
                {currentView === 'quotation' && <BillingManagement currentUser={currentUserData.id} customers={customers || []} vendors={vendors || []} records={billing || []} products={products || []} users={usersData || []} onSaveRecord={handleSaveRecord} onDeleteRecord={handleDeleteRecord} uiSettings={uiSettings} orders={orders || []} inventory={inventory || []} permissions={effectivePermissions} initialTab="quotation" onNavigateToWorkOrder={handleNavigateToWorkOrder} enableReports={false} />}
                {currentView === 'sale-invoice' && <BillingManagement currentUser={currentUserData.id} customers={customers || []} vendors={vendors || []} records={billing || []} products={products || []} users={usersData || []} onSaveRecord={handleSaveRecord} onDeleteRecord={handleDeleteRecord} uiSettings={uiSettings} orders={orders || []} inventory={inventory || []} permissions={effectivePermissions} initialTab="invoice" onNavigateToWorkOrder={handleNavigateToWorkOrder} enableReports={false} />}
                {currentView === 'purchase-order' && <BillingManagement currentUser={currentUserData.id} customers={customers || []} vendors={vendors || []} records={billing || []} products={products || []} users={usersData || []} onSaveRecord={handleSaveRecord} onDeleteRecord={handleDeleteRecord} uiSettings={uiSettings} orders={orders || []} inventory={inventory || []} permissions={effectivePermissions} initialTab="purchase_order" onNavigateToWorkOrder={handleNavigateToWorkOrder} enableReports={false} />}
                {currentView === 'payments' && <BillingManagement currentUser={currentUserData.id} customers={customers || []} vendors={vendors || []} records={billing || []} products={products || []} users={usersData || []} onSaveRecord={handleSaveRecord} onDeleteRecord={handleDeleteRecord} uiSettings={uiSettings} orders={orders || []} inventory={inventory || []} permissions={effectivePermissions} initialTab="invoice" onNavigateToWorkOrder={handleNavigateToWorkOrder} enableReports={true} />}
                {currentView === 'orders' && <ShopFloorOrders orders={orders || []} billing={billing || []} logs={logs || []} machines={machines || []} initialSearch={orderSearchTerm} onNavigateToOrderDetails={(id) => { setSelectedOrderId(id); handleViewChange('order-details'); }} onNavigateToOperations={(id) => { handleViewChange('operations'); }} users={usersData || []} uiSettings={uiSettings} customers={customers || []} jobWorks={jobWorks || []} permissions={effectivePermissions} />}
                {currentView === 'order-details' && <OrderDetails readOnly={effectivePermissions['order-details'] === 'read'} orderId={selectedOrderId} prefilledData={prefilledWorkOrder} orders={orders || []} customers={customers || []} staff={usersData || []} billing={billing || []} onBack={() => { handleViewChange('orders'); setPrefilledWorkOrder(null); }} onSave={(o) => { handleSaveOrder(o); setPrefilledWorkOrder(null); }} uiSettings={uiSettings} />}
                {currentView === 'operations' && <OperationsStatus readOnly={effectivePermissions['operations-status'] === 'read'} uiSettings={uiSettings} initialOrderId={selectedOrderId} orders={orders || []} users={usersData || []} machines={machines || []} currentUserData={currentUserData} />}
                {currentView === 'production-planner' && <ProductionPlanner batches={[]} orders={orders || []} machines={machines || []} users={usersData || []} onSaveBatch={(b)=>setDocumentNonBlocking(doc(db, 'production_batches', b.id), b, { merge: true })} onDeleteBatch={(id)=>deleteDocumentNonBlocking(doc(db, 'production_batches', id))} />}
                {currentView === 'gantt' && <ProductionGantt orders={orders || []} uiSettings={uiSettings} onNavigateToOperations={(id) => { handleViewChange('operations'); }} />}
                {currentView === 'quality' && <QualityManagement orders={orders || []} users={usersData || []} vendors={vendors || []} permissions={effectivePermissions} currentUserData={currentUserData} />}
                {currentView === 'delivery' && <DispatchLedger orders={orders || []} reports={reports || []} billing={billing || []} onSaveOrder={handleSaveOrder} />}
                {currentView === 'inventory' && <InventoryManagement items={inventory || []} onSaveItem={handleSaveItem} />}
                {currentView === 'work-log' && <WorkLogEntry logs={logs || []} machines={machines || []} users={usersData || []} orders={orders || []} currentUser={currentUserData.id} onAddLog={(l)=>setDocumentNonBlocking(doc(db, 'work_logs', l.id), l, { merge: true })} onDeleteLog={(id)=>deleteDocumentNonBlocking(doc(db, 'work_logs', id))} />}
                {currentView === 'machine-utilization' && <MachineUtilization machines={machines || []} orders={orders || []} onSaveMachine={(m)=>setDocumentNonBlocking(doc(db, 'machines', m.id), m, { merge: true })} />}
                {currentView === 'my-portal' && <PersonnelPortal currentUser={currentUserData} assignments={assignments || []} leaves={leaves || []} slips={slips || []} holidays={[]} users={usersData || []} onNavigateToLogs={() => handleViewChange('work-log')} />}
                {currentView === 'hr' && <HRManagement users={usersData || []} trainings={[]} assignments={assignments || []} onSaveUser={handleSaveUser} onSaveTraining={(t)=>setDocumentNonBlocking(doc(db, 'trainings', t.id), t, { merge: true })} onDeleteTraining={(id)=>deleteDocumentNonBlocking(doc(db, 'trainings', id))} onSaveAssignment={(a)=>setDocumentNonBlocking(doc(db, 'training_assignments', a.id), a, { merge: true })} onDeleteAssignment={(id)=>deleteDocumentNonBlocking(doc(db, 'training_assignments', id))} currentUser={currentUserData.id} />}
                {currentView === 'users' && <UserManagement users={usersData || []} onSaveUser={handleSaveUser} onDeleteUser={handleDeleteUser} onNavigateToDetail={(id)=>{setSelectedDetailUserId(id); handleViewChange('user-detail');}} />}
                {currentView === 'user-detail' && <UserDetailView userId={selectedDetailUserId} users={usersData || []} onBack={() => handleViewChange('users')} onSaveUser={handleSaveUser} onVerifyPortal={(n)=>{ handleViewChange('my-portal'); }} />}
                {currentView === 'experience-studio' && <ExperienceStudio currentUser={currentUserData} />}
                {currentView === 'settings' && <ProfileSettings currentUser={currentUserData.id} users={usersData || []} onSaveUser={handleSaveUser} onDeleteUser={handleDeleteUser} uiSettings={uiSettings} onUpdateUISettings={setUISettings} currentUserData={currentUserData} onNavigateToDetail={(id)=>{setSelectedDetailUserId(id); handleViewChange('user-detail');}} auditLogs={auditLogs || []} records={billing || []} />}
                {currentView === 'smart-quote' && <SmartQuotingAssistant machines={machines || []} />}
                {currentView === 'strategy-hub' && <LoanProjectHub />}
                {currentView === 'job-work' && <JobWorkHub jobWorks={jobWorks || []} orders={orders || []} onNavigateToOrder={handleNavigateToWorkOrder} onBack={() => handleViewChange('overview')} initialSelectedId={selectedJobWorkId} />}
                {['messages', 'messages-important', 'messages-archived'].includes(currentView) && <MessagingHub currentUser={currentUserData} users={usersData || []} initialFilter={currentView === 'messages' ? 'all' : currentView === 'messages-important' ? 'important' : 'archived'} />}
              </>
            )}
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}

export default function IndustrialERP() {
  return (
    <FirebaseClientProvider>
      <IndustrialERPInternal />
    </FirebaseClientProvider>
  );
}