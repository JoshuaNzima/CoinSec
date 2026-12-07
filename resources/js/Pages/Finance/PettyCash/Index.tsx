import { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
  Wallet,
  Plus,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Trash2,
  TrendingDown,
  TrendingUp,
  Calendar,
  Receipt,
  Store,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { cn } from '@/lib/utils';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import EmptyState from '@/Components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { showConfirm } from '@/Components/ui/dialog-service';


interface PettyCashProps {
  entries: {
    data: Array<{
      id: number;
      date: string;
      description: string;
      category: string;
      category_label: string;
      amount: number;
      receipt_number: string | null;
      vendor: string | null;
      type: 'expense' | 'replenishment';
      status: 'pending' | 'approved' | 'rejected';
      user: { name: string };
      approver?: { name: string } | null;
      approved_at?: string | null;
      notes?: string | null;
    }>;
    meta: { total: number };
  };
  balance: {
    current: number;
    total_replenished: number;
    total_spent: number;
    last_replenished_at: string | null;
  };
  stats: {
    monthly_expenses: number;
    monthly_replenished: number;
    pending_count: number;
  };
  category_breakdown: Array<{
    category: string;
    label: string;
    total: number;
  }>;
  categories: Record<string, string>;
  filters: {
    type?: string;
    status?: string;
    category?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
  };
}

export default function PettyCashIndex({
  entries,
  balance,
  stats,
  category_breakdown,
  categories,
  filters,
}: PettyCashProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(filters.search || '');
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    category: 'office_supplies',
    amount: '',
    receipt_number: '',
    vendor: '',
    type: 'expense' as 'expense' | 'replenishment',
    notes: '',
  });

  // Loading states for actions
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string>('');

  const setLoadingState = (key: string, value: boolean) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState('submit', true);
    setError('');
    router.post(safeRoute('finance.petty-cash.store'), formData, {
      onSuccess: () => {
        setIsAddOpen(false);
        setFormData({
          date: new Date().toISOString().split('T')[0],
          description: '',
          category: 'office_supplies',
          amount: '',
          receipt_number: '',
          vendor: '',
          type: 'expense',
          notes: '',
        });
      },
      onFinish: () => setLoadingState('submit', false),
      onError: (errs) => setError(Object.values(errs)[0] || 'Failed to save entry'),
    });
  };

  const handleApprove = async (id: number) => {
    if (await showConfirm('Approve this entry?')) {
      setLoadingState(`approve_${id}`, true);
      setError('');
      router.post(
        safeRoute('finance.petty-cash.approve', id),
        {},
        {
          onFinish: () => setLoadingState(`approve_${id}`, false),
          onError: (errs) => setError(Object.values(errs)[0] || 'Failed to approve'),
        },
      );
    }
  };

  const handleReject = async (id: number) => {
    if (await showConfirm('Reject this entry?')) {
      setLoadingState(`reject_${id}`, true);
      setError('');
      router.post(
        safeRoute('finance.petty-cash.reject', id),
        {},
        {
          onFinish: () => setLoadingState(`reject_${id}`, false),
          onError: (errs) => setError(Object.values(errs)[0] || 'Failed to reject'),
        },
      );
    }
  };

  const handleDelete = async (id: number) => {
    if (await showConfirm('Delete this entry?')) {
      setLoadingState(`delete_${id}`, true);
      setError('');
      router.delete(safeRoute('finance.petty-cash.destroy', id), {
        onFinish: () => setLoadingState(`delete_${id}`, false),
        onError: (errs) => setError(Object.values(errs)[0] || 'Failed to delete'),
      });
    }
  };

  const filteredEntries = entries.data.filter(
    (e) =>
      e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.vendor?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.receipt_number?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-MW', { style: 'currency', currency: 'MWK' }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    }
  };

  return (
    <AuthenticatedLayout header="Petty Cash Management">
      <Head title="Petty Cash" />
      <PageContainer>
        <PageHeader title="Petty cash management" description="Track office expenses, balances, and replenishments." />

        {/* Header */}
        <div className="flex justify-end">
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Entry
              </Button>
            </DialogTrigger>
            <DialogContent size="md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-coin-500" />
                  Add Petty Cash Entry
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <DialogBody className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="type">Type</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(v) => setFormData({ ...formData, type: v as 'expense' | 'replenishment' })}
                      >
                        <SelectTrigger className="bg-muted border-border text-foreground">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="expense">Expense</SelectItem>
                          <SelectItem value="replenishment">Replenishment</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="bg-muted border-border text-foreground"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Input
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="bg-muted border-border text-foreground"
                      required
                    />
                  </div>
                  {formData.type === 'expense' && (
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(v) => setFormData({ ...formData, category: v })}
                      >
                        <SelectTrigger className="bg-muted border-border text-foreground">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(categories).map(([key, label]) => (
                            <SelectItem key={key} value={key}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount (MWK) *</Label>
                      <Input
                        id="amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        className="bg-muted border-border text-foreground"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="receipt_number">Receipt #</Label>
                      <Input
                        id="receipt_number"
                        value={formData.receipt_number}
                        onChange={(e) => setFormData({ ...formData, receipt_number: e.target.value })}
                        className="bg-muted border-border text-foreground"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vendor">Vendor/Supplier</Label>
                    <Input
                      id="vendor"
                      value={formData.vendor}
                      onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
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
                  {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
                </DialogBody>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} disabled={loading.submit}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading.submit}>
                    {loading.submit ? 'Saving...' : 'Save Entry'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <StatGrid columns={4}>
          <StatCard
            icon={<Wallet size={20} />}
            title="Current balance"
            value={balance.current}
            subtitle="Available petty cash"
            color={balance.current >= 0 ? 'green' : 'red'}
            isCurrency
          />
          <StatCard
            icon={<TrendingDown size={20} />}
            title="Monthly spent"
            value={stats.monthly_expenses}
            subtitle="Expenses this month"
            color="red"
            isCurrency
          />
          <StatCard
            icon={<TrendingUp size={20} />}
            title="Monthly replenished"
            value={stats.monthly_replenished}
            subtitle="Funds added this month"
            color="blue"
            isCurrency
          />
          <StatCard
            icon={<Calendar size={20} />}
            title="Pending approval"
            value={stats.pending_count}
            subtitle="Entries awaiting review"
            color="amber"
          />
        </StatGrid>

        {/* Category Breakdown */}
        {category_breakdown.length > 0 && (
          <Card className="bg-card border-border mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Monthly Expenses by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {category_breakdown.map((cat) => (
                  <Badge key={cat.category} variant="outline" className="border-border text-foreground px-3 py-1">
                    {cat.label}: {formatCurrency(cat.total)}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-card border-border text-foreground"
            />
          </div>
        </div>

        {/* Entries List */}
        <Card className="bg-card border-border">
          <CardContent className="p-0">
            {/* Mobile View */}
            <div className="lg:hidden divide-y divide-border">
              {filteredEntries.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">No entries found</div>
              ) : (
                filteredEntries.map((entry) => (
                  <div key={entry.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center',
                            entry.type === 'expense' ? 'bg-red-500/10' : 'bg-green-500/10',
                          )}
                        >
                          {entry.type === 'expense' ? (
                            <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
                          ) : (
                            <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{entry.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(entry.date).toLocaleDateString()} • {entry.category_label}
                          </p>
                        </div>
                      </div>
                      <Badge className={getStatusBadge(entry.status)}>{entry.status}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <p
                        className={cn(
                          'text-lg font-bold',
                          entry.type === 'expense'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-green-600 dark:text-green-400',
                        )}
                      >
                        {entry.type === 'expense' ? '-' : '+'}
                        {formatCurrency(entry.amount)}
                      </p>
                      <div className="flex gap-2">
                        {entry.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleApprove(entry.id)}
                              disabled={loading[`approve_${entry.id}`]}
                              className="border-green-500/30 text-green-600 dark:text-green-400 hover:bg-green-500/10"
                            >
                              {loading[`approve_${entry.id}`] ? (
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                  <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    fill="none"
                                  />
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  />
                                </svg>
                              ) : (
                                <CheckCircle className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReject(entry.id)}
                              disabled={loading[`reject_${entry.id}`]}
                              className="border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                            >
                              {loading[`reject_${entry.id}`] ? (
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                  <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    fill="none"
                                  />
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  />
                                </svg>
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                            </Button>
                          </>
                        )}
                        {entry.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(entry.id)}
                            disabled={loading[`delete_${entry.id}`]}
                            className="border-border text-muted-foreground hover:bg-muted"
                          >
                            {loading[`delete_${entry.id}`] ? (
                              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                  fill="none"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                              </svg>
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                    {entry.vendor && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Store className="w-3 h-3" />
                        {entry.vendor}
                      </p>
                    )}
                    {entry.receipt_number && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Receipt className="w-3 h-3" />
                        Receipt: {entry.receipt_number}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Desktop View */}
            <div className="hidden lg:block">
              {filteredEntries.length === 0 ? (
                <EmptyState title="No entries found" size="sm" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Date</TableHead>
                      <TableHead className="text-left">Description</TableHead>
                      <TableHead className="text-left">Category</TableHead>
                      <TableHead className="text-left">Amount</TableHead>
                      <TableHead className="text-left">Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(entry.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-foreground">{entry.description}</p>
                            {entry.vendor && <p className="text-sm text-muted-foreground">{entry.vendor}</p>}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{entry.category_label}</TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'font-bold',
                              entry.type === 'expense'
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-green-600 dark:text-green-400',
                            )}
                          >
                            {entry.type === 'expense' ? '-' : '+'}
                            {formatCurrency(entry.amount)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusBadge(entry.status)}>{entry.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {entry.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleApprove(entry.id)}
                                  disabled={loading[`approve_${entry.id}`]}
                                  className="border-green-500/30 text-green-600 dark:text-green-400 hover:bg-green-500/10"
                                >
                                  {loading[`approve_${entry.id}`] ? (
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                      <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                        fill="none"
                                      />
                                      <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                      />
                                    </svg>
                                  ) : (
                                    <CheckCircle className="w-4 h-4" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleReject(entry.id)}
                                  disabled={loading[`reject_${entry.id}`]}
                                  className="border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                                >
                                  {loading[`reject_${entry.id}`] ? (
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                      <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                        fill="none"
                                      />
                                      <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                      />
                                    </svg>
                                  ) : (
                                    <XCircle className="w-4 h-4" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDelete(entry.id)}
                                  disabled={loading[`delete_${entry.id}`]}
                                  className="border-border text-muted-foreground hover:bg-muted"
                                >
                                  {loading[`delete_${entry.id}`] ? (
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                      <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                        fill="none"
                                      />
                                      <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                      />
                                    </svg>
                                  ) : (
                                    <Trash2 className="w-4 h-4" />
                                  )}
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
