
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
  FileSignature
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SystemUser, PermissionLevel, UISettings, ViewType, NumberSeries, BillingTemplate, AuditLog } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn, getFinancialYear, formatDocNumber } from '@/lib/utils';
import { UserManagement } from '@/modules/administration/user-management';
import placeholderImages from '@/app/lib/placeholder-images.json';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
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
import { ScrollArea } from '@/components/ui/scroll-area';

const IMAGE_SIZE_LIMIT = 200000;

function PieChart({ className }: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
  );
}

function Wallet({ className }: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>
  );
}

const ACCESS_NODES: { id: ViewType | string; label: string; category: string; icon: any }[] = [
  { id: 'overview', label: 'Command Matrix', category: 'Functional Hub', icon: LayoutGrid },
  { id: 'analytics', label: 'Analytics Dashboard', category: 'Functional Hub', icon: LineChart },
  { id: 'activity', label: 'Performance Center', category: 'Functional Hub', icon: Activity },
  { id: 'customer-master', label: 'Customer Master', category: 'Functional Hub', icon: Building2 },
  { id: 'vendor-master', label: 'Vendor Master', category: 'Functional Hub', icon: Truck },
  { id: 'product-master', label: 'Product Registry', category: 'Functional Hub', icon: Box },
  { id: 'quotation', label: 'Quotation Ledger', category: 'Functional Hub', icon: FileText },
  { id: 'sale-invoice', label: 'Sales Invoice Ledger', category: 'Functional Hub', icon: Receipt },
  { id: 'purchase-order', label: 'Purchase Order Ledger', category: 'Functional Hub', icon: PackageCheck },
  { id: 'orders', label: 'Work Orders', category: 'Functional Hub', icon: ShoppingCart },
  { id: 'production-planner', label: 'Production Planner', category: 'Functional Hub', icon: Factory },
  { id: 'gantt', label: 'Visual Timeline', category: 'Functional Hub', icon: Calendar },
  { id: 'quality', label: 'Quality Control', category: 'Functional Hub', icon: ShieldCheck },
  { id: 'inventory', label: 'Stock Ledger', category: 'Functional Hub', icon: Boxes },
  { id: 'hr', label: 'Employee Management', category: 'Functional Hub', icon: Users },
  { id: 'settings', label: 'Control Center', category: 'Functional Hub', icon: Settings },
  { id: 'dash-billing', label: 'Widget: Monthly Billing', category: 'Dashboard Matrix', icon: TrendingUp },
  { id: 'dash-outstanding', label: 'Widget: Outstanding Collection', category: 'Dashboard Matrix', icon: Landmark },
  { id: 'dash-po', label: 'Widget: Customer PO Value', category: 'Dashboard Matrix', icon: Receipt },
  { id: 'dash-machine', label: 'Widget: Asset OEE', category: 'Dashboard Matrix', icon: Cpu },
  { id: 'dash-production', label: 'Widget: Production Achievement', category: 'Dashboard Matrix', icon: Factory },
  { id: 'dash-health', label: 'Widget: Business Health', category: 'Dashboard Matrix', icon: Activity },
  { id: 'dash-ai', label: 'Widget: AI Insights', category: 'Dashboard Matrix', icon: BrainCircuit },
  { id: 'dash-alerts', label: 'Widget: Alert Command', category: 'Dashboard Matrix', icon: Bell },
  { id: 'dash-approvals', label: 'Widget: Quick Approvals', category: 'Dashboard Matrix', icon: UserCheck },
  { id: 'report-financial', label: 'Report: Financial Liquidity', category: 'Reports Matrix', icon: FileBarChart },
  { id: 'report-quality', label: 'Report: Quality Audit', category: 'Reports Matrix', icon: ShieldCheck },
  { id: 'report-production', label: 'Report: Yield Analysis', category: 'Reports Matrix', icon: Factory },
  { id: 'report-dispatch', label: 'Report: Dispatch Ledger', category: 'Reports Matrix', icon: PackageCheck },
  { id: 'report-machine', label: 'Report: Machine Load', category: 'Reports Matrix', icon: Cpu },
  { id: 'report-training', label: 'Report: Training Matrix', category: 'Reports Matrix', icon: GraduationCap },
  { id: 'report-management', label: 'Report: Management Summary', category: 'Reports Matrix', icon: PieChart },
  { id: 'data-financial', label: 'Data: Institutional Financials', category: 'Data Matrix', icon: DollarSign },
  { id: 'data-payroll', label: 'Data: Payroll Details', category: 'Data Matrix', icon: Landmark },
  { id: 'data-vendor-fin', label: 'Data: Vendor Balances', category: 'Data Matrix', icon: Truck },
  { id: 'data-machine-cost', label: 'Data: Asset Cost Centers', category: 'Data Matrix', icon: Settings2 },
  { id: 'data-quality', label: 'Data: Non-Compliance Logs', category: 'Data Matrix', icon: ShieldAlert },
  { id: 'auth-quotation', label: 'Auth: Quotation Release', category: 'Authorization Matrix', icon: FileCheck },
  { id: 'auth-po', label: 'Auth: Customer PO Commit', category: 'Authorization Matrix', icon: ShoppingCart },
  { id: 'auth-wo', label: 'Auth: Work Order Protocol', category: 'Authorization Matrix', icon: Target },
  { id: 'auth-dispatch', label: 'Auth: Dispatch Authorization', category: 'Authorization Matrix', icon: Truck },
  { id: 'auth-invoice', label: 'Auth: Invoice Certification', category: 'Authorization Matrix', icon: Receipt },
  { id: 'auth-payment', label: 'Auth: Payment Settlement', category: 'Authorization Matrix', icon: Wallet },
  { id: 'auth-quality', label: 'Auth: Quality Release', category: 'Authorization Matrix', icon: ShieldCheck },
  { id: 'perf-center', label: 'Performance Center Access', category: 'Accountability Matrix', icon: Activity },
  { id: 'perf-logs', label: 'Employee Work Logs', category: 'Accountability Matrix', icon: ClipboardList },
  { id: 'perf-attendance', label: 'Attendance Records', category: 'Accountability Matrix', icon: CalendarDays },
  { id: 'perf-training', label: 'Training & Skill Matrix', category: 'Accountability Matrix', icon: GraduationCap },
  { id: 'perf-metrics', label: 'Contribution Metrics', category: 'Accountability Matrix', icon: Target },
];

