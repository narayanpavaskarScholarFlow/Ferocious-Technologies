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
  Edit3,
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
  Briefcase,
  Rocket,
  Globe,
  CircleDot,
  Image as LucideImage,
  Loader2,
  FileDown,
  ListFilter
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SystemUser, PermissionLevel, UISettings, ViewType, NumberSeries, BillingTemplate, ActionPermissions, ACCESS_NODES, BillingRecord, AuditLog, DropdownOption } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { UserManagement } from '@/modules/administration/user-management';
import placeholderImages from '@/app/lib/placeholder-images.json';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

const IMAGE_SIZE_LIMIT = 200000;
const MACHINE_ACCESS_LIST = ["VMC", "CNC Turning", "Surface Grinding", "VMM"];

const DEPARTMENTS = [
  "Admin", "Marketing", "R&D", "Design", "Engineering", "Tool Room", "Quality", "Production", "Accounts"
];

const PROTECTED_MODULES = [
  { id: 'mod-cc', name: 'Command Center', pages: ['Dashboard', 'Analytics', 'Performance Hub', 'Quality Metrics'] },
  { id: 'mod-fh', name: 'Financial Hub', pages: ['Intelligence', 'Customer Master', 'Vendor Master', 'Product Registry', 'Payments'] },
  { id: 'mod-ph', name: 'Production Hub', pages: ['Work Orders', 'Planner', 'Timeline', 'Quality', 'Inventory', 'Work Logs'] },
  { id: 'mod-rh', name: 'Resource Hub', pages: ['Asset Management', 'Employee Portal', 'HR Administration'] },
  { id: 'mod-sh', name: 'Strategic Hub', pages: ['AI Quoting', 'Strategy Matrix', 'Job Work Hub'] },
  { id: 'mod-admin', name: 'Administration', pages: ['User Ledger', 'Access Matrix', 'Branding Matrix', 'Sequence Master'] },
];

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

const DEFAULT_ACTION_PERMISSIONS: ActionPermissions = {
  view: false, create: false, edit: false, delete: false, approve: false, print: false, exportPdf: false,
  assignTask: false, reassignTask: false, viewOwn: false, viewDept: false, viewAll: false, manageConfig: false
};

