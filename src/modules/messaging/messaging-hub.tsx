"use client";

import { useState, useMemo, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  Plus, 
  Send, 
  MoreVertical, 
  Hash, 
  User, 
  UserCircle,
  Users, 
  Star, 
  Archive, 
  ChevronRight,
  MessageCircleMore,
  X,
  Check,
  Clock,
  ShieldCheck,
  Paperclip,
  Smile,
  Mic,
  Settings2,
  Zap
} from 'lucide-react';
import { ChatRoom, ChatMessage, SystemUser } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { collection, query, where, orderBy, doc, addDoc } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface MessagingHubProps {
  currentUser: SystemUser | null;
  users: SystemUser[];
  initialFilter?: 'all' | 'important' | 'archived';
}

export function MessagingHub({ currentUser, users, initialFilter = 'all' }: MessagingHubProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [isCreateOpen, setIsAddOpen] = useState(false);
  const [roomSearch, setRoomSearch] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Firestore Queries
  const roomsQuery = useMemoFirebase(() => collection(db, 'chat_rooms'), [db]);
  const { data: allRooms } = useCollection<ChatRoom>(roomsQuery);

  const messagesQuery = useMemoFirebase(() => {
    if (!activeRoomId) return null;
    return query(
      collection(db, `chat_rooms/${activeRoomId}/messages`),
      orderBy('timestamp', 'asc')
    );
  }, [db, activeRoomId]);
  
  const { data: activeMessages } = useCollection<ChatMessage>(messagesQuery as any);

  const filteredRooms = useMemo(() => {
    if (!allRooms) return [];
    return allRooms.filter(r => {
      const matchesSearch = r.name.toLowerCase().includes(roomSearch.toLowerCase());
      const isParticipant = r.participants.includes(currentUser?.id || '');
      const matchesFilter = initialFilter === 'all' 
        ? (!r.isArchived)
        : initialFilter === 'important' ? r.isImportant : r.isArchived;
      
      return matchesSearch && isParticipant && matchesFilter;
    });
  }, [allRooms, roomSearch, currentUser?.id, initialFilter]);

  const activeRoom = useMemo(() => {
    return allRooms?.find(r => r.id === activeRoomId);
  }, [allRooms, activeRoomId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeMessages]);

  const getRoomName = (room: ChatRoom) => {
    if (room.type === 'private' && currentUser) {
      const otherId = room.participants.find(p => p !== currentUser.id);
      if (!otherId) return room.name;
      
      const otherUser = users.find(u => u.id === otherId);
      if (otherUser) return otherUser.name;
      
      // FALLBACK: System Identities
      if (otherId === 'admin-master-node') return 'Master Admin';
      return room.name;
    }
    return room.name;
  };

  const handleSendMessage = () => {
    if (!messageInput.trim() || !activeRoomId || !currentUser) return;

    const message: ChatMessage = {
      id: `MSG-${Date.now()}`,
      roomId: activeRoomId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      text: messageInput,
      timestamp: new Date().toISOString()
    };

    setDocumentNonBlocking(doc(db, `chat_rooms/${activeRoomId}/messages`, message.id), message, { merge: true });
    
    // Update last message in room
    setDocumentNonBlocking(doc(db, 'chat_rooms', activeRoomId), {
      lastMessage: messageInput,
      lastMessageTime: message.timestamp
    }, { merge: true });

    setMessageInput('');
  };

  const [newRoomData, setNewRoomData] = useState({
    name: '', type: 'group' as 'group' | 'private', participantId: ''
  });

  const handleCreateRoom = () => {
    if (!currentUser) return;
    const roomId = `ROOM-${Date.now()}`;
    const room: ChatRoom = {
      id: roomId,
      name: newRoomData.type === 'group' ? newRoomData.name : users.find(u => u.id === newRoomData.participantId)?.name || 'Private Chat',
      type: newRoomData.type,
      participants: newRoomData.type === 'group' ? [currentUser.id] : [currentUser.id, newRoomData.participantId],
      lastMessage: 'Protocol Initialized',
      lastMessageTime: new Date().toISOString(),
      isArchived: false,
      isImportant: false
    };

    setDocumentNonBlocking(doc(db, 'chat_rooms', roomId), room, { merge: true });
    toast({ title: "Matrix Node Initialized", description: `${room.name} has been added to communications.` });
    setIsAddOpen(false);
    setActiveRoomId(roomId);
  };

  return (
    <div className="flex h-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-border rounded-[2.5rem] overflow-hidden shadow-2xl animate-in fade-in duration-700">
      {/* ROOMS SIDEBAR */}
      <div className="w-[380px] border-r border-slate-100 dark:border-border flex flex-col bg-slate-50/30 dark:bg-slate-900/10">
        <header className="p-8 space-y-6">
           <div className="flex justify-between items-center">
              <h3 className="text-xl font-display font-black text-[#001F3D] dark:text-white uppercase tracking-tight">Communications</h3>
              <Button onClick={() => setIsAddOpen(true)} size="icon" className="h-10 w-10 bg-[#001F3D] dark:bg-primary rounded-xl shadow-lg">
                 <Plus className="h-5 w-5" />
              </Button>
           </div>
           <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
              <Input 
                placeholder="Search protocols..." 
                className="pl-12 h-12 bg-white dark:bg-slate-900 border-none rounded-2xl shadow-inner text-xs font-bold uppercase"
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
              />
           </div>
        </header>

        <ScrollArea className="flex-1 px-4">
           <div className="space-y-4 pb-8">
              <div className="px-4 py-2"><span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]">Channels & Directs</span></div>
              {filteredRooms.map(room => (
                <button 
                  key={room.id}
                  onClick={() => setActiveRoomId(room.id)}
                  className={cn(
                    "w-full flex items-center gap-4 p-4 rounded-[1.5rem] transition-all group relative overflow-hidden",
                    activeRoomId === room.id ? "bg-[#001F3D] text-white shadow-xl scale-[1.02]" : "hover:bg-white dark:hover:bg-slate-800"
                  )}
                >
                   <div className={cn(
                     "h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-all",
                     activeRoomId === room.id ? "bg-white/10 border-white/20" : "bg-slate-100 dark:bg-slate-800 border-transparent"
                   )}>
                      {room.type === 'group' ? <Hash className="h-5 w-5" /> : <User className="h-5 w-5" />}
                   </div>
                   <div className="flex-1 text-left min-w-0">
                      <p className={cn("text-[13px] font-black uppercase tracking-tight truncate", activeRoomId === room.id ? "text-white" : "text-slate-700 dark:text-slate-300")}>
                        {getRoomName(room)}
                      </p>
                      <p className={cn("text-[10px] font-medium truncate mt-1", activeRoomId === room.id ? "text-white/40" : "text-slate-400")}>{room.lastMessage || 'No protocols logged'}</p>
                   </div>
                   {room.isImportant && <Star className="h-3 w-3 text-amber-400 fill-amber-400 shrink-0" />}
                </button>
              ))}
           </div>
        </ScrollArea>
      </div>

      {/* CHAT INTERFACE */}
      <div className="flex-1 flex flex-col relative bg-white dark:bg-slate-950">
        {activeRoom ? (
          <>
            <header className="h-24 border-b border-slate-100 dark:border-border flex items-center justify-between px-10 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md shrink-0">
               <div className="flex items-center gap-6">
                  <div className="h-12 w-12 rounded-2xl bg-[#001F3D] text-white flex items-center justify-center shadow-xl">
                     {activeRoom.type === 'group' ? <Hash className="h-6 w-6" /> : <User className="h-6 w-6" />}
                  </div>
                  <div>
                     <h4 className="text-lg font-display font-black text-[#001F3D] dark:text-white uppercase tracking-tight">
                        {getRoomName(activeRoom)}
                     </h4>
                     <div className="flex items-center gap-2 mt-1">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{activeRoom.participants.length} Identities Linked</span>
                     </div>
                  </div>
               </div>
               <div className="flex items-center gap-4">
                  <Button variant="ghost" size="icon" className="h-11 w-11 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"><Star className="h-5 w-5 text-slate-400" /></Button>
                  <Button variant="ghost" size="icon" className="h-11 w-11 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"><Settings2 className="h-5 w-5 text-slate-400" /></Button>
               </div>
            </header>

            <ScrollArea className="flex-1 p-10" ref={scrollRef}>
               <div className="space-y-8 max-w-4xl mx-auto">
                  {activeMessages?.map((msg, idx) => {
                    const isMe = msg.senderId === currentUser?.id;
                    return (
                      <div key={msg.id} className={cn("flex flex-col gap-2", isMe ? "items-end" : "items-start")}>
                        <div className="flex items-center gap-3 mb-1">
                           {!isMe && <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{msg.senderName}</span>}
                           <span className="text-[8px] font-bold text-slate-300 uppercase">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className={cn(
                          "max-w-[80%] p-6 rounded-[2rem] shadow-sm relative group",
                          isMe ? "bg-[#001F3D] text-white rounded-tr-none" : "bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 rounded-tl-none"
                        )}>
                           <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                           {isMe && <div className="absolute -left-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"><Check className="h-3 w-3 text-emerald-500" /></div>}
                        </div>
                      </div>
                    );
                  })}
               </div>
            </ScrollArea>

            <footer className="p-8 bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-border backdrop-blur-md shrink-0">
               <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 rounded-[2rem] p-2 shadow-2xl flex items-center gap-3">
                  <Button variant="ghost" size="icon" className="h-12 w-12 rounded-full text-slate-400"><Paperclip className="h-5 w-5" /></Button>
                  <Input 
                    placeholder="Transmit operational signal..." 
                    className="flex-1 h-12 bg-transparent border-none focus-visible:ring-0 text-sm font-medium"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <div className="flex items-center gap-1">
                     <Button variant="ghost" size="icon" className="h-12 w-12 rounded-full text-slate-400"><Smile className="h-5 w-5" /></Button>
                     <Button onClick={handleSendMessage} className="h-12 w-12 bg-[#001F3D] dark:bg-primary text-white rounded-full shadow-xl">
                        <Send className="h-5 w-5" />
                     </Button>
                  </div>
               </div>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center opacity-30 text-center">
             <div className="p-20 bg-slate-50 dark:bg-slate-900 rounded-[4rem] mb-10 shadow-inner">
                <MessageCircleMore className="h-32 w-32 text-slate-300" />
             </div>
             <h4 className="text-3xl font-display font-black text-[#001F3D] dark:text-white uppercase tracking-tight">Identity Hub Ready</h4>
             <p className="text-sm text-slate-400 mt-4 max-w-xs mx-auto font-medium uppercase tracking-widest">Identify a communication node from the sidebar to initialize matrix synchronization.</p>
          </div>
        )}
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-xl bg-white dark:bg-slate-950 border-none shadow-2xl rounded-[2.5rem] p-10">
          <DialogHeader className="mb-10">
             <div className="p-4 bg-primary/10 rounded-2xl w-fit mb-6"><Zap className="h-8 w-8 text-primary" /></div>
             <DialogTitle className="text-3xl font-display font-black text-[#001F3D] dark:text-white uppercase tracking-tight">Initialize Matrix Node</DialogTitle>
             <DialogDescription className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Deploy a new Group Channel or Private Protocol.</DialogDescription>
          </DialogHeader>

          <div className="space-y-10">
             <RadioGroup value={newRoomData.type} onValueChange={(v: any) => setNewRoomData({...newRoomData, type: v})} className="grid grid-cols-2 gap-6">
                {[
                  { id: 'group', label: 'Group Channel', icon: Users },
                  { id: 'private', label: 'Private Protocol', icon: UserCircle }
                ].map(type => (
                  <Label key={type.id} className={cn("p-8 rounded-[2rem] border-2 transition-all cursor-pointer flex flex-col items-center gap-4 text-center group", newRoomData.type === type.id ? "border-primary bg-primary/5 text-primary" : "border-slate-100 dark:border-border hover:bg-slate-50 dark:hover:bg-slate-900")}>
                     <RadioGroupItem value={type.id} className="sr-only" />
                     <type.icon className="h-8 w-8" />
                     <span className="text-[10px] font-black uppercase tracking-widest">{type.label}</span>
                  </Label>
                ))}
             </RadioGroup>

             {newRoomData.type === 'group' ? (
               <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Channel Name</Label>
                  <Input placeholder="#department-thread" className="h-14 bg-slate-50 dark:bg-slate-900 border-none rounded-2xl text-sm font-bold uppercase focus-visible:ring-primary/20" value={newRoomData.name} onChange={(e) => setNewRoomData({...newRoomData, name: e.target.value})} />
               </div>
             ) : (
               <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest ml-1">Target Identity</Label>
                  <Select value={newRoomData.participantId} onValueChange={(v) => setNewRoomData({...newRoomData, participantId: v})}>
                     <SelectTrigger className="h-14 bg-slate-50 dark:bg-slate-900 border-none rounded-2xl text-sm font-bold uppercase"><SelectValue placeholder="Identify Personnel..." /></SelectTrigger>
                     <SelectContent className="rounded-xl">{users.filter(u => u.id !== currentUser?.id).map(u => <SelectItem key={u.id} value={u.id} className="text-[10px] font-bold uppercase py-3">{u.name} ({u.role})</SelectItem>)}</SelectContent>
                  </Select>
               </div>
             )}

             <div className="flex gap-4 pt-6">
                <Button variant="ghost" className="flex-1 h-14 rounded-2xl font-bold uppercase text-[10px] text-slate-400" onClick={() => setIsAddOpen(false)}>Abort</Button>
                <Button className="flex-[2] h-14 bg-[#001F3D] dark:bg-primary hover:bg-black text-white dark:text-card rounded-2xl font-bold uppercase text-[10px] tracking-widest shadow-xl" onClick={handleCreateRoom}>Commit Node Initialization</Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
