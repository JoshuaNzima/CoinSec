import React from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Building2, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import RequisitionSummary from '@/Components/Requisitions/RequisitionSummary';
import EditProfileModal from '@/Components/Profile/EditProfileModal';
import ChangePasswordModal from '@/Components/Profile/ChangePasswordModal';
import AvatarModal from '@/Components/Profile/AvatarModal';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import EmptyState from '@/Components/ui/empty-state';
import { Avatar, AvatarFallback, AvatarImage } from '@/Components/ui/avatar';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import PayslipsPanel from '@/Components/Profile/PayslipsPanel';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { showConfirm } from '@/Components/ui/dialog-service';

interface Commission {
  id: number;
  source?: string | null;
  client_id?: number | null;
  amount: number;
  status: 'pending' | 'claimed' | 'rejected';
  created_at?: string;
  claimed_at?: string | null;
}

interface ProfileDashboardProps extends PageProps {
  user: {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    avatar_url?: string | null;
    employee_id?: string | null;
    department?: string | null;
    role?: string;
    created_at?: string | null;
  };
  commissions: { pending: Commission[]; recent: Commission[] };
  payroll: { totals: { salary_total: number; net_total: number; allowances_total: number; overtime_total: number } };
  mustVerifyEmail?: boolean;
  status?: string;
}

