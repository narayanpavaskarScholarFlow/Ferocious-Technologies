"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  User, 
  Shield, 
  Settings, 
  Users, 
  ShieldCheck, 
  LayoutGrid, 
  ShoppingCart, 
  Layers, 
  Boxes, 
  CreditCard, 
  ClipboardList, 
  LineChart, 
  Package, 
  Truck, 
  Calendar,
  Edit2,
  Edit3,
  Trash2,
  Unlock,
  UserCircle,
  BrainCircuit,
  Cpu,
  Zap,
  Factory,
  GraduationCap,
  Palette,
  Box,
  Settings2,
  TableProperties,
  Camera,
  Lock,
  Eye,
  EyeOff,
  Save,
  ChevronRight,
  Hash,
  Fingerprint,
  Mail,
  Phone,
  Receipt,
  Building2,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Search,
  Filter,
  X,
  Kanban,
  FileText,
  Target,
  PackageCheck,
  CalendarDays,
  Contact,
  Plus,
  History,
  TrendingUp,
  Activity,
  Bell,
  UserCheck,
  FileBarChart,
  FileCheck,
  ShieldAlert,
  ImageIcon,
  Upload,
  ChevronLeft,
  DollarSign,
  Sun,
  Moon,
  FileSignature,
  Wallet,
  PieChart,
  AlignLeft,
  PlusCircle,
  Printer,
  MessageCircleMore,
  Star,
  Archive,
  MousePointer2,
  LayoutDashboard,
  Briefcase
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SystemUser, PermissionLevel, UISettings, ViewType, NumberSeries, BillingTemplate, AuditLog, DropdownOption, PrintLayout, ActionPermissions } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { cn, getFinancialYear, formatDocNumber } from '@/lib/utils';
import { UserManagement } from '@/modules/administration/user-management';
import placeholderImages from '@/app/lib/placeholder-images.json';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { DocumentTemplateManager } from '@/components/document-template-manager';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';

const IMAGE_SIZE_LIMIT = 200000;

const PERMISSION_ORDER: PermissionLevel[] = ['none', 'read', 'edit', 'full'];

function getEffectiveLevel(parent: PermissionLevel, child: PermissionLevel): PermissionLevel {
  const pIdx = PERMISSION_ORDER.indexOf(parent);
  const cIdx = PERMISSION_ORDER.indexOf(child);
  return PERMISSION_ORDER[Math.min(pIdx, cIdx)];
}

