
"use client";

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  UserPlus, 
  Shield, 
  User, 
  Trash2, 
  CheckCircle2, 
  ChevronRight,
  ChevronLeft,
  Key,
  Check,
  Edit2,
  UserX,
  Eye,
  EyeOff,
  Phone,
  Network,
  Camera,
  Upload,
  UserCircle,
  Hash,
  Fingerprint,
  Share2,
  Mail,
  Lock,
  ShieldAlert,
  Search,
  ExternalLink,
  Cpu,
  DollarSign
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { SystemUser, PermissionLevel } from '@/lib/types';
import { sendCredentials } from '@/ai/flows/send-credentials-flow';
import { Checkbox } from '@/components/ui/checkbox';

const JOB_TITLES = [
  "HR", "Manager", "Supervisor", "VMC Programmer", "VMC Operator", "Tool Maker", "Senior Tool Maker", "Plant Controller"
];

const DEPARTMENTS = [
  "Admin", "Marketing", "R&D", "Design", "Engineering", "Tool Room", "Quality", "Production", "Accounts"
];

const MACHINE_ACCESS_LIST = [ "VMC", "CNC Turning", "Surface Grinding", "VMM" ];

const REPORTING_MANAGERS = [ "Master Admin", "Manager", "Supervisor" ];

const IMAGE_SIZE_LIMIT = 200000; // 200KB limit for base64 storage efficiency

interface UserManagementProps {
  users: SystemUser[];
  onSaveUser: (user: SystemUser) => void;
  onDeleteUser: (userId: string) => void;
  onNavigateToDetail: (userId: string) => void;
}