const DOCUMENT_NUMBERING_TYPES = [
  { id: 'quotation', label: 'Quotation', prefix: 'QT' },
  { id: 'invoice', label: 'Sales Invoice', prefix: 'INV' },
  { id: 'proforma', label: 'Proforma Invoice', prefix: 'PFI' },
  { id: 'delivery_challan', label: 'Delivery Challan', prefix: 'DC' },
  { id: 'purchase_order', label: 'Purchase Order', prefix: 'PO' },
  { id: 'sale_order', label: 'Sale Order', prefix: 'SO' },
  { id: 'order', label: 'Work Order', prefix: 'WO' },
  { id: 'purchase_invoice', label: 'Purchase Invoice', prefix: 'PI' },
  { id: 'credit_note', label: 'Credit Note', prefix: 'CN' },
  { id: 'debit_note', label: 'Debit Note', prefix: 'DN' },
  { id: 'grn', label: 'Goods Receipt', prefix: 'GRN' },
  { id: 'job_work', label: 'Job Work', prefix: 'JW' },
  { id: 'service_request', label: 'Service Request', prefix: 'SR' },
  { id: 'inward_payment', label: 'Inward Payment', prefix: 'REC' },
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

const DOCUMENT_GROUPS = [
  { id: 'quotation', label: 'QUOTATION' },
  { id: 'invoice', label: 'SALES INVOICE' },
  { id: 'proforma', label: 'PROFORMA INVOICE' },
  { id: 'delivery_challan', label: 'DELIVERY CHALLAN' },
  { id: 'purchase_order', label: 'PURCHASE ORDER' },
  { id: 'purchase_invoice', label: 'PURCHASE INVOICE' },
  { id: 'order', label: 'WORK ORDER' },
  { id: 'job_work', label: 'JOB WORK' },
  { id: 'other', label: 'OTHER DOCUMENTS' },
];

const STAGE2_TABS: Record<string, {id: string, label: string}[]> = {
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

const DROPDOWN_REGISTRY = [
  {
    module: 'Production Hub',
    pages: [
      {
        page: 'Work Orders',
        fields: [
          { id: 'type_of_work', label: 'Type of Work' }
        ]
      }
    ]
  }
];

export function ProfileSettings({ 
  currentUser,
  users,
  onSaveUser,
  onDeleteUser,
  uiSettings,
  onUpdateUISettings,
  currentUserData,
  onNavigateToDetail,
  title = 'Control Center'
}: ProfileSettingsProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [localUI, setLocalUI] = useState<UISettings>(uiSettings);
  const [selectedMatrixUserId, setSelectedMatrixUserId] = useState<string | null>(null);
  const [selectedMatrixModuleId, setSelectedMatrixModuleId] = useState<string | null>(null);
  const [matrixPermissions, setMatrixPermissions] = useState<Record<string, PermissionLevel>>({});
  const [matrixActionPermissions, setMatrixActionPermissions] = useState<Record<string, ActionPermissions>>({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string>('quotation');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<BillingTemplate> | null>(null);
  const [isSequenceModalOpen, setIsSequenceModalOpen] = useState(false);
  const [editingSequenceType, setEditingSequenceType] = useState<string | null>(null);
  const [sequenceFormData, setSequenceFormData] = useState<NumberSeries | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  // Dropdown Master State
  const [selDropdownModule, setSelDropdownModule] = useState<string>('');
  const [selDropdownPage, setSelDropdownPage] = useState<string>('');
  const [selDropdownField, setSelDropdownField] = useState<string>('');
  const [isOptionFormOpen, setIsOptionFormOpen] = useState(false);
  const [editingOption, setEditingOption] = useState<Partial<DropdownOption> | null>(null);

  const optionsQuery = useMemoFirebase(() => {
    if (!selDropdownModule || !selDropdownPage || !selDropdownField) return null;
    return collection(db, 'dropdown_options');
  }, [db, selDropdownModule, selDropdownPage, selDropdownField]);
  
  const { data: allOptions } = useCollection<DropdownOption>(optionsQuery);

  const filteredOptions = useMemo(() => {
    if (!allOptions) return [];
    return allOptions
      .filter(o => o.module === selDropdownModule && o.page === selDropdownPage && o.field === selDropdownField)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [allOptions, selDropdownModule, selDropdownPage, selDropdownField]);

  const isMasterAdmin = useMemo(() => {
    return currentUser?.toLowerCase() === 'master admin' || currentUser === 'admin-master-node' || currentUserData?.role === 'Master Admin' || currentUserData?.role === 'Super Master Admin';
  }, [currentUser, currentUserData]);

  const isSuperAdmin = useMemo(() => {
     return currentUser?.toLowerCase() === 'super master admin' || currentUserData?.role === 'Super Master Admin';
  }, [currentUser, currentUserData]);

  const masterAdminRecord = useMemo(() => users.find(u => u.role === 'Master Admin' || u.id === 'admin-master-node' || u.role === 'Super Master Admin'), [users]);

  const filteredTemplates = useMemo(() => {
    return (localUI.commercialTemplates || []).filter(t => t.documentGroup === selectedGroup && t.type === 'terms');
  }, [localUI.commercialTemplates, selectedGroup]);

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

  const handleUpdatePersonal = () => {
    if (!currentUserData && !isMasterAdmin) return;
    
    let updated: any = {
      ...personalInfo,
      name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim(),
      id: currentUserData?.id || 'admin-master-node',
      updatedAt: new Date().toISOString()
    };

    if (isMasterAdmin) {
      updated.uiSettings = localUI;
      onUpdateUISettings(localUI);
    } else if (currentUserData?.uiSettings) {
      updated.uiSettings = currentUserData.uiSettings;
    }

    onSaveUser(updated as SystemUser);
    toast({ title: "IDENTITY SYNCHRONIZED", description: "Node metadata committed to ledger." });
  };

  const updateLocalUIField = (key: keyof UISettings, value: any) => {
    setLocalUI(prev => ({ ...prev, [key]: value }));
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
    toast({ title: "Matrix Updated", description: `Permissions for ${user.name} committed.` });
    setIsConfirmOpen(false);
  };

  const handleToggleMachineLocal = (machine: string) => {
    const current = personalInfo.machineAccess || [];
    const updated = current.includes(machine) 
      ? current.filter(m => m !== machine) 
      : [...current, machine];
    setPersonalInfo(prev => ({ ...prev, machineAccess: updated }));
  };

  const handleOpenTemplateForm = (template?: BillingTemplate) => {
    if (template) {
      setEditingTemplate(template);
    } else {
      setEditingTemplate({
        id: `TMP-${Date.now()}`,
        name: '',
        code: '',
        content: '',
        documentGroup: selectedGroup,
        isActive: true,
        isDefault: false,
        displayOrder: 0,
        type: 'terms'
      });
    }
    setIsTemplateModalOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!editingTemplate?.name || !editingTemplate?.content || !editingTemplate?.documentGroup) {
      toast({ variant: "destructive", title: "Validation Error", description: "Document Group, Name, and Content are required." });
      return;
    }

    setIsSavingTemplate(true);
    try {
      const currentTemplates = [...(localUI.commercialTemplates || [])];
      const templateToSave = { ...editingTemplate };
      
      if (!templateToSave.code) {
        templateToSave.code = templateToSave.name.trim().toUpperCase().replace(/\W+/g, '_').substring(0, 15);
      }

      if (templateToSave.isDefault) {
        currentTemplates.forEach((t, i) => {
          if (t.documentGroup === templateToSave.documentGroup) {
            currentTemplates[i] = { ...t, isDefault: false };
          }
        });
      }

      const existsIdx = currentTemplates.findIndex(t => t.id === templateToSave.id);
      if (existsIdx > -1) {
        currentTemplates[existsIdx] = templateToSave as BillingTemplate;
      } else {
        currentTemplates.push(templateToSave as BillingTemplate);
      }

      const newUISettings = { ...localUI, commercialTemplates: currentTemplates };
      const adminId = masterAdminRecord?.id || 'admin-master-node';
      const adminRef = doc(db, 'users', adminId);
      
      await setDoc(adminRef, { uiSettings: newUISettings }, { merge: true });
      setLocalUI(newUISettings);
      onUpdateUISettings(newUISettings);
      
      toast({ title: "Template Matrix Synchronized", description: "Institutional boilerplate persisted." });
      setIsTemplateModalOpen(false);
    } catch (err) {
      console.error('Terms Master Persistence Error:', err);
      toast({ variant: "destructive", title: "Persistence Failure", description: "Check network node connection." });
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Identity Error", description: "Profile photo exceeds limit." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setPersonalInfo(prev => ({ ...prev, image: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Branding Error", description: "Institutional logo exceeds limit." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => updateLocalUIField('brandLogo', reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Signature Error", description: "Authorized signature exceeds limit." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => updateLocalUIField('signatorySignature', reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleOpenSequenceEdit = (typeId: string) => {
    const currentFY = "FY26-27";
    const seriesKey = `${typeId}_${currentFY}`;
    const series = localUI.numberSeries?.[seriesKey] || { 
      ...DEFAULT_NUMBER_SERIES, 
      prefix: DOCUMENT_NUMBERING_TYPES.find(t => t.id === typeId)?.prefix || '' 
    };
    setEditingSequenceType(typeId);
    setSequenceFormData(series);
    setIsSequenceModalOpen(true);
  };

  const handleSaveSequence = () => {
    if (!editingSequenceType || !sequenceFormData) return;
    const currentFY = "FY26-27";
    const seriesKey = `${editingSequenceType}_${currentFY}`;
    const updatedSeries = { ...localUI.numberSeries, [seriesKey]: sequenceFormData };
    updateLocalUIField('numberSeries', updatedSeries);
    setIsSequenceModalOpen(false);
    toast({ title: "Sequence Matrix Cached", description: "Click SAVE DATA to commit globally." });
  };

  const handleSaveOption = () => {
    if (!editingOption?.label || !editingOption?.value) {
      toast({ variant: "destructive", title: "Validation Error", description: "Label and Code are mandatory." });
      return;
    }
    const optionId = editingOption.id || `OPT-${Date.now()}`;
    const option: DropdownOption = {
      id: optionId,
      module: selDropdownModule,
      page: selDropdownPage,
      field: selDropdownField,
      label: editingOption.label,
      value: editingOption.value.toUpperCase().trim(),
      status: editingOption.status || 'Active',
      displayOrder: editingOption.displayOrder || 0,
      updatedAt: new Date().toISOString()
    };
    
    setDoc(doc(db, 'dropdown_options', optionId), option, { merge: true });
    setIsOptionFormOpen(false);
    toast({ title: "Dropdown Protocol Synchronized" });
  };

  const matrixCategories = Array.from(new Set(ACCESS_NODES.map(n => n.category)));

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-1000 px-2 font-body overflow-x-hidden">
      <header className="flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-6">
          <div className="p-3 bg-primary rounded-2xl shadow-xl shadow-primary/20">
             <MousePointer2 className="h-6 w-6 text-slate-900" />
          </div>
          <div>
            <div className="flex items-center gap-3 text-primary font-bold text-[9px] uppercase tracking-[0.3em]">
              <Settings className="h-3.5 w-3.5" /> System Configuration
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight mt-1">{title}</h2>
          </div>
        </div>
        <div className="flex gap-2 items-center bg-slate-100 dark:bg-card p-1 rounded-2xl border dark:border-border w-full md:w-auto">
          <button 
            onClick={() => updateLocalUIField('theme', 'light')}
            className={cn("flex-1 md:flex-none h-10 px-4 rounded-xl font-bold uppercase text-[8px] tracking-widest flex items-center justify-center gap-2 transition-all", localUI.theme === 'light' ? "bg-white text-primary shadow-md" : "text-slate-400")}
          >
            <Sun className="h-3.5 w-3.5" /> LIGHT
          </button>
          <button 
            onClick={() => updateLocalUIField('theme', 'dark')}
            className={cn("flex-1 md:flex-none h-10 px-4 rounded-xl font-bold uppercase text-[8px] tracking-widest flex items-center justify-center gap-2 transition-all", localUI.theme === 'dark' ? "bg-primary text-card shadow-md" : "text-slate-400")}
          >
            <Moon className="h-3.5 w-3.5" /> DARK
          </button>
          <div className="h-6 w-px bg-slate-200 dark:bg-border mx-2" />
          <Button 
            variant="ghost" 
            className={cn("h-10 px-4 font-black uppercase text-[8px] tracking-widest gap-2", isLocked ? "text-red-400" : "text-emerald-400")}
            onClick={() => isMasterAdmin && setIsLocked(!isLocked)}
          >
            {isLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
            {isLocked ? 'LOCKED' : 'OPEN'}
          </Button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <ScrollArea className="w-full whitespace-nowrap mb-8 md:mb-10">
          <TabsList className="bg-slate-100 p-1.5 rounded-full h-14 inline-flex border border-slate-200 shadow-sm gap-2">
            <TabsTrigger value="profile" className="rounded-full px-6 md:px-8 h-11 font-bold text-[9px] md:text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
              <UserCircle className="h-3.5 w-3.5 mr-2" /> MY IDENTITY
            </TabsTrigger>
            {(isMasterAdmin || isSuperAdmin) && (
              <>
                <TabsTrigger value="governance" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-red-600 data-[state=active]:text-white shadow-sm transition-all">
                  <ShieldAlert className="h-3.5 w-3.5 mr-2" /> GOVERNANCE
                </TabsTrigger>
                <TabsTrigger value="users" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                  <Users className="h-3.5 w-3.5 mr-2" /> USER LEDGER
                </TabsTrigger>
                <TabsTrigger value="access-matrix" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                  <ShieldCheck className="h-4 w-4 mr-2" /> ACCESS MATRIX
                </TabsTrigger>
                <TabsTrigger value="numbering" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                  <Hash className="h-3.5 w-3.5 mr-2" /> SEQUENCES
                </TabsTrigger>
                <TabsTrigger value="terms-master" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                  <FileSignature className="h-3.5 w-3.5 mr-2" /> TERMS MASTER
                </TabsTrigger>
                <TabsTrigger value="dropdown-master" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                  <ListFilter className="h-3.5 w-3.5 mr-2" /> DROPDOWN MASTER
                </TabsTrigger>
                <TabsTrigger value="ui" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                  <Palette className="h-3.5 w-3.5 mr-2" /> BRANDING
                </TabsTrigger>
              </>
            )}
          </TabsList>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        <TabsContent value="profile" className="m-0 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <Card className="lg:col-span-8 p-6 md:p-10 border-slate-200 dark:border-border bg-white dark:bg-card shadow-2xl rounded-[2.5rem] relative overflow-hidden">
              <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px' }} />
              <div className="relative z-10 space-y-10 md:space-y-12">
                 <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
                   <div className="relative group">
                     <div className="h-24 w-24 rounded-3xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center border-4 border-white dark:border-border shadow-lg overflow-hidden transition-all group-hover:opacity-80">
                       {personalInfo.image ? <img src={personalInfo.image} alt="" className="h-full w-full object-cover" /> : <User className="h-10 w-10 text-slate-300" />}
                     </div>
                     <input type="file" id="profile-image-upload" className="hidden" accept="image/*" onChange={handleProfileImageUpload} />
                     <label htmlFor="profile-image-upload" className="absolute -bottom-2 -right-2 h-8 w-8 bg-[#001F3D] dark:bg-primary text-white dark:text-card rounded-xl shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform z-20 border-2 border-white dark:border-border">
                        <Camera className="h-4 w-4" />
                     </label>
                   </div>
                   <div>
                     <h3 className="text-xl md:text-2xl font-display font-bold text-[#001F3D] dark:text-white uppercase">{personalInfo.firstName ? `${personalInfo.firstName} ${personalInfo.lastName}` : (currentUserData?.name || 'Identity Node')}</h3>
                     <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">{currentUserData?.role || 'User'} • {currentUserData?.dept || 'General'} • ID: {currentUserData?.id || currentUser}</p>
                   </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">First Name</Label>
                      <Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.firstName} onChange={(e)=>setPersonalInfo({...personalInfo, firstName: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Last Name</Label>
                      <Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.lastName} onChange={(e)=>setPersonalInfo({...personalInfo, lastName: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Email Identity</Label>
                      <Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.email} onChange={(e)=>setPersonalInfo({...personalInfo, email: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Department</Label>
                      <Select value={personalInfo.dept} onValueChange={(val)=>setPersonalInfo({...personalInfo, dept: val})}>
                        <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-2xl">
                          {DEPARTMENTS.map(d => <SelectItem key={d} value={d} className="text-[10px] font-bold uppercase">{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Security Key</Label>
                      <div className="relative">
                        <Input type={showPassword ? "text" : "password"} className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl pr-12 font-bold" value={personalInfo.password} onChange={(e)=>setPersonalInfo({...personalInfo, password: e.target.value})} />
                        <button onClick={()=>setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Approval Limit (₹)</Label>
                      <div className="relative">
                        <Input type="number" className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl pl-10 font-bold" value={personalInfo.approvalLimit} onChange={(e)=>setPersonalInfo({...personalInfo, approvalLimit: Number(e.target.value)})} />
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                      </div>
                    </div>
                 </div>

                 <Button className="h-14 w-full md:w-auto bg-[#001F3D] dark:bg-primary hover:bg-black dark:hover:bg-primary/90 text-white dark:text-card px-10 rounded-xl font-bold uppercase text-[10px] tracking-[0.2em] shadow-xl flex gap-3" onClick={handleUpdatePersonal}>
                   <Save className="h-4 w-4" /> SAVE DATA
                 </Button>
              </div>
            </Card>

            <div className="lg:col-span-4 space-y-8">
              <Card className="p-8 border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem] space-y-6">
                 <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                    <Cpu className="h-4 w-4 text-primary" />
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">Asset Access Matrix</h4>
                 </div>
                 <div className="grid grid-cols-1 gap-3 pt-2">
                    {MACHINE_ACCESS_LIST.map(machine => (
                      <div key={machine} className="flex items-center space-x-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-border transition-all hover:bg-white dark:hover:bg-slate-800">
                        <Checkbox 
                          id={`profile-machine-${machine}`} 
                          checked={personalInfo.machineAccess?.includes(machine)}
                          onCheckedChange={() => handleToggleMachineLocal(machine)}
                        />
                        <Label htmlFor={`profile-machine-${machine}`} className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 cursor-pointer">{machine}</Label>
                      </div>
                    ))}
                 </div>
              </Card>
            </div>
          </div>
        </TabsContent>

        {(isMasterAdmin || isSuperAdmin) && (
          <>
            <TabsContent value="governance" className="m-0 space-y-8 animate-in slide-in-from-top-4 duration-500">
              <Card className="p-6 md:p-8 bg-red-600 text-white border-none shadow-2xl rounded-[2rem] flex flex-col md:flex-row justify-between items-center gap-8 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.5px, transparent 0)', backgroundSize: '30px 30px' }} />
                <div className="relative z-10 flex items-center gap-4 md:gap-6">
                   <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-md border border-white/30">
                      <ShieldAlert className="h-10 w-10 text-white" />
                   </div>
                   <div className="overflow-hidden">
                      <h3 className="text-xl md:text-3xl font-display font-black uppercase tracking-tight truncate">Protection Hub</h3>
                      <p className="text-[9px] md:text-[11px] font-bold uppercase text-white/60 tracking-[0.2em] mt-1">Institutional Change Control</p>
                   </div>
                </div>
                <div className="relative z-10 text-center md:text-right w-full md:w-auto">
                   <Badge className="bg-white text-red-600 border-none px-6 py-2 rounded-full font-black text-xs shadow-xl">LOCKED_BY_DEFAULT</Badge>
                </div>
              </Card>

              <div className="relative w-full overflow-auto rounded-[2rem] border border-slate-200 bg-white shadow-sm">
                <Table className="min-w-[800px]">
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Functional Module</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Current State</TableHead>
                      <TableHead className="text-right px-8"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {PROTECTED_MODULES.map(mod => (
                      <TableRow key={mod.id} className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <TableCell className="px-8">
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{mod.name}</span>
                              <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mt-1">{mod.pages.join(' • ')}</span>
                           </div>
                        </TableCell>
                        <TableCell className="text-center">
                           <Badge className="bg-red-50 text-red-600 border-red-100 rounded-none px-4 h-7 text-[9px] font-black uppercase tracking-widest">LOCKED</Badge>
                        </TableCell>
                        <TableCell className="text-right px-8">
                           <Button variant="ghost" size="sm" className="text-primary font-black uppercase text-[9px] tracking-widest gap-2 hover:bg-primary/5">
                              Authorize Release <ChevronRight className="h-3 w-3" />
                           </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="users" className="m-0">
              <UserManagement users={users} onSaveUser={onSaveUser} onDeleteUser={onDeleteUser} onNavigateToDetail={onNavigateToDetail!} />
            </TabsContent>

            <TabsContent value="access-matrix" className="m-0 space-y-10">
              <Card className="p-6 md:p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-2.5rem flex flex-col md:flex-row items-center justify-between gap-6">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#001F3D] dark:bg-primary rounded-xl text-white dark:text-card shadow-lg"><ShieldCheck className="h-6 w-6" /></div>
                    <div className="overflow-hidden">
                       <h3 className="text-xl font-display font-black text-[#001F3D] dark:text-white uppercase tracking-tight truncate">Access Matrix Hub</h3>
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Select identity to govern operational nodes.</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-4 w-full md:w-auto">
                    <Select value={selectedMatrixUserId || ''} onValueChange={setSelectedMatrixUserId}>
                       <SelectTrigger className="w-full md:w-64 h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-inner">
                          <SelectValue placeholder="Identify Personnel..." />
                       </SelectTrigger>
                       <SelectContent className="rounded-xl border-slate-100 dark:border-border shadow-2xl">
                          {users.filter(u => u.name).map(u => (
                            <SelectItem key={u.id} value={u.id} className="text-[10px] font-bold uppercase py-2">
                              {u.name} ({u.role})
                            </SelectItem>
                          ))}
                       </SelectContent>
                    </Select>
                    {selectedMatrixUserId && (
                      <Button className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-8 font-bold uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={() => setIsConfirmOpen(true)}>
                        <Save className="h-4 w-4" /> COMMIT ACCESS
                      </Button>
                    )}
                 </div>
              </Card>

              {selectedMatrixUserId && (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <Tabs defaultValue="stage1" className="w-full">
                    <TabsList className="bg-slate-100 p-1.5 rounded-full mb-8 h-12 inline-flex border border-slate-200 w-full md:w-auto">
                       <TabsTrigger value="stage1" className="flex-1 md:flex-none rounded-full px-4 md:px-8 h-9 font-bold text-[8px] md:text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white">STAGE 1: MAIN MODULE ACCESS</TabsTrigger>
                       <TabsTrigger value="stage2" className="flex-1 md:flex-none rounded-full px-4 md:px-8 h-9 font-bold text-[8px] md:text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white">STAGE 2: INTERNAL TAB ACCESS</TabsTrigger>
                    </TabsList>

                    <TabsContent value="stage1" className="m-0 space-y-10">
                      {matrixCategories.map((cat) => (
                        <Card key={cat} className="overflow-hidden border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem]">
                          <div className="bg-slate-50/50 dark:bg-slate-900/10 p-6 border-b border-slate-100 dark:border-border flex items-center justify-between">
                            <h3 className="text-[11px] font-bold text-[#001F3D] dark:text-white uppercase tracking-[0.2em]">{cat}</h3>
                            <Badge variant="outline" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-border text-slate-400 text-[8px] font-bold px-3 uppercase tracking-tighter shadow-sm">GATED_NODES</Badge>
                          </div>
                          <div className="relative w-full overflow-auto">
                            <Table className="min-w-[800px]">
                              <TableHeader>
                                <TableRow className="hover:bg-transparent bg-white dark:bg-card">
                                  <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-5 px-10">Functional Node</TableHead>
                                  <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">None</TableHead>
                                  <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Read-Only</TableHead>
                                  <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Standard Access</TableHead>
                                  <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Full Control</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {ACCESS_NODES.filter(n => n.category === cat).map((node) => (
                                  <TableRow key={node.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/30 h-20 border-b border-slate-50 dark:border-border transition-colors">
                                    <TableCell className="px-10">
                                      <div className="flex items-center gap-4">
                                        <div className="p-2 bg-slate-50 rounded-lg text-slate-400"><node.icon className="h-4 w-4" /></div>
                                        <span className="text-[12px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-tight">{node.label}</span>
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
                                        <RadioGroup value={matrixPermissions[node.id] || 'none'} onValueChange={(val) => handleUpdatePermission(node.id, val as any)}>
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
                          </div>
                        </Card>
                      ))}
                    </TabsContent>

                    <TabsContent value="stage2" className="m-0 space-y-6">
                       <Card className="p-6 bg-slate-50 dark:bg-slate-900 border-none rounded-[2rem] flex flex-col md:flex-row items-center gap-6 shadow-inner">
                          <Label className="text-[10px] font-black uppercase text-slate-500 truncate tracking-widest">Select Main Module Node</Label>
                          <Select value={selectedMatrixModuleId || ''} onValueChange={setSelectedMatrixModuleId}>
                            <SelectTrigger className="w-full md:w-64 h-11 bg-white dark:bg-card border-slate-200 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-sm">
                               <SelectValue placeholder="Identify Module..." />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-slate-100 dark:border-border shadow-2xl">
                               {ACCESS_NODES.map(n => <SelectItem key={n.id} value={n.id} className="text-[10px] font-bold uppercase py-2">{n.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                       </Card>

                       {selectedMatrixModuleId && (
                         <Card className="overflow-hidden border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem]">
                            <div className="bg-slate-50/50 dark:bg-slate-900/10 p-6 border-b border-slate-100 dark:border-border flex items-center justify-between">
                               <h3 className="text-[11px] font-bold text-[#001F3D] dark:text-white uppercase tracking-[0.2em]">Internal Sub-Pages: {ACCESS_NODES.find(n => n.id === selectedMatrixModuleId)?.label}</h3>
                            </div>
                            <div className="relative w-full overflow-auto">
                              <Table className="min-w-[1000px]">
                                <TableHeader>
                                  <TableRow className="bg-slate-50/50 dark:bg-slate-900/50 hover:bg-transparent">
                                    <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-5 px-10">Internal Tab / Page</TableHead>
                                    <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">None</TableHead>
                                    <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Read-Only</TableHead>
                                    <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Standard Access</TableHead>
                                    <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Full Control</TableHead>
                                    <TableHead className="text-right px-10 font-bold text-[10px] uppercase text-slate-400">Effective Level</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {STAGE2_TABS[selectedMatrixModuleId] ? STAGE2_TABS[selectedMatrixModuleId].map((tab) => {
                                    const order: PermissionLevel[] = ['none', 'read', 'edit', 'full'];
                                    const parentLevel = matrixPermissions[selectedMatrixModuleId!] || 'none';
                                    const childLevel = matrixPermissions[tab.id] || 'none';
                                    const pIdx = order.indexOf(parentLevel);
                                    const cIdx = order.indexOf(childLevel);
                                    const effectiveLevel = order[Math.min(pIdx, cIdx)];
                                    const isCapped = childLevel !== effectiveLevel && childLevel !== 'none';
                                    
                                    return (
                                      <TableRow key={tab.id} className="h-16 border-b border-slate-50 dark:border-border group hover:bg-slate-50/30">
                                        <TableCell className="px-10">
                                           <div className="flex flex-col">
                                              <span className="font-bold text-xs uppercase text-slate-700 dark:text-slate-300">{tab.label}</span>
                                              {isCapped && <span className="text-[8px] font-black text-red-500 uppercase tracking-tighter mt-1">Capped by parent restriction</span>}
                                           </div>
                                        </TableCell>
                                        <TableCell className="text-center">
                                          <div className="flex justify-center">
                                            <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                              <RadioGroupItem value="none" className="h-5 w-5" />
                                            </RadioGroup>
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-center">
                                          <div className="flex justify-center">
                                            <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                              <RadioGroupItem value="read" className="h-5 w-5" />
                                            </RadioGroup>
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-center">
                                          <div className="flex justify-center">
                                            <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                              <RadioGroupItem value="edit" className="h-5 w-5" />
                                            </RadioGroup>
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-center">
                                          <div className="flex justify-center">
                                            <RadioGroup value={childLevel} onValueChange={(val) => handleMatrixPermissionUpdate(tab.id, val as any)}>
                                              <RadioGroupItem value="full" className="h-5 w-5" />
                                            </RadioGroup>
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-right px-10">
                                           <Badge className={cn(
                                             "text-[8px] font-black uppercase tracking-widest px-3 py-1 rounded-none",
                                             effectiveLevel === 'none' ? 'bg-slate-100 text-slate-400' : 'bg-primary text-white'
                                           )}>
                                              {effectiveLevel}
                                           </Badge>
                                        </TableCell>
                                      </TableRow>
                                    );
                                  }) : (
                                    <TableRow>
                                      <TableCell colSpan={6} className="h-32 text-center text-[10px] font-bold uppercase text-slate-300 italic tracking-widest">No additional internal tabs available for this node.</TableCell>
                                    </TableRow>
                                  )}
                                </TableBody>
                              </Table>
                            </div>
                         </Card>
                       )}
                    </TabsContent>
                  </Tabs>

                  <Collapsible className="space-y-4">
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full h-14 rounded-3xl border-slate-200 text-slate-500 font-black uppercase text-[10px] tracking-widest flex justify-between px-10 group shadow-sm bg-white hover:bg-slate-50">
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
              )}
            </TabsContent>

            <TabsContent value="numbering" className="m-0 space-y-8">
               <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2.5rem]">
                  <div className="p-8 border-b bg-slate-50/50 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-primary rounded-xl text-white shadow-lg"><Hash className="h-6 w-6" /></div>
                      <h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Document Sequences</h3>
                    </div>
                  </div>
                  <div className="relative w-full overflow-auto">
                    <Table className="min-w-[800px]">
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">Document Type</TableHead>
                          <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Preview (Next Node)</TableHead>
                          <TableHead className="text-right px-8"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {DOCUMENT_NUMBERING_TYPES.map(type => {
                          const currentFY = "FY26-27";
                          const seriesKey = `${type.id}_${currentFY}`;
                          const series = localUI.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: type.prefix };
                          
                          let displaySerial = (series.currentNumber || 0) + 1;
                          const formattedNum = [series.prefix, displaySerial.toString().padStart(series.length, '0'), currentFY].filter(Boolean).join(` ${series.separator} `);

                          return (
                            <TableRow key={type.id} className="h-20 border-b border-slate-50 group hover:bg-slate-50/50">
                              <TableCell className="px-8 font-bold text-slate-700 uppercase">{type.label}</TableCell>
                              <TableCell className="text-center">
                                <Badge className="bg-[#001F3D] text-white border-none font-code font-bold uppercase px-4 py-1.5 text-[11px] shadow-lg">
                                  {formattedNum}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right px-8">
                                <Button variant="ghost" size="icon" className="text-slate-300 hover:text-primary transition-all opacity-0 group-hover:opacity-100" onClick={() => handleOpenSequenceEdit(type.id)}>
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
               </Card>
            </TabsContent>

            <TabsContent value="terms-master" className="m-0 space-y-10 animate-in fade-in duration-500">
              <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem]">
                <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-10">
                  <div className="flex items-center gap-6">
                    <div className="p-4 bg-primary/10 rounded-2xl text-primary shadow-inner">
                      <FileSignature className="h-8 w-8" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-display font-black text-[#001F3D] uppercase tracking-tight">Terms & Conditions Master</h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1">Industrial Template Governance Hub</p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                    <div className="space-y-1 w-full sm:w-64">
                      <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Document Group</Label>
                      <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                        <SelectTrigger className="h-11 bg-slate-50 border-none rounded-xl text-[10px] font-black uppercase shadow-inner">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-2xl border-slate-100">
                          {DOCUMENT_GROUPS.map(g => (
                            <SelectItem key={g.id} value={g.id} className="text-[10px] font-bold uppercase py-3">{g.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button onClick={() => handleOpenTemplateForm()} className="h-11 w-full sm:w-auto px-8 bg-[#001F3D] text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3 self-end">
                      <Plus className="h-4 w-4" /> Add Template
                    </Button>
                  </div>
                </div>

                <div className="overflow-hidden border border-slate-100 rounded-3xl">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">Template Details</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Status</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Default</TableHead>
                        <TableHead className="text-right px-8"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTemplates.length > 0 ? filteredTemplates.map(template => (
                        <TableRow key={template.id} className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-all group">
                          <TableCell className="px-8">
                             <div className="flex flex-col">
                                <span className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{template.name}</span>
                                <span className="text-[8px] text-slate-400 font-code font-bold uppercase mt-1">Code: {template.code || 'UNSET'} • Group: {template.documentGroup}</span>
                             </div>
                          </TableCell>
                          <TableCell className="text-center">
                             <Badge className={cn(
                               "text-[8px] font-black uppercase px-4 py-1 rounded-none",
                               template.isActive !== false ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"
                             )}>
                               {template.isActive !== false ? 'Active' : 'Inactive'}
                             </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                             {template.isDefault ? (
                               <div className="flex justify-center"><CheckCircle2 className="h-5 w-5 text-primary" /></div>
                             ) : (
                               <div className="flex justify-center"><CircleDot className="h-4 w-4 text-slate-100" /></div>
                             )}
                          </TableCell>
                          <TableCell className="text-right px-8">
                             <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                <Button variant="ghost" size="icon" onClick={() => handleOpenTemplateForm(template as BillingTemplate)}><Edit3 className="h-4 w-4 text-slate-400 hover:text-primary" /></Button>
                             </div>
                          </TableCell>
                        </TableRow>
                      )) : (
                        <TableRow>
                           <TableCell colSpan={4} className="h-48 text-center opacity-30">
                              <Archive className="h-12 w-12 mx-auto mb-4" />
                              <p className="text-[10px] font-black uppercase tracking-widest">No templates discovered for this group</p>
                           </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="dropdown-master" className="m-0 space-y-8 animate-in fade-in duration-500">
               <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem]">
                  <div className="flex flex-col md:flex-row gap-6 items-end mb-10">
                     <div className="space-y-2 flex-1">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Select Module</Label>
                        <Select value={selDropdownModule} onValueChange={(v) => { setSelDropdownModule(v); setSelDropdownPage(''); setSelDropdownField(''); }}>
                           <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-[10px] font-black uppercase shadow-inner">
                              <SelectValue placeholder="Identify Module..." />
                           </SelectTrigger>
                           <SelectContent className="rounded-xl shadow-2xl">
                              {DROPDOWN_REGISTRY.map(m => <SelectItem key={m.module} value={m.module} className="text-[10px] font-bold uppercase py-3">{m.module}</SelectItem>)}
                           </SelectContent>
                        </Select>
                     </div>
                     <div className="space-y-2 flex-1">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Select Page</Label>
                        <Select disabled={!selDropdownModule} value={selDropdownPage} onValueChange={(v) => { setSelDropdownPage(v); setSelDropdownField(''); }}>
                           <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-[10px] font-black uppercase shadow-inner">
                              <SelectValue placeholder="Identify Page..." />
                           </SelectTrigger>
                           <SelectContent className="rounded-xl shadow-2xl">
                              {DROPDOWN_REGISTRY.find(m => m.module === selDropdownModule)?.pages.map(p => <SelectItem key={p.page} value={p.page} className="text-[10px] font-bold uppercase py-3">{p.page}</SelectItem>)}
                           </SelectContent>
                        </Select>
                     </div>
                     <div className="space-y-2 flex-1">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Dropdown Field</Label>
                        <Select disabled={!selDropdownPage} value={selDropdownField} onValueChange={setSelDropdownField}>
                           <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-[10px] font-black uppercase shadow-inner">
                              <SelectValue placeholder="Identify Field..." />
                           </SelectTrigger>
                           <SelectContent className="rounded-xl shadow-2xl">
                              {DROPDOWN_REGISTRY.find(m => m.module === selDropdownModule)?.pages.find(p => p.page === selDropdownPage)?.fields.map(f => <SelectItem key={f.id} value={f.id} className="text-[10px] font-bold uppercase py-3">{f.label}</SelectItem>)}
                           </SelectContent>
                        </Select>
                     </div>
                     <Button 
                       disabled={!selDropdownField} 
                       onClick={() => { setEditingOption({ label: '', value: '', status: 'Active', displayOrder: filteredOptions.length + 1 }); setIsOptionFormOpen(true); }}
                       className="h-12 px-8 bg-[#001F3D] text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-3"
                     >
                        <Plus className="h-4 w-4" /> ADD OPTION
                     </Button>
                  </div>

                  {selDropdownField ? (
                    <div className="overflow-hidden border border-slate-100 rounded-3xl">
                       <Table>
                          <TableHeader className="bg-slate-50">
                             <TableRow>
                                <TableHead className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">Option Identity (Label)</TableHead>
                                <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Value Code</TableHead>
                                <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Order</TableHead>
                                <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Status</TableHead>
                                <TableHead className="text-right px-8"></TableHead>
                             </TableRow>
                          </TableHeader>
                          <TableBody>
                             {filteredOptions.map(opt => (
                               <TableRow key={opt.id} className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-all group">
                                  <TableCell className="px-8 font-black text-sm text-[#001F3D] uppercase">{opt.label}</TableCell>
                                  <TableCell className="text-center font-code font-bold text-slate-400">{opt.value}</TableCell>
                                  <TableCell className="text-center font-display font-black text-primary">{opt.displayOrder}</TableCell>
                                  <TableCell className="text-center">
                                     <Badge className={cn("text-[8px] font-black uppercase px-4 py-1", opt.status === 'Active' ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400")}>{opt.status}</Badge>
                                  </TableCell>
                                  <TableCell className="text-right px-8">
                                     <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                        <Button variant="ghost" size="icon" onClick={() => { setEditingOption(opt); setIsOptionFormOpen(true); }}><Edit3 className="h-4 w-4" /></Button>
                                     </div>
                                  </TableCell>
                               </TableRow>
                             ))}
                             {filteredOptions.length === 0 && (
                               <TableRow>
                                  <TableCell colSpan={5} className="h-48 text-center opacity-30">
                                     <Archive className="h-12 w-12 mx-auto mb-4" />
                                     <p className="text-[10px] font-black uppercase tracking-widest">No active options for this configuration node.</p>
                                  </TableCell>
                               </TableRow>
                             )}
                          </TableBody>
                       </Table>
                    </div>
                  ) : (
                    <div className="py-32 flex flex-col items-center justify-center border-4 border-dashed border-slate-100 rounded-[3rem] opacity-30 text-center">
                       <LayoutGrid className="h-16 w-16 text-slate-300 mb-6" />
                       <h4 className="text-xl font-display font-black text-[#001F3D] uppercase">Node Select Required</h4>
                       <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-2">Identify Module, Page, and Field node to initialize configuration matrix.</p>
                    </div>
                  )}
               </Card>
            </TabsContent>

            <TabsContent value="ui" className="m-0 space-y-10 pb-32">
               <div className="max-w-6xl space-y-8">
                  <Card className="p-6 md:p-10 border-slate-200 shadow-xl rounded-[2.5rem] bg-white space-y-12">
                    <div className="flex items-center gap-3 border-l-4 border-primary pl-4"><h3 className="text-sm font-black uppercase text-slate-900 tracking-widest">Institutional Branding Architecture</h3></div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
                       <div className="md:col-span-8 space-y-10">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                             <div className="space-y-3">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Company Name</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-black uppercase text-xs shadow-inner" value={localUI.erpCompanyName || ''} onChange={(e)=>updateLocalUIField('erpCompanyName', e.target.value)} />
                             </div>
                             <div className="space-y-3">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Branding Tagline</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold text-xs uppercase shadow-inner" value={localUI.erpTagline || ''} onChange={(e)=>updateLocalUIField('erpTagline', e.target.value)} />
                             </div>
                          </div>

                          <div className="space-y-8 pt-6 border-t">
                             <div className="flex items-center gap-3 mb-2"><Building2 className="h-4 w-4 text-slate-400" /><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Geospatial Identity (Address)</h4></div>
                             <div className="grid grid-cols-1 gap-6">
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Address Line 1</Label><Input className="h-12 bg-slate-50 border-none rounded-xl text-xs uppercase shadow-inner" value={localUI.erpAddress || ''} onChange={(e)=>updateLocalUIField('erpAddress', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Address Line 2</Label><Input className="h-12 bg-slate-50 border-none rounded-xl text-xs uppercase shadow-inner" value={localUI.erpAddress2 || ''} onChange={(e)=>updateLocalUIField('erpAddress2', e.target.value)} /></div>
                             </div>
                             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">City</Label><Input className="h-10 bg-slate-50 border-none rounded-lg text-[11px] uppercase shadow-inner" value={localUI.erpCity || ''} onChange={(e)=>updateLocalUIField('erpCity', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">State</Label><Input className="h-10 bg-slate-50 border-none rounded-lg text-[11px] uppercase shadow-inner" value={localUI.erpState || ''} onChange={(e)=>updateLocalUIField('erpState', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">PIN Code</Label><Input className="h-10 bg-slate-50 border-none rounded-lg text-[11px] uppercase shadow-inner" value={localUI.erpPinCode || ''} onChange={(e)=>updateLocalUIField('erpPinCode', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Country</Label><Input className="h-10 bg-slate-50 border-none rounded-lg text-[11px] uppercase shadow-inner" value={localUI.erpCountry || ''} onChange={(e)=>updateLocalUIField('erpCountry', e.target.value)} /></div>
                             </div>
                          </div>

                          <div className="space-y-8 pt-6 border-t">
                             <div className="flex items-center gap-3 mb-2"><Receipt className="h-4 w-4 text-slate-400" /><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Statutory & Contact Matrix</h4></div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">GSTIN Node</Label><Input className="h-12 bg-slate-50 border-none rounded-xl font-code text-xs uppercase shadow-inner" value={localUI.erpGstNumber || ''} onChange={(e)=>updateLocalUIField('erpGstNumber', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">PAN Identity</Label><Input className="h-12 bg-slate-50 border-none rounded-xl font-code text-xs uppercase shadow-inner" value={localUI.erpPanNumber || ''} onChange={(e)=>updateLocalUIField('erpPanNumber', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Primary Contact</Label><Input className="h-12 bg-slate-50 border-none rounded-xl text-xs shadow-inner" value={localUI.erpContactNumber || ''} onChange={(e)=>updateLocalUIField('erpContactNumber', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Alternate Contact</Label><Input className="h-12 bg-slate-50 border-none rounded-xl text-xs shadow-inner" value={localUI.erpSecondaryContact || ''} onChange={(e)=>updateLocalUIField('erpSecondaryContact', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Official Email</Label><Input className="h-12 bg-slate-50 border-none rounded-xl text-xs shadow-inner" value={localUI.erpEmail || ''} onChange={(e)=>updateLocalUIField('erpEmail', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Website URL</Label><Input className="h-12 bg-slate-50 border-none rounded-xl text-xs shadow-inner" value={localUI.erpWebsite || ''} onChange={(e)=>updateLocalUIField('erpWebsite', e.target.value)} /></div>
                             </div>
                             <div className="space-y-3 pt-4">
                                <Label className="text-[10px] font-bold uppercase text-slate-50 ml-1">Additional Company Information (Optional)</Label>
                                <Textarea className="min-h-[100px] bg-slate-50 border-none rounded-2xl text-xs font-medium resize-none shadow-inner" value={localUI.erpAdditionalInfo || ''} onChange={(e)=>updateLocalUIField('erpAdditionalInfo', e.target.value)} placeholder="Enter certification details..." />
                             </div>
                          </div>

                          <div className="space-y-8 pt-6 border-t">
                             <div className="flex items-center gap-3 mb-2"><FileSignature className="h-4 w-4 text-primary" /><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Authorized Digital Signature</h4></div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                   <Label className="text-[10px] font-bold uppercase text-slate-500">Signatory Name</Label>
                                   <Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase" value={localUI.signatoryName || ''} onChange={(e)=>updateLocalUIField('signatoryName', e.target.value)} />
                                </div>
                                <div className="space-y-3">
                                   <Label className="text-[10px] font-bold uppercase text-slate-500">Designation</Label>
                                   <Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase" value={localUI.signatoryDesignation || ''} onChange={(e)=>updateLocalUIField('signatoryDesignation', e.target.value)} />
                                </div>
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                                <div className="space-y-4">
                                   <Label className="text-[10px] font-bold uppercase text-slate-500">Signature Image</Label>
                                   <div className="relative group w-full h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-4 transition-all hover:bg-white hover:border-primary/50">
                                      {localUI.signatorySignature ? (
                                        <img src={localUI.signatorySignature} className="max-h-full max-w-full object-contain" alt="Signature Preview" />
                                      ) : (
                                        <div className="flex flex-col items-center gap-2 opacity-20"><FileSignature className="h-10 w-10" /><span className="text-[8px] font-black uppercase tracking-widest">No Signature Cached</span></div>
                                      )}
                                      <input type="file" id="sig-upload" className="hidden" accept="image/*" onChange={handleSignatureUpload} />
                                      <label htmlFor="sig-upload" className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-[9px] font-black uppercase rounded-xl gap-2"><Upload className="h-6 w-6" /> Replace Matrix</label>
                                   </div>
                                </div>
                                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100">
                                   <div className="space-y-1">
                                      <p className="text-[10px] font-black uppercase text-slate-900">Auto-Apply Signature</p>
                                      <p className="text-[9px] font-medium text-slate-400">Apply to 'Completed' documents automatically.</p>
                                   </div>
                                   <Switch checked={localUI.autoApplySignature || false} onCheckedChange={(v) => updateLocalUIField('autoApplySignature', v)} />
                                </div>
                             </div>
                          </div>

                          <div className="space-y-8 pt-6 border-t">
                             <div className="flex items-center gap-3 mb-2"><Landmark className="h-4 w-4 text-emerald-600" /><h4 className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Bank Settlement Matrix</h4></div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50">Bank Name</Label><Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase" value={localUI.erpBankName || ''} onChange={(e)=>updateLocalUIField('erpBankName', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50">Account Holder</Label><Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase" value={localUI.erpBankAccountHolder || ''} onChange={(e)=>updateLocalUIField('erpBankAccountHolder', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50">Account Number</Label><Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold font-code" value={localUI.erpBankAccountNumber || ''} onChange={(e)=>updateLocalUIField('erpBankAccountNumber', e.target.value)} /></div>
                                <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50">IFSC Code</Label><Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold font-code uppercase" value={localUI.erpBankIFSC || ''} onChange={(e)=>updateLocalUIField('erpBankIFSC', e.target.value)} /></div>
                             </div>
                             <div className="space-y-3"><Label className="text-[10px] font-bold uppercase text-slate-50">Branch Name</Label><Input className="h-11 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase" value={localUI.erpBankBranch || ''} onChange={(e)=>updateLocalUIField('erpBankBranch', e.target.value)} /></div>
                          </div>
                       </div>

                       <div className="md:col-span-4 space-y-10">
                          <div className="space-y-4">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1 text-center block">Institutional Logo Matrix</Label>
                             <div className="relative group w-full aspect-square bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] flex flex-col items-center justify-center p-8 transition-all hover:bg-white hover:border-primary/50">
                               {localUI.brandLogo ? (
                                 <img src={localUI.brandLogo} className="max-h-full max-w-full object-contain drop-shadow-xl" alt="Logo Preview" />
                               ) : (
                                 <div className="flex flex-col items-center gap-3 opacity-20"><ImageIcon className="h-12 w-12" /><p className="text-[8px] font-black uppercase tracking-widest">Logo Node Null</p></div>
                               )}
                               <input type="file" id="logo-upload" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                               <label htmlFor="logo-upload" className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-[10px] font-black uppercase rounded-[2rem] gap-2"><Upload className="h-8 w-8" /> Replace Drawing</label>
                             </div>
                          </div>

                          <div className="pt-10 border-t space-y-6">
                             <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] flex items-center gap-2"><Eye className="h-3 w-3" /> Header Matrix Preview</h4>
                             <Card className="p-6 bg-white border border-slate-100 shadow-2xl rounded-none scale-[0.85] origin-top-left -mx-10">
                                <div className="flex justify-between items-start gap-4">
                                   <div className="h-12 w-12 bg-slate-50 rounded-lg flex items-center justify-center p-1 border">
                                      {localUI.brandLogo ? <img src={localUI.brandLogo} className="max-h-full max-w-full object-contain" alt="" /> : <Box className="h-4 w-4 text-slate-200" />}
                                   </div>
                                   <div className="flex-1 space-y-1">
                                      <p className="text-[10px] font-black uppercase leading-none text-[#001F3D] truncate">{localUI.erpCompanyName || 'IDENTITY_NODE'}</p>
                                      <p className="text-[6px] font-bold text-primary uppercase tracking-widest leading-none">{localUI.erpTagline || 'TAGLINE_PROTOCOL'}</p>
                                      <div className="text-[5px] text-slate-400 font-bold uppercase leading-tight pt-1">
                                         <p className="truncate">{localUI.erpAddress || 'L1'}</p>
                                         <p className="truncate">{localUI.erpCity}, {localUI.erpState} {localUI.erpPinCode}</p>
                                         <p className="text-slate-600 mt-1">GST: {localUI.erpGstNumber}</p>
                                      </div>
                                   </div>
                                   <div className="text-right text-[5px] font-bold text-slate-300 uppercase space-y-0.5">
                                      <p className="text-slate-600">{localUI.erpContactNumber}</p>
                                      <p className="text-slate-600">{localUI.erpEmail}</p>
                                   </div>
                                </div>
                             </Card>
                          </div>
                       </div>
                    </div>

                    <div className="p-8 border-t bg-slate-50/50 flex justify-end gap-4 rounded-b-[2.5rem]">
                       <Button variant="ghost" className="h-14 px-8 font-black uppercase text-[10px] text-slate-400" onClick={() => setLocalUI(uiSettings)}>Discard Changes</Button>
                       <Button className="h-14 bg-[#001F3D] hover:bg-black text-white px-12 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl flex gap-3" onClick={handleUpdatePersonal}>
                         <Save className="h-4 w-4" /> COMMIT ARCHITECTURE
                       </Button>
                    </div>
                  </Card>
               </div>
            </TabsContent>
          </>
        )}
      </Tabs>

      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl rounded-3xl p-10">
          <DialogHeader className="mb-6">
            <div className="p-3 bg-emerald-50 rounded-xl w-fit mb-4 text-emerald-600"><ShieldCheck className="h-10 w-10" /></div>
            <DialogTitle className="text-2xl font-display font-black text-[#001F3D] uppercase">Authorize Changes</DialogTitle>
          </DialogHeader>
          <div className="flex gap-4">
            <Button variant="ghost" className="flex-1 rounded-xl h-12 uppercase font-bold text-[10px]" onClick={() => setIsConfirmOpen(false)}>Abort</Button>
            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-12 uppercase font-bold text-[10px] shadow-lg" onClick={handleSaveMatrix}>Commit Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
        <DialogContent className="max-w-4xl h-[90vh] bg-white border-none shadow-2xl rounded-[2.5rem] p-0 overflow-hidden flex flex-col">
          <DialogHeader className="p-8 bg-slate-900 text-white flex flex-row items-center justify-between shrink-0">
             <div className="flex items-center gap-6">
                <div className="p-3 bg-primary rounded-xl text-slate-900 shadow-xl"><FileSignature className="h-8 w-8" /></div>
                <div>
                   <DialogTitle className="text-2xl font-display font-black uppercase tracking-tight">Terms Matrix Editor</DialogTitle>
                </div>
             </div>
             <button onClick={() => setIsTemplateModalOpen(false)} className="text-white hover:text-red-400"><X className="h-6 w-6" /></button>
          </DialogHeader>
          <ScrollArea className="flex-1 p-10">
             <div className="max-w-3xl mx-auto space-y-10">
                <div className="space-y-2">
                   <Label className="text-[10px] font-bold uppercase text-slate-400">Template Name *</Label>
                   <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold uppercase" value={editingTemplate?.name || ''} onChange={(e) => setEditingTemplate(prev => ({ ...prev!, name: e.target.value }))} />
                </div>
                <div className="space-y-2">
                   <Label className="text-[10px] font-bold uppercase text-slate-400">Content *</Label>
                   <Textarea className="h-[400px] bg-slate-50 border-none rounded-2xl text-xs font-medium leading-relaxed resize-none p-6" value={editingTemplate?.content || ''} onChange={(e) => setEditingTemplate(prev => ({ ...prev!, content: e.target.value }))} />
                </div>
                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100">
                   <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase text-slate-900">Primary Default Node</p>
                      <p className="text-[9px] font-medium text-slate-400">Automatically apply this template to new documents in this group.</p>
                   </div>
                   <Switch checked={editingTemplate?.isDefault || false} onCheckedChange={(v) => setEditingTemplate(prev => ({ ...prev!, isDefault: v }))} />
                </div>
             </div>
          </ScrollArea>
          <DialogFooter className="p-8 bg-slate-50 border-t flex justify-end gap-4 rounded-b-[2.5rem]">
             <Button variant="ghost" disabled={isSavingTemplate} className="h-14 px-10 rounded-xl font-bold uppercase text-[10px]" onClick={() => setIsTemplateModalOpen(false)}>Discard</Button>
             <Button disabled={isSavingTemplate} className="h-14 px-16 bg-[#001F3D] text-white rounded-xl font-bold uppercase text-[10px] shadow-xl flex gap-3" onClick={handleSaveTemplate}>
                {isSavingTemplate ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                SAVE TERMS
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSequenceModalOpen} onOpenChange={setIsSequenceModalOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2.5rem] p-10">
          <DialogHeader className="mb-8">
            <div className="p-4 bg-primary/10 rounded-2xl w-fit mb-4">
              <Hash className="h-8 w-8 text-primary" />
            </div>
            <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Sequence Protocol</DialogTitle>
          </DialogHeader>

          {sequenceFormData && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Prefix</Label>
                  <Input 
                    placeholder="e.g. QT" 
                    className="h-12 bg-slate-50 border-none rounded-xl font-black uppercase text-sm shadow-inner"
                    value={sequenceFormData.prefix}
                    onChange={(e) => setSequenceFormData({...sequenceFormData, prefix: e.target.value.toUpperCase()})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Number Padding</Label>
                  <Input 
                    type="number" 
                    placeholder="3" 
                    className="h-12 bg-slate-50 border-none rounded-xl font-bold text-sm shadow-inner"
                    value={sequenceFormData.length}
                    onChange={(e) => setSequenceFormData({...sequenceFormData, length: parseInt(e.target.value) || 3})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Starting Serial</Label>
                  <Input 
                    type="number" 
                    placeholder="1" 
                    className="h-12 bg-slate-50 border-none rounded-xl font-bold text-sm shadow-inner"
                    value={sequenceFormData.startingNumber}
                    onChange={(e) => setSequenceFormData({...sequenceFormData, startingNumber: parseInt(e.target.value) || 1})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 ml-1">Current Node</Label>
                  <Input 
                    readOnly
                    className="h-12 bg-slate-100 border-none rounded-xl font-black font-code text-sm text-slate-400"
                    value={sequenceFormData.currentNumber}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase text-[10px]" onClick={() => setIsSequenceModalOpen(false)}>Abort</Button>
                <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-2xl font-black uppercase text-[10px] shadow-2xl" onClick={handleSaveSequence}>Save Protocol</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isOptionFormOpen} onOpenChange={setIsOptionFormOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2.5rem] p-10">
          <DialogHeader className="mb-8">
            <div className="p-4 bg-primary/10 rounded-2xl w-fit mb-4">
              <PlusCircle className="h-8 w-8 text-primary" />
            </div>
            <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Dropdown Option</DialogTitle>
          </DialogHeader>

          {editingOption && (
            <div className="space-y-8">
               <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500">Option Label *</Label>
                  <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold uppercase" value={editingOption.label} onChange={(e) => setEditingOption({...editingOption, label: e.target.value})} />
               </div>
               <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500">Value Code (RW, MLD, etc.) *</Label>
                  <Input className="h-12 bg-slate-50 border-none rounded-xl font-black font-code uppercase" value={editingOption.value} onChange={(e) => setEditingOption({...editingOption, value: e.target.value})} />
               </div>
               <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase text-slate-500">Display Order</Label>
                    <Input type="number" className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={editingOption.displayOrder} onChange={(e) => setEditingOption({...editingOption, displayOrder: parseInt(e.target.value) || 0})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase text-slate-500">Status</Label>
                    <Select value={editingOption.status} onValueChange={(v: any) => setEditingOption({...editingOption, status: v})}>
                       <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl font-bold uppercase">
                          <SelectValue />
                       </SelectTrigger>
                       <SelectContent className="rounded-xl">
                          <SelectItem value="Active" className="text-[10px] font-bold uppercase py-2">ACTIVE</SelectItem>
                          <SelectItem value="Inactive" className="text-[10px] font-bold uppercase py-2">INACTIVE</SelectItem>
                       </SelectContent>
                    </Select>
                  </div>
               </div>

               <div className="flex gap-4 pt-4">
                  <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-black uppercase text-[10px]" onClick={() => setIsOptionFormOpen(false)}>Abort</Button>
                  <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-2xl font-black uppercase text-[10px] shadow-2xl" onClick={handleSaveOption}>Save Option</Button>
               </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
