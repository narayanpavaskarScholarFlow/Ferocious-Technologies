
"use client";

import { useState, useMemo } from 'react';
import { 
  Order, 
  BillingRecord, 
  QualityReport, 
  TrainingAssignment, 
  SystemUser, 
  WorkLogEntry 
} from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Clock, 
  ShieldCheck, 
  Zap, 
  ChevronRight, 
  GraduationCap, 
  Edit3,
  Calendar,
  Target
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  isToday, 
  parseISO, 
  isAfter, 
  subDays, 
  startOfMonth, 
  isValid, 
  isWithinInterval, 
  startOfToday,
  endOfToday,
  startOfWeek,
  endOfWeek,
  endOfMonth,
  format
} from 'date-fns';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';

interface ActivityFeedProps {
  orders: Order[];
  billing: BillingRecord[];
  reports: QualityReport[];
  assignments: TrainingAssignment[];
  users: SystemUser[];
  logs: WorkLogEntry[];
  leaves: any[];
  currentUser?: string | null;
}

type RangeType = 'Today' | 'Week' | 'Month' | 'Quarter' | 'Year';

export function ActivityFeed({ orders, reports, assignments, users, logs, currentUser }: ActivityFeedProps) {
  // Robust identity resolution for sessions and real Auth UIDs
  const initialUserId = useMemo(() => {
    return users.find(u => u.id === currentUser || u.name === currentUser || u.email === currentUser)?.id || users[0]?.id || '';
  }, [users, currentUser]);

  const [selectedUserId, setSelectedUserId] = useState<string>(initialUserId);
  const [dateRange, setDateRange] = useState<RangeType>('Month');
  
  // Financial Year Selection (April to March)
  const currentFYStartYear = new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1;
  const [selectedFY, setSelectedFY] = useState<number>(currentFYStartYear);
  const [selectedQuarter, setSelectedQuarter] = useState<number>(() => {
    const m = new Date().getMonth();
    if (m >= 3 && m <= 5) return 1;
    if (m >= 6 && m <= 8) return 2;
    if (m >= 9 && m <= 11) return 3;
    return 4;
  });

  const selectedUser = useMemo(() => users.find(u => u.id === selectedUserId), [users, selectedUserId]);

  const safeParseLedgerDate = (d: any): Date => {
    if (!d) return new Date(0);
    if (d instanceof Date) return d;
    
    // Handle dd.MM.yyyy (used in Orders)
    if (typeof d === 'string' && d.includes('.') && d.split('.').length === 3) {
      const [day, month, year] = d.split('.');
      const parsed = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      if (isValid(parsed)) return parsed;
    }
    
    // Handle "19 Dec 2026" (used in Work Logs)
    const native = new Date(d);
    if (isValid(native)) return native;

    return parseISO(d);
  };

  const windowBoundaries = useMemo(() => {
    const now = new Date();
    let start = startOfMonth(now);
    let end = now;

    if (dateRange === 'Today') {
      start = startOfToday();
      end = endOfToday();
    } else if (dateRange === 'Week') {
      start = startOfWeek(now, { weekStartsOn: 1 });
      end = endOfWeek(now, { weekStartsOn: 1 });
    } else if (dateRange === 'Month') {
      start = startOfMonth(now);
      end = endOfMonth(now);
    } else if (dateRange === 'Quarter') {
      // Fiscal Quarters (April Start)
      if (selectedQuarter === 1) { start = new Date(selectedFY, 3, 1); end = new Date(selectedFY, 5, 30, 23, 59, 59); }
      else if (selectedQuarter === 2) { start = new Date(selectedFY, 6, 1); end = new Date(selectedFY, 8, 30, 23, 59, 59); }
      else if (selectedQuarter === 3) { start = new Date(selectedFY, 9, 1); end = new Date(selectedFY, 11, 31, 23, 59, 59); }
      else { start = new Date(selectedFY + 1, 0, 1); end = new Date(selectedFY + 1, 2, 31, 23, 59, 59); }
    } else if (dateRange === 'Year') {
      start = new Date(selectedFY, 3, 1);
      end = new Date(selectedFY + 1, 2, 31, 23, 59, 59);
    }

    return { start, end };
  }, [dateRange, selectedFY, selectedQuarter]);

  const filteredData = useMemo(() => {
    if (!selectedUserId) return { logs: [], reports: [], assignments: [], orders: [] };

    const { start, end } = windowBoundaries;
    const interval = { start, end };

    const userLogs = logs.filter(l => 
      (l.operatorId === selectedUserId || l.operator === selectedUser?.name) && 
      isWithinInterval(safeParseLedgerDate(l.date), interval)
    );
    
    const userReports = reports.filter(r => 
      r.inspector === selectedUser?.name && 
      isWithinInterval(safeParseLedgerDate(r.createdAt), interval)
    );
    
    const userAssignments = assignments.filter(a => 
      a.userId === selectedUserId && 
      isWithinInterval(safeParseLedgerDate(a.assignedDate), interval)
    );
    
    const userOrders = orders.filter(o => 
      (o.owner === selectedUser?.name || o.projectOwner === selectedUser?.name || o.routing?.some(r => r.responsiblePersonId === selectedUserId)) &&
      (isWithinInterval(safeParseLedgerDate(o.startDate), interval) || isWithinInterval(safeParseLedgerDate(o.endDate), interval))
    );

    return { logs: userLogs, reports: userReports, assignments: userAssignments, orders: userOrders };
  }, [selectedUserId, windowBoundaries, logs, reports, assignments, orders, selectedUser]);

  const stats = useMemo(() => {
    const totalHours = filteredData.logs.reduce((acc, l) => acc + (parseFloat(l.duration) || 0), 0);
    const completedTasks = filteredData.logs.length;
    const qualityScore = filteredData.reports.length > 0 
      ? Math.round((filteredData.reports.filter(r => r.verdict === 'Pass').length / filteredData.reports.length) * 100) 
      : 100;
    const trainingComplete = filteredData.assignments.length > 0 
      ? Math.round((filteredData.assignments.filter(a => a.status === 'Completed').length / filteredData.assignments.length) * 100)
      : 100;

    const score = Math.round((qualityScore * 0.4) + (trainingComplete * 0.2) + (Math.min(100, (totalHours / (dateRange === 'Year' ? 1920 : dateRange === 'Quarter' ? 480 : 160)) * 100) * 0.4));

    return { totalHours, completedTasks, qualityScore, trainingComplete, score };
  }, [filteredData, dateRange]);

  const trendData = useMemo(() => {
    return [
      { name: 'P1', score: 85 },
      { name: 'P2', score: 88 },
      { name: 'P3', score: 92 },
      { name: 'P4', score: stats.score },
    ];
  }, [stats.score]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 font-body pb-20">
      <div className="flex flex-col lg:flex-row justify-between items-center gap-6 px-2">
        <div className="flex flex-wrap items-center gap-6 flex-1 w-full">
           <div className="space-y-1 shrink-0">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em] ml-1">Identity Node</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="h-12 w-full lg:min-w-[280px] bg-white border-slate-200 rounded-xl font-bold uppercase shadow-sm">
                  <SelectValue placeholder="Select Employee..." />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-2xl">
                  {users.filter(u => u.name).map(u => <SelectItem key={u.id} value={u.id} className="text-[10px] font-bold uppercase py-3">{u.name} ({u.role})</SelectItem>)}
                </SelectContent>
              </Select>
           </div>
           
           <div className="space-y-1 shrink-0">
              <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em] ml-1">Analysis Window</Label>
              <Select value={dateRange} onValueChange={(v: any) => setDateRange(v)}>
                <SelectTrigger className="h-12 w-full lg:w-40 bg-white border-slate-200 rounded-xl font-bold uppercase shadow-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-2xl">
                  {['Today', 'Week', 'Month', 'Quarter', 'Year'].map(r => <SelectItem key={r} value={r} className="text-[10px] font-bold uppercase">{r}</SelectItem>)}
                </SelectContent>
              </Select>
           </div>

           {(dateRange === 'Quarter' || dateRange === 'Year') && (
             <div className="space-y-1 shrink-0 animate-in slide-in-from-left-2 duration-300">
                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em] ml-1">Fiscal Year</Label>
                <Select value={selectedFY.toString()} onValueChange={(v) => setSelectedFY(parseInt(v))}>
                  <SelectTrigger className="h-12 w-32 bg-white border-slate-200 rounded-xl font-bold uppercase shadow-sm font-code">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl">
                    {[2024, 2025, 2026, 2027].map(fy => <SelectItem key={fy} value={fy.toString()} className="text-[10px] font-bold font-code">FY{fy}-{fy+1}</SelectItem>)}
                  </SelectContent>
                </Select>
             </div>
           )}

           {dateRange === 'Quarter' && (
             <div className="space-y-1 shrink-0 animate-in slide-in-from-left-2 duration-300">
                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em] ml-1">Quarter</Label>
                <Select value={selectedQuarter.toString()} onValueChange={(v) => setSelectedQuarter(parseInt(v))}>
                  <SelectTrigger className="h-12 w-28 bg-white border-slate-200 rounded-xl font-bold uppercase shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-2xl">
                    {[1, 2, 3, 4].map(q => <SelectItem key={q} value={q.toString()} className="text-[10px] font-bold uppercase">Q{q}</SelectItem>)}
                  </SelectContent>
                </Select>
             </div>
           )}
        </div>
        <div className="flex items-center gap-4">
           <Badge variant="outline" className="h-12 px-8 font-display text-xl font-black bg-[#001F3D] text-white border-none rounded-2xl shadow-xl">
             {stats.score}% <span className="text-[9px] font-bold uppercase ml-2 text-white/40 tracking-widest leading-none">Net Score</span>
           </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
             {[
               { label: 'Yield Hours', val: `${stats.totalHours.toFixed(1)}h`, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
               { label: 'Task Velocity', val: stats.completedTasks, icon: Zap, color: 'text-amber-600', bg: 'bg-amber-50' },
               { label: 'Quality Fidelity', val: `${stats.qualityScore}%`, icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
               { label: 'Training Sync', val: `${stats.trainingComplete}%`, icon: GraduationCap, color: 'text-indigo-600', bg: 'bg-indigo-50' },
             ].map(kpi => (
               <Card key={kpi.label} className="p-6 bg-white border-slate-200 shadow-sm flex flex-col justify-between group hover:border-primary transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">{kpi.label}</p>
                    <div className={cn("p-2 rounded-xl shadow-sm", kpi.bg, kpi.color)}><kpi.icon className="h-4 w-4" /></div>
                  </div>
                  <p className={cn("text-2xl font-display font-black", kpi.color)}>{kpi.val}</p>
               </Card>
             ))}
          </div>

          <Tabs defaultValue="contributions" className="w-full">
            <TabsList className="bg-slate-100 p-1.5 rounded-full mb-6 h-12 inline-flex border border-slate-200 shadow-sm w-fit">
              <TabsTrigger value="contributions" className="rounded-full px-8 h-9 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">WO Contribution</TabsTrigger>
              <TabsTrigger value="yield" className="rounded-full px-8 h-9 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">Daily Yield Logs</TabsTrigger>
              <TabsTrigger value="skills" className="rounded-full px-8 h-9 font-bold text-[10px] uppercase tracking-widest data-[state=active]:bg-[#001F3D] data-[state=active]:text-white transition-all">Skill Matrix</TabsTrigger>
            </TabsList>

            <TabsContent value="contributions" className="m-0 animate-in fade-in duration-500">
               <Card className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-[2rem]">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow>
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase">Work Order Node</TableHead>
                        <TableHead className="text-[10px] font-black uppercase">Identity Account</TableHead>
                        <TableHead className="text-center text-[10px] font-black uppercase">Hours Contributed</TableHead>
                        <TableHead className="text-center text-[10px] font-black uppercase">State</TableHead>
                        <TableHead className="text-right px-8"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredData.orders.map(order => {
                        const userLogs = logs.filter(l => l.workOrderId === order.id && (l.operatorId === selectedUserId || l.operator === selectedUser?.name));
                        const userHours = userLogs.reduce((acc, l) => acc + (parseFloat(l.duration) || 0), 0);
                        return (
                          <TableRow key={order.id} className="h-20 border-slate-50 hover:bg-slate-50/30 group">
                            <TableCell className="px-8"><span className="font-display font-bold text-primary">#{order.id}</span></TableCell>
                            <TableCell><span className="text-xs font-bold text-slate-700 uppercase tracking-tight">{order.customer}</span></TableCell>
                            <TableCell className="text-center"><span className="text-sm font-display font-bold text-[#001F3D]">{userHours.toFixed(1)}h</span></TableCell>
                            <TableCell className="text-center"><Badge className="bg-slate-100 text-slate-500 border-none text-[8px] font-bold uppercase px-3">{order.status}</Badge></TableCell>
                            <TableCell className="text-right px-8"><ChevronRight className="h-4 w-4 text-slate-200 ml-auto" /></TableCell>
                          </TableRow>
                        );
                      })}
                      {filteredData.orders.length === 0 && (
                        <TableRow><TableCell colSpan={5} className="h-40 text-center opacity-30 text-[10px] font-bold uppercase italic">No project nodes detected for this identity.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
               </Card>
            </TabsContent>

            <TabsContent value="yield" className="m-0 animate-in fade-in duration-500">
               <Card className="overflow-hidden border-slate-200 bg-white shadow-xl rounded-[2rem]">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow>
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase">Session Date</TableHead>
                        <TableHead className="text-[10px] font-black uppercase">Work Order</TableHead>
                        <TableHead className="text-[10px] font-black uppercase">Resource Node</TableHead>
                        <TableHead className="text-center text-[10px] font-black uppercase">Duration</TableHead>
                        <TableHead className="text-right px-8">Technical Note</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredData.logs.map(log => (
                        <TableRow key={log.id} className="h-20 border-slate-50 hover:bg-slate-50/30">
                          <TableCell className="px-8 font-code text-[10px] font-bold text-slate-400">{log.date}</TableCell>
                          <TableCell><Badge variant="outline" className="border-primary/20 text-primary font-bold">#{log.workOrderId}</Badge></TableCell>
                          <TableCell><span className="text-[10px] font-bold text-slate-600 uppercase">{log.resourceName}</span></TableCell>
                          <TableCell className="text-center font-display font-bold text-slate-900">{log.duration}</TableCell>
                          <TableCell className="text-right px-8"><p className="text-[9px] text-slate-400 font-medium italic truncate max-w-[200px]">"{log.activity}"</p></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
               </Card>
            </TabsContent>

            <TabsContent value="skills" className="m-0 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {filteredData.assignments.map(asg => (
                   <Card key={asg.id} className="p-6 bg-white border-slate-200 shadow-sm rounded-2xl flex flex-col justify-between group hover:border-indigo-500/50 transition-all">
                      <div className="flex justify-between items-start">
                         <div className="space-y-1">
                            <h4 className="text-sm font-bold text-[#001F3D] uppercase">{asg.trainingTitle}</h4>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Deadline: {asg.targetDate}</p>
                         </div>
                         <Badge className={cn("text-[8px] font-bold uppercase", asg.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700')}>{asg.status}</Badge>
                      </div>
                   </Card>
                 ))}
               </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="lg:col-span-4 space-y-6 sticky top-24">
          <Card className="p-8 bg-slate-50 border border-slate-200 shadow-xl rounded-[2.5rem] relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.05] pointer-events-none transition-opacity"><Target className="h-32 w-32" /></div>
            <div className="relative z-10 space-y-10">
               <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#001F3D] uppercase tracking-widest border-l-4 border-primary pl-4">Audit Trace</h3>
                  <Badge variant="outline" className="bg-white border-slate-200 text-slate-400 text-[8px] font-bold">ANALYSIS_ACTIVE</Badge>
               </div>

               <div className="space-y-8">
                  <div className="space-y-4">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]">Yield Momentum</p>
                     <div className="h-[120px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                           <AreaChart data={trendData}>
                              <Area type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={3} fill="#3b82f622" />
                           </AreaChart>
                        </ResponsiveContainer>
                     </div>
                  </div>

                  <div className="space-y-3">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]">Compliance Matrix</p>
                     <div className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between group hover:border-emerald-500 transition-all">
                        <div className="flex items-center gap-3">
                           <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><ShieldCheck className="h-4 w-4" /></div>
                           <span className="text-[10px] font-bold text-slate-600 uppercase">Quality Fidelity</span>
                        </div>
                        <span className="text-sm font-display font-black text-emerald-600">{stats.qualityScore}%</span>
                     </div>
                  </div>
               </div>
            </div>
          </Card>

          <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-[2.5rem] space-y-8">
             <div className="flex items-center gap-3">
                <Edit3 className="h-4 w-4 text-primary" />
                <h4 className="text-[10px] font-black uppercase text-slate-900 tracking-widest">Management Protocol</h4>
             </div>
             <div className="space-y-6">
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                   Analysis for the window <b>{format(windowBoundaries.start, 'dd MMM yyyy')}</b> to <b>{format(windowBoundaries.end, 'dd MMM yyyy')}</b> completed.
                </p>
                <Button className="w-full h-12 bg-[#001F3D] hover:bg-black text-white rounded-xl font-bold uppercase text-[9px] tracking-[0.2em] shadow-xl">Commit Review</Button>
             </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
