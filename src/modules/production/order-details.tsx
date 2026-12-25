"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { format, parseISO, isValid } from 'date-fns';
import { 
  ChevronLeft, 
  Save, 
  Plus, 
  Trash2, 
  Calendar as CalendarIcon, 
  DollarSign, 
  User, 
  Building2, 
  Hash, 
  CreditCard, 
  Target, 
  Clock, 
  ShieldCheck,
  FileText,
  Hammer,
  Sparkles,
  Link2,
  Cpu,
  BrainCircuit,
  Eye,
  UserCheck,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { cn, getFinancialYear, formatDocNumber } from '@/lib/utils';
import { Customer, SystemUser as StaffMember, Order, UISettings, BillingRecord, BillingLineItem, DropdownOption } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { DatePicker } from '@/components/ui/date-picker';
import { useFirestore, useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { doc, runTransaction, getDoc, collection } from 'firebase/firestore';

interface OrderDetailsProps {
  orderId: string | null;
  prefilledData?: any;
  onBack: () => void;
  customers: Customer[];
  staff: StaffMember[];
  onSave: (order: Order) => void;
  orders: Order[];
  uiSettings: UISettings;
  billing?: BillingRecord[];
  readOnly?: boolean;
}

const WORK_TYPES = [
  "REWORK",
  "MOULD",
  "PRESS TOOL",
  "JIG & FIXTURE",
  "GAUGES"
];

const WORK_TYPE_CODES: Record<string, string> = {
  "REWORK": "RW",
  "MOULD": "MLD",
  "PRESS TOOL": "PT",
  "JIG & FIXTURE": "JF",
  "GAUGES": "GS"
};

const ORDER_STATUS_WORKFLOW = [
  "Draft",
  "Planning",
  "Production",
  "Inspection",
  "Dispatch",
  "Completed",
  "Delivered"
];

export function OrderDetails({ orderId, prefilledData, onBack, customers, staff, onSave, orders, uiSettings, billing = [], readOnly = false }: OrderDetailsProps) {
  const { firestore: db, isOnline } = useFirebase();
  const { toast } = useToast();
  const isNew = !orderId;
  const [displayId, setDisplayId] = useState("");
  const [customer, setCustomer] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [lead, setLead] = useState("");
  const [projectOwner, setProjectOwner] = useState("");
  const [priority, setPriority] = useState<Order['priority']>('Medium');
  const [status, setStatus] = useState<Order['status']>('Planning');
  
  const [startDateStr, setStartDateStr] = useState("");
  const [endDateStr, setEndDateStr] = useState("");
  
  const [poNumber, setPoNumber] = useState("");
  const [poId, setPoId] = useState("");
  const [quotationId, setQuotationId] = useState("");
  const [jobWorkId, setJobWorkId] = useState("");
  const [typeOfWork, setTypeOfWork] = useState("");
  const [targetBudget, setTargetBudget] = useState("");
  const [orderItems, setOrderItems] = useState<BillingLineItem[]>([]);
  const [isCommitting, setIsCommitting] = useState(false);

  // DROPDOWN MASTER INTEGRATION: Fetch dynamic work types
  const typeOfWorkQuery = useMemoFirebase(() => collection(db, 'dropdown_options'), [db]);
  const { data: dbOptions } = useCollection<DropdownOption>(typeOfWorkQuery);

  const mergedWorkTypes = useMemo(() => {
    // 1. Initialize with source-controlled defaults
    const list = WORK_TYPES.map(label => ({
      label,
      code: WORK_TYPE_CODES[label],
      isSystem: true
    }));

    // 2. Append authorized master dropdown nodes
    if (dbOptions) {
      const custom = dbOptions
        .filter(opt => opt.module === 'Production Hub' && opt.page === 'Work Orders' && opt.field === 'type_of_work' && opt.status === 'Active')
        .map(opt => ({
          label: opt.label,
          code: opt.value,
          isSystem: false
        }));

      // 3. Prevent duplicate identity nodes (by value code)
      const seenCodes = new Set(list.map(l => l.code));
      custom.forEach(c => {
        if (!seenCodes.has(c.code)) {
          list.push(c);
          seenCodes.add(c.code);
        }
      });
    }

    return list;
  }, [dbOptions]);

  // PREVIEW NODE: Atomic counter lookup for ID preview
  const [nextSerialPreview, setNextSerialPreview] = useState<number | null>(null);

  const purchaseOrders = useMemo(() => {
    return (billing || []).filter(record => record.type === 'purchase_order');
  }, [billing]);

  // PRIMARY DATA LOADER
  useEffect(() => {
    if (orderId) {
      const existing = orders.find(o => o.id === orderId);
      if (existing) {
        setDisplayId(existing.id);
        setCustomer(existing.customer);
        setCustomerId(existing.customerId || "");
        setCustomerCode(existing.customerCode || "");
        setLead(existing.owner || "");
        setProjectOwner(existing.projectOwner || "");
        setPriority(existing.priority);
        setStatus(existing.status);
        setPoNumber(existing.poNumber || "");
        setPoId(existing.poId || "");
        setQuotationId(existing.quotationId || "");
        setJobWorkId(existing.jobWorkId || "");
        setTypeOfWork(existing.typeOfWork || "");
        setTargetBudget(existing.targetBudget || "");
        setOrderItems(existing.items || []);
        
        const parseToISO = (str?: string) => {
          if (!str) return "";
          if (str.includes('.')) {
            const [d, m, y] = str.split('.');
            return `${y}-${m}-${d}`;
          }
          return str;
        };

        setStartDateStr(parseToISO(existing.startDate));
        setEndDateStr(parseToISO(existing.endDate));
      }
    } else {
      setDisplayId("PENDING_ALLOCATION");
      if (prefilledData) {
        setCustomer(prefilledData.customer || "");
        setCustomerId(prefilledData.customerId || "");
        setQuotationId(prefilledData.number || prefilledData.quotationNumber || "");
        setJobWorkId(prefilledData.jobWorkId || "");
        const sourceAmount = parseFloat(prefilledData.amount || prefilledData.targetBudget || "0");
        setTargetBudget(sourceAmount.toFixed(2));
        setOrderItems(prefilledData.items || []);
        setStartDateStr(new Date().toISOString().split('T')[0]);
      } else {
        setCustomer(""); setCustomerId(""); setCustomerCode(""); setLead(""); setProjectOwner(""); setPriority("Medium"); setStatus("Planning");
        setStartDateStr(""); setEndDateStr(""); setPoNumber(""); setPoId(""); setQuotationId("");
        setJobWorkId(""); setTypeOfWork(""); setTargetBudget(""); setOrderItems([]);
      }
    }
  }, [orderId, prefilledData, orders]);

  // IDENTITY SYNC: 3-letter Short Code Lookup
  useEffect(() => {
    if (!orderId && (customerId || customer)) {
      const custRecord = customerId 
        ? customers.find(c => c.id === customerId)
        : customers.find(c => c.name.toLowerCase() === customer.toLowerCase());
      
      if (custRecord) {
        if (!customerId) setCustomerId(custRecord.id);
        if (custRecord.shortCode) setCustomerCode(custRecord.shortCode);
      }
    }
  }, [customerId, customer, customers, orderId]);

  // PREVIEW PROTOCOL: Fetch next sequence node for preview
  useEffect(() => {
    if (isNew && customerCode && customerCode.length === 3 && typeOfWork) {
      const matchedType = mergedWorkTypes.find(t => t.label === typeOfWork);
      const typeCode = matchedType?.code || "GEN";
      const counterRef = doc(db, 'production_sequences', `${customerCode}_${typeCode}`);
      getDoc(counterRef).then(snap => {
        setNextSerialPreview((snap.exists() ? snap.data().current : 0) + 1);
      }).catch(err => {
        console.error('Sequence preview failed:', err);
      });
    } else {
      setNextSerialPreview(null);
    }
  }, [isNew, customerCode, typeOfWork, db, mergedWorkTypes]);

  const handleCommitOrder = async () => {
    if (readOnly) return;
    if (!isOnline) {
      toast({ variant: "destructive", title: "Offline Lock", description: "Work Order creation requires a live connection." });
      return;
    }
    if (!customer || !customerCode || customerCode.length !== 3 || !typeOfWork || !startDateStr || !endDateStr) {
      toast({ variant: "destructive", title: "Validation Failure", description: "Identity, Type, and Timeline are mandatory." });
      return;
    }

    setIsCommitting(true);

    try {
      const formatDate = (isoStr: string) => {
        const date = parseISO(isoStr);
        return isValid(date) ? format(date, 'dd.MM.yyyy') : isoStr;
      };

      await runTransaction(db, async (transaction) => {
        const matchedType = mergedWorkTypes.find(t => t.label === typeOfWork);
        const typeCode = matchedType?.code || "GEN";
        const counterRef = doc(db, 'production_sequences', `${customerCode}_${typeCode}`);
        const counterDoc = await transaction.get(counterRef);
        
        const nextSerial = (counterDoc.exists() ? counterDoc.data().current : 0) + 1;
        const finalId = `${customerCode}-${typeCode}-${nextSerial.toString().padStart(3, '0')}`;

        const existingRef = doc(db, 'orders', finalId);
        const existingDoc = await transaction.get(existingRef);
        if (existingDoc.exists()) throw new Error(`Document identifier conflict: ${finalId}.`);

        const orderToSave: Order = {
          id: finalId,
          customer, customerId, customerCode,
          poNumber, poId, quotationId, jobWorkId, typeOfWork,
          startDate: formatDate(startDateStr), endDate: formatDate(endDateStr),
          priority, status, owner: lead || 'Unassigned', projectOwner: projectOwner || 'Not Assigned',
          targetBudget, items: orderItems,
          progress: isNew ? 0 : (orders.find(o => o.id === orderId)?.progress || 0),
          amountSpent: isNew ? '₹ 0.00' : (orders.find(o => o.id === orderId)?.amountSpent || '₹ 0.00'),
          routing: isNew ? [] : (orders.find(o => o.id === orderId)?.routing || [])
        };

        transaction.set(existingRef, orderToSave, { merge: true });
        transaction.set(counterRef, { current: nextSerial }, { merge: true });

        if (jobWorkId) {
          const jwRef = doc(db, 'job_work', jobWorkId);
          transaction.update(jwRef, { orderId: finalId, status: 'In Progress', updatedAt: new Date().toISOString() });
        }
      });

      toast({ title: "Work Order Committed" });
      onBack();
    } catch (err: any) {
      console.error('Work Order Transaction Failure:', err);
      toast({ variant: "destructive", title: "Persistence Failure", description: err.message });
    } finally {
      setIsCommitting(false);
    }
  };

  const previewId = useMemo(() => {
    if (!isNew) return displayId;
    const code = customerCode && customerCode.length === 3 ? customerCode : "CODE";
    const matchedType = mergedWorkTypes.find(t => t.label === typeOfWork);
    const type = matchedType?.code || "TYPE";
    const seq = nextSerialPreview ? nextSerialPreview.toString().padStart(3, '0') : "SEQ";
    return `${code}-${type}-${seq}`;
  }, [isNew, displayId, customerCode, typeOfWork, nextSerialPreview, mergedWorkTypes]);

  const isCodeMissing = useMemo(() => {
    return isNew && (customerId || customer) && (!customerCode || customerCode.length !== 3);
  }, [isNew, customerId, customer, customerCode]);

  return (
    <div className="space-y-8 max-w-[1300px] mx-auto pb-20 animate-in fade-in slide-in-from-bottom-2 duration-700">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 px-2">
        <div className="flex items-center gap-5">
          <button type="button" onClick={onBack} className="h-12 w-12 text-slate-400 hover:bg-slate-100 rounded-2xl flex items-center justify-center transition-all">
            <ChevronLeft className="h-7 w-7" />
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-3xl font-display font-bold uppercase text-[#001F3D] tracking-tight leading-none">
                {readOnly ? 'View Work Order' : isNew ? 'Initialize Work Order' : 'Work Order Matrix'}
              </h2>
              <div className="h-2 w-2 rounded-full bg-accent animate-pulse-red" />
            </div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Master Order Hub v2.4</p>
          </div>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <Button 
            variant="ghost"
            type="button"
            className="flex-1 md:flex-none h-12 font-bold text-[10px] uppercase tracking-widest rounded-xl" 
            onClick={onBack}
          >
            {readOnly ? 'Close View' : 'Discard Changes'}
          </Button>
          {!readOnly && (
            <Button 
              disabled={isCommitting || !isOnline || isCodeMissing}
              type="button"
              className="flex-1 md:flex-none bg-[#001F3D] hover:bg-black text-white gap-3 h-12 px-8 font-bold text-[10px] uppercase tracking-widest rounded-xl shadow-xl shadow-primary/20 transition-all" 
              onClick={handleCommitOrder}
            >
              {isCommitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isNew ? 'Finalize Work Order' : 'Synchronize Identity'}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <Card className="lg:col-span-8 p-10 bg-white border-slate-200/60 shadow-2xl rounded-[2.5rem] relative overflow-hidden">
          <div className="space-y-12 relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-1 w-10 bg-primary rounded-full" />
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.25em]">Traceability Protocol</h3>
              </div>
              <div className="bg-slate-900 text-white px-6 py-2 rounded-xl flex items-center gap-4 shadow-xl">
                 <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Serial Preview:</span>
                 <span className="text-xs font-code font-black text-primary uppercase">{previewId}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                  <Building2 className="h-3 w-3" /> Customer Master
                </Label>
                <Select disabled={readOnly || isCommitting} value={customerId} onValueChange={(id) => {
                  const c = customers.find(x => x.id === id);
                  if (c) {
                    setCustomerId(id);
                    setCustomer(c.name);
                    setCustomerCode(c.shortCode || "");
                  }
                }}>
                  <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                    <SelectValue placeholder="Identify Account..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                    {customers.filter(c => c.name).map(c => (
                      <SelectItem key={c.id} value={c.id} className="text-xs font-bold uppercase tracking-wider">{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                  <Hash className="h-3 w-3" /> Customer Short Code
                </Label>
                <Input 
                  disabled={readOnly || isCommitting}
                  maxLength={3}
                  placeholder="???" 
                  className={cn(
                    "h-12 bg-white border-2 rounded-xl text-center font-code font-black text-lg uppercase focus-visible:ring-primary/20",
                    isCodeMissing ? "border-red-500" : "border-primary/10"
                  )} 
                  value={customerCode}
                  onChange={(e) => setCustomerCode(e.target.value.toUpperCase())}
                />
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                  <Hammer className="h-3 w-3" /> Type of Work
                </Label>
                <Select disabled={readOnly || isCommitting} value={typeOfWork} onValueChange={setTypeOfWork}>
                  <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase shadow-inner">
                    <SelectValue placeholder="Identify work type..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                    {mergedWorkTypes.map(type => (
                      <SelectItem key={type.code} value={type.label} className="text-xs font-bold uppercase">
                        {type.label} ({type.code})
                        {!type.isSystem && <Badge className="ml-2 bg-primary/10 text-primary border-none text-[7px] font-black uppercase">Custom</Badge>}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                  <CalendarIcon className="h-3 w-3" /> Execution Start
                </Label>
                <DatePicker 
                  disabled={readOnly || isCommitting}
                  value={startDateStr}
                  onChange={setStartDateStr}
                  placeholder="SELECT START DATE"
                  className="h-12"
                />
              </div>
              
              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                  <CalendarIcon className="h-3.5 w-3.5 text-primary" /> Promised Delivery
                </Label>
                <DatePicker 
                  disabled={readOnly || isCommitting}
                  value={endDateStr}
                  onChange={setEndDateStr}
                  placeholder="SELECT DELIVERY DATE"
                  className="h-12"
                />
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                  <Link2 className="h-3 w-3" /> Quotation Linkage
                </Label>
                <Input value={quotationId || 'MANUAL_ENTRY'} readOnly className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold font-code text-slate-400 opacity-60" />
              </div>
            </div>

            <div className="pt-6">
              <div className="flex items-center gap-3 mb-8">
                <DollarSign className="h-4 w-4 text-primary" />
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.25em]">Commercial Value Matrix</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-3">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Allocated Budget (₹)</Label>
                  <div className="relative">
                    <Input 
                      disabled={readOnly || isCommitting}
                      placeholder="0.00" 
                      className="h-16 bg-slate-50 border-none rounded-2xl font-display font-bold text-2xl text-[#001F3D] shadow-inner pl-12 focus-visible:ring-primary/20"
                      value={targetBudget}
                      onChange={(e) => setTargetBudget(e.target.value)}
                    />
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 font-display font-bold text-2xl text-slate-300">₹</span>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                      <UserCheck className="h-3 w-3" /> Project Owner
                    </Label>
                    <Select disabled={readOnly || isCommitting} value={projectOwner} onValueChange={setProjectOwner}>
                      <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase">
                        <SelectValue placeholder="Identify Project Owner..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                        {staff.filter(s => s.name).map(s => (
                          <SelectItem key={s.id} value={s.name} className="text-xs font-bold uppercase tracking-wider">{s.name} ({s.role})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1 flex items-center gap-2">
                      <User className="h-3 w-3" /> Production Command Lead
                    </Label>
                    <Select disabled={readOnly || isCommitting} value={lead} onValueChange={setLead}>
                      <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase">
                        <SelectValue placeholder="Assign Commander..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                        {staff.filter(s => s.name).map(s => (
                          <SelectItem key={s.id} value={s.name} className="text-xs font-bold uppercase tracking-wider">{s.name} ({s.role})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-6">
              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Priority Protocol</Label>
                <Select disabled={readOnly || isCommitting} value={priority} onValueChange={(val: any) => setPriority(val)}>
                  <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100">
                    <SelectItem value="High" className="text-xs font-bold uppercase text-red-600">Flash_Priority (Critical)</SelectItem>
                    <SelectItem value="Medium" className="text-xs font-bold uppercase">Standard_Protocol</SelectItem>
                    <SelectItem value="Low" className="text-xs font-bold uppercase">Backlog_Queue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-3">
                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Operational State</Label>
                <Select disabled={readOnly || isCommitting} value={status} onValueChange={(val: any) => setStatus(val)}>
                  <SelectTrigger className="h-12 bg-slate-50 border-none rounded-xl text-xs font-bold uppercase">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-100">
                    {ORDER_STATUS_WORKFLOW.map(s => (
                      <SelectItem key={s} value={s} className="text-xs font-bold uppercase">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-4 space-y-8 sticky top-24">
          <Card className="p-10 bg-[#001F3D] text-white border-none shadow-2xl rounded-[2.5rem] flex flex-col relative overflow-hidden group">
            <div className="space-y-10 flex-grow relative z-10">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-[0.25em]">Matrix Overview</h3>
                <Badge className="bg-primary/20 text-primary border-none text-[8px] font-bold uppercase px-2">WO_INITIALIZE</Badge>
              </div>
              <div className="space-y-8">
                <div className="space-y-2">
                   <p className="text-[8px] font-black text-white/20 uppercase tracking-widest">Source Document</p>
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-white/5 rounded-lg text-primary"><FileText className="h-4 w-4" /></div>
                      <span className="text-xs font-bold font-code">{quotationId || 'MANUAL_ENTRY'}</span>
                   </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[9px] font-bold uppercase text-white/30 tracking-widest">Linked Part Matrix ({orderItems.length})</p>
                  <div className="space-y-2">
                    {orderItems.slice(0, 5).map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center py-2 border-b border-white/5">
                        <span className="text-[10px] font-bold text-white/60 uppercase truncate flex-1 pr-4">{item.description}</span>
                        <span className="text-[10px] font-bold text-primary">{item.qty} {item.unit}</span>
                      </div>
                    ))}
                    {orderItems.length > 5 && <p className="text-[9px] text-white/20 font-bold uppercase text-center mt-2">+{orderItems.length - 5} More Items</p>}
                    {orderItems.length === 0 && <p className="text-[9px] text-white/20 font-bold uppercase italic text-center py-4">No Items Attached</p>}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