export function UserManagement({ users, onSaveUser, onDeleteUser, onNavigateToDetail }: UserManagementProps) {
  const { toast } = useToast();
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    id: '', username: '', firstName: '', lastName: '', email: '', phone: '', jobTitle: '', deptCode: '',
    reportingManager: '', password: '', image: undefined as string | undefined, machineAccess: [] as string[],
    approvalLimit: 0
  });

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > IMAGE_SIZE_LIMIT) {
        toast({ variant: "destructive", title: "Image Matrix Overflow", description: "Please use a photo under 200KB for institutional synchronization." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateField('image', reader.result as string);
        toast({ title: "Visual Matrix Cached", description: "Identity photo initialized for onboarding." });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRegisterUser = () => {
    if (!formData.firstName || !formData.lastName || !formData.username || !formData.password) {
      toast({ variant: "destructive", title: "Validation Error" });
      return;
    }
    const fullName = `${formData.firstName} ${formData.lastName}`.trim();
    const newUser: SystemUser = {
      id: formData.id || `USER-${Math.floor(1000 + Math.random() * 9000)}`,
      username: formData.username, firstName: formData.firstName, lastName: formData.lastName,
      name: fullName, email: formData.username, password: formData.password, phone: formData.phone || '',
      role: formData.jobTitle || 'Operator', dept: formData.deptCode || 'Admin', reportingManager: formData.reportingManager || '',
      image: formData.image || '', permissions: { overview: 'read' }, lastLogin: 'Never', status: 'offline',
      machineAccess: formData.machineAccess, approvalLimit: formData.approvalLimit
    };
    onSaveUser(newUser);
    setIsWizardOpen(false);
    resetWizard();
  };

  const handleEditUser = (user: SystemUser) => {
    setEditingUser(user);
    setFormData({
      id: user.id, username: user.username || '', firstName: user.firstName || '', lastName: user.lastName || '',
      email: user.email, phone: user.phone || '', jobTitle: user.role, deptCode: user.dept,
      reportingManager: user.reportingManager || '', password: user.password || '', image: user.image,
      machineAccess: user.machineAccess || [], approvalLimit: user.approvalLimit || 0
    });
    setStep(1);
    setTimeout(() => setIsWizardOpen(true), 0);
  };

  const resetWizard = () => {
    setStep(1); setEditingUser(null); setShowPassword(false);
    setFormData({ id: '', username: '', firstName: '', lastName: '', email: '', phone: '', jobTitle: '', deptCode: '', reportingManager: '', password: '', image: undefined, machineAccess: [], approvalLimit: 0 });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-1000">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 px-2">
        <Input placeholder="Search identity ledger..." className="h-11 w-72 bg-white border-slate-200 rounded-xl" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        <Button className="bg-[#001F3D] text-white h-11 px-8 rounded-xl font-bold uppercase text-[10px]" onClick={() => { resetWizard(); setIsWizardOpen(true); }}>Register New User</Button>
      </div>

      <Card className="overflow-hidden border-slate-200/60 bg-white shadow-xl rounded-2xl">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow>
              <TableHead className="font-bold text-[10px] uppercase text-slate-400 py-5 px-8">User Identity</TableHead>
              <TableHead className="font-bold text-[10px] uppercase text-slate-400">Username</TableHead>
              <TableHead className="font-bold text-[10px] uppercase text-slate-400 text-right px-8">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user.id} className="hover:bg-slate-50/50 h-24 border-b border-slate-100 group">
                <TableCell className="px-8">
                  <div className="flex items-center gap-4">
                    <div className="h-11 w-11 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-400">{user.name.charAt(0)}</div>
                    <div className="flex flex-col"><span className="text-[12px] font-bold text-[#001F3D]">{user.name}</span><span className="text-[9px] text-slate-400 font-code uppercase">ID: {user.id}</span></div>
                  </div>
                </TableCell>
                <TableCell><Badge variant="outline" className="font-code text-[10px] bg-slate-50 text-slate-500 border-slate-200 px-3">@{user.username}</Badge></TableCell>
                <TableCell className="text-right px-8">
                   <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary" onClick={() => setTimeout(() => onNavigateToDetail(user.id), 0)}><ExternalLink className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary" onClick={() => handleEditUser(user)}><Edit2 className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-500" onClick={() => onDeleteUser(user.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                   </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={isWizardOpen} onOpenChange={(open) => {
        setIsWizardOpen(open);
        if (!open) resetWizard();
      }}>
        <DialogContent className="max-w-4xl h-[600px] bg-white p-0 rounded-[2rem] overflow-hidden flex flex-col border-none">
           <DialogHeader className="p-8 bg-[#001F3D] text-white shrink-0"><DialogTitle className="text-2xl font-display font-black uppercase">Identity Wizard</DialogTitle></DialogHeader>
           <div className="flex-1 p-10 overflow-y-auto">
              {step === 1 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                   <div className="flex gap-8 items-start mb-8">
                      <div className="relative group/photo shrink-0">
                        <div className="h-24 w-24 rounded-2xl overflow-hidden border-4 border-slate-50 shadow-lg bg-slate-100 flex items-center justify-center">
                          {formData.image ? (
                            <img src={formData.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <UserCircle className="h-12 w-12 text-slate-300" />
                          )}
                        </div>
                        <input 
                          type="file" 
                          id="onboard-photo-upload" 
                          className="hidden" 
                          accept="image/*"
                          onChange={handleImageUpload}
                        />
                        <label 
                          htmlFor="onboard-photo-upload"
                          className="absolute -bottom-2 -right-2 h-8 w-8 bg-primary rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center text-white cursor-pointer hover:scale-110 transition-transform"
                        >
                          <Camera className="h-4 w-4" />
                        </label>
                      </div>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                           <Label className="text-[10px] font-bold uppercase text-slate-400">First Name</Label>
                           <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={formData.firstName} onChange={(e)=>updateField('firstName', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-bold uppercase text-slate-400">Last Name</Label>
                           <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={formData.lastName} onChange={(e)=>updateField('lastName', e.target.value)} />
                        </div>
                      </div>
                   </div>
                   <Button className="w-full h-14 bg-[#001F3D] text-white rounded-xl font-bold uppercase" onClick={()=>setStep(2)}>Next Step</Button>
                </div>
              )}
              {step === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                   <Label className="text-[10px] font-bold uppercase text-slate-400">Username</Label>
                   <Input className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={formData.username} onChange={(e)=>updateField('username', e.target.value)} />
                   <Label className="text-[10px] font-bold uppercase text-slate-400">Password</Label>
                   <Input type="password" className="h-12 bg-slate-50 border-none rounded-xl font-bold" value={formData.password} onChange={(e)=>updateField('password', e.target.value)} />
                   <div className="flex gap-4"><Button variant="ghost" className="flex-1 h-14 rounded-xl" onClick={()=>setStep(1)}>Back</Button><Button className="flex-1 h-14 bg-[#001F3D] text-white rounded-xl font-bold uppercase" onClick={handleRegisterUser}>Commit Identity</Button></div>
                </div>
              )}
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
