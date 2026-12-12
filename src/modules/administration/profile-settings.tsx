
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
  Landmark,
  Trash2,
  Globe,
  Upload,
  Layout,
  DollarSign,
  Sun,
  Moon,
  FileBarChart,
  UserCheck,
  Bell,
  Activity,
  FileCheck,
  TrendingUp,
  ImageIcon,
  ShieldAlert,
  Search,
  Filter,
  X,
  Kanban,
  FileText,
  Target,
  PackageCheck,
  CalendarDays,
  Contact,
  TextCursorInput,
  Plus
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SystemUser, PermissionLevel, UISettings, ViewType, NumberSeries, BillingTemplate } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { UserManagement } from '@/modules/administration/user-management';
import placeholderImages from '@/app/lib/placeholder-images.json';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { useFirestore, setDocumentNonBlocking, deleteDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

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
  // FUNCTIONAL HUB (Sidebar & Modules)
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

  // DASHBOARD MATRIX (Widgets)
  { id: 'dash-billing', label: 'Widget: Monthly Billing', category: 'Dashboard Matrix', icon: TrendingUp },
  { id: 'dash-outstanding', label: 'Widget: Outstanding Collection', category: 'Dashboard Matrix', icon: Landmark },
  { id: 'dash-po', label: 'Widget: Customer PO Value', category: 'Dashboard Matrix', icon: Receipt },
  { id: 'dash-machine', label: 'Widget: Asset OEE', category: 'Dashboard Matrix', icon: Cpu },
  { id: 'dash-production', label: 'Widget: Production Achievement', category: 'Dashboard Matrix', icon: Factory },
  { id: 'dash-health', label: 'Widget: Business Health', category: 'Dashboard Matrix', icon: Activity },
  { id: 'dash-ai', label: 'Widget: AI Insights', category: 'Dashboard Matrix', icon: BrainCircuit },
  { id: 'dash-alerts', label: 'Widget: Alert Command', category: 'Dashboard Matrix', icon: Bell },
  { id: 'dash-approvals', label: 'Widget: Quick Approvals', category: 'Dashboard Matrix', icon: UserCheck },
  
  // REPORTS MATRIX
  { id: 'report-financial', label: 'Report: Financial Liquidity', category: 'Reports Matrix', icon: FileBarChart },
  { id: 'report-quality', label: 'Report: Quality Audit', category: 'Reports Matrix', icon: ShieldCheck },
  { id: 'report-production', label: 'Report: Yield Analysis', category: 'Reports Matrix', icon: Factory },
  { id: 'report-dispatch', label: 'Report: Dispatch Ledger', category: 'Reports Matrix', icon: PackageCheck },
  { id: 'report-machine', label: 'Report: Machine Load', category: 'Reports Matrix', icon: Cpu },
  { id: 'report-training', label: 'Report: Training Matrix', category: 'Reports Matrix', icon: GraduationCap },
  { id: 'report-management', label: 'Report: Management Summary', category: 'Reports Matrix', icon: PieChart },

  // DATA VISIBILITY MATRIX
  { id: 'data-financial', label: 'Data: Institutional Financials', category: 'Data Matrix', icon: DollarSign },
  { id: 'data-payroll', label: 'Data: Payroll Details', category: 'Data Matrix', icon: Landmark },
  { id: 'data-vendor-fin', label: 'Data: Vendor Balances', category: 'Data Matrix', icon: Truck },
  { id: 'data-machine-cost', label: 'Data: Asset Cost Centers', category: 'Data Matrix', icon: Settings2 },
  { id: 'data-quality', label: 'Data: Non-Compliance Logs', category: 'Data Matrix', icon: ShieldAlert },

  // AUTHORIZATION MATRIX (Approvals)
  { id: 'auth-quotation', label: 'Auth: Quotation Release', category: 'Authorization Matrix', icon: FileCheck },
  { id: 'auth-po', label: 'Auth: Customer PO Commit', category: 'Authorization Matrix', icon: ShoppingCart },
  { id: 'auth-wo', label: 'Auth: Work Order Protocol', category: 'Authorization Matrix', icon: Target },
  { id: 'auth-dispatch', label: 'Auth: Dispatch Authorization', category: 'Authorization Matrix', icon: Truck },
  { id: 'auth-invoice', label: 'Auth: Invoice Certification', category: 'Authorization Matrix', icon: Receipt },
  { id: 'auth-payment', label: 'Auth: Payment Settlement', category: 'Authorization Matrix', icon: Wallet },
  { id: 'auth-quality', label: 'Auth: Quality Release', category: 'Authorization Matrix', icon: ShieldCheck },

  // ACCOUNTABILITY MATRIX (Performance)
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

const IMAGE_SIZE_LIMIT = 200000; // 200KB limit for base64 storage efficiency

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
  title = 'Control Center'
}: ProfileSettingsProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);

  const [localUI, setLocalUI] = useState<UISettings>(uiSettings);
  const [selectedMatrixUserId, setSelectedMatrixUserId] = useState<string | null>(null);
  const [matrixPermissions, setMatrixPermissions] = useState<Record<string, PermissionLevel>>({});

  // Template Manager States
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<BillingTemplate>>({ name: '', content: '', type: 'note' });
  const [activeTemplateTab, setActiveTemplateTab] = useState<'note' | 'terms'>('note');
  
  const templatesQuery = useMemoFirebase(() => collection(db, 'billing_templates'), [db]);
  const { data: allTemplates } = useCollection<BillingTemplate>(templatesQuery);

  const isMasterAdmin = currentUser?.toLowerCase() === 'master admin';
  const masterAdminRecord = useMemo(() => users.find(u => u.role === 'Master Admin' || u.name?.toLowerCase() === 'master admin' || u.username === 'admin'), [users]);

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
    let targetId: string;

    if (currentUserData) {
      targetId = currentUserData.id;
      updated = {
        ...currentUserData,
        ...personalInfo,
        name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim()
      };
    } else if (isMasterAdmin) {
      targetId = 'admin-master-node';
      updated = {
        id: targetId,
        username: 'admin',
        ...personalInfo,
        name: `${personalInfo.firstName} ${personalInfo.lastName}`.trim(),
        role: 'Master Admin',
        dept: personalInfo.dept,
        permissions: {},
        lastLogin: new Date().toISOString(),
        status: 'active'
      };
    } else {
      return;
    }

    if (isMasterAdmin) {
      updated.uiSettings = { ...localUI };
      onUpdateUISettings(localUI);
    }

    onSaveUser(updated as SystemUser);
    toast({ title: "SAVE DATA", description: "Identity and configuration committed to master ledger." });
  };

  const updateLocalUIField = (key: keyof UISettings, value: any) => {
    setLocalUI(prev => ({ ...prev, [key]: value }));
  };

  const handleCommitUISettings = () => {
    onUpdateUISettings(localUI);
    
    let targetAdmin = masterAdminRecord || users.find(u => u.name?.toLowerCase() === 'master admin') || currentUserData;
    
    if (!targetAdmin && isMasterAdmin) {
      targetAdmin = {
        id: 'admin-master-node',
        username: 'admin',
        firstName: 'Master',
        lastName: 'Admin',
        name: 'Master Admin',
        email: 'admin@ferocious.tech',
        role: 'Master Admin',
        dept: 'Admin',
        permissions: {},
        lastLogin: new Date().toISOString(),
        status: 'active'
      } as SystemUser;
    }
    
    if (targetAdmin) {
      const adminUpdate: SystemUser = {
        ...targetAdmin,
        uiSettings: {
          ...localUI
        }
      };
      onSaveUser(adminUpdate);
      toast({ title: "SAVE DATA", description: "Global architecture configuration committed." });
    }
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Image Matrix Overflow", description: "Please use a photo under 200KB for institutional synchronization." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPersonalInfo(prev => ({ ...prev, image: reader.result as string }));
        toast({ title: "Visual Identity Cached", description: "Identity photo initialized. Click SAVE DATA to commit." });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Image Matrix Overflow", description: "Please use a logo under 200KB for institutional synchronization." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateLocalUIField('brandLogo', reader.result as string);
        toast({ title: "Logo Metadata Cached", description: "Click SAVE DATA to synchronize branding." });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Image Matrix Overflow", description: "Please use a signature under 200KB for institutional synchronization." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateLocalUIField('signatorySignature', reader.result as string);
        toast({ title: "Signature Matrix Cached", description: "Signature initialized. Click SAVE DATA to commit." });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMatrixPermissionUpdate = (nodeId: string, level: PermissionLevel) => {
    setMatrixPermissions(prev => ({ ...prev, [nodeId]: level }));
  };

  const handleSaveMatrix = () => {
    if (!selectedMatrixUserId) return;
    const user = users.find(u => u.id === selectedMatrixUserId);
    if (!user) return;
    
    onSaveUser({ ...user, permissions: matrixPermissions });
    toast({ title: "SAVE DATA", description: `Permissions for ${user.name} committed to matrix.` });
  };

  // Template Hub Logic
  const handleOpenTemplate = (type: 'note' | 'terms', template?: BillingTemplate) => {
    if (template) {
      setTemplateForm(template);
    } else {
      setTemplateForm({ id: `TMP-${Date.now()}`, name: '', content: '', type });
    }
    setIsTemplateDialogOpen(true);
  };

  const handleSaveTemplate = () => {
    if (!templateForm.name || !templateForm.content) {
      toast({ variant: "destructive", title: "Protocol Refused", description: "Template Name and Content are mandatory." });
      return;
    }
    setDocumentNonBlocking(doc(db, 'billing_templates', templateForm.id!), templateForm, { merge: true });
    toast({ title: "Protocol Synchronized", description: `${templateForm.name} committed to master matrix.` });
    setIsTemplateDialogOpen(false);
  };

  const handleDeleteTemplate = (id: string) => {
    deleteDocumentNonBlocking(doc(db, 'billing_templates', id));
    toast({ variant: "destructive", title: "Protocol Purged", description: "Template removed from global directory." });
  };

  const handleToggleMachineLocal = (machine: string) => {
    const current = personalInfo.machineAccess || [];
    const updated = current.includes(machine) 
      ? current.filter(m => m !== machine) 
      : [...current, machine];
    setPersonalInfo(prev => ({ ...prev, machineAccess: updated }));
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
            <Sun className="h-3.5 w-3.5" /> Light Mode
          </button>
          <button 
            onClick={() => updateLocalUIField('theme', 'dark')}
            className={cn("h-10 px-6 rounded-xl font-bold uppercase text-[9px] tracking-widest flex items-center gap-2 transition-all", localUI.theme === 'dark' ? "bg-primary text-card shadow-md" : "text-slate-400")}
          >
            <Moon className="h-3.5 w-3.5" /> Dark Mode
          </button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-slate-100 p-1.5 rounded-full mb-10 h-14 inline-flex border border-slate-200 shadow-sm gap-2">
          <TabsTrigger value="profile" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
            <UserCircle className="h-3.5 w-3.5 mr-2" /> My Identity
          </TabsTrigger>
          {isMasterAdmin && (
            <>
              <TabsTrigger value="users" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                <Users className="h-3.5 w-3.5 mr-2" /> Identity Ledger
              </TabsTrigger>
              <TabsTrigger value="access-matrix" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                <ShieldCheck className="h-4 w-4 mr-2" /> Access Matrix
              </TabsTrigger>
              <TabsTrigger value="templates" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                <FileText className="h-4 w-4 mr-2" /> Commercial Template Center
              </TabsTrigger>
              <TabsTrigger value="ui" className="rounded-full px-8 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white shadow-sm transition-all">
                <Palette className="h-4 w-4 mr-2" /> Institutional Branding
              </TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="profile" className="m-0 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <Card className="lg:col-span-8 p-10 border-slate-200 dark:border-border bg-white dark:bg-card shadow-2xl rounded-[2.5rem] relative overflow-hidden">
              <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px' }} />
              <div className="relative z-10 space-y-12">
                 <div className="flex items-center gap-6">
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
                     <h3 className="text-2xl font-display font-bold text-[#001F3D] dark:text-white uppercase">{currentUserData?.name || 'Master Admin'}</h3>
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{currentUserData?.role || 'Master Admin'} • {currentUserData?.dept || 'Admin'} • ID: {currentUserData?.id || 'admin-master-node'}</p>
                   </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-3">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">First Name</Label>
                      <Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.firstName} onChange={(e)=>setPersonalInfo({...personalInfo, firstName: e.target.value})} />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Last Name</Label>
                      <Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.lastName} onChange={(e)=>setPersonalInfo({...personalInfo, lastName: e.target.value})} />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Email Identity</Label>
                      <Input className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold" value={personalInfo.email} onChange={(e)=>setPersonalInfo({...personalInfo, email: e.target.value})} />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Department</Label>
                      <Select value={personalInfo.dept} onValueChange={(val)=>setPersonalInfo({...personalInfo, dept: val})}>
                        <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {DEPARTMENTS.map(d => <SelectItem key={d} value={d} className="text-[10px] font-bold uppercase">{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Security Key</Label>
                      <div className="relative">
                        <Input type={showPassword ? "text" : "password"} className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl pr-12 font-bold" value={personalInfo.password} onChange={(e)=>setPersonalInfo({...personalInfo, password: e.target.value})} />
                        <button onClick={()=>setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Approval Limit (₹)</Label>
                      <div className="relative">
                        <Input type="number" className="h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl pl-10 font-bold" value={personalInfo.approvalLimit} onChange={(e)=>setPersonalInfo({...personalInfo, approvalLimit: Number(e.target.value)})} />
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                      </div>
                    </div>
                 </div>

                 <Button className="h-14 bg-[#001F3D] dark:bg-primary hover:bg-black dark:hover:bg-primary/90 text-white dark:text-card px-10 rounded-xl font-bold uppercase text-[10px] tracking-[0.2em] shadow-xl flex gap-3" onClick={handleUpdatePersonal}>
                   <Save className="h-4 w-4" /> SAVE DATA
                 </Button>
              </div>
            </Card>

            <div className="lg:col-span-4 space-y-8">
              <Card className="p-8 border-slate-200 dark:border-border bg-white dark:bg-card shadow-xl rounded-[2rem] space-y-6">
                 <div className="flex items-center gap-3 border-l-4 border-primary pl-4">
                    <Cpu className="h-4 w-4 text-primary" />
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#001F3D] dark:text-white">Asset Authorization</h4>
                 </div>
                 <div className="space-y-4 pt-2">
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

        {isMasterAdmin && (
          <>
            <TabsContent value="users" className="m-0">
              <UserManagement users={users} onSaveUser={onSaveUser} onDeleteUser={onDeleteUser} onNavigateToDetail={onNavigateToDetail!} />
            </TabsContent>

            <TabsContent value="access-matrix" className="m-0 space-y-10">
              <Card className="p-8 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xl rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-6">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#001F3D] dark:bg-primary rounded-xl text-white dark:text-card shadow-lg"><ShieldCheck className="h-6 w-6" /></div>
                    <div>
                       <h3 className="text-xl font-display font-bold text-[#001F3D] dark:text-white uppercase tracking-tight">Access Matrix Hub</h3>
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Single authority for ERP governance and visibility.</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-4 w-full md:w-auto">
                    <Select value={selectedMatrixUserId || ''} onValueChange={setSelectedMatrixUserId}>
                       <SelectTrigger className="w-full md:w-64 h-12 bg-slate-50 dark:bg-slate-900 border-none rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-inner">
                          <SelectValue placeholder="Identify Personnel..." />
                       </SelectTrigger>
                       <SelectContent className="rounded-xl border-slate-100 dark:border-border shadow-2xl">
                          {users.map(u => (
                            <SelectItem key={u.id} value={u.id} className="text-[10px] font-bold uppercase py-2">
                              {u.name} ({u.role})
                            </SelectItem>
                          ))}
                       </SelectContent>
                    </Select>
                    {selectedMatrixUserId && (
                      <Button className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-8 font-bold uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={handleSaveMatrix}>
                        <Save className="h-4 w-4" /> SAVE DATA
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
                            <TableHead className="text-center font-bold text-[10px] uppercase text-slate-400">Standard</TableHead>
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

            <TabsContent value="templates" className="m-0 space-y-10">
               <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                     <div className="p-3 bg-[#001F3D] rounded-xl text-white shadow-lg"><FileText className="h-6 w-6" /></div>
                     <div>
                        <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Commercial Template Center</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Master registry for reusable notes and commercial terms.</p>
                     </div>
                  </div>
                  <Button className="h-11 bg-primary text-[#001F3D] rounded-xl px-8 font-black uppercase text-[10px] tracking-widest shadow-xl flex gap-2" onClick={() => handleOpenTemplate(activeTemplateTab)}>
                    <Plus className="h-4 w-4" /> Initialize New Template
                  </Button>
               </Card>

               <Tabs value={activeTemplateTab} onValueChange={(v: any) => setActiveTemplateTab(v)} className="w-full">
                  <TabsList className="bg-slate-50 p-1 rounded-full mb-8 h-12 inline-flex border border-slate-100">
                    <TabsTrigger value="note" className="rounded-full px-8 h-10 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-[#001F3D] shadow-sm transition-all">Notes Library</TabsTrigger>
                    <TabsTrigger value="terms" className="rounded-full px-8 h-10 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-[#001F3D] shadow-sm transition-all">Commercial Terms Library</TabsTrigger>
                  </TabsList>

                  <TabsContent value="note" className="m-0 animate-in fade-in duration-500">
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {allTemplates?.filter(t => t.type === 'note').map(template => (
                          <Card key={template.id} className="p-6 border-slate-200 bg-white shadow-sm rounded-2xl flex flex-col justify-between group hover:border-primary transition-all">
                             <div className="space-y-4">
                                <div className="flex justify-between items-start">
                                   <Badge variant="outline" className="text-[8px] font-bold uppercase border-slate-100 bg-slate-50 text-slate-400 px-2 tracking-tighter">PROTOCOL_NODE</Badge>
                                   <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-primary rounded-lg" onClick={() => handleOpenTemplate('note', template)}><Edit2 className="h-3.5 w-3.5" /></Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-red-500 rounded-lg" onClick={() => handleDeleteTemplate(template.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                   </div>
                                </div>
                                <h4 className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{template.name}</h4>
                                <p className="text-[10px] text-slate-500 line-clamp-3 leading-relaxed">{template.content}</p>
                             </div>
                          </Card>
                        ))}
                        {allTemplates?.filter(t => t.type === 'note').length === 0 && (
                          <div className="col-span-full py-20 text-center opacity-20"><p className="text-xs font-bold uppercase tracking-widest italic">No Notes Templates Discovered</p></div>
                        )}
                     </div>
                  </TabsContent>

                  <TabsContent value="terms" className="m-0 animate-in fade-in duration-500">
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {allTemplates?.filter(t => t.type === 'terms').map(template => (
                          <Card key={template.id} className="p-6 border-slate-200 bg-white shadow-sm rounded-2xl flex flex-col justify-between group hover:border-primary transition-all">
                             <div className="space-y-4">
                                <div className="flex justify-between items-start">
                                   <Badge variant="outline" className="text-[8px] font-bold uppercase border-slate-100 bg-slate-50 text-slate-400 px-2 tracking-tighter">COMMERCIAL_TERM</Badge>
                                   <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-primary rounded-lg" onClick={() => handleOpenTemplate('terms', template)}><Edit2 className="h-3.5 w-3.5" /></Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-red-500 rounded-lg" onClick={() => handleDeleteTemplate(template.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                   </div>
                                </div>
                                <h4 className="text-sm font-black text-[#001F3D] uppercase tracking-tight">{template.name}</h4>
                                <p className="text-[10px] text-slate-500 line-clamp-3 leading-relaxed">{template.content}</p>
                             </div>
                          </Card>
                        ))}
                        {allTemplates?.filter(t => t.type === 'terms').length === 0 && (
                          <div className="col-span-full py-20 text-center opacity-20"><p className="text-xs font-bold uppercase tracking-widest italic">No Terms Templates Discovered</p></div>
                        )}
                     </div>
                  </TabsContent>
               </Tabs>
            </TabsContent>

            <TabsContent value="ui" className="m-0 space-y-10 pb-20">
               <div className="grid grid-cols-1 xl:grid-cols-1 gap-8">
                 <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem] space-y-10">
                    <div className="flex items-center gap-4 border-l-4 border-primary pl-4">
                       <div className="p-3 bg-primary/10 rounded-xl text-primary"><Building2 className="h-5 w-5" /></div>
                       <h3 className="text-lg font-display font-black uppercase">Institutional Branding Matrix</h3>
                    </div>
                    <div className="space-y-10">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Company Name</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.erpCompanyName} onChange={(e) => updateLocalUIField('erpCompanyName', e.target.value)} />
                          </div>
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Branding Tagline</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-medium" value={localUI.erpTagline} onChange={(e) => updateLocalUIField('erpTagline', e.target.value)} />
                          </div>
                       </div>

                       <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Full Registered Address</Label>
                          <Textarea className="min-h-[100px] bg-slate-50 border-none rounded-xl font-medium resize-none" value={localUI.erpAddress} onChange={(e) => updateLocalUIField('erpAddress', e.target.value)} />
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">GSTIN Node</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold font-code uppercase" value={localUI.erpGstNumber} onChange={(e) => updateLocalUIField('erpGstNumber', e.target.value)} />
                          </div>
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">PAN Identity</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold font-code uppercase" value={localUI.erpPanNumber} onChange={(e) => updateLocalUIField('erpPanNumber', e.target.value)} />
                          </div>
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Contact Protocol (Primary)</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.erpContactNumber} onChange={(e) => updateLocalUIField('erpContactNumber', e.target.value)} />
                          </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Network Email</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.erpEmail} onChange={(e) => updateLocalUIField('erpEmail', e.target.value)} />
                          </div>
                          <div className="space-y-2">
                             <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Institutional Website</Label>
                             <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.erpWebsite} onChange={(e) => updateLocalUIField('erpWebsite', e.target.value)} />
                          </div>
                       </div>

                       <div className="pt-8 border-t space-y-8">
                          <div className="flex items-center gap-3">
                             <Landmark className="h-5 w-5 text-emerald-600" />
                             <h4 className="text-sm font-bold uppercase tracking-widest text-emerald-600">Settlement Matrix (Banking)</h4>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                             <div className="space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Bank Name</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.erpBankName} onChange={(e) => updateLocalUIField('erpBankName', e.target.value)} />
                             </div>
                             <div className="space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">A/C Number</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold font-code" value={localUI.erpBankAccountNumber} onChange={(e) => updateLocalUIField('erpBankAccountNumber', e.target.value)} />
                             </div>
                             <div className="space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">IFSC Protocol</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold font-code uppercase" value={localUI.erpBankIFSC} onChange={(e) => updateLocalUIField('erpBankIFSC', e.target.value)} />
                             </div>
                             <div className="space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">UPI Identifier</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold font-code" value={localUI.erpBankUPI} onChange={(e) => updateLocalUIField('erpBankUPI', e.target.value)} />
                             </div>
                          </div>
                       </div>

                       <div className="pt-8 border-t space-y-8">
                          <div className="flex items-center gap-3">
                             <UserCheck className="h-5 w-5 text-primary" />
                             <h4 className="text-sm font-bold uppercase tracking-widest text-primary">Signature Management</h4>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Authorized Signatory Name</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.signatoryName || ''} onChange={(e) => updateLocalUIField('signatoryName', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Official Designation</Label>
                                <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={localUI.signatoryDesignation || ''} onChange={(e) => updateLocalUIField('signatoryDesignation', e.target.value)} />
                              </div>
                            </div>
                            <div className="space-y-4">
                              <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Institutional Signature Matrix</Label>
                              <div className="flex items-center gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-100 shadow-inner">
                                <div className="h-24 w-40 rounded-xl bg-white border-2 border-dashed border-slate-200 flex items-center justify-center p-2 shadow-sm relative group overflow-hidden">
                                   {localUI.signatorySignature ? (
                                      <img src={localUI.signatorySignature} alt="Signature Preview" className="max-h-full max-w-full object-contain" />
                                   ) : (
                                      <Fingerprint className="h-8 w-8 text-slate-200" />
                                   )}
                                   <input type="file" id="signature-upload" className="hidden" accept="image/png, image/jpeg, image/jpg" onChange={handleSignatureUpload} />
                                </div>
                                <div className="flex flex-col gap-2">
                                   <Button className="h-10 bg-[#001F3D] text-white rounded-xl px-6 font-bold uppercase text-[8px] tracking-widest" asChild>
                                      <label htmlFor="signature-upload" className="cursor-pointer flex items-center gap-2"><Upload className="h-3.5 w-3.5" /> Upload Matrix</label>
                                   </Button>
                                   {localUI.signatorySignature && (
                                     <Button variant="ghost" onClick={() => updateLocalUIField('signatorySignature', undefined)} className="h-10 text-red-500 hover:bg-red-50 font-bold uppercase text-[8px] tracking-widest">
                                       <Trash2 className="h-3.5 w-3.5 mr-2" /> Remove Node
                                     </Button>
                                   )}
                                </div>
                              </div>
                            </div>
                          </div>
                       </div>

                       <div className="space-y-4 pt-8 border-t">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Institutional Logo Matrix</Label>
                          <div className="flex items-center gap-8 bg-slate-50 p-8 rounded-none border border-slate-100 shadow-inner">
                             <div className="h-32 w-32 rounded-none bg-white border border-slate-200 flex items-center justify-center p-2 shadow-sm relative group overflow-hidden">
                                {localUI.brandLogo ? <img src={localUI.brandLogo} alt="" className="max-h-full max-w-full object-contain" /> : <ImageIcon className="h-10 w-10 text-slate-200" />}
                                <input type="file" id="logo-upload" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                             </div>
                             <div className="space-y-6">
                                <Button className="h-12 bg-[#001F3D] text-white rounded-none px-10 font-bold uppercase text-[9px] tracking-widest shadow-xl" asChild>
                                   <label htmlFor="logo-upload" className="cursor-pointer flex items-center gap-2"><Upload className="h-4 w-4" /> Upload Institutional Logo</label>
                                </Button>
                                <div className="flex items-center gap-6">
                                   <Label className="text-[9px] font-bold uppercase text-slate-400">Scale Logic</Label>
                                   <Slider value={[localUI.logoSize || 32]} max={64} min={24} step={2} onValueChange={(val) => updateLocalUIField('logoSize', val[0])} className="w-48" />
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>
                    
                    <div className="flex justify-end pt-10">
                       <Button className="h-14 bg-emerald-600 hover:bg-emerald-700 text-white px-16 rounded-none font-black uppercase tracking-[0.2em] text-[10px] shadow-xl flex gap-3 group" onClick={handleCommitUISettings}>
                         <Save className="h-4 w-4" /> Commit Institutional Protocol <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                       </Button>
                    </div>
                 </Card>
               </div>
            </TabsContent>
          </>
        )}
      </Tabs>

      {/* TEMPLATE MANAGER DIALOG */}
      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="max-w-xl bg-white border-none shadow-2xl rounded-none p-10">
          <DialogHeader className="mb-8">
            <div className="p-3 bg-primary/10 rounded-none w-fit mb-4"><FileText className="h-6 w-6 text-primary" /></div>
            <DialogTitle className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Protocol Lifecycle Node</DialogTitle>
            <DialogDescription className="text-xs text-slate-400 font-bold uppercase tracking-widest">Identify and define a reusable documentation template.</DialogDescription>
          </DialogHeader>

          <div className="space-y-8">
             <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Template Label</Label>
                <Input placeholder="e.g. Export Notes Matrix" className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs" value={templateForm.name} onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))} />
             </div>
             <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Curriculum Content</Label>
                <Textarea placeholder="Enter template data nodes..." className="min-h-[200px] bg-slate-50 border-none rounded-none text-xs font-bold leading-relaxed resize-none shadow-inner" value={templateForm.content} onChange={(e) => setTemplateForm(prev => ({ ...prev, content: e.target.value }))} />
             </div>
             <div className="flex gap-4 pt-6">
                <Button variant="ghost" className="flex-1 h-14 rounded-none font-bold uppercase text-[10px] text-slate-400" onClick={() => setIsTemplateDialogOpen(false)}>Abort</Button>
                <Button className="flex-[2] h-14 bg-[#001F3D] text-white rounded-none font-bold uppercase text-[10px] tracking-widest shadow-xl" onClick={handleSaveTemplate}>Commit to Registry</Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
