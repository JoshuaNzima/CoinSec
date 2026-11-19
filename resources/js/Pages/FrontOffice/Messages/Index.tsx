import { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import type { PageProps } from '@/types';
import { Send, Inbox, Mail, User, Clock, CheckCircle, AlertCircle, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { cn } from '@/lib/utils';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';

interface Message {
  id: number;
  sender_id: number;
  recipient_id: number;
  subject: string;
  message: string;
  priority: string;
  read_at: string | null;
  created_at: string;
  sender?: { name: string } | null;
  recipient?: { name: string } | null;
}

interface Staff {
  id: number;
  name: string;
  email: string;
}

interface MessagesProps {
  received: Message[];
  sent: Message[];
  unreadCount: number;
  staff: Staff[];
}

export default function MessagesIndex({ received, sent, unreadCount, staff }: MessagesProps) {
  const { auth } = usePage<PageProps>().props;
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [activeTab, setActiveTab] = useState('inbox');
  const [formData, setFormData] = useState({
    recipient_id: '',
    subject: '',
    message: '',
    priority: 'normal',
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    router.post(safeRoute('front-office.messages.store'), formData, {
      onSuccess: () => {
        setIsComposeOpen(false);
        setFormData({ recipient_id: '', subject: '', message: '', priority: 'normal' });
      },
    });
  };

  const handleMarkRead = (id: number) => {
    router.put(safeRoute('front-office.messages.read', id));
  };

  const openMessage = (msg: Message) => {
    setSelectedMessage(msg);
    if (!msg.read_at && msg.recipient_id === auth.user.id) {
      handleMarkRead(msg.id);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'high':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title="Messages" />
      <PageContainer>
        <PageHeader
          title="Messages"
          description="Internal communications."
          actions={
            <Button onClick={() => setIsComposeOpen(true)}>
              <Send className="mr-2 h-4 w-4" />
              Compose
            </Button>
          }
        />
        <StatGrid columns={3}>
          <StatCard
            icon={<Inbox size={20} />}
            title="Inbox"
            value={received.length}
            subtitle="Received messages"
            color="blue"
          />
          <StatCard
            icon={<AlertCircle size={20} />}
            title="Unread"
            value={unreadCount}
            subtitle="Awaiting your response"
            color="amber"
          />
          <StatCard icon={<Mail size={20} />} title="Sent" value={sent.length} subtitle="Messages sent" color="slate" />
        </StatGrid>

        {/* Messages Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-muted border border-border mb-4">
            <TabsTrigger value="inbox" className="data-[state=active]:bg-coin-600 data-[state=active]:text-white">
              <Inbox className="w-4 h-4 mr-2" />
              Inbox
              {unreadCount > 0 && <Badge className="ml-2 bg-red-500 text-white">{unreadCount}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="sent" className="data-[state=active]:bg-coin-600 data-[state=active]:text-white">
              <Mail className="w-4 h-4 mr-2" />
              Sent
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inbox">
            <Card className="bg-card border-border">
              <CardContent className="p-0">
                {received.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Inbox className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No messages in inbox</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {received.map((msg) => (
                      <div
                        key={msg.id}
                        onClick={() => openMessage(msg)}
                        className={cn(
                          'p-4 cursor-pointer hover:bg-muted transition-colors',
                          !msg.read_at && 'bg-coin-500/5',
                        )}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={cn(
                                  'font-medium',
                                  !msg.read_at ? 'text-foreground' : 'text-muted-foreground',
                                )}
                              >
                                {msg.subject}
                              </span>
                              {msg.priority !== 'normal' && (
                                <Badge className={cn('text-xs', getPriorityColor(msg.priority))}>{msg.priority}</Badge>
                              )}
                              {!msg.read_at && <Badge className="bg-red-500 text-white text-xs">New</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{msg.message}</p>
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                From: {msg.sender?.name || 'Unknown'}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(msg.created_at).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sent">
            <Card className="bg-card border-border">
              <CardContent className="p-0">
                {sent.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No sent messages</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {sent.map((msg) => (
                      <div key={msg.id} className="p-4 hover:bg-muted">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-foreground font-medium">{msg.subject}</span>
                              {msg.priority !== 'normal' && (
                                <Badge className={cn('text-xs', getPriorityColor(msg.priority))}>{msg.priority}</Badge>
                              )}
                              {msg.read_at && (
                                <Badge className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20 text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Read
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{msg.message}</p>
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                To: {msg.recipient?.name || 'Unknown'}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(msg.created_at).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Compose Modal */}
        <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
          <DialogContent size="md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Send className="w-5 h-5 text-coin-500" />
                New Message
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSend}>
              <DialogBody className="space-y-4">
                <div className="space-y-2">
                  <Label>To</Label>
                  <Select
                    value={formData.recipient_id}
                    onValueChange={(v) => setFormData({ ...formData, recipient_id: v })}
                  >
                    <SelectTrigger className="bg-muted border-border text-foreground">
                      <SelectValue placeholder="Select recipient" />
                    </SelectTrigger>
                    <SelectContent>
                      {staff.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="bg-muted border-border text-foreground"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v })}>
                    <SelectTrigger className="bg-muted border-border text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <textarea
                    id="message"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full h-32 px-3 py-2 bg-muted border border-border rounded-md text-foreground text-sm resize-none focus:outline-none focus:border-coin-500/50"
                    required
                  />
                </div>
              </DialogBody>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsComposeOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Send className="w-4 h-4 mr-2" />
                  Send
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Message Detail Modal */}
        <Dialog open={!!selectedMessage} onOpenChange={() => setSelectedMessage(null)}>
          <DialogContent size="md">
            {selectedMessage && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-coin-500" />
                    {selectedMessage.subject}
                  </DialogTitle>
                </DialogHeader>
                <DialogBody className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">From:</span>
                    <span className="text-foreground">{selectedMessage.sender?.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Date:</span>
                    <span className="text-foreground">{new Date(selectedMessage.created_at).toLocaleString()}</span>
                  </div>
                  {selectedMessage.priority !== 'normal' && (
                    <Badge className={getPriorityColor(selectedMessage.priority)}>
                      {selectedMessage.priority} priority
                    </Badge>
                  )}
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-foreground whitespace-pre-wrap">{selectedMessage.message}</p>
                  </div>
                </DialogBody>

                <DialogFooter>
                  <Button onClick={() => setSelectedMessage(null)}>Close</Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