function currency(value: number | string): string {
  const amount = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(amount)) return 'MWK 0.00';
  return `MWK ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function displayDate(value?: string | null): string {
  return value ? new Date(value).toLocaleDateString() : 'Not provided';
}

function CommissionList({ commissions, pending }: { commissions: Commission[]; pending: boolean }) {
  if (commissions.length === 0) {
    return (
      <EmptyState
        title={pending ? 'No pending commissions' : 'No recent commissions'}
        description={
          pending ? 'New pending commissions will show up here.' : 'Your latest commission activity will show here.'
        }
        size="sm"
      />
    );
  }

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-800">
      {commissions.map((commission) => (
        <div
          key={commission.id}
          className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="font-medium text-gray-900 dark:text-gray-100">
              {commission.source || 'Referral'}
              {commission.client_id ? ` · Client #${commission.client_id}` : ''}
            </p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {pending
                ? `Created ${commission.created_at ? new Date(commission.created_at).toLocaleString() : 'recently'}`
                : commission.status === 'claimed'
                  ? `Claimed ${commission.claimed_at ? new Date(commission.claimed_at).toLocaleString() : ''}`
                  : 'Rejected'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="font-semibold text-gray-900 dark:text-gray-100">{currency(commission.amount)}</span>
            {pending ? (
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (await showConfirm('Claim this commission?')) {
                    router.post(
                      safeRoute('profile.commissions.claim', { commission: commission.id }),
                      {},
                      { preserveScroll: true },
                    );
                  }
                }}
              >
                Claim
              </Button>
            ) : (
              <Badge variant={commission.status === 'claimed' ? 'success' : 'secondary'}>
                {commission.status === 'claimed' ? 'Claimed' : 'Rejected'}
              </Badge>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProfileDashboard() {
  const { user, commissions, payroll, mustVerifyEmail = false, status } = usePage<ProfileDashboardProps>().props;
  const [tab, setTab] = React.useState('profile');
  const [showEdit, setShowEdit] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showAvatar, setShowAvatar] = React.useState(false);

  const claimableCount = commissions?.pending?.length ?? 0;
  const avatarInitials = user.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <AuthenticatedLayout header="My Profile">
      <Head title="My Profile" />
      <PageContainer>
        <PageHero
          eyebrow="PERSONAL ACCOUNT"
          title="My Profile"
          description="Manage your personal information, review earnings, and find your payroll documents."
          icon={<UserRound className="h-6 w-6" />}
          actions={
            <Button
              type="button"
              variant="outline"
              className="border-white/30 text-white hover:bg-white/10 dark:border-white/30 dark:text-white dark:hover:bg-white/10"
              onClick={() => setShowPassword(true)}
            >
              <LockKeyhole className="mr-2 h-4 w-4" />
              Security
            </Button>
          }
        />

        <Card>
          <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={user.avatar_url ?? undefined} alt={user.name} />
                <AvatarFallback className="bg-coin-700 text-lg font-semibold text-white dark:bg-coin-600">
                  {avatarInitials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="break-words text-xl font-semibold text-gray-900 dark:text-gray-100">{user.name}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{(user.role ?? 'team_member').replace(/_/g, ' ')}</Badge>
                  {user.employee_id && (
                    <span className="text-xs text-gray-600 dark:text-gray-400">Employee ID: {user.employee_id}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setShowAvatar(true)}>
                Change photo
              </Button>
              <Button type="button" onClick={() => setShowEdit(true)}>
                Edit profile
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto">
            <TabsTrigger value="profile" className="min-h-10">
              Profile
            </TabsTrigger>
            <TabsTrigger value="commissions" className="min-h-10">
              Commissions{claimableCount > 0 ? ` (${claimableCount})` : ''}
            </TabsTrigger>
            <TabsTrigger value="payroll" className="min-h-10">
              Payroll & payslips
            </TabsTrigger>
            <TabsTrigger value="settings" className="min-h-10">
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-4 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal information</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <Mail className="mt-0.5 h-4 w-4 text-coin-600 dark:text-coin-300" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Email
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <Phone className="mt-0.5 h-4 w-4 text-coin-600 dark:text-coin-300" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Phone
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
                      {user.phone || 'Not provided'}
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <Building2 className="mt-0.5 h-4 w-4 text-coin-600 dark:text-coin-300" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Department
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
                      {user.department || 'Not provided'}
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <UserRound className="mt-0.5 h-4 w-4 text-coin-600 dark:text-coin-300" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Employee ID
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
                      {user.employee_id || 'Not assigned'}
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <UserRound className="mt-0.5 h-4 w-4 text-coin-600 dark:text-coin-300" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Account role
                    </p>
                    <p className="mt-1 break-words text-sm font-medium capitalize text-gray-900 dark:text-gray-100">
                      {(user.role ?? 'team_member').replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <UserRound className="mt-0.5 h-4 w-4 text-coin-600 dark:text-coin-300" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Member since
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
                      {displayDate(user.created_at)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <RequisitionSummary />
          </TabsContent>

          <TabsContent value="commissions" className="mt-4 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Pending commissions</CardTitle>
              </CardHeader>
              <CardContent>
                <CommissionList commissions={commissions?.pending ?? []} pending />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Recent commission activity</CardTitle>
              </CardHeader>
              <CardContent>
                <CommissionList commissions={commissions?.recent ?? []} pending={false} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payroll" className="mt-4 space-y-6">
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Payroll summary</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Summary of payroll entries recorded for your account.
                </p>
              </div>
              <StatGrid columns={4}>
                <StatCard
                  icon={<Building2 className="h-5 w-5" />}
                  title="Total salary"
                  value={currency(payroll?.totals?.salary_total ?? 0)}
                  subtitle="Recorded base pay"
                  color="blue"
                />
                <StatCard
                  icon={<Building2 className="h-5 w-5" />}
                  title="Allowances"
                  value={currency(payroll?.totals?.allowances_total ?? 0)}
                  subtitle="Recorded additions"
                  color="green"
                />
                <StatCard
                  icon={<Building2 className="h-5 w-5" />}
                  title="Overtime"
                  value={currency(payroll?.totals?.overtime_total ?? 0)}
                  subtitle="Recorded overtime"
                  color="amber"
                />
                <StatCard
                  icon={<Building2 className="h-5 w-5" />}
                  title="Net pay"
                  value={currency(payroll?.totals?.net_total ?? 0)}
                  subtitle="Recorded net pay"
                  color="red"
                />
              </StatGrid>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Payroll figures reflect entries recorded in the system. Payslips below are available after approval and
                processing.
              </p>
            </section>
            <PayslipsPanel />
          </TabsContent>

          <TabsContent value="settings" className="mt-4">
            <PushNotificationSettings />
          </TabsContent>
        </Tabs>

        <EditProfileModal
          show={showEdit}
          onClose={() => setShowEdit(false)}
          mustVerifyEmail={mustVerifyEmail}
          status={status}
        />
        <ChangePasswordModal show={showPassword} onClose={() => setShowPassword(false)} />
        <AvatarModal show={showAvatar} onClose={() => setShowAvatar(false)} />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
