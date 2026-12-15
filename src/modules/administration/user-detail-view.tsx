"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, 
  ShieldCheck, 
  UserCircle, 
  Unlock, 
  Mail, 
  Phone, 
  Network, 
  Briefcase,
  Save,
  RefreshCw,
  LayoutGrid,
  Zap,
  Lock,
  Eye,
  EyeOff,
  Hash,
  Fingerprint,
  ExternalLink,
  Users,
  CreditCard,
  Receipt,
  Building2,
  Landmark,
  ArrowUpRight,
  ArrowDownLeft,
  FileText,
  Search,
  Filter,
  X,
  BrainCircuit,
  ShoppingCart,
  Factory,
  Layers,
  Calendar,
  ClipboardList,
  GraduationCap,
  Contact,
  Boxes,
  Truck,
  Cpu,
  Settings,
  ShieldAlert,
  LineChart,
  Kanban,
  Edit3,
  Trash2,
  PackageCheck,
  Globe,
  DollarSign,
  TrendingUp,
  Activity,
  Bell,
  UserCheck,
  FileBarChart,
  FileCheck,
  Box,
  Target,
  CalendarDays,
  Settings2,
  Wallet,
  PieChart,
  ChevronRight,
  MessageCircleMore,
  Star,
  Archive,
  MousePointer2,
  Printer
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SystemUser, PermissionLevel, ViewType, ActionPermissions } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';

