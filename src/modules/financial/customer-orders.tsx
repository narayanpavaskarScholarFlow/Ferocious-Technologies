"use client";

import { useState, useMemo, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  UserPlus, 
  Check, 
  Receipt,
  X,
  Building2,
  Archive,
  ChevronRight,
  FileText,
  ShoppingCart,
  Landmark,
  Target,
  DollarSign,
  Users,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  LayoutGrid,
  ShieldCheck,
  Upload,
  User,
  ExternalLink,
  MoreVertical,
  Contact,
  CreditCard,
  ClipboardList,
  Edit2,
  Trash2,
  AlertTriangle,
  Lock,
  Fingerprint,
  Eye,
  EyeOff
} from 'lucide-react';
import { Customer, Vendor, BillingRecord, Order, SystemUser } from '@/lib/types';
import { cn } from '@/lib/utils';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { useFirestore, deleteDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';

const CUSTOMER_TYPES = [
  "OEM", "Corporate", "Dealer", "Government", "Service Customer"
];

interface CustomerOrdersProps {
  customers: Customer[];
  vendors: Vendor[];
  billing: BillingRecord[];
  orders: Order[];
  users: SystemUser[];
  currentUser: string | null;
  onSaveCustomer: (customer: Customer) => void;
  onSaveVendor: (vendor: Vendor) => void;
}

export function CustomerOrders({ customers, billing, orders, users, currentUser, onSaveCustomer }: CustomerOrdersProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  
  const [isAddIdentityOpen, setIsAddIdentityOpen] = useState(false);
  const [editingIdentityId, setEditingIdentityId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState(1);
  const [passwordAttempt, setPasswordAttempt] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  const [newIdentity, setNewIdentity] = useState({
    name: '',
    gstNumber: '',
    pan: '',
    contactPerson: '',
    contactNumber: '',
    email: '',
    address: '',
    shippingAddress: '',
    shippingSameAsBilling: true,
    customerType: 'Corporate',
    city: '',
    state: '',
    pincode: '',
    creditDays: '30',
    creditLimit: '0',
    attachments: {
      gstCert: '',
      panCard: '',
      tradeLicense: '',
      nda: ''
    }
  });

  const customerIntelMap = useMemo(() => {
    const map: Record<string, any> = {};
    customers.forEach(customer => {
      const cBilling = billing.filter(r => r.customerId === customer.id || r.customerName === customer.name);
      const cOrders = orders.filter(o => o.customerId === customer.id || o.customer === customer.name);
      const invoiced = cBilling.filter(r => r.type === 'invoice').reduce((acc, r) => acc + (r.amount || 0), 0);
      const payments = cBilling.filter(r => r.type === 'inward_payment').reduce((acc, r) => acc + (r.amount || 0), 0);
      const outstanding = invoiced - payments;
      const poVal = cBilling.filter(r => r.type === 'purchase_order').reduce((acc, r) => acc + (r.amount || 0), 0);
      map[customer.id] = { poVal, outstanding, quotes: cBilling.filter(r => r.type === 'quotation').length, activeWO: cOrders.length };
    });
    return map;
  }, [customers, billing, orders]);

  const kpis = useMemo(() => {
    const active = customers.filter(c => c.status !== 'Closed').length;
    let totalOutstanding = 0;
    Object.values(customerIntelMap).forEach(intel => totalOutstanding += intel.outstanding);
    return { total: customers.length, active, inactive: customers.length - active, totalPO: billing.filter(r => r.type === 'purchase_order').reduce((acc, r) => acc + (r.amount || 0), 0), outstanding: totalOutstanding };
  }, [customers, billing, customerIntelMap]);

  const filteredItems = useMemo(() => {
    return customers.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.gstNumber.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = activeFilter === 'All' || item.status === activeFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, customers, activeFilter]);

  const handleInputChange = (field: string, value: any) => {
    setNewIdentity(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'address' && updated.shippingSameAsBilling) updated.shippingAddress = value;
      if (field === 'shippingSameAsBilling' && value === true) updated.shippingAddress = updated.address;
      return updated;
    });
  };

  const handleAttachment = (type: string, file: File | null) => {
    if (!file) return;
    setNewIdentity(prev => ({
      ...prev,
      attachments: { ...prev.attachments, [type]: file.name }
    }));
    toast({ title: "Node Linked", description: `${file.name} acquisition synchronized.` });
  };

  const handleEditIdentity = (item: Customer) => {
    // Critical: Close any other open sheet/modal states first
    setSelectedCustomerId(null);
    
    setNewIdentity({
      name: item.name,
      gstNumber: item.gstNumber,
      pan: item.pan || '',
      contactPerson: item.contactPerson,
      contactNumber: item.contactNumber,
      email: item.email,
      address: item.address,
      shippingAddress: item.shippingAddress,
      shippingSameAsBilling: item.shippingAddress === item.address,
      customerType: item.type || 'Corporate',
      city: item.city || '',
      state: item.state || '',
      pincode: item.pincode || '',
      creditDays: item.creditDays || '30',
      creditLimit: item.creditLimit || '0',
      attachments: item.attachments || { gstCert: '', panCard: '', tradeLicense: '', nda: '' }
    });
    setEditingIdentityId(item.id);
    
    // Defer opening to ensure DropdownMenu closes cleanly and releases body lock
    setTimeout(() => {
      setIsAddIdentityOpen(true);
    }, 10);
  };

  const handleSaveIdentity = () => {
    if (!newIdentity.name.trim() || !newIdentity.city.trim()) {
      toast({ variant: "destructive", title: "Validation Error", description: "Company Name and City are required." });
      return;
    }
    const id = editingIdentityId || `CUST-${Math.floor(1000 + Math.random() * 9000)}`;
    const baseData: Customer = {
      ...newIdentity,
      id, 
      name: newIdentity.name, 
      gstNumber: newIdentity.gstNumber.toUpperCase(), 
      pan: (newIdentity.pan || '').toUpperCase(),
      contactPerson: newIdentity.contactPerson, 
      contactNumber: newIdentity.contactNumber, 
      email: newIdentity.email,
      address: newIdentity.address, 
      shippingAddress: newIdentity.shippingSameAsBilling ? newIdentity.address : newIdentity.shippingAddress,
      type: 'Corporate', 
      location: newIdentity.city, 
      totalOrders: 0, 
      status: 'Active',
      attachments: newIdentity.attachments
    };
    onSaveCustomer(baseData);
    setIsAddIdentityOpen(false); 
    setEditingIdentityId(null);
  };

  const handleVerifyPassword = () => {
    const isMasterAdmin = currentUser?.toLowerCase() === 'master admin';
    let isMatch = isMasterAdmin ? passwordAttempt === 'admin123' : users.find(u => u.name === currentUser)?.password === passwordAttempt;
    if (isMatch) setDeleteStep(3);
    else toast({ variant: "destructive", title: "Authentication Failed", description: "Incorrect Password" });
  };

  const handleFinalDelete = () => {
    if (!customerToDelete) return;
    deleteDocumentNonBlocking(doc(db, 'customers', customerToDelete.id));
    setIsDeleteDialogOpen(false); setCustomerToDelete(null); setDeleteStep(1);
  };

  const handleOpenDelete = (record: Customer) => {
    setCustomerToDelete(record);
    setDeleteStep(1);
    setPasswordAttempt('');
    setShowDeletePassword(false);
    
    // Defer dialog to ensure clean unmounting of previous dropdown
    setTimeout(() => {
      setIsDeleteDialogOpen(true);
    }, 10);
  };

  const selectedCustomerData = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customers.find(c => c.id === selectedCustomerId) || null;
  }, [selectedCustomerId, customers]);

  const selectedIntel = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customerIntelMap[selectedCustomerId];
  }, [selectedCustomerId, customerIntelMap]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 font-body">
      <header className="flex flex-col lg:flex-row justify-between items-center gap-6 px-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-display font-black text-[#001F3D] uppercase tracking-tight">Customer Directory</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em]">Master Identity Ledger</p>
        </div>
        <div className="flex items-center gap-4">
          <Input placeholder="Search customers..." className="h-11 w-72 rounded-none bg-white border-slate-200 text-[11px] font-bold uppercase" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          <Button onClick={() => { setEditingIdentityId(null); setIsAddIdentityOpen(true); }} className="bg-[#001F3D] hover:bg-black text-white rounded-none h-11 px-8 font-bold text-[10px] uppercase shadow-xl">Onboard Customer</Button>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 px-1">
        {[
          { label: 'Total', val: kpis.total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Active', val: kpis.active, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Inactive', val: kpis.inactive, icon: XCircle, color: 'text-slate-400', bg: 'bg-slate-50' },
          { label: 'Outstanding', val: `₹ ${(kpis.outstanding / 100000).toFixed(1)}L`, icon: Landmark, color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'PO Value', val: `₹ ${(kpis.totalPO / 100000).toFixed(1)}L`, icon: ShoppingCart, color: 'text-primary', bg: 'bg-primary/5' },
        ].map(item => (
          <Card key={item.label} className="p-4 bg-white border-slate-200 shadow-sm rounded-none flex flex-col justify-between group hover:border-primary transition-all">
            <div className="flex justify-between items-start mb-4">
               <p className="text-[7px] font-black uppercase text-slate-400 tracking-widest">{item.label}</p>
               <div className={cn("p-1.5 rounded-none shadow-sm", item.bg, item.color)}><item.icon className="h-3 w-3" /></div>
            </div>
            <p className={cn("text-xl font-display font-black", item.color)}>{item.val}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden border-slate-200 bg-white shadow-2xl rounded-none">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between rounded-none">
           <h3 className="text-xl font-display font-bold text-[#001F3D] uppercase">Customer List</h3>
           <Badge variant="outline" className="bg-white border-slate-200 text-slate-400 font-bold text-[9px] h-8 px-4 uppercase rounded-none">{filteredItems.length} Records</Badge>
        </div>
        <Table className="rounded-none">
          <TableHeader className="bg-white border-b border-slate-100 rounded-none">
            <TableRow className="rounded-none">
              <TableHead className="font-bold text-[9px] uppercase py-6 px-8 rounded-none">Customer / Account</TableHead>
              <TableHead className="font-bold text-[9px] uppercase">Type / City</TableHead>
              <TableHead className="font-bold text-[9px] uppercase">GSTIN</TableHead>
              <TableHead className="font-bold text-[9px] uppercase">Outstanding</TableHead>
              <TableHead className="font-bold text-[9px] uppercase text-center">Status</TableHead>
              <TableHead className="font-bold text-[9px] uppercase text-right px-10">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="rounded-none">
            {filteredItems.map(item => (
              <TableRow key={item.id} className="hover:bg-slate-50/50 h-20 group rounded-none">
                <TableCell className="px-8 rounded-none" onClick={() => setSelectedCustomerId(item.id)}>
                   <div className="flex flex-col cursor-pointer"><span className="text-sm font-black text-[#001F3D] uppercase group-hover:text-primary">{item.name}</span><span className="text-[8px] text-slate-400 font-code font-bold uppercase mt-1">ID: {item.id}</span></div>
                </TableCell>
                <TableCell><span className="text-[10px] font-bold text-slate-700 uppercase">{item.city || item.location}</span></TableCell>
                <TableCell><span className="text-xs font-code font-bold text-slate-500 uppercase">{item.gstNumber || '---'}</span></TableCell>
                <TableCell><span className="text-sm font-display font-black text-rose-600">₹ {customerIntelMap[item.id]?.outstanding.toLocaleString()}</span></TableCell>
                <TableCell className="text-center"><Badge className={cn("text-[9px] font-bold uppercase px-3 rounded-none", item.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400')}>{item.status || 'Active'}</Badge></TableCell>
                <TableCell className="text-right px-10 rounded-none">
                   <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9 rounded-none"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 rounded-none p-1 shadow-2xl border-slate-100">
                         <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setSelectedCustomerId(item.id); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><ExternalLink className="h-4 w-4" /> View Profile</DropdownMenuItem>
                         <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleEditIdentity(item); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 cursor-pointer"><Edit2 className="h-4 w-4" /> Edit</DropdownMenuItem>
                         <DropdownMenuSeparator />
                         <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleOpenDelete(item); }} className="text-[10px] font-bold uppercase py-3 rounded-none gap-3 text-red-600 cursor-pointer"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                   </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Sheet open={!!selectedCustomerId} onOpenChange={(open) => !open && setSelectedCustomerId(null)}>
        <SheetContent className="sm:max-w-[800px] p-0 border-none shadow-2xl bg-white flex flex-col h-screen font-body overflow-hidden">
          {selectedCustomerData && (
            <>
              <SheetHeader className="p-10 bg-[#001F3D] text-white flex flex-row justify-between items-center shrink-0">
                 <div className="flex items-center gap-6">
                    <div className="h-20 w-20 rounded-none bg-white/10 flex items-center justify-center border-2 border-white/20 shadow-2xl backdrop-blur-md">
                       <Building2 className="h-10 w-10 text-primary" />
                    </div>
                    <div>
                       <SheetTitle className="text-3xl font-display font-black uppercase tracking-tight text-white leading-none mb-2">{selectedCustomerData.name}</SheetTitle>
                       <SheetDescription className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">Identity Node: {selectedCustomerData.id}</SheetDescription>
                    </div>
                 </div>
                 <div className="text-right">
                    <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-1">Status Node</p>
                    <Badge className="bg-emerald-500 text-white text-xl font-display font-black py-2 px-6 rounded-none">{selectedCustomerData.status || 'Active'}</Badge>
                 </div>
              </SheetHeader>

              <ScrollArea className="flex-1">
                 <div className="p-10 space-y-12 pb-32">
                    <div className="grid grid-cols-2 gap-8">
                       <Card className="p-8 bg-slate-50 border-none shadow-inner rounded-none space-y-6">
                          <div className="flex items-center gap-3 text-primary"><DollarSign className="h-4 w-4" /><h4 className="text-[10px] font-black uppercase tracking-widest">Financial Yield</h4></div>
                          <div className="space-y-4">
                             <div className="flex justify-between items-end"><span className="text-[9px] font-bold text-slate-400 uppercase">PO Value</span><span className="text-2xl font-display font-bold text-slate-900">₹ {selectedIntel?.poVal.toLocaleString()}</span></div>
                             <div className="flex justify-between items-center"><span className="text-[9px] font-bold text-slate-400 uppercase">Outstanding</span><span className="text-sm font-display font-black text-rose-600">₹ {selectedIntel?.outstanding.toLocaleString()}</span></div>
                          </div>
                       </Card>
                       <Card className="p-8 bg-slate-50 border-none shadow-inner rounded-none space-y-6">
                          <div className="flex items-center gap-3 text-indigo-600"><Target className="h-4 w-4" /><h4 className="text-[10px] font-black uppercase tracking-widest">Operational Sync</h4></div>
                          <div className="space-y-6">
                             <div className="flex justify-between items-end"><span className="text-[9px] font-bold text-slate-400 uppercase">Active Work Orders</span><span className="text-xl font-display font-bold text-primary">{selectedIntel?.activeWO}</span></div>
                             <div className="flex justify-between items-end"><span className="text-[9px] font-bold text-slate-400 uppercase">Proposals</span><span className="text-xl font-display font-bold text-slate-700">{selectedIntel?.quotes}</span></div>
                          </div>
                       </Card>
                    </div>

                    <div className="space-y-6">
                       <h3 className="text-xs font-bold uppercase tracking-widest text-[#001F3D] border-l-4 border-primary pl-4">Account Profile</h3>
                       <div className="grid grid-cols-1 gap-4 bg-slate-50 p-8 rounded-none">
                          <div className="flex flex-col gap-1 border-b border-slate-200 pb-4">
                             <span className="text-[9px] font-bold text-slate-400 uppercase">Primary Contact</span>
                             <span className="text-sm font-black uppercase text-[#001F3D]">{selectedCustomerData.contactPerson}</span>
                             <span className="text-xs font-bold text-slate-500">{selectedCustomerData.contactNumber}</span>
                          </div>
                          <div className="flex flex-col gap-1 border-b border-slate-200 pb-4">
                             <span className="text-[9px] font-bold text-slate-400 uppercase">Network Identifier</span>
                             <span className="text-sm font-bold text-slate-700">{selectedCustomerData.email}</span>
                          </div>
                          <div className="flex flex-col gap-1">
                             <span className="text-[9px] font-bold text-slate-400 uppercase">Registered Address</span>
                             <span className="text-xs font-medium text-slate-600 leading-relaxed uppercase">{selectedCustomerData.address}</span>
                          </div>
                       </div>
                    </div>
                 </div>
              </ScrollArea>
              <div className="absolute bottom-0 left-0 right-0 p-8 bg-white/80 backdrop-blur-md border-t border-slate-100 flex justify-end gap-4 z-50">
                 <Button variant="ghost" className="h-12 px-8 rounded-none font-bold uppercase text-[9px] text-slate-400" onClick={() => setSelectedCustomerId(null)}>Exit Matrix</Button>
                 <Button className="h-12 px-10 bg-[#001F3D] text-white rounded-none font-bold uppercase text-[9px] shadow-xl" onClick={() => { handleEditIdentity(selectedCustomerData); }}>Modify Identity</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={isAddIdentityOpen} onOpenChange={(open) => {
        setIsAddIdentityOpen(open);
        if (!open) {
          setEditingIdentityId(null);
        }
      }}>
        <DialogContent className="max-w-4xl h-[92vh] bg-white p-0 rounded-none flex flex-col gap-0 border-none">
          <DialogHeader className="p-8 bg-slate-50 border-b border-slate-100 flex flex-row justify-between items-center rounded-none">
             <div className="flex items-center gap-4">
                <div className="p-3 bg-[#001F3D] text-white rounded-none">
                   {editingIdentityId ? <Edit2 className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
                </div>
                <div>
                   <DialogTitle className="text-2xl font-display font-black text-[#001F3D] uppercase">{editingIdentityId ? 'MODIFY IDENTITY' : 'NEW CUSTOMER ONBOARDING'}</DialogTitle>
                   <DialogDescription className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mt-1">Institutional Identity Profile Matrix</DialogDescription>
                </div>
             </div>
             <Button variant="ghost" size="icon" onClick={() => setIsAddIdentityOpen(false)} className="rounded-none"><X className="h-6 w-6" /></Button>
          </DialogHeader>
          <ScrollArea className="flex-1">
             <div className="p-10 space-y-12">
                <div className="max-w-3xl mx-auto space-y-8">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Company Name *</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs" value={newIdentity.name} onChange={(e)=>handleInputChange('name', e.target.value)} /></div>
                      <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Customer Type</Label><Select value={newIdentity.customerType} onValueChange={(v)=>handleInputChange('customerType', v)}><SelectTrigger className="h-12 bg-slate-50 border-none rounded-none font-bold uppercase text-xs"><SelectValue /></SelectTrigger><SelectContent className="rounded-none">{CUSTOMER_TYPES.map(t=><SelectItem key={t} value={t} className="rounded-none text-[10px] font-bold uppercase">{t}</SelectItem>)}</SelectContent></Select></div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">GSTIN</Label><Input className="h-12 bg-slate-50 border-none rounded-none uppercase font-code text-xs" value={newIdentity.gstNumber} onChange={(e)=>handleInputChange('gstNumber', e.target.value)} /></div>
                      <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">PAN Number</Label><Input className="h-12 bg-slate-50 border-none rounded-none uppercase font-code text-xs" value={newIdentity.pan} onChange={(e)=>handleInputChange('pan', e.target.value)} /></div>
                   </div>

                   <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Contact Person</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs" value={newIdentity.contactPerson} onChange={(e)=>handleInputChange('contactPerson', e.target.value)} /></div>
                      <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Contact Number</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs" value={newIdentity.contactNumber} onChange={(e)=>handleInputChange('contactNumber', e.target.value)} /></div>
                   </div>

                   <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Network Email</Label><Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs" value={newIdentity.email} onChange={(e)=>handleInputChange('email', e.target.value)} /></div>

                   <div className="space-y-6 pt-10 border-t border-slate-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="h-1 w-8 bg-primary rounded-none" />
                        <h3 className="text-sm font-black uppercase text-[#001F3D] tracking-widest">Address Matrix</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Billing Address</Label>
                          <Textarea 
                            placeholder="Enter billing address node..." 
                            className="min-h-[100px] bg-slate-50 border-none rounded-none text-xs font-medium resize-none shadow-inner"
                            value={newIdentity.address}
                            onChange={(e) => handleInputChange('address', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between px-1">
                            <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Shipping Address</Label>
                            <div className="flex items-center gap-3 bg-slate-50 px-3 py-1 border border-slate-100">
                              <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">Same as Billing</span>
                              <Switch 
                                checked={newIdentity.shippingSameAsBilling}
                                onCheckedChange={(v) => handleInputChange('shippingSameAsBilling', v)}
                                className="scale-75"
                              />
                            </div>
                          </div>
                          <Textarea 
                            readOnly={newIdentity.shippingSameAsBilling}
                            placeholder="Enter shipping destination..." 
                            className={cn(
                              "min-h-[100px] border-none rounded-none text-xs font-medium resize-none shadow-inner transition-all",
                              newIdentity.shippingSameAsBilling ? "bg-slate-100/50 text-slate-400" : "bg-slate-50 text-slate-700"
                            )}
                            value={newIdentity.shippingAddress}
                            onChange={(e) => handleInputChange('shippingAddress', e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">City *</Label>
                          <Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs shadow-inner" value={newIdentity.city} onChange={(e)=>handleInputChange('city', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">State</Label>
                          <Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs shadow-inner" value={newIdentity.state} onChange={(e)=>handleInputChange('state', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Pin Code</Label>
                          <Input className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs shadow-inner" value={newIdentity.pincode} onChange={(e)=>handleInputChange('pincode', e.target.value)} />
                        </div>
                      </div>
                   </div>

                   <div className="space-y-6 pt-10 border-t border-slate-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="h-1 w-8 bg-primary rounded-none" />
                        <h3 className="text-sm font-black uppercase text-[#001F3D] tracking-widest">Commercial Protocol</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Credit Window (Days)</Label>
                          <Input type="number" className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs shadow-inner" value={newIdentity.creditDays} onChange={(e)=>handleInputChange('creditDays', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Credit Limit (₹)</Label>
                          <Input type="number" className="h-12 bg-slate-50 border-none rounded-none font-bold text-xs shadow-inner" value={newIdentity.creditLimit} onChange={(e)=>handleInputChange('creditLimit', e.target.value)} />
                        </div>
                      </div>
                   </div>

                   <div className="space-y-6 pt-10 border-t border-slate-100">
                      <div className="flex items-center gap-3 mb-8">
                        <div className="h-1 w-8 bg-primary rounded-none" />
                        <h3 className="text-sm font-black uppercase text-[#001F3D] tracking-widest">Attachments</h3>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                          { id: 'gstCert', label: 'GST Cert' },
                          { id: 'panCard', label: 'PAN Card' },
                          { id: 'tradeLicense', label: 'Trade License' },
                          { id: 'nda', label: 'NDA' }
                        ].map((doc) => (
                          <div key={doc.id} className="relative">
                            <input 
                              type="file" 
                              id={`upload-${doc.id}`} 
                              className="hidden" 
                              onChange={(e) => handleAttachment(doc.id, e.target.files?.[0] || null)}
                            />
                            <label 
                              htmlFor={`upload-${doc.id}`}
                              className={cn(
                                "flex flex-col items-center justify-center p-8 border-2 border-dashed transition-all cursor-pointer rounded-none text-center gap-3",
                                (newIdentity.attachments as any)[doc.id] 
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-600" 
                                  : "bg-slate-50 border-slate-100 text-slate-400 hover:border-primary/50 hover:bg-white"
                              )}
                            >
                              {(newIdentity.attachments as any)[doc.id] ? <CheckCircle2 className="h-8 w-8" /> : <Upload className="h-8 w-8" />}
                              <div className="space-y-1">
                                <span className="text-[9px] font-black uppercase tracking-widest">{doc.label}</span>
                                {(newIdentity.attachments as any)[doc.id] && (
                                  <p className="text-[8px] font-bold truncate max-w-[120px]">{(newIdentity.attachments as any)[doc.id]}</p>
                                )}
                              </div>
                            </label>
                          </div>
                        ))}
                      </div>
                   </div>
                </div>
             </div>
          </ScrollArea>
          <DialogFooter className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-4 rounded-none">
             <Button variant="ghost" className="h-14 px-10 rounded-none font-bold uppercase text-[10px] tracking-widest" onClick={()=>setIsAddIdentityOpen(false)}>Cancel</Button>
             <Button className="h-14 px-16 bg-[#001F3D] text-white rounded-none font-bold uppercase text-[10px] tracking-widest shadow-xl flex gap-3" onClick={handleSaveIdentity}>
                <Check className="h-4 w-4" /> Save Customer
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
        setIsDeleteDialogOpen(open);
        if (!open) {
          setShowDeletePassword(false);
          setPasswordAttempt('');
          setDeleteStep(1);
        }
      }}>
        <DialogContent className="max-w-md bg-white border-none shadow-2xl p-0 rounded-none overflow-hidden">
           <DialogHeader className="p-8 bg-red-600 text-white flex flex-row items-center gap-4 rounded-none">
              <Trash2 className="h-8 w-8" />
              <DialogTitle className="text-2xl font-display font-black uppercase">Secure Purge Protocol</DialogTitle>
           </DialogHeader>
           <div className="p-10 space-y-6">
              {deleteStep === 1 && (
                <div className="space-y-6 animate-in fade-in duration-500">
                   <p className="text-sm font-bold text-slate-700">Permanent data purge authorization requested for:</p>
                   <div className="p-6 bg-slate-50 border border-slate-100 rounded-none"><h4 className="text-lg font-black text-[#001F3D] uppercase">{customerToDelete?.name}</h4></div>
                   <div className="flex gap-4"><Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Abort</Button><Button className="flex-1 bg-[#001F3D] text-white rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setDeleteStep(2)}>Confirm</Button></div>
                </div>
              )}
              {deleteStep === 2 && (
                <div className="space-y-6">
                   <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase text-slate-500">Authorization Key</Label>
                      <div className="relative">
                        <Input type={showDeletePassword ? "text" : "password"} className="h-14 bg-slate-50 border-none rounded-none font-bold text-center" value={passwordAttempt} onChange={(e) => setPasswordAttempt(e.target.value)} />
                        <button type="button" onClick={() => setShowDeletePassword(!showDeletePassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-50">{showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                      </div>
                   </div>
                   <div className="flex gap-4"><Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setDeleteStep(1)}>Back</Button><Button className="flex-1 bg-blue-600 text-white rounded-none h-12 uppercase font-bold text-[10px]" onClick={handleVerifyPassword}>Authorize</Button></div>
                </div>
              )}
              {deleteStep === 3 && (
                <div className="space-y-6 text-center">
                   <AlertTriangle className="h-14 w-14 text-red-600 mx-auto animate-pulse" />
                   <h4 className="text-xl font-display font-black text-red-600 uppercase">Confirm Destruction</h4>
                   <div className="flex gap-4 pt-4"><Button variant="ghost" className="flex-1 rounded-none h-12 uppercase font-bold text-[10px]" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button><Button className="flex-1 bg-red-600 text-white rounded-none h-12 uppercase font-black text-[10px]" onClick={handleFinalDelete}>Delete Permanently</Button></div>
                </div>
              )}
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
