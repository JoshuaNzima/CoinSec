import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Users, Plus, Search, Filter, BadgeCheck, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { cn } from '@/lib/utils';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';

interface VisitorsProps {
  visitors: {
    data: Array<{
      id: number;
      name: string;
      company: string | null;
      phone: string | null;
      email: string | null;
      purpose: string;
      host?: { name: string } | null;
      host_name: string | null;
      badge_number: string | null;
      notes: string | null;
      created_at: string;
      users: Array<{
        id: number;
        name: string;
      }>;
    }>;
    meta: { total: number };
  };
  stats: {
    today: number;
    checked_in: number;
    checked_out: number;
  };
  filters: {
    date?: string;
    status?: string;
  };
}

export default function VisitorsIndex({ visitors, stats, filters }: VisitorsProps) {
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    purpose: '',
    host_name: '',
    notes: '',
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    router.post(safeRoute('front-office.visitors.store'), formData, {
      onSuccess: () => {
        setIsRegisterOpen(false);
        setFormData({ name: '', company: '', phone: '', email: '', purpose: '', host_name: '', notes: '' });
      },
    });
  };

  const handleBadge = (id: number) => {
    router.put(safeRoute('front-office.visitors.badge', id));
  };

  const filteredVisitors = visitors.data.filter(
    (v) =>
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.purpose.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <AuthenticatedLayout>
      <Head title="Visitor Management" />
      <PageContainer>
        <PageHeader
          title="Visitor Management"
          description="Register and manage visitors."
          actions={
            <Button onClick={() => setIsRegisterOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Register Visitor
            </Button>
          }
        />
        <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
          <DialogContent size="md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-coin-500" />
                Register New Visitor
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRegister}>
              <DialogBody className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="bg-muted border-border text-foreground"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input
                    id="company"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="bg-muted border-border text-foreground"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="bg-muted border-border text-foreground"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="bg-muted border-border text-foreground"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="purpose">Purpose of Visit *</Label>
                  <Input
                    id="purpose"
                    value={formData.purpose}
                    onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                    className="bg-muted border-border text-foreground"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="host_name">Host Name</Label>
                  <Input
                    id="host_name"
                    value={formData.host_name}
                    onChange={(e) => setFormData({ ...formData, host_name: e.target.value })}
                    className="bg-muted border-border text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="bg-muted border-border text-foreground"
                  />
                </div>
              </DialogBody>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsRegisterOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Register</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Stats */}
        <StatGrid columns={3}>
          <StatCard
            icon={<Calendar size={20} />}
            title="Total Today"
            value={stats.today}
            subtitle="Visits registered"
            color="blue"
          />
          <StatCard
            icon={<Users size={20} />}
            title="Visitors"
            value={stats.checked_in}
            subtitle="Currently checked in"
            color="green"
          />
          <StatCard
            icon={<BadgeCheck size={20} />}
            title="Total Records"
            value={visitors?.meta?.total ?? 0}
            subtitle="Visitor records"
            color="slate"
          />
        </StatGrid>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search visitors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-card border-border text-foreground"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="border-border text-muted-foreground">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
            <Button variant="outline" size="sm" className="border-border text-muted-foreground">
              <Calendar className="w-4 h-4 mr-2" />
              {filters.date || 'Today'}
            </Button>
          </div>
        </div>

        {/* Visitors List */}
        <Card className="bg-card border-border">
          <CardContent className="p-0">
            {/* Mobile View */}
            <div className="lg:hidden divide-y divide-border">
              {filteredVisitors.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">No visitors found</div>
              ) : (
                filteredVisitors.map((visitor) => (
                  <div key={visitor.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500/20 to-red-600/10 flex items-center justify-center">
                          <span className="text-red-600 dark:text-red-400 font-medium">
                            {visitor.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{visitor.name}</p>
                          <p className="text-sm text-muted-foreground">{visitor.company || 'No company'}</p>
                        </div>
                      </div>
                      {visitor.badge_number && (
                        <Badge variant="outline" className="border-border text-muted-foreground">
                          {visitor.badge_number}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      {new Date(visitor.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <p className="text-sm text-muted-foreground">{visitor.purpose}</p>
                    {visitor.host_name && <p className="text-sm text-muted-foreground">Host: {visitor.host_name}</p>}
                    <div className="flex gap-3 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBadge(visitor.id)}
                        className="border-border text-muted-foreground"
                      >
                        <BadgeCheck className="w-4 h-4 mr-1" />
                        New Badge
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop View */}
            <div className="hidden lg:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Visitor</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Purpose</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Host</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Registered</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Badge</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredVisitors.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-muted-foreground">
                        No visitors found
                      </td>
                    </tr>
                  ) : (
                    filteredVisitors.map((visitor) => (
                      <tr key={visitor.id} className="hover:bg-muted/50">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500/20 to-red-600/10 flex items-center justify-center">
                              <span className="text-red-600 dark:text-red-400 font-medium">
                                {visitor.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{visitor.name}</p>
                              <p className="text-sm text-muted-foreground">{visitor.company || '-'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-foreground">{visitor.purpose}</td>
                        <td className="p-4 text-sm text-foreground">
                          {visitor.host?.name || visitor.host_name || '-'}
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {new Date(visitor.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="p-4">
                          {visitor.badge_number && (
                            <Badge variant="outline" className="border-border text-muted-foreground">
                              {visitor.badge_number}
                            </Badge>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleBadge(visitor.id)}
                              className="border-border text-muted-foreground"
                            >
                              <BadgeCheck className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