const ACCESS_NODES: { id: ViewType | string; label: string; category: string; icon: any }[] = [
  // COMMAND CENTER
  { id: 'overview', label: 'Command Matrix', category: 'COMMAND CENTER', icon: LayoutGrid },
  { id: 'analytics', label: 'Analytics Dashboard', category: 'COMMAND CENTER', icon: LineChart },
  { id: 'activity', label: 'Performance Center', category: 'COMMAND CENTER', icon: Activity },
  
  // FINANCIAL HUB
  { id: 'customer-master', label: 'Customer Master', category: 'FINANCIAL HUB', icon: Building2 },
  { id: 'vendor-master', label: 'Vendor Master', category: 'FINANCIAL HUB', icon: Truck },
  { id: 'product-master', label: 'Product Registry', category: 'FINANCIAL HUB', icon: Box },
  { id: 'quotation', label: 'Quotation Ledger', category: 'FINANCIAL HUB', icon: FileText },
  { id: 'sale-invoice', label: 'Sales Invoice Ledger', category: 'FINANCIAL HUB', icon: Receipt },
  { id: 'purchase-invoice', label: 'Purchase Invoice Ledger', category: 'FINANCIAL HUB', icon: ShoppingCart },
  { id: 'purchase-order', label: 'Purchase Order', category: 'FINANCIAL HUB', icon: PackageCheck },
  { id: 'proforma', label: 'Proforma Invoice', category: 'FINANCIAL HUB', icon: FileCheck },
  { id: 'delivery-challan', label: 'Delivery Challan', category: 'FINANCIAL HUB', icon: Truck },

  // PRODUCTION HUB
  { id: 'orders', label: 'Work Orders', category: 'PRODUCTION HUB', icon: ShoppingCart },
  { id: 'operations', label: 'Work Order Planner', category: 'PRODUCTION HUB', icon: Layers },
  { id: 'production-planner', label: 'Production Planner', category: 'PRODUCTION HUB', icon: Factory },
  { id: 'gantt', label: 'Production Timeline', category: 'PRODUCTION HUB', icon: Calendar },
  { id: 'quality', label: 'Quality Control', category: 'PRODUCTION HUB', icon: ShieldCheck },
  { id: 'inventory', label: 'Inventory', category: 'PRODUCTION HUB', icon: Boxes },
  { id: 'work-log', label: 'Work Logs', category: 'PRODUCTION HUB', icon: ClipboardList },

  // ADMINISTRATION
  { id: 'experience-studio', label: 'Experience Studio', category: 'ADMINISTRATION', icon: MousePointer2 },
  { id: 'users', label: 'User Ledger', category: 'ADMINISTRATION', icon: Users },
  { id: 'print-templates', label: 'Designer', category: 'ADMINISTRATION', icon: Printer },
  { id: 'settings', label: 'Configuration', category: 'ADMINISTRATION', icon: Settings },
  { id: 'access-matrix', label: 'Access Matrix Hub', category: 'ADMINISTRATION', icon: ShieldCheck },

  // MESSAGING
  { id: 'messages', label: 'Inbox', category: 'MESSAGING', icon: MessageCircleMore },
  { id: 'messages-important', label: 'Important', category: 'MESSAGING', icon: Star },
  { id: 'messages-archived', label: 'Archived', category: 'MESSAGING', icon: Archive },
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

interface UserDetailViewProps {
  userId: string | null;
  users: SystemUser[];
  onBack: () => void;
  onSaveUser: (user: SystemUser) => void;
  onVerifyPortal: (userName: string) => void;
}

export function UserDetailView({ userId, users, onBack, onSaveUser, onVerifyPortal }: UserDetailViewProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('access');
  const [localUser, setLocalUser] = useState<SystemUser | null>(null);
  const [localActionPermissions, setLocalActionPermissions] = useState<Record<string, ActionPermissions>>({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  useEffect(() => {
    if (userId) {
      const found = users.find(u => u.id === userId);
      if (found) {
        setLocalUser({ ...found, permissions: found.permissions || {} });
        setLocalActionPermissions(found.actionPermissions || {});
      }
    }
  }, [userId, users]);

  const handleUpdatePermission = (nodeId: string, level: PermissionLevel) => {
    if (!localUser) return;
    const updated = {
      ...localUser,
      permissions: { ...localUser.permissions, [nodeId]: level }
    };
    setLocalUser(updated);
  };

  const handleActionPermissionUpdate = (nodeId: string, actionId: keyof ActionPermissions, value: boolean) => {
    setLocalActionPermissions(prev => {
      const current = prev[nodeId] || { ...DEFAULT_ACTION_PERMISSIONS };
      return { ...prev, [nodeId]: { ...current, [actionId]: value } };
    });
  };

  const handleSave = () => {
    if (!localUser) return;
    onSaveUser({ ...localUser, actionPermissions: localActionPermissions });
    toast({ title: "Matrix Synchronized", description: `Identity permissions for ${localUser.name} updated.` });
    setIsConfirmOpen(false);
  };

  if (!localUser) return null;

  const categories = Array.from(new Set(ACCESS_NODES.map(n => n.category)));

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Button variant="ghost" size="icon" onClick={onBack} className="h-12 w-12 rounded-2xl text-slate-400 hover:text-[#001F3D] hover:bg-slate-100">
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex items-center gap-5">
            <div className="h-16 w-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center font-bold text-slate-400 text-xl shadow-lg">
              {localUser.image ? <img src={localUser.image} alt="" className="h-full w-full object-cover" /> : localUser.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold text-[#001F3D] uppercase tracking-tight">{localUser.name}</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{localUser.role} • {localUser.dept} • ID: {localUser.id}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl h-12 px-6 font-bold uppercase text-[10px] tracking-widest gap-2" onClick={() => onVerifyPortal(localUser.name)}>
            <Unlock className="h-4 w-4" /> Verify My Portal
          </Button>
          <Button className="rounded-xl bg-[#001F3D] hover:bg-black text-white h-12 px-10 font-bold uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={() => setIsConfirmOpen(true)}>
            <Save className="h-4 w-4" /> Commit Permissions
          </Button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-slate-100 p-1.5 rounded-full mb-10 h-14 inline-flex border border-slate-200 shadow-sm gap-2">
          <TabsTrigger value="access" className="rounded-full px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">
            <ShieldCheck className="h-4 w-4 mr-2" /> Access Matrix
          </TabsTrigger>
          <TabsTrigger value="info" className="rounded-full px-10 h-11 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">
            <Fingerprint className="h-4 w-4 mr-2" /> System Info
          </TabsTrigger>
        </TabsList>

        <TabsContent value="access" className="m-0 space-y-10">
          <div className="grid grid-cols-1 gap-10">
            {categories.map((cat) => (
              <Card key={cat} className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-[2rem]">
                <div className="bg-slate-50/50 p-6 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-[11px] font-bold text-[#001F3D] uppercase tracking-[0.2em]">{cat}</h3>
                  <Badge variant="outline" className="bg-white border-slate-200 text-slate-400 text-[8px] font-bold px-3">GATED_NODES</Badge>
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
                            <RadioGroup value={localUser.permissions[node.id] || 'none'} onValueChange={(val) => handleUpdatePermission(node.id, val as any)}>
                              <RadioGroupItem value="none" className="h-5 w-5 border-slate-200 text-slate-400" />
                            </RadioGroup>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <RadioGroup value={localUser.permissions[node.id] || 'none'} onValueChange={(val) => handleUpdatePermission(node.id, val as any)}>
                              <RadioGroupItem value="read" className="h-5 w-5 border-slate-200 text-blue-500" />
                            </RadioGroup>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <RadioGroup value={localUser.permissions[node.id] || 'none'} onValueChange={(val) => handleUpdatePermission(node.id, val as any)}>
                              <RadioGroupItem value="edit" className="h-5 w-5 border-slate-200 text-primary" />
                            </RadioGroup>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <RadioGroup value={localUser.permissions[node.id] || 'none'} onValueChange={(val) => handleUpdatePermission(node.id, val as any)}>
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
                            checked={localActionPermissions[node.id]?.[action.id] || false}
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
        </TabsContent>

        <TabsContent value="info" className="m-0 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="p-10 border-slate-200 bg-white shadow-2xl rounded-[2.5rem] space-y-12">
               <div className="flex items-center gap-4 border-l-4 border-[#001F3D] pl-6">
                  <div className="p-3 bg-[#001F3D] rounded-2xl text-white"><Briefcase className="h-7 w-7" /></div>
                  <div>
                    <h3 className="text-2xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Identity Metadata</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Personnel organizational nodes.</p>
                  </div>
               </div>
               <div className="space-y-6">
                   <div className="flex justify-between items-center py-4 border-b border-slate-50">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Network Email</span>
                      <span className="text-sm font-bold text-slate-700">{localUser.email}</span>
                   </div>
                   <div className="flex justify-between items-center py-4 border-b border-slate-50">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Departmental Node</span>
                      <span className="text-sm font-bold text-primary uppercase">{localUser.dept}</span>
                   </div>
                   <div className="flex justify-between items-center py-4 border-b border-slate-50">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Reporting Node</span>
                      <span className="text-sm font-bold text-slate-700">{localUser.reportingManager || '---'}</span>
                   </div>
                   <div className="flex justify-between items-center py-4 border-b border-slate-50">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Auth Sync</span>
                      <span className="text-xs font-code font-bold text-slate-500">{localUser.lastLogin}</span>
                   </div>
               </div>
            </Card>

            <div className="space-y-8">
              <Card className="p-10 border-slate-200 bg-white shadow-2xl rounded-[2.5rem] space-y-8">
                 <div className="flex items-center gap-4 border-l-4 border-emerald-600 pl-6">
                    <div className="p-3 bg-emerald-600/10 rounded-2xl text-emerald-600"><DollarSign className="h-7 w-7" /></div>
                    <div>
                      <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Commercial Node</h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Financial Authorization Limits.</p>
                    </div>
                 </div>
                 <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Approval Limit (₹)</span>
                    <span className="text-2xl font-display font-bold text-[#001F3D]">₹ {(localUser.approvalLimit || 0).toLocaleString()}</span>
                 </div>
              </Card>

              <Card className="p-10 border-slate-200 bg-white shadow-2xl rounded-[2.5rem] space-y-8">
                 <div className="flex items-center gap-4 border-l-4 border-primary pl-6">
                    <div className="p-3 bg-primary/10 rounded-2xl text-primary"><Cpu className="h-7 w-7" /></div>
                    <div>
                      <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase tracking-tight">Asset Authorization</h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Authorized machine access nodes.</p>
                    </div>
                 </div>
                 <div className="flex flex-wrap gap-2">
                    {localUser.machineAccess && localUser.machineAccess.length > 0 ? (
                      localUser.machineAccess.map(m => (
                        <Badge key={m} variant="outline" className="bg-primary/5 text-primary border-primary/10 font-bold text-[10px] px-4 py-1.5 rounded-full uppercase">{m}</Badge>
                      ))
                    ) : (
                      <p className="text-[10px] text-slate-300 font-bold uppercase italic py-4">No Asset Authorization Nodes Discovered</p>
                    )}
                 </div>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>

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
                  <h4 className="text-xl font-display font-black text-[#001F3D] uppercase">{localUser.name}</h4>
                </div>
              </div>
              <div className="space-y-6">
                 <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b pb-2">Active Delta Summary</h4>
                 {ACCESS_NODES.map(node => {
                    const prev = users.find(u => u.id === userId)?.permissions?.[node.id] || 'none';
                    const next = localUser.permissions[node.id] || 'none';
                    if (prev === next) return null;
                    return (
                      <div key={node.id} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-xl">
                         <div className="flex items-center gap-3"><node.icon className="h-4 w-4 text-[#001F3D]" /><span className="text-[11px] font-black uppercase text-slate-700">{node.label}</span></div>
                         <div className="flex items-center gap-4">
                            <Badge variant="outline" className="text-[8px] uppercase">{prev}</Badge>
                            <ChevronRight className="h-3 w-3 text-slate-300" />
                            <Badge className="bg-primary text-white border-none text-[8px] uppercase">{next}</Badge>
                         </div>
                      </div>
                    );
                 })}
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="p-8 bg-slate-50 border-t flex justify-end gap-4">
            <Button variant="ghost" className="rounded-xl h-12 px-8 font-black uppercase text-[10px]" onClick={() => setIsConfirmOpen(false)}>Abort Protocol</Button>
            <Button className="bg-[#001F3D] text-white rounded-xl h-12 px-12 font-black uppercase text-[10px] shadow-xl" onClick={handleSave}>Authorize & Commit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