const MACHINE_ACCESS_LIST = ["VMC", "CNC Turning", "Surface Grinding", "VMM"];

const DEPARTMENTS = [
  "Admin", "Marketing", "R&D", "Design", "Engineering", "Tool Room", "Quality", "Production", "Accounts"
];

const DOCUMENT_NUMBERING_TYPES = [
  { id: 'quotation', label: 'Quotation', prefix: 'QT' },
  { id: 'invoice', label: 'Sales Invoice', prefix: 'INV' },
  { id: 'proforma', label: 'Proforma Invoice', prefix: 'PI' },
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
  auditLogs: AuditLog[];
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
  const [matrixPermissions, setMatrixPermissions] = useState<Record<string, PermissionLevel>>({});

  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<BillingTemplate>>({ name: '', content: '', type: 'note' });
  
  const [isSeriesDialogOpen, setIsSeriesDialogOpen] = useState(false);
  const [editingSeriesType, setEditingSeriesType] = useState<string | null>(null);
  const [seriesForm, setSeriesForm] = useState<NumberSeries>(DEFAULT_NUMBER_SERIES);

  const templatesQuery = useMemoFirebase(() => collection(db, 'billing_templates'), [db]);
  const { data: allTemplates } = useCollection<BillingTemplate>(templatesQuery);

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
      }
    }
  }, [selectedMatrixUserId, users]);

  const handleUpdatePersonal = () => {
    let updated: Partial<SystemUser>;
    if (currentUserData) {
      updated = {
        ...currentUserData,
        ...personalInfo,
        name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim()
      };
    } else if (isMasterAdmin) {
      updated = {
        id: 'admin-master-node',
        username: 'admin',
        ...personalInfo,
        name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim(),
        role: 'Master Admin',
        dept: personalInfo.dept,
        permissions: {},
        lastLogin: new Date().toISOString(),
        status: 'active'
      };
    } else return;

    if (isMasterAdmin) {
      updated.uiSettings = { ...localUI };
      onUpdateUISettings(localUI);
    }
    onSaveUser(updated as SystemUser);
    toast({ title: "Identity Updated" });
  };

  const updateLocalUIField = (key: keyof UISettings, value: any) => {
    setLocalUI(prev => ({ ...prev, [key]: value }));
  };

  const handleCommitUISettings = () => {
    onUpdateUISettings(localUI);
    let targetAdmin = masterAdminRecord || users.find(u => u.name?.toLowerCase() === 'master admin') || currentUserData;
    if (targetAdmin) {
      onSaveUser({ ...targetAdmin, uiSettings: { ...localUI } });
      toast({ title: "Institutional Branding Committed" });
    }
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => setPersonalInfo(prev => ({ ...prev, image: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => updateLocalUIField('brandLogo', reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size < IMAGE_SIZE_LIMIT) {
      const reader = new FileReader();
      reader.onloadend = () => updateLocalUIField('signatorySignature', reader.result as string);
      reader.readAsDataURL(file);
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

  const handleSaveMatrix = () => {
    if (!selectedMatrixUserId) return;
    const user = users.find(u => u.id === selectedMatrixUserId);
    if (!user) return;
    onSaveUser({ ...user, permissions: matrixPermissions });
    toast({ title: "Access Matrix Synchronized" });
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

  const categories = Array.from(new Set(ACCESS_NODES.map(n => n.category)));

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
          <button 
            onClick={() => updateLocalUIField('theme', 'light')}
            className={cn("h-10 px-6 rounded-xl font-bold uppercase text-[9px] tracking-widest flex items-center gap-2 transition-all", localUI.theme === 'light' ? "bg-white text-primary shadow-md" : "text-slate-400")}
          >
            <Sun className="h-3.5 w-3.5" /> LIGHT MODE
          </button>
          <button 
            onClick={() => updateLocalUIField('theme', 'dark')}
            className={cn("h-10 px-6 rounded-xl font-bold uppercase text-[9px] tracking-widest flex items-center gap-2 transition-all", localUI.theme === 'dark' ? "bg-primary text-card shadow-md" : "text-slate-400")}
          >
            <Moon className="h-3.5 w-3.5" /> DARK MODE
          </button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-slate-100 p-1.5 rounded-full mb-10 h-14 inline-flex border border-slate-200 shadow-sm gap-2">
          <TabsTrigger value="profile" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">MY IDENTITY</TabsTrigger>
          {isMasterAdmin && (
            <>
              <TabsTrigger value="users" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">IDENTITY LEDGER</TabsTrigger>
              <TabsTrigger value="access-matrix" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">ACCESS MATRIX</TabsTrigger>
              <TabsTrigger value="numbering" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">SEQUENCE MATRIX</TabsTrigger>
              <TabsTrigger value="templates" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">TEMPLATES</TabsTrigger>
              <TabsTrigger value="audit" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">AUDIT TRAIL</TabsTrigger>
              <TabsTrigger value="ui" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">BRANDING</TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="profile" className="m-0 max-w-5xl">
          <Card className="p-10 border-slate-200 dark:border-border bg-white dark:bg-card shadow-2xl rounded-[2.5rem] space-y-12">
             <div className="flex items-center gap-6">
               <div className="relative">
                 <div className="h-24 w-24 rounded-3xl bg-slate-100 flex items-center justify-center border-4 border-white shadow-lg overflow-hidden">
                   {personalInfo.image ? <img src={personalInfo.image} className="h-full w-full object-cover" /> : <User className="h-10 w-10 text-slate-300" />}
                 </div>
                 <input type="file" id="profile-upload" className="hidden" accept="image/*" onChange={handleProfileImageUpload} />
                 <label htmlFor="profile-upload" className="absolute -bottom-2 -right-2 h-8 w-8 bg-primary text-white rounded-xl shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform border-2 border-white"><Camera className="h-4 w-4" /></label>
               </div>
               <div>
                 <h3 className="text-2xl font-display font-bold text-[#001F3D] dark:text-white uppercase">{currentUserData?.name || 'Master Admin'}</h3>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{currentUserData?.role || 'Master Admin'} • {currentUserData?.dept || 'Admin'}</p>
               </div>
             </div>
             <div className="grid grid-cols-2 gap-10">
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">FIRST NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-xl" value={personalInfo.firstName} onChange={(e)=>setPersonalInfo({...personalInfo, firstName: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">LAST NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-xl" value={personalInfo.lastName} onChange={(e)=>setPersonalInfo({...personalInfo, lastName: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">EMAIL IDENTITY</Label><Input className="h-12 bg-slate-50 border-none rounded-xl" value={personalInfo.email} onChange={(e)=>setPersonalInfo({...personalInfo, email: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">DEPARTMENT</Label><Select value={personalInfo.dept} onValueChange={(val)=>setPersonalInfo({...personalInfo, dept: val})}><SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl"><SelectValue /></SelectTrigger><SelectContent className="rounded-xl">{DEPARTMENTS.map(d=><SelectItem key={d} value={d} className="text-[10px] font-bold uppercase">{d}</SelectItem>)}</SelectContent></Select></div>
             </div>
             <Button className="h-14 bg-[#001F3D] text-white px-10 rounded-xl font-bold uppercase text-[10px] shadow-xl flex gap-3" onClick={handleUpdatePersonal}><Save className="h-4 w-4" /> SAVE IDENTITY</Button>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="m-0">
          <UserManagement users={users} onSaveUser={onSaveUser} onDeleteUser={onDeleteUser} onNavigateToDetail={onNavigateToDetail!} />
        </TabsContent>

        <TabsContent value="access-matrix" className="m-0 space-y-10">
          <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-6">
             <div className="flex items-center gap-4">
                <div className="p-3 bg-[#001F3D] dark:bg-primary rounded-xl text-white dark:text-card shadow-lg"><ShieldCheck className="h-6 w-6" /></div>
                <div>
                   <h3 className="text-xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight">Access Matrix Hub</h3>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Select identity to govern operational nodes.</p>
                </div>
             </div>
             <div className="flex items-center gap-4 w-full md:w-auto">
                <Select value={selectedMatrixUserId || ''} onValueChange={setSelectedMatrixUserId}>
                   <SelectTrigger className="w-full md:w-64 h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-inner">
                      <SelectValue placeholder="Identify Personnel..." />
                   </SelectTrigger>
                   <SelectContent className="rounded-xl border-slate-100 dark:border-border shadow-2xl">
                      {users.map(u => (
                        <SelectItem key={u.id} value={u.id} className="text-[10px] font-bold uppercase py-2">{u.name} ({u.role})</SelectItem>
                      ))}
                   </SelectContent>
                </Select>
                {selectedMatrixUserId && (
                  <Button className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-8 font-bold uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={handleSaveMatrix}>
                    <Save className="h-4 w-4" /> COMMIT ACCESS
                  </Button>
                )}
             </div>
          </Card>

          {selectedMatrixUserId ? (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
              {categories.map((cat) => (
                <Card key={cat} className="overflow-hidden border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem]">
                  <div className="bg-slate-50/50 dark:bg-slate-900/10 p-6 border-b border-slate-100 dark:border-border flex items-center justify-between">
                    <h3 className="text-[11px] font-bold text-[#001F3D] dark:text-white uppercase tracking-[0.2em]">{cat}</h3>
                    <Badge variant="outline" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-border text-slate-400 text-[8px] font-bold px-3 uppercase tracking-tighter">GATED_NODES</Badge>
                  </div>
                  <Table>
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
                              <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded-lg text-slate-400"><node.icon className="h-4 w-4" /></div>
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
            </div>
          ) : (
            <div className="h-[400px] flex flex-col items-center justify-center opacity-30 text-center border-4 border-dashed border-slate-200 dark:border-border rounded-[3rem]">
               <ShieldAlert className="h-16 w-16 mb-6 text-slate-300" />
               <h4 className="text-xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight">Identity Required</h4>
               <p className="text-xs text-slate-400 mt-2 max-w-xs mx-auto">Select a personnel identity from the ledger above to initialize the access matrix protocol.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="numbering" className="m-0 space-y-8">
           <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2.5rem]">
              <div className="p-8 border-b bg-slate-50/50 flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary rounded-xl text-white shadow-lg shadow-primary/20"><Hash className="h-6 w-6" /></div>
                    <div>
                       <h3 className="text-xl font-display font-black text-[#001F3D] uppercase">Document Serial Management</h3>
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Current Governance Period: {currentFY}</p>
                    </div>
                 </div>
              </div>
              <Table>
                 <TableHeader className="bg-slate-50">
                    <TableRow>
                       <TableHead className="px-8 py-5 text-[9px] font-black uppercase text-slate-400">Document Type</TableHead>
                       <TableHead className="text-[9px] font-black uppercase text-slate-400">Prefix</TableHead>
                       <TableHead className="text-center text-[9px] font-black uppercase text-slate-400">Serial Range</TableHead>
                       <TableHead className="text-center text-[9px] font-black uppercase text-slate-400">Preview (Next)</TableHead>
                       <TableHead className="text-right px-8 w-24"></TableHead>
                    </TableRow>
                 </TableHeader>
                 <TableBody>
                    {DOCUMENT_NUMBERING_TYPES.map(type => {
                      const seriesKey = `${type.id}_${currentFY}`;
                      const series = localUI.numberSeries?.[seriesKey] || { ...DEFAULT_NUMBER_SERIES, prefix: type.prefix };
                      return (
                        <TableRow key={type.id} className="h-20 border-b border-slate-50 hover:bg-slate-50">
                           <TableCell className="px-8 font-bold text-slate-700 uppercase">{type.label}</TableCell>
                           <TableCell><Badge variant="outline" className="font-code font-bold bg-slate-50 border-slate-100 text-primary">{series.prefix}</Badge></TableCell>
                           <TableCell className="text-center font-code text-xs font-bold text-slate-400">
                             {series.startingNumber} &rarr; {(series.currentNumber + 1)}
                           </TableCell>
                           <TableCell className="text-center">
                              <Badge className="bg-[#001F3D] text-white border-none font-code font-bold uppercase px-3 py-1">
                                 {formatDocNumber(series.prefix, series.currentNumber + 1, series.length, currentFY)}
                              </Badge>
                           </TableCell>
                           <TableCell className="text-right px-8">
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-300 hover:text-primary rounded-xl" onClick={() => handleSeriesEditOpen(type.id, type.prefix)}>
                                 <Edit3 className="h-4 w-4" />
                              </Button>
                           </TableCell>
                        </TableRow>
                      );
                    })}
                 </TableBody>
              </Table>
           </Card>
        </TabsContent>

        <TabsContent value="templates" className="m-0 space-y-10">
           <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem] space-y-8">
              <div className="flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg"><FileText className="h-6 w-6" /></div>
                    <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase">Commercial Templates</h3>
                 </div>
                 <div className="flex gap-3">
                    <Button variant="outline" className="rounded-none h-10 px-6 font-bold uppercase text-[9px]" onClick={() => handleOpenTemplate('note')}><Plus className="h-4 w-4 mr-2" /> NEW NOTE</Button>
                    <Button variant="outline" className="rounded-none h-10 px-6 font-bold uppercase text-[9px]" onClick={() => handleOpenTemplate('terms')}><Plus className="h-4 w-4 mr-2" /> NEW TERM</Button>
                 </div>
              </div>
              <Table>
                 <TableBody>
                    {allTemplates?.map(template => (
                      <TableRow key={template.id} className="h-16 border-b border-slate-50 group hover:bg-slate-50">
                         <TableCell className="px-8"><span className="text-sm font-black uppercase text-[#001F3D]">{template.name}</span></TableCell>
                         <TableCell><Badge variant="outline" className="text-[8px] font-bold uppercase">{template.type}</Badge></TableCell>
                         <TableCell className="text-right px-8">
                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                               <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-primary" onClick={() => handleOpenTemplate(template.type as any, template)}><Edit3 className="h-4 w-4" /></Button>
                               <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500" onClick={() => deleteDocumentNonBlocking(doc(db, 'billing_templates', template.id))}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                         </TableCell>
                      </TableRow>
                    ))}
                 </TableBody>
              </Table>
           </Card>
        </TabsContent>

        <TabsContent value="audit" className="m-0 space-y-10">
           <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-[2rem]">
              <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg"><History className="h-6 w-6" /></div>
                    <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Institutional Audit Ledger</h3>
                 </div>
              </div>
              <Table>
                <TableBody>
                   {auditLogs?.map(log => (
                     <TableRow key={log.id} className="h-16 border-b border-slate-50 hover:bg-slate-50/30">
                        <TableCell className="px-8 font-code text-[10px] font-bold text-slate-400">{new Date(log.timestamp).toLocaleString()}</TableCell>
                        <TableCell><span className="text-[11px] font-bold text-slate-700 uppercase">{log.user}</span></TableCell>
                        <TableCell><Badge variant="outline" className="text-[8px] font-black uppercase border-primary/20 text-primary bg-primary/5">{log.action}</Badge></TableCell>
                        <TableCell><span className="text-[11px] font-medium text-slate-500 italic">"{log.details}"</span></TableCell>
                     </TableRow>
                   ))}
                </TableBody>
              </Table>
           </Card>
        </TabsContent>

        <TabsContent value="ui" className="m-0 space-y-10 pb-32">
          <div className="max-w-5xl space-y-10">
            {/* SECTION 1: COMPANY IDENTITY */}
            <Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white">
              <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 01: COMPANY IDENTITY</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                <div className="md:col-span-4 space-y-4">
                   <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">INSTITUTIONAL LOGO</Label>
                   <div className="relative group w-48 h-48 bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">
                      {localUI.brandLogo ? (
                        <img src={localUI.brandLogo} className="max-h-full max-w-full object-contain p-2" />
                      ) : (
                        <ImageIcon className="h-10 w-10 text-slate-200" />
                      )}
                      <input type="file" id="logo-upload-branding" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                      <label htmlFor="logo-upload-branding" className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer">
                         <Upload className="h-6 w-6 text-white mb-2" />
                         <span className="text-[8px] font-black text-white uppercase">Replace Logo</span>
                      </label>
                   </div>
                </div>
                <div className="md:col-span-8 space-y-6">
                   <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500">COMPANY NAME</Label>
                      <Input className="h-12 bg-slate-50 border-none rounded-none font-black text-xs uppercase" value={localUI.erpCompanyName || ''} onChange={(e) => updateLocalUIField('erpCompanyName', e.target.value)} />
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500">COMPANY TAGLINE</Label>
                      <Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.erpTagline || ''} onChange={(e) => updateLocalUIField('erpTagline', e.target.value)} />
                   </div>
                </div>
              </div>
            </Card>

            {/* SECTION 2: REGISTERED COMPANY INFORMATION */}
            <Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white">
              <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 02: REGISTERED COMPANY INFORMATION</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="md:col-span-2 space-y-2">
                    <Label className="text-[10px] font-bold uppercase text-slate-500">COMPANY ADDRESS</Label>
                    <Textarea className="bg-slate-50 border-none rounded-none text-xs font-medium" value={localUI.erpAddress || ''} onChange={(e) => updateLocalUIField('erpAddress', e.target.value)} />
                 </div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">CITY</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpCity || ''} onChange={(e) => updateLocalUIField('erpCity', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">STATE</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpState || ''} onChange={(e) => updateLocalUIField('erpState', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">PIN CODE</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold font-code" value={localUI.erpPinCode || ''} onChange={(e) => updateLocalUIField('erpPinCode', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">COUNTRY</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpCountry || ''} onChange={(e) => updateLocalUIField('erpCountry', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">GSTIN</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-black font-code uppercase" value={localUI.erpGstNumber || ''} onChange={(e) => updateLocalUIField('erpGstNumber', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">PAN NUMBER</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-black font-code uppercase" value={localUI.erpPanNumber || ''} onChange={(e) => updateLocalUIField('erpPanNumber', e.target.value)} /></div>
              </div>
            </Card>

            {/* SECTION 3: CONTACT INFORMATION */}
            <Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white">
              <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 03: CONTACT INFORMATION</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">MOBILE NUMBER</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold" value={localUI.erpContactNumber || ''} onChange={(e) => updateLocalUIField('erpContactNumber', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">SECONDARY CONTACT</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold" value={localUI.erpSecondaryContact || ''} onChange={(e) => updateLocalUIField('erpSecondaryContact', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">EMAIL ADDRESS</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold" value={localUI.erpEmail || ''} onChange={(e) => updateLocalUIField('erpEmail', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">WEBSITE</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold lowercase" value={localUI.erpWebsite || ''} onChange={(e) => updateLocalUIField('erpWebsite', e.target.value)} /></div>
              </div>
            </Card>

            {/* SECTION 4: BANKING INFORMATION */}
            <Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white">
              <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 04: BANKING INFORMATION</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">BANK NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpBankName || ''} onChange={(e) => updateLocalUIField('erpBankName', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">ACCOUNT HOLDER NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.erpBankAccountHolder || ''} onChange={(e) => updateLocalUIField('erpBankAccountHolder', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">ACCOUNT NUMBER</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold font-code" value={localUI.erpBankAccountNumber || ''} onChange={(e) => updateLocalUIField('erpBankAccountNumber', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">IFSC CODE</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold font-code uppercase" value={localUI.erpBankIFSC || ''} onChange={(e) => updateLocalUIField('erpBankIFSC', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">BRANCH NAME</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold uppercase" value={localUI.erpBankBranch || ''} onChange={(e) => updateLocalUIField('erpBankBranch', e.target.value)} /></div>
                 <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">UPI IDENTIFIER</Label><Input className="h-12 bg-slate-50 border-none rounded-none text-xs font-bold" value={localUI.erpBankUPI || ''} onChange={(e) => updateLocalUIField('erpBankUPI', e.target.value)} /></div>
              </div>
            </Card>

            {/* SECTION 5: AUTHORIZED SIGNATORY */}
            <Card className="p-8 border-slate-200 shadow-xl rounded-none space-y-8 bg-white">
              <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-widest">SECTION 05: AUTHORIZED SIGNATORY</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                <div className="md:col-span-4 space-y-4">
                   <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">SIGNATURE IMAGE</Label>
                   <div className="relative group w-48 h-24 bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">
                      {localUI.signatorySignature ? (
                        <img src={localUI.signatorySignature} className="max-h-full max-w-full object-contain p-2" />
                      ) : (
                        <FileSignature className="h-8 w-8 text-slate-200" />
                      )}
                      <input type="file" id="sig-upload-branding" className="hidden" accept="image/*" onChange={handleSignatureUpload} />
                      <label htmlFor="sig-upload-branding" className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer">
                         <Upload className="h-5 w-5 text-white mb-1" />
                         <span className="text-[7px] font-black text-white uppercase">Upload Signature</span>
                      </label>
                   </div>
                </div>
                <div className="md:col-span-8 space-y-6">
                   <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                         <Label className="text-[10px] font-bold uppercase text-slate-500">SIGNATORY NAME</Label>
                         <Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.signatoryName || ''} onChange={(e) => updateLocalUIField('signatoryName', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                         <Label className="text-[10px] font-bold uppercase text-slate-500">DESIGNATION</Label>
                         <Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs uppercase" value={localUI.signatoryDesignation || ''} onChange={(e) => updateLocalUIField('signatoryDesignation', e.target.value)} />
                      </div>
                   </div>
                </div>
              </div>
            </Card>

            {/* SECTION 6: COMMIT */}
            <div className="flex justify-end pt-10">
              <Button className="h-16 bg-emerald-600 hover:bg-emerald-700 text-white px-20 rounded-none font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl flex gap-4 transition-all" onClick={handleCommitUISettings}>
                <Save className="h-5 w-5" /> COMMIT INSTITUTIONAL BRANDING
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isSeriesDialogOpen} onOpenChange={setIsSeriesDialogOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-[2rem] p-10">
           <DialogHeader className="mb-8">
              <div className="p-3 bg-primary/10 rounded-xl w-fit mb-4"><Hash className="h-6 w-6 text-primary" /></div>
              <DialogTitle className="text-2xl font-display font-black text-[#001F3D] uppercase">Sequence Configuration</DialogTitle>
              <DialogDescription className="text-[10px] font-bold uppercase text-slate-400">Governing next allocation for: {editingSeriesType}</DialogDescription>
           </DialogHeader>
           <div className="space-y-8">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">Prefix Identifier</Label><Input className="h-12 bg-slate-50 border-none uppercase font-bold" value={seriesForm.prefix} onChange={(e)=>setSeriesForm({...seriesForm, prefix: e.target.value.toUpperCase()})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">Next Serial Number</Label><Input type="number" className="h-12 bg-slate-50 border-none font-bold" value={seriesForm.currentNumber + 1} onChange={(e)=>setSeriesForm({...seriesForm, currentNumber: Math.max(0, parseInt(e.target.value) - 1)})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">Min. Serial Digits</Label><Input type="number" className="h-12 bg-slate-50 border-none font-bold" value={seriesForm.length} onChange={(e)=>setSeriesForm({...seriesForm, length: Math.max(1, parseInt(e.target.value))})} /></div>
                <div className="space-y-2">
                   <Label className="text-[10px] font-bold uppercase text-slate-500">FY Format</Label>
                   <Select value={seriesForm.fyFormat} onValueChange={(v: any)=>setSeriesForm({...seriesForm, fyFormat: v})}>
                      <SelectTrigger className="h-12 bg-slate-50 border-none"><SelectValue /></SelectTrigger>
                      <SelectContent className="rounded-xl"><SelectItem value="YY-YY">YY-YY (26-27)</SelectItem><SelectItem value="YYYY">YYYY (2026)</SelectItem><SelectItem value="NONE">No Year Prefix</SelectItem></SelectContent>
                   </Select>
                </div>
              </div>
              <div className="p-6 bg-blue-50 border border-blue-100 rounded-2xl flex flex-col gap-2">
                 <span className="text-[9px] font-bold text-blue-400 uppercase tracking-widest">Protocol Preview:</span>
                 <span className="text-xl font-code font-black text-[#001F3D]">{formatDocNumber(seriesForm.prefix, seriesForm.currentNumber + 1, seriesForm.length, currentFY)}</span>
              </div>
              <div className="flex gap-4 pt-6">
                 <Button variant="ghost" className="flex-1 h-14 rounded-xl uppercase font-bold text-[10px]" onClick={()=>setIsSeriesDialogOpen(false)}>Abort</Button>
                 <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-xl font-bold uppercase text-[10px]" onClick={handleSaveSeries}>Commit Sequence</Button>
              </div>
           </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="max-w-2xl bg-white border-none shadow-2xl rounded-[2rem] p-10">
           <DialogHeader className="mb-8">
              <div className="p-3 bg-primary/10 rounded-xl w-fit mb-4"><FileText className="h-6 w-6 text-primary" /></div>
              <DialogTitle className="text-2xl font-display font-black text-[#001F3D] uppercase">Commercial Template Protocol</DialogTitle>
           </DialogHeader>
           <div className="space-y-6">
              <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">Template Identifier</Label><Input className="h-12 bg-slate-50 border-none font-bold" value={templateForm.name} onChange={(e)=>setTemplateForm({...templateForm, name: e.target.value})} /></div>
              <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500">Template Logic (Content)</Label><Textarea className="min-h-[200px] bg-slate-50 border-none rounded-2xl font-medium" value={templateForm.content} onChange={(e)=>setTemplateForm({...templateForm, content: e.target.value})} /></div>
              <div className="flex gap-4 pt-6">
                 <Button variant="ghost" className="flex-1 h-14 rounded-xl uppercase font-bold text-[10px]" onClick={()=>setIsTemplateDialogOpen(false)}>Abort</Button>
                 <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-xl font-bold uppercase text-[10px]" onClick={handleSaveTemplate}>Save Template Node</Button>
              </div>
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