const ACCESS_NODES: { id: string; label: string; category: string; icon: any }[] = [
  // COMMAND CENTER
  { id: 'overview', label: 'Dashboard', category: 'COMMAND CENTER', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', category: 'COMMAND CENTER', icon: LineChart },
  { id: 'activity', label: 'Performance Hub', category: 'COMMAND CENTER', icon: Activity },
  { id: 'sqcdp', label: 'Quality Metrics', category: 'COMMAND CENTER', icon: Target },
  
  // FINANCIAL HUB
  { id: 'institutional-intelligence', label: 'Institutional Intelligence', category: 'FINANCIAL HUB', icon: Landmark },
  { id: 'operational-quick-links', label: 'Operational Quick Links', category: 'FINANCIAL HUB', icon: Zap },
  { id: 'customer-master', label: 'Customers', category: 'FINANCIAL HUB', icon: Building2 },
  { id: 'vendor-master', label: 'Vendors', category: 'FINANCIAL HUB', icon: Truck },
  { id: 'product-master', label: 'Products', category: 'FINANCIAL HUB', icon: Box },
  { id: 'payments', label: 'Payments', category: 'FINANCIAL HUB', icon: Landmark },

  // MESSAGING
  { id: 'messages', label: 'Inbox', category: 'MESSAGING', icon: MessageCircleMore },
  { id: 'messages-important', label: 'Important', category: 'MESSAGING', icon: Star },
  { id: 'messages-archived', label: 'Archived', category: 'MESSAGING', icon: Archive },

  // PRODUCTION HUB
  { id: 'orders', label: 'Work Orders', category: 'PRODUCTION HUB', icon: ShoppingCart },
  { id: 'operations', label: 'Work Order Planner', category: 'PRODUCTION HUB', icon: Layers },
  { id: 'production-planner', label: 'Production Planner', category: 'PRODUCTION HUB', icon: Factory },
  { id: 'gantt', label: 'Timeline', category: 'PRODUCTION HUB', icon: Calendar },
  { id: 'quality', label: 'Quality', category: 'PRODUCTION HUB', icon: ShieldCheck },
  { id: 'inventory', label: 'Inventory', category: 'PRODUCTION HUB', icon: Boxes },
  { id: 'work-log', label: 'Work Logs', category: 'PRODUCTION HUB', icon: ClipboardList },

  // RESOURCE HUB
  { id: 'machine-utilization', label: 'Assets', category: 'RESOURCE HUB', icon: Cpu },
  { id: 'my-portal', label: 'Self Service', category: 'RESOURCE HUB', icon: Contact },
  { id: 'hr', label: 'HR Admin', category: 'RESOURCE HUB', icon: Briefcase },

  // ADMINISTRATION
  { id: 'experience-studio', label: 'Experience Studio', category: 'ADMINISTRATION', icon: MousePointer2 },
  { id: 'users', label: 'User Ledger', category: 'ADMINISTRATION', icon: Users },
  { id: 'print-templates', label: 'Designer', category: 'ADMINISTRATION', icon: Printer },
  { id: 'settings', label: 'Configuration', category: 'ADMINISTRATION', icon: Settings },

  // STRATEGIC HUB
  { id: 'smart-quote', label: 'AI Quoting', category: 'STRATEGIC HUB', icon: BrainCircuit },
  { id: 'strategy-hub', label: 'Strategy Hub', category: 'STRATEGIC HUB', icon: Target },
];

const STAGE2_TABS: Record<string, { id: string; label: string }[]> = {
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

const ADVANCED_ACTIONS: { id: keyof ActionPermissions; label: string }[] = [
  { id: 'view', label: 'VIEW' },
  { id: 'create', label: 'CREATE' },
  { id: 'edit', label: 'EDIT' },
  { id: 'delete', label: 'DELETE' },
  { id: 'approve', label: 'APPROVE' },
  { id: 'print', label: 'PRINT' },
  { id: 'exportPdf', label: 'EXPORT PDF' },
  { id: 'assignTask', label: 'ASSIGN TASK' },
  { id: 'reassignTask', label: 'REASSIGN TASK' },
  { id: 'viewOwn', label: 'VIEW OWN RECORDS' },
  { id: 'viewDept', label: 'VIEW DEPARTMENT RECORDS' },
  { id: 'viewAll', label: 'VIEW ALL AUTHORIZED RECORDS' },
  { id: 'manageConfig', label: 'MANAGE CONFIGURATION' },
];

const PROTECTED_MODULES = [
  { id: 'mod-cc', name: 'Command Center', pages: ['Overview', 'Analytics', 'Activity', 'SQCDP'] },
  { id: 'mod-fh', name: 'Financial Hub', pages: ['Institutional Intelligence', 'Quick Links', 'Customer Master', 'Vendor Master', 'Product Master', 'Payments'] },
  { id: 'mod-qw', name: 'Quotation Workspace', pages: ['Quotation Registry', 'Quotation Editor', 'Revision Matrix'] },
  { id: 'mod-ph', name: 'Production Hub', pages: ['Work Orders', 'Operations Planner', 'Production Planner', 'Visual Timeline'] },
  { id: 'mod-qh', name: 'Quality Hub', pages: ['Inspection Pipeline', 'Compliance Review', 'Manual Protocol Entry'] },
  { id: 'mod-rh', name: 'Resource Hub', pages: ['Asset Management', 'Self Service Portal', 'HR Admin'] },
  { id: 'mod-msg', name: 'Messaging Hub', pages: ['Channels', 'Private Protocols', 'Archive'] },
  { id: 'mod-adm', name: 'Administration', pages: ['Experience Studio', 'User Ledger', 'Print Designer', 'Configuration'] },
];

const MACHINE_ACCESS_LIST = ["VMC", "CNC Turning", "Surface Grinding", "VMM"];

const DEPARTMENTS = [
  "Admin", "Marketing", "R&D", "Design", "Engineering", "Tool Room", "Quality", "Production", "Accounts"
];

const DOCUMENT_NUMBERING_TYPES = [
  { id: 'quotation', label: 'Quotation', prefix: 'QT' },
  { id: 'invoice', label: 'Sales Invoice', prefix: 'INV' },
  { id: 'proforma', label: 'Proforma Invoice', prefix: 'PFI' },
  { id: 'delivery_challan', label: 'Delivery Challan', prefix: 'DC' },
  { id: 'purchase_order', label: 'Purchase Order', prefix: 'PO' },
  { id: 'sale_order', label: 'Sales Order', prefix: 'SO' },
  { id: 'order', label: 'Work Order', prefix: 'WO' },
  { id: 'purchase_invoice', label: 'Purchase Invoice', prefix: 'PI' },
  { id: 'credit_note', label: 'Credit Note', prefix: 'CN' },
  { id: 'debit_note', label: 'Debit Note', prefix: 'DN' },
  { id: 'grn', label: 'Goods Receipt', prefix: 'GRN' },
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

const DEFAULT_ACTION_PERMISSIONS: ActionPermissions = {
  view: false, create: false, edit: false, delete: false, approve: false, print: false, exportPdf: false,
  assignTask: false, reassignTask: false, viewOwn: false, viewDept: false, viewAll: false, manageConfig: false
};

interface ProfileSettingsProps {
  currentUser: string | null;
  users: SystemUser[];
  onSaveUser: (user: SystemUser) => void;
  onDeleteUser: (userId: string) => void;
  uiSettings: UISettings;
  onUpdateUISettings: (settings: UISettings) => void;
  currentUserData: SystemUser | null;
  onNavigateToDetail?: (userId: string) => void;
  title?: string;
  auditLogs?: AuditLog[];
}

export function ProfileSettings({ 
  currentUser,
  users,
  onSaveUser,
  onDeleteUser,
  uiSettings,
  onUpdateUISettings,
  currentUserData,
  onNavigateToDetail,
  title = 'Control Center',
  auditLogs
}: ProfileSettingsProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);

  const [localUI, setLocalUI] = useState<UISettings>(uiSettings);
  const [selectedMatrixUserId, setSelectedMatrixUserId] = useState<string | null>(null);
  const [selectedMatrixModuleId, setSelectedMatrixModuleId] = useState<string | null>(null);
  const [matrixPermissions, setMatrixPermissions] = useState<Record<string, PermissionLevel>>({});
  const [matrixActionPermissions, setMatrixActionPermissions] = useState<Record<string, ActionPermissions>>({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<BillingTemplate>>({ name: '', content: '', type: 'note' });
  
  const [isSeriesDialogOpen, setIsSeriesDialogOpen] = useState(false);
  const [editingSeriesType, setEditingSeriesType] = useState<string | null>(null);
  const [seriesForm, setSeriesForm] = useState<NumberSeries>(DEFAULT_NUMBER_SERIES);

  const [isDropdownDialogOpen, setIsDropdownDialogOpen] = useState(false);
  const [dropdownForm, setDropdownForm] = useState<Partial<DropdownOption>>({ module: 'Production', field: 'operation_type', status: 'Active', displayOrder: 0 });

  const templatesQuery = useMemoFirebase(() => collection(db, 'billing_templates'), [db]);
  const { data: allTemplates } = useCollection<BillingTemplate>(templatesQuery);

  const dropdownsQuery = useMemoFirebase(() => collection(db, 'dropdown_options'), [db]);
  const { data: allDropdowns } = useCollection<DropdownOption>(dropdownsQuery);

  const isMasterAdmin = currentUser?.toLowerCase() === 'master admin';
  const masterAdminRecord = useMemo(() => users.find(u => u.role === 'Master Admin' || u.name?.toLowerCase() === 'master admin' || u.username === 'admin'), [users]);
  
  const currentFY = useMemo(() => getFinancialYear(), []);

  const [personalInfo, setPersonalInfo] = useState({
    firstName: currentUserData?.firstName || '',
    lastName: currentUserData?.lastName || '',
    email: currentUserData?.email || '',
    phone: currentUserData?.phone || '',
    password: currentUserData?.password || '',
    image: currentUserData?.image || '',
    dept: currentUserData?.dept || 'Admin',
    machineAccess: currentUserData?.machineAccess || [],
    approvalLimit: currentUserData?.approvalLimit || 0
  });

  useEffect(() => {
    if (currentUserData) {
      setPersonalInfo({
        firstName: currentUserData.firstName || '',
        lastName: currentUserData.lastName || '',
        email: currentUserData.email || '',
        phone: currentUserData.phone || '',
        password: currentUserData.password || '',
        image: currentUserData.image || '',
        dept: currentUserData.dept || 'Admin',
        machineAccess: currentUserData.machineAccess || [],
        approvalLimit: currentUserData.approvalLimit || 0
      });
    }
  }, [currentUserData]);

  useEffect(() => {
    setLocalUI(uiSettings);
  }, [uiSettings]);

  useEffect(() => {
    if (selectedMatrixUserId) {
      const user = users.find(u => u.id === selectedMatrixUserId);
      if (user) {
        setMatrixPermissions(user.permissions || {});
        setMatrixActionPermissions(user.actionPermissions || {});
      }
    }
  }, [selectedMatrixUserId, users]);

  const validateEmail = (email: string) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleUpdatePersonal = () => {
    if (personalInfo.email && !validateEmail(personalInfo.email)) {
      toast({ variant: "destructive", title: "Protocol Refused", description: "Malformed Email Identity detected." });
      return;
    }

    let updated: Partial<SystemUser>;
    
    if (isMasterAdmin) {
      const existingAdmin = masterAdminRecord || currentUserData;
      updated = {
        ...existingAdmin,
        ...personalInfo,
        id: 'admin-master-node',
        username: existingAdmin?.username || 'admin',
        name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim() || existingAdmin?.name || 'Master Admin',
        role: 'Master Admin',
        status: 'active',
        uiSettings: { ...localUI }
      };
      onUpdateUISettings(localUI);
    } else if (currentUserData) {
      updated = {
        ...currentUserData,
        ...personalInfo,
        name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim() || currentUserData.name
      };
    } else {
      return;
    }

    onSaveUser(updated as SystemUser);
    toast({ title: "SAVE DATA", description: "Identity profile and institutional configuration committed." });
  };

  const updateLocalUIField = (key: keyof UISettings, value: any) => {
    setLocalUI(prev => ({ ...prev, [key]: value }));
  };

  const handleCommitUISettings = () => {
    onUpdateUISettings(localUI);
    let targetAdmin = masterAdminRecord || users.find(u => u.name?.toLowerCase() === 'master admin') || currentUserData;
    if (targetAdmin) {
      onSaveUser({ ...targetAdmin, uiSettings: { ...localUI } });
      toast({ title: "Branding Matrix Synchronized" });
    }
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => setPersonalInfo(prev => ({ ...prev, image: reader.result as string }));
      reader.readAsDataURL(file);
    } else if (file) {
      toast({ variant: "destructive", title: "Matrix Overflow", description: "Photo size exceeds 200KB threshold." });
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => updateLocalUIField('brandLogo', reader.result as string);
      reader.readAsDataURL(file);
    } else if (file) {
      toast({ variant: "destructive", title: "Matrix Overflow", description: "Logo size exceeds 200KB threshold." });
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => updateLocalUIField('signatorySignature', reader.result as string);
      reader.readAsDataURL(file);
    } else if (file) {
      toast({ variant: "destructive", title: "Matrix Overflow", description: "Signature size exceeds 200KB threshold." });
    }
  };

  const handleSeriesEditOpen = (docType: string, basePrefix: string) => {
    const seriesKey = `${docType}_${currentFY}`;
    const existing = localUI.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: basePrefix };
    setSeriesForm(existing);
    setEditingSeriesType(docType);
    setIsSeriesDialogOpen(true);
  };

  const handleSaveSeries = () => {
    if (!editingSeriesType) return;
    const seriesKey = `${editingSeriesType}_${currentFY}`;
    const updatedSeries = { ...localUI.numberSeries, [seriesKey]: seriesForm };
    updateLocalUIField('numberSeries', updatedSeries);
    setIsSeriesDialogOpen(false);
    toast({ title: "Sequence Matrix Updated" });
  };

  const handleMatrixPermissionUpdate = (nodeId: string, level: PermissionLevel) => {
    setMatrixPermissions(prev => ({ ...prev, [nodeId]: level }));
  };

  const handleActionPermissionUpdate = (nodeId: string, actionId: keyof ActionPermissions, value: boolean) => {
    setMatrixActionPermissions(prev => {
      const current = prev[nodeId] || { ...DEFAULT_ACTION_PERMISSIONS };
      return { ...prev, [nodeId]: { ...current, [actionId]: value } };
    });
  };

  const handleSaveMatrix = () => {
    if (!selectedMatrixUserId) return;
    const user = users.find(u => u.id === selectedMatrixUserId);
    if (!user) return;
    onSaveUser({ ...user, permissions: matrixPermissions, actionPermissions: matrixActionPermissions });
    toast({ title: "Access Matrix Synchronized" });
    setIsConfirmOpen(false);
  };

  const handleOpenTemplate = (type: 'note' | 'terms', template?: BillingTemplate) => {
    if (template) setTemplateForm(template);
    else setTemplateForm({ id: `TMP-${Date.now()}`, name: '', content: '', type });
    setIsTemplateDialogOpen(true);
  };

  const handleSaveTemplate = () => {
    if (!templateForm.name || !templateForm.content) return;
    setDocumentNonBlocking(doc(db, 'billing_templates', templateForm.id!), templateForm, { merge: true });
    setIsTemplateDialogOpen(false);
    toast({ title: "Template Saved" });
  };

  const handleDeleteTemplate = (id: string) => {
    deleteDocumentNonBlocking(doc(db, 'billing_templates', id));
    toast({ title: "Template Purged", variant: "destructive" });
  };

  const handleOpenDropdown = (option?: DropdownOption) => {
    if (option) setDropdownForm(option);
    else setDropdownForm({ id: `OPT-${Date.now()}`, module: 'Production', field: 'operation_type', status: 'Active', displayOrder: 0, label: '', value: '' });
    setIsDropdownDialogOpen(true);
  };

  const handleSaveDropdown = () => {
    if (!dropdownForm.label || !dropdownForm.value) return;
    const isDuplicate = allDropdowns?.some(opt => 
      opt.id !== dropdownForm.id && 
      opt.module === dropdownForm.module && 
      opt.field === dropdownForm.field && 
      opt.status === 'Active' &&
      (opt.label.toLowerCase() === dropdownForm.label?.toLowerCase() || opt.value === dropdownForm.value)
    );
    if (isDuplicate) {
      toast({ variant: "destructive", title: "Protocol Refused", description: "An active option already exists." });
      return;
    }
    setDocumentNonBlocking(doc(db, 'dropdown_options', dropdownForm.id!), dropdownForm, { merge: true });
    setIsDropdownDialogOpen(false);
    toast({ title: "Dropdown Matrix Updated" });
  };

  const handleSaveLayout = (layout: PrintLayout) => {
    const list = localUI.allLayouts || [];
    const exists = list.find(l => l.id === layout.id);
    let updated;
    if (exists) updated = list.map(l => l.id === layout.id ? layout : l);
    else updated = [...list, layout];
    updateLocalUIField('allLayouts', updated);
  };

  const handlePublishLayout = (layout: PrintLayout) => {
    const list = (localUI.allLayouts || []).map(l => {
      if (l.documentType === layout.documentType) return { ...l, isPublished: l.id === layout.id };
      return l;
    });
    const publishedMap = { ...(localUI.publishedLayouts || {}), [layout.documentType]: { ...layout, isPublished: true, isDraft: false } };
    updateLocalUIField('allLayouts', list);
    updateLocalUIField('publishedLayouts', publishedMap);
    const masterAdmin = masterAdminRecord || users.find(u => u.name?.toLowerCase() === 'master admin');
    if (masterAdmin) onSaveUser({ ...masterAdmin, uiSettings: { ...localUI, allLayouts: list, publishedLayouts: publishedMap } });
  };

  const handleDeleteLayout = (id: string) => {
    const list = (localUI.allLayouts || []).filter(l => l.id !== id);
    updateLocalUIField('allLayouts', list);
  };

  const handleToggleMachineLocal = (machine: string) => {
    const current = personalInfo.machineAccess || [];
    const updated = current.includes(machine) ? current.filter(m => m !== machine) : [...current, machine];
    setPersonalInfo(prev => ({ ...prev, machineAccess: updated }));
  };

  const matrixCategories = Array.from(new Set(ACCESS_NODES.map(n => n.category)));

  return (
    <div className="space-y-8 animate-in fade-in duration-1000">
      <header className="px-2 flex justify-between items-center">
        <div>
          <div className="flex items-center gap-3 text-primary font-bold text-[9px] uppercase tracking-[0.3em]">
            <Settings className="h-3.5 w-3.5" /> System Configuration
          </div>
          <h2 className="text-3xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight mt-1">{title}</h2>
        </div>
        <div className="flex gap-4 items-center bg-slate-100 dark:bg-card p-1.5 rounded-2xl border dark:border-border">
          <button onClick={() => updateLocalUIField('theme', 'light')} className={cn("h-10 px-6 rounded-xl font-bold uppercase text-[9px] tracking-widest flex items-center gap-2 transition-all", localUI.theme === 'light' ? "bg-white text-primary shadow-md" : "text-slate-400")}><Sun className="h-3.5 w-3.5" /> LIGHT MODE</button>
          <button onClick={() => updateLocalUIField('theme', 'dark')} className={cn("h-10 px-6 rounded-xl font-bold uppercase text-[9px] tracking-widest flex items-center gap-2 transition-all", localUI.theme === 'dark' ? "bg-primary text-card shadow-md" : "text-slate-400")}><Moon className="h-3.5 w-3.5" /> DARK MODE</button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-slate-100 p-1.5 rounded-full mb-10 h-14 inline-flex border border-slate-200 shadow-sm gap-2">
          <TabsTrigger value="profile" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">MY IDENTITY</TabsTrigger>
          {isMasterAdmin && (
            <>
              <TabsTrigger value="governance" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-red-600 data-[state=active]:text-white shadow-sm transition-all">GOVERNANCE</TabsTrigger>
              <TabsTrigger value="users" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">IDENTITY LEDGER</TabsTrigger>
              <TabsTrigger value="access-matrix" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">ACCESS MATRIX</TabsTrigger>
              <TabsTrigger value="numbering" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">SEQUENCE MATRIX</TabsTrigger>
              <TabsTrigger value="dropdowns" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">DROPDOWN MASTER</TabsTrigger>
              <TabsTrigger value="designer" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">PRINT DESIGNER</TabsTrigger>
              <TabsTrigger value="templates" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">TEMPLATES</TabsTrigger>
              <TabsTrigger value="audit" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">AUDIT TRAIL</TabsTrigger>
              <TabsTrigger value="ui" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">BRANDING</TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="profile" className="m-0 max-w-5xl">
          <Card className="p-10 border-slate-200 dark:border-border bg-white dark:bg-card shadow-2xl rounded-[2.5rem] relative overflow-hidden">
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px' }} />
            <div className="relative z-10 space-y-12">
               <div className="flex items-center gap-6">
                 <div className="relative group">
                   <div className="h-24 w-24 rounded-3xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center border-4 border-white dark:border-border shadow-lg overflow-hidden transition-all group-hover:opacity-80">
                     {personalInfo.image ? <img src={personalInfo.image} alt="" className="h-full w-full object-cover" /> : <User className="h-10 w-10 text-slate-300" />}
                   </div>
                   <input type="file" id="profile-upload" className="hidden" accept="image/*" onChange={handleProfileImageUpload} />
                   <label htmlFor="profile-upload" className="absolute -bottom-2 -right-2 h-8 w-8 bg-[#001F3D] dark:bg-primary text-white dark:text-card rounded-xl shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform z-20 border-2 border-white dark:border-border">
                      <Camera className="h-4 w-4" />
                   </label>
                 </div>
                 <div>
                   <h3 className="text-2xl font-display font-bold text-[#001F3D] dark:text-white uppercase">{personalInfo.firstName ? `${personalInfo.firstName} ${personalInfo.lastName}` : 'Master Admin'}</h3>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{currentUserData?.role || 'Master Admin'} • {personalInfo.dept} • ID: {currentUserData?.id || 'admin-master-node'}</p>
                 </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">First Name</Label><Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.firstName} onChange={(e)=>setPersonalInfo({...personalInfo, firstName: e.target.value})} /></div>
                  <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Last Name</Label><Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.lastName} onChange={(e)=>setPersonalInfo({...personalInfo, lastName: e.target.value})} /></div>
                  <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Email Identity</Label><Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.email} onChange={(e)=>setPersonalInfo({...personalInfo, email: e.target.value})} /></div>
                  <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Department</Label><Select value={personalInfo.dept} onValueChange={(val)=>setPersonalInfo({...personalInfo, dept: val})}><SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase"><SelectValue /></SelectTrigger><SelectContent className="rounded-xl">{DEPARTMENTS.map(d => <SelectItem key={d} value={d} className="text-[10px] font-bold uppercase">{d}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Security Key</Label><div className="relative"><Input type={showPassword ? "text" : "password"} className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl pr-12 font-bold" value={personalInfo.password} onChange={(e)=>setPersonalInfo({...personalInfo, password: e.target.value})} /><button onClick={()=>setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>
                  <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Approval Limit (₹)</Label><div className="relative"><Input type="number" className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl pl-10 font-bold" value={personalInfo.approvalLimit} onChange={(e)=>setPersonalInfo({...personalInfo, approvalLimit: Number(e.target.value)})} /><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /></div></div>
               </div>
               <Button className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black dark:hover:bg-primary/90 text-white dark:text-card px-10 rounded-xl font-bold uppercase text-[10px] tracking-[0.2em] shadow-xl flex gap-3" onClick={handleUpdatePersonal}><Save className="h-4 w-4" /> SAVE DATA</Button>
            </div>
          </Card>
          <Card className="p-8 border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem] space-y-6 mt-8">
             <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><Cpu className="h-4 w-4 text-primary" /><h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">Asset Access Matrix</h4></div>
             <div className="space-y-4 pt-2">{MACHINE_ACCESS_LIST.map(machine => (<div key={machine} className="flex items-center space-x-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-border transition-all hover:bg-white dark:hover:bg-slate-800"><Checkbox id={`profile-machine-${machine}`} checked={personalInfo.machineAccess?.includes(machine)} onCheckedChange={() => handleToggleMachineLocal(machine)} /><Label htmlFor={`profile-machine-${machine}`} className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 cursor-pointer">{machine}</Label></div>))}</div>
          </Card>
        </TabsContent>

        {isMasterAdmin && (
          <>
            <TabsContent value="governance" className="m-0 space-y-8 animate-in slide-in-from-top-4">
              <Card className="p-8 bg-red-600 text-white border-none shadow-2xl rounded-[2.5rem] relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '30px 30px' }} />
                <div className="relative z-10 flex items-center gap-6">
                   <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-md border border-white/30"><ShieldAlert className="h-10 w-10 text-white" /></div>
                   <div>
                      <h3 className="text-3xl font-display font-black uppercase tracking-tight">Development Protection Hub</h3>
                      <p className="text-[11px] font-bold uppercase text-white/60 tracking-[0.2em] mt-1">Master Admin Control Gateway</p>
                   </div>
                </div>
                <div className="relative z-10 flex flex-col items-end">
                   <span className="text-[10px] font-black uppercase tracking-[0.4em] mb-1">Global Status</span>
                   <Badge className="bg-white text-red-600 border-none px-6 py-2 rounded-full font-black text-xs">LOCKED_BY_DEFAULT</Badge>
                </div>
              </Card>
              <Card className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-[2rem]">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow><TableHead className="px-10 py-6 text-[10px] font-black uppercase">Functional Module</TableHead><TableHead className="text-[10px] font-black uppercase text-center">Development Lock</TableHead><TableHead className="text-[10px] font-black uppercase">Authorized Admin</TableHead><TableHead className="text-[10px] font-black uppercase">Change Protocol</TableHead><TableHead className="text-right px-10"></TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {PROTECTED_MODULES.map(mod => (
                      <TableRow key={mod.id} className="h-24 border-b border-slate-50 hover:bg-slate-50 transition-colors">
                        <TableCell className="px-10"><div className="flex flex-col"><span className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{mod.name}</span><span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mt-1">{mod.pages.join(' • ')}</span></div></TableCell>
                        <TableCell className="text-center"><Badge className="bg-red-50 text-red-600 border-red-100 rounded-none px-4 h-7 text-[9px] font-black uppercase tracking-widest">LOCKED</Badge></TableCell>
                        <TableCell><div className="flex items-center gap-3"><div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] font-black">MA</div><span className="text-[10px] font-bold uppercase text-slate-500">Master Admin</span></div></TableCell>
                        <TableCell><span className="text-[10px] font-medium text-slate-400 italic">"No unauthorized mutations allowed."</span></TableCell>
                        <TableCell className="text-right px-10"><Button variant="ghost" size="icon" className="text-primary font-black uppercase text-[9px] gap-2">Authorize Change <ChevronRight className="h-3 w-3" /></Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="users" className="m-0"><UserManagement users={users} onSaveUser={onSaveUser} onDeleteUser={onDeleteUser} onNavigateToDetail={onNavigateToDetail!} /></TabsContent>
            
            <TabsContent value="access-matrix" className="m-0 space-y-10">
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-6">
                 <div className="flex items-center gap-4"><div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg"><ShieldCheck className="h-6 w-6" /></div><div><h3 className="text-xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight">Access Matrix Hub</h3><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Select identity to govern operational nodes.</p></div></div>
                 <div className="flex items-center gap-4 w-full md:w-auto">
                    <Select value={selectedMatrixUserId || ''} onValueChange={setSelectedMatrixUserId}>
                       <SelectTrigger className="w-full md:w-64 h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-inner"><SelectValue placeholder="Identify Personnel..." /></SelectTrigger>
                       <SelectContent className="rounded-xl border-slate-100 dark:border-border shadow-2xl">
                          {users.map(u => (<SelectItem key={u.id} value={u.id} className="text-[10px] font-bold uppercase py-2">{u.name} ({u.role})</SelectItem>))}
                       </SelectContent>
                    </Select>
                    {selectedMatrixUserId && (<Button className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-8 font-bold uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={() => setIsConfirmOpen(true)}><Save className="h-4 w-4" /> COMMIT ACCESS</Button>)}
                 </div>
              </Card>
              
              {selectedMatrixUserId ? (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <Tabs defaultValue="stage1" className="w-full">
                    <TabsList className="bg-slate-100 p-1.5 rounded-full mb-8 h-12 inline-flex border border-slate-200">
                       <TabsTrigger value="stage1" className="rounded-full px-8 h-9 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white">STAGE 1: MAIN MODULE ACCESS</TabsTrigger>
                       <TabsTrigger value="stage2" className="rounded-full px-8 h-9 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white">STAGE 2: INTERNAL TAB ACCESS</TabsTrigger>
                    </TabsList>

                    <TabsContent value="stage1" className="m-0 space-y-10">
                      {matrixCategories.map((cat) => (
                        <Card key={cat} className="overflow-hidden border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem]">
                          <div className="bg-slate-50/50 dark:bg-slate-900/10 p-6 border-b border-slate-100 dark:border-border flex items-center justify-between">
                            <h3 className="text-[11px] font-bold text-[#001F3D] dark:text-white uppercase tracking-[0.2em]">{cat}</h3>
                            <Badge variant="outline" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-border text-slate-400 text-[8px] font-bold px-3 uppercase tracking-tighter">GATED_NODES</Badge>
                          </div>
                          <Table>
                            <TableHeader>
                              <TableRow className="hover:bg-transparent bg-white">
                                <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-5 px-10">Functional Node</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">None</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Read-Only</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Standard Access</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Full Control</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {ACCESS_NODES.filter(n => n.category === cat).map((node) => (
                                <TableRow key={node.id} className="hover:bg-slate-50/30 h-20 border-b border-slate-50 transition-colors">
                                  <TableCell className="px-10">
                                    <div className="flex items-center gap-4">
                                      <div className="p-2 bg-slate-50 rounded-lg text-slate-400"><node.icon className="h-4 w-4" /></div>
                                      <span className="text-[12px] font-bold text-slate-700 uppercase tracking-tight">{node.label}</span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <div className="flex justify-center">
                                      <RadioGroup value={matrixPermissions[node.id] || 'none'} onValueChange={(val) => handleMatrixPermissionUpdate(node.id, val as any)}>
                                        <RadioGroupItem value="none" className="h-5 w-5 border-slate-200 text-slate-400" />
                                      </RadioGroup>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <div className="flex justify-center">
                                      <RadioGroup value={matrixPermissions[node.id] || 'none'} onValueChange={(val) => handleMatrixPermissionUpdate(node.id, val as any)}>
                                        <RadioGroupItem value="read" className="h-5 w-5 border-slate-200 text-blue-500" />
                                      </RadioGroup>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <div className="flex justify-center">
                                      <RadioGroup value={matrixPermissions[node.id] || 'none'} onValueChange={(val) => handleMatrixPermissionUpdate(node.id, val as any)}>
                                        <RadioGroupItem value="edit" className="h-5 w-5 border-slate-200 text-primary" />
                                      </RadioGroup>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <div className="flex justify-center">
                                      <RadioGroup value={matrixPermissions[node.id] || 'none'} onValueChange={(val) => handleMatrixPermissionUpdate(node.id, val as any)}>
                                        <RadioGroupItem value="full" className="h-5 w-5 border-slate-200 text-emerald-500" />
                                      </RadioGroup>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </Card>
                      ))}
                    </TabsContent>

                    <TabsContent value="stage2" className="m-0 space-y-10">
                      <Card className="p-8 bg-slate-50 dark:bg-slate-900 border-none rounded-[2rem] flex items-center gap-6">
                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Select Main Module</Label>
                        <Select value={selectedMatrixModuleId || ''} onValueChange={setSelectedMatrixModuleId}>
                          <SelectTrigger className="w-64 h-11 bg-white dark:bg-card border-slate-200 rounded-xl font-bold uppercase text-[10px]">
                            <SelectValue placeholder="Identify Module..." />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {ACCESS_NODES.map(n => <SelectItem key={n.id} value={n.id} className="text-[10px] font-bold uppercase">{n.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Card>

                      {selectedMatrixModuleId ? (
                        <Card className="overflow-hidden border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem]">
                          <div className="bg-slate-50/50 p-6 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-[11px] font-bold text-[#001F3D] uppercase tracking-[0.2em]">Internal Tabs: {ACCESS_NODES.find(n => n.id === selectedMatrixModuleId)?.label}</h3>
                          </div>
                          <Table>
                            <TableHeader>
                              <TableRow className="hover:bg-transparent bg-white">
                                <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-5 px-10">Internal Tab / Page</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">None</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Read-Only</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Standard Access</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Full Control</TableHead>
                                <TableHead className="text-right px-10">Effective</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {STAGE2_TABS[selectedMatrixModuleId] ? STAGE2_TABS[selectedMatrixModuleId].map((tab) => {
                                const parentLevel = matrixPermissions[selectedMatrixModuleId!] || 'none';
                                const childLevel = matrixPermissions[tab.id] || 'none';
                                const effectiveLevel = getEffectiveLevel(parentLevel, childLevel);
                                const isCapped = childLevel !== 'none' && PERMISSION_ORDER.indexOf(childLevel) > PERMISSION_ORDER.indexOf(parentLevel);

                                return (
                                  <TableRow key={tab.id} className="h-20 border-b border-slate-50 transition-colors">
                                    <TableCell className="px-10">
                                      <span className="text-[12px] font-bold text-slate-700 uppercase">{tab.label}</span>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <div className="flex justify-center">
                                        <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                          <RadioGroupItem value="none" className="h-5 w-5 border-slate-200 text-slate-400" />
                                        </RadioGroup>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <div className="flex justify-center">
                                        <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                          <RadioGroupItem value="read" className="h-5 w-5 border-slate-200 text-blue-500" />
                                        </RadioGroup>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <div className="flex justify-center">
                                        <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                          <RadioGroupItem value="edit" className="h-5 w-5 border-slate-200 text-primary" />
                                        </RadioGroup>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <div className="flex justify-center">
                                        <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                          <RadioGroupItem value="full" className="h-5 w-5 border-slate-200 text-emerald-500" />
                                        </RadioGroup>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right px-10">
                                      <div className="flex flex-col items-end gap-1">
                                        <Badge className={cn("text-[8px] uppercase font-black", 
                                          effectiveLevel === 'none' ? "bg-slate-100 text-slate-400" :
                                          effectiveLevel === 'read' ? "bg-blue-50 text-blue-700" :
                                          effectiveLevel === 'edit' ? "bg-primary/10 text-primary" : "bg-emerald-50 text-emerald-700"
                                        )}>
                                          {effectiveLevel}
                                        </Badge>
                                        {isCapped && <span className="text-[7px] text-red-500 font-black uppercase tracking-tighter">Capped by parent</span>}
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              }) : (
                                <TableRow>
                                  <TableCell colSpan={6} className="h-40 text-center text-[10px] font-bold uppercase text-slate-300">No additional internal tabs available.</TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </Card>
                      ) : (
                        <div className="py-32 text-center opacity-30 uppercase font-black text-xs tracking-[0.4em] border-2 border-dashed rounded-[3rem]">Identify a parent node to configure internal tabs</div>
                      )}
                    </TabsContent>
                  </Tabs>

                  <Collapsible className="space-y-4">
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full h-14 rounded-3xl border-slate-200 text-slate-500 font-black uppercase text-[10px] tracking-widest flex justify-between px-10 group">
                        <span>Execute Advanced Action Protocols</span>
                        <ChevronRight className="h-5 w-5 transition-transform group-data-[state=open]:rotate-90" />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-8 animate-in slide-in-from-top-4 duration-500">
                      {ACCESS_NODES.map(node => (
                        <Card key={node.id} className="p-8 border-slate-100 shadow-sm rounded-3xl space-y-8 bg-white">
                          <div className="flex items-center gap-4 border-l-4 border-[#001F3D] pl-4">
                            <node.icon className="h-5 w-5 text-[#001F3D]" />
                            <h4 className="text-xs font-black uppercase text-slate-700">{node.label} Actions</h4>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                             {ADVANCED_ACTIONS.map(action => (
                               <div key={action.id} className="flex items-center space-x-3 p-3 bg-slate-50 rounded-xl border border-slate-100 hover:bg-white transition-all">
                                  <Checkbox 
                                    id={`action-${node.id}-${action.id}`}
                                    checked={matrixActionPermissions[node.id]?.[action.id] || false}
                                    onCheckedChange={(checked) => handleActionPermissionUpdate(node.id, action.id, !!checked)}
                                  />
                                  <Label htmlFor={`action-${node.id}-${action.id}`} className="text-[9px] font-black uppercase text-slate-500 cursor-pointer">{action.label}</Label>
                               </div>
                             ))}
                          </div>
                        </Card>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              ) : (
                <div className="h-[400px] flex flex-col items-center justify-center opacity-30 text-center border-4 border-dashed border-slate-200 dark:border-border rounded-[3rem]">
                   <ShieldAlert className="h-16 w-16 mb-6 text-slate-300" />
                   <h4 className="text-xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight">Identity Required</h4>
                   <p className="text-xs text-slate-400 mt-2 max-w-xs mx-auto">Select a personnel identity from the ledger above to initialize the access matrix protocol.</p>
                </div>
              )}

              <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <DialogContent className="max-w-3xl bg-white border-none shadow-2xl rounded-[2.5rem] p-0 overflow-hidden">
                  <DialogHeader className="p-8 bg-[#001F3D] text-white flex flex-row items-center gap-6">
                    <ShieldCheck className="h-12 w-12 text-primary" />
                    <div>
                      <DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">Institutional Authorization Summary</DialogTitle>
                      <DialogDescription className="text-white/40 font-bold uppercase text-[9px] tracking-widest mt-1">Protocol verification required for identity commit.</DialogDescription>
                    </div>
                  </DialogHeader>
                  <ScrollArea className="max-h-[500px]">
                    <div className="p-10 space-y-10">
                      <div className="flex items-center gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <User className="h-10 w-10 text-slate-400" />
                        <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Target Identity</p>
                          <h4 className="text-xl font-display font-black text-[#001F3D] uppercase">{users.find(u => u.id === selectedMatrixUserId)?.name}</h4>
                        </div>
                      </div>
                      <div className="space-y-6">
                         <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b pb-2">Active Delta Summary</h4>
                         {(() => {
                           const user = users.find(u => u.id === selectedMatrixUserId);
                           const nodesToReview = [...ACCESS_NODES, ...Object.values(STAGE2_TABS).flat()];
                           return nodesToReview.map(node => {
                             const prev = user?.permissions?.[node.id] || 'none';
                             const next = matrixPermissions[node.id] || 'none';
                             if (prev === next) return null;
                             return (
                               <div key={node.id} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-xl">
                                  <div className="flex flex-col">
                                    <span className="text-11px font-black uppercase text-slate-700">{node.label}</span>
                                    {node.id.includes('-') && <span className="text-[7px] font-bold text-slate-400 uppercase">INTERNAL TAB</span>}
                                  </div>
                                  <div className="flex items-center gap-4">
                                     <Badge variant="outline" className="text-[8px] uppercase">{prev}</Badge>
                                     <ChevronRight className="h-3 w-3 text-slate-300" />
                                     <Badge className="bg-primary text-white border-none text-[8px] uppercase">{next}</Badge>
                                  </div>
                               </div>
                             );
                           });
                         })()}
                      </div>
                    </div>
                  </ScrollArea>
                  <DialogFooter className="p-8 bg-slate-50 border-t flex justify-end gap-4">
                    <Button variant="ghost" className="rounded-xl h-12 px-8 font-black uppercase text-[10px]" onClick={() => setIsConfirmOpen(false)}>Abort Protocol</Button>
                    <Button className="bg-[#001F3D] text-white rounded-xl h-12 px-12 font-black uppercase text-[10px] shadow-xl" onClick={handleSaveMatrix}>Authorize & Commit</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>

            <TabsContent value="numbering" className="m-0 space-y-8"><Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2.5rem]"><div className="p-8 border-b bg-slate-50/50 flex justify-between items-center"><div className="flex items-center gap-4"><div className="p-3 bg-primary rounded-xl text-white shadow-lg shadow-primary/20"><Hash className="h-6 w-6" /></div><div><h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Document Serial Management</h3><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Current Governance Period: {currentFY}</p></div></div></div><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-8 py-5 text-[9px] font-black uppercase text-slate-400">Document Type</TableHead><TableHead className="text-[9px] font-black uppercase text-slate-400">Prefix</TableHead><TableHead className="text-center text-[9px] font-black uppercase text-slate-400">Serial Range</TableHead><TableHead className="text-center text-[9px] font-black uppercase text-slate-400">Preview (Next)</TableHead><TableHead className="text-right px-8 w-24"></TableHead></TableRow></TableHeader><TableBody>{DOCUMENT_NUMBERING_TYPES.map(type => { const seriesKey = `${type.id}_${currentFY}`; const series = localUI.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: type.prefix }; return (<TableRow key={type.id} className="h-20 border-b border-slate-50 hover:bg-slate-50"><TableCell className="px-8 font-bold text-slate-700 uppercase">{type.label}</TableCell><TableCell><Badge variant="outline" className="font-code font-bold bg-slate-50 border-slate-100 text-primary">{series.prefix}</Badge></TableCell><TableCell className="text-center font-code text-xs font-bold text-slate-400">{series.startingNumber} &rarr; {(series.currentNumber + 1)}</TableCell><TableCell className="text-center"><Badge className="bg-[#001F3D] text-white border-none font-code font-bold uppercase px-3 py-1">{formatDocNumber(series.prefix, series.currentNumber + 1, series.length, currentFY)}</Badge></TableCell><TableCell className="text-right px-8"><button onClick={() => handleSeriesEditOpen(type.id, type.prefix)} className="h-9 w-9 text-slate-300 hover:text-primary transition-all flex items-center justify-center"><Edit3 className="h-4 w-4" /></button></TableCell></TableRow>); })}</TableBody></Table></Card></TabsContent>
            <TabsContent value="dropdowns" className="m-0 space-y-10"><Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2.5rem]"><div className="p-8 border-b bg-slate-50/50 flex justify-between items-center"><div className="flex items-center gap-4"><div className="p-3 bg-primary rounded-xl text-white shadow-lg shadow-primary/20"><AlignLeft className="h-6 w-6" /></div><div><h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Dropdown Master Registry</h3><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Centralized term governance node.</p></div></div><Button className="rounded-xl bg-[#001F3D] text-white h-11 px-8 font-bold uppercase text-[10px] shadow-xl flex gap-3" onClick={() => handleOpenDropdown()}><Plus className="h-4 w-4" /> Add Option Node</Button></div><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-8 py-5 text-[9px] font-black uppercase text-slate-400">Module / Field</TableHead><TableHead className="text-[9px] font-black uppercase text-slate-400">Option Label</TableHead><TableHead className="text-[9px] font-black uppercase text-slate-400">Stored Value</TableHead><TableHead className="text-center text-[9px] font-black uppercase text-slate-400">Order</TableHead><TableHead className="text-center text-[9px] font-black uppercase text-slate-400">State</TableHead><TableHead className="text-right px-8 w-24"></TableHead></TableRow></TableHeader><TableBody>{allDropdowns?.sort((a,b) => (a.module + a.field).localeCompare(b.module + b.field) || a.displayOrder - b.displayOrder).map(opt => (<TableRow key={opt.id} className="h-16 border-b border-slate-50 hover:bg-slate-50"><TableCell className="px-8"><div className="flex flex-col"><span className="text-[10px] font-bold text-slate-700 uppercase">{opt.module}</span><span className="text-[8px] font-black text-primary uppercase tracking-tighter">{opt.field}</span></div></TableCell><TableCell><span className="text-xs font-black text-[#001F3D] uppercase">{opt.label}</span></TableCell><TableCell><span className="text-[10px] font-code font-bold text-slate-500">{opt.value}</span></TableCell><TableCell className="text-center font-code text-xs font-bold text-slate-400">{opt.displayOrder}</TableCell><TableCell className="text-center"><Badge className={cn("text-[8px] font-black uppercase px-3 py-1 rounded-full", opt.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400')}>{opt.status}</Badge></TableCell><TableCell className="text-right px-10"><div className="flex justify-end gap-1"><button className="h-8 w-8 text-slate-300 hover:text-primary flex items-center justify-center" onClick={() => handleOpenDropdown(opt)}><Edit2 className="h-4 w-4" /></button><button className="h-8 w-8 text-slate-300 hover:text-red-500 flex items-center justify-center" onClick={() => deleteDocumentNonBlocking(doc(db, 'dropdown_options', opt.id))}><Trash2 className="h-4 w-4" /></button></div></TableCell></TableRow>))}</TableBody></Table></Card></TabsContent>
            <TabsContent value="designer" className="m-0 space-y-10"><DocumentTemplateManager uiSettings={localUI} onSaveLayout={handleSaveLayout} onDeleteLayout={handleDeleteLayout} onPublishLayout={handlePublishLayout} /></TabsContent>
            <TabsContent value="templates" className="m-0 space-y-10"><Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem] space-y-8"><div className="flex justify-between items-center"><div className="flex items-center gap-4"><div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg"><FileText className="h-6 w-6" /></div><h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Commercial Templates</h3></div><div className="flex gap-3"><Button variant="outline" className="rounded-none h-10 px-6 font-bold uppercase text-[9px]" onClick={() => handleOpenTemplate('note')}><Plus className="h-4 w-4 mr-2" /> NEW NOTE</Button><Button variant="outline" className="rounded-none h-10 px-6 font-bold uppercase text-[9px]" onClick={() => handleOpenTemplate('terms')}><Plus className="h-4 w-4 mr-2" /> NEW TERM</Button></div></div><Table><TableBody>{allTemplates?.map(template => (<TableRow key={template.id} className="h-16 border-b border-slate-50 group hover:bg-slate-50"><TableCell className="px-8"><span className="text-sm font-black uppercase text-[#001F3D]">{template.name}</span></TableCell><TableCell><Badge variant="outline" className="text-[8px] font-bold uppercase">{template.type}</Badge></TableCell><TableCell className="text-right px-8"><div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all"><button className="h-8 w-8 text-slate-300 hover:text-primary flex items-center justify-center" onClick={() => handleOpenTemplate(template.type as any, template)}><Edit2 className="h-4 w-4" /></button><button className="h-8 w-8 text-slate-300 hover:text-red-500 flex items-center justify-center" onClick={() => handleDeleteTemplate(template.id)}><Trash2 className="h-4 w-4" /></button></div></TableCell></TableRow>))}</TableBody></Table></Card></TabsContent>
            <TabsContent value="audit" className="m-0 space-y-10"><Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2rem]"><div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg"><History className="h-6 w-6" /></div><h3 className="text-xl font-display font-black text-[#001F3D] uppercase tracking-tight">Institutional Audit Ledger</h3></div></div><Table><TableBody>{auditLogs?.map(log => (<TableRow key={log.id} className="h-16 border-b border-slate-50 hover:bg-slate-50/30"><TableCell className="px-8 font-code text-[10px] font-bold text-slate-400">{new Date(log.timestamp).toLocaleString()}</TableCell><TableCell><span className="text-[11px] font-bold text-slate-700 uppercase">{log.user}</span></TableCell><TableCell><Badge variant="outline" className="text-[8px] font-black uppercase border-primary/20 text-primary bg-primary/5">{log.action}</Badge></TableCell><TableCell><span className="text-[11px] font-medium text-slate-500 italic">"{log.details}"</span></TableCell></TableRow>))}</TableBody></Table></Card></TabsContent>
            <TabsContent value="ui" className="m-0 space-y-10 pb-32"><div className="max-w-5xl space-y-10"><Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white"><div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 01: COMPANY IDENTITY</h3></div><div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start"><div className="md:col-span-4 space-y-4"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">INSTITUTIONAL LOGO</Label><div className="relative group w-48 h-48 bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">{localUI.brandLogo ? (<img src={localUI.brandLogo} className="max-h-full max-w-full object-contain p-2" alt="Logo" />) : (<ImageIcon className="h-10 w-10 text-slate-200" />)}<input type="file" id="logo-upload-branding" className="hidden" accept="image/*" onChange={handleLogoUpload} /><label htmlFor="logo-upload-branding" className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer"><Upload className="h-6 w-6 text-white mb-2" /><span className="text-[8px] font-black text-white uppercase">Replace Logo</span></label></div></div><div className="md:col-span-8 space-y-6"><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">COMPANY NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-black text-xs uppercase" value={localUI.erpCompanyName || ''} onChange={(e) => updateLocalUIField('erpCompanyName', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">COMPANY TAGLINE</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.erpTagline || ''} onChange={(e) => updateLocalUIField('erpTagline', e.target.value)} /></div></div></div></Card><Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white"><div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 02: REGISTERED COMPANY INFORMATION</h3></div><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><div className="md:col-span-2 space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">COMPANY ADDRESS</Label><Textarea className="bg-slate-50 border-none rounded-none text-xs font-medium" value={localUI.erpAddress || ''} onChange={(e) => updateLocalUIField('erpAddress', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">CITY</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpCity || ''} onChange={(e) => updateLocalUIField('erpCity', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">STATE</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpState || ''} onChange={(e) => updateLocalUIField('erpState', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">PIN CODE</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold font-code" value={localUI.erpPinCode || ''} onChange={(e) => updateLocalUIField('erpPinCode', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">COUNTRY</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpCountry || ''} onChange={(e) => updateLocalUIField('erpCountry', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">GSTIN</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-black font-code uppercase" value={localUI.erpGstNumber || ''} onChange={(e) => updateLocalUIField('erpGstNumber', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">PAN NUMBER</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-black font-code uppercase" value={localUI.erpPanNumber || ''} onChange={(e) => updateLocalUIField('erpPanNumber', e.target.value)} /></div></div></Card><Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white"><div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 03: AUTHORIZED SIGNATORY</h3></div><div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start"><div className="md:col-span-4 space-y-4"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">SIGNATURE IMAGE</Label><div className="relative group w-48 h-24 bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">{localUI.signatorySignature ? (<img src={localUI.signatorySignature} className="max-h-full max-w-full object-contain p-2" alt="Signature" />) : (<FileSignature className="h-8 w-8 text-slate-200" />)}<input type="file" id="sig-upload-branding" className="hidden" accept="image/*" onChange={handleSignatureUpload} /><label htmlFor="sig-upload-branding" className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer"><Upload className="h-5 w-5 text-white mb-1" /><span className="text-[7px] font-black text-white uppercase">Upload Signature</span></label></div></div><div className="md:col-span-8 space-y-6"><div className="grid grid-cols-2 gap-6"><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">SIGNATORY NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.signatoryName || ''} onChange={(e) => updateLocalUIField('signatoryName', e.target.value)} /></div><div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">DESIGNATION</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.signatoryDesignation || ''} onChange={(e) => updateLocalUIField('signatoryDesignation', e.target.value)} /></div></div></div></div></Card><div className="flex justify-end pt-10"><Button className="h-16 bg-emerald-600 hover:bg-emerald-700 text-white px-20 rounded-none font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl flex gap-4 transition-all" onClick={handleCommitUISettings}><Save className="h-5 w-5" /> COMMIT INSTITUTIONAL BRANDING</Button></div></div></TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}
