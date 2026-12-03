import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { formatCurrencyMWK } from '@/Components/format';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { Plus, Trash2, Users } from 'lucide-react';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Client {
  id: number;
  name: string;
}

interface Split {
  [key: string]: number | string;
  user_id: number;
  percentage: number;
  role: 'primary' | 'split';
}

interface ExistingCommission {
  id: number;
  client_id: number;
  total_amount: number;
  source: string;
  description: string | null;
  notes: string | null;
  splits: Split[];
}

interface CreatePageProps extends PageProps {
  clients: Client[];
  users: User[];
  preselectedClient: Client | null;
  commission?: ExistingCommission;
}

export default function CommissionsCreate() {
  const { clients, users, preselectedClient, commission } = usePage<CreatePageProps>().props;
  const [clientId, setClientId] = useState(String(commission?.client_id ?? preselectedClient?.id ?? ''));
  const [totalAmount, setTotalAmount] = useState(String(commission?.total_amount ?? ''));
  const [source, setSource] = useState(commission?.source ?? 'client_acquisition');
  const [description, setDescription] = useState(commission?.description ?? '');
  const [splits, setSplits] = useState<Split[]>(
    commission?.splits.map(({ user_id, percentage, role }) => ({
      user_id,
      percentage: Number(percentage),
      role: role === 'primary' ? 'primary' : 'split',
    })) ?? [{ user_id: 0, percentage: 100, role: 'primary' }],
  );
  const [notes, setNotes] = useState(commission?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isEditing = Boolean(commission);
  const totalPercentage = splits.reduce((sum, split) => sum + (Number(split.percentage) || 0), 0);
  const percentageValid = Math.abs(totalPercentage - 100) <= 0.01;
  const canSubmit = percentageValid && !!clientId && Number(totalAmount) > 0 && splits.every((split) => split.user_id > 0);

  const updateSplit = (index: number, field: keyof Split, value: number | Split['role']) => {
    setSplits((current) =>
      current.map((split, splitIndex) => (splitIndex === index ? { ...split, [field]: value } : split)),
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    const data = {
      client_id: Number(clientId),
      total_amount: Number(totalAmount),
      source,
      description,
      splits,
      notes,
    };
    const options = {
      preserveScroll: true,
      onError: (validationErrors: Record<string, string>) => setErrors(validationErrors),
    };

    if (commission) {
      router.put(safeRoute('admin.business-dev.commissions.update', commission.id), data, options);
      return;
    }

    router.post(safeRoute('admin.business-dev.commissions.store'), data, options);
  };

  return (
    <AuthenticatedLayout header={isEditing ? 'Edit Commission' : 'Create Commission'}>
      <Head title={isEditing ? 'Edit Commission' : 'Create Commission'} />
      <PageContainer>
        <PageHeader
          title={isEditing ? 'Edit commission' : 'Create commission'}
          description="Set the client, commission source, and allocation across team members."
          actions={
            <Button asChild variant="outline">
              <Link href={safeRoute('admin.business-dev.commissions.index')}>Back to commissions</Link>
            </Button>
          }
        />

        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-4xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Commission details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="client">Client</Label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger id="client">
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={String(client.id)}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.client_id && <p className="text-sm text-destructive">{errors.client_id}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="source">Source</Label>
                <Select value={source} onValueChange={setSource}>
                  <SelectTrigger id="source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client_acquisition">Client acquisition</SelectItem>
                    <SelectItem value="contract_renewal">Contract renewal</SelectItem>
                    <SelectItem value="upsell">Upsell</SelectItem>
                  </SelectContent>
                </Select>
                {errors.source && <p className="text-sm text-destructive">{errors.source}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Total amount (MWK)</Label>
                <Input
                  id="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={totalAmount}
                  onChange={(event) => setTotalAmount(event.target.value)}
                  placeholder="0.00"
                />
                {errors.total_amount && <p className="text-sm text-destructive">{errors.total_amount}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Optional description"
                />
                {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Allocations
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSplits((current) => [...current, { user_id: 0, percentage: 0, role: 'split' }])}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add allocation
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {splits.map((split, index) => (
                <div key={index} className="grid gap-4 rounded-lg border p-4 md:grid-cols-[1fr_140px_160px_auto]">
                  <div className="space-y-2">
                    <Label htmlFor={`split-user-${index}`}>Team member</Label>
                    <Select
                      value={String(split.user_id || '')}
                      onValueChange={(value) => updateSplit(index, 'user_id', Number(value))}
                    >
                      <SelectTrigger id={`split-user-${index}`}>
                        <SelectValue placeholder="Select team member" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={String(user.id)}>
                            {user.name} ({user.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`split-percentage-${index}`}>Allocation (%)</Label>
                    <Input
                      id={`split-percentage-${index}`}
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={split.percentage}
                      onChange={(event) => updateSplit(index, 'percentage', Number(event.target.value) || 0)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`split-role-${index}`}>Role</Label>
                    <Select
                      value={split.role}
                      onValueChange={(value) => updateSplit(index, 'role', value as Split['role'])}
                    >
                      <SelectTrigger id={`split-role-${index}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="primary">Primary</SelectItem>
                        <SelectItem value="split">Split</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove allocation ${index + 1}`}
                      disabled={splits.length === 1}
                      onClick={() => setSplits((current) => current.filter((_, splitIndex) => splitIndex !== index))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                <span className="font-medium">Total allocated</span>
                <span className={percentageValid ? 'font-semibold text-green-700 dark:text-green-400' : 'font-semibold text-destructive'}>
                  {totalPercentage.toFixed(2)}%
                </span>
              </div>
              {errors.splits && <p className="text-sm text-destructive">{errors.splits}</p>}
              {errors['splits.0.user_id'] && <p className="text-sm text-destructive">{errors['splits.0.user_id']}</p>}
              {totalAmount && percentageValid && (
                <div className="space-y-2 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Allocation preview</h3>
                  {splits.map((split, index) => {
                    const user = users.find(({ id }) => id === split.user_id);
                    return (
                      <div key={index} className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">
                          {user?.name ?? 'Select a team member'} ({split.percentage}%)
                        </span>
                        <span className="font-medium">
                          {formatCurrencyMWK((Number(totalAmount) * split.percentage) / 100)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Optional internal notes"
              />
              {errors.notes && <p className="mt-2 text-sm text-destructive">{errors.notes}</p>}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button asChild variant="outline">
              <Link href={safeRoute('admin.business-dev.commissions.index')}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {isEditing ? 'Save changes' : 'Create commission'}
            </Button>
          </div>
        </form>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
