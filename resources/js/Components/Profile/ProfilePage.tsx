import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
  Activity,
  Award,
  Building2,
  CalendarDays,
  CheckCircle,
  Clock3,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Moon,
  Phone,
  Save,
  Shield,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import { useTheme } from '@/Providers/ThemeProvider';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import { Avatar, AvatarFallback, AvatarImage } from '@/Components/ui/avatar';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Checkbox } from '@/Components/ui/checkbox';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import PageHero from '@/Components/ui/page-hero';
import { StatCard } from '@/Components/ui/StatCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import PayslipsPanel from '@/Components/Profile/PayslipsPanel';
import { safeRoute } from '@/utils/route';

interface ProfileUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  avatar?: string | null;
  role: string;
  employee_id?: string | null;
  department?: string | null;
  position?: string | null;
  created_at: string;
}

type Stats = Record<string, number | undefined | string>;

interface Incentive {
  id: number;
  amount: number;
  reason: string;
  date: string;
  status: string;
}

interface Assignment {
  id: number;
  site_name: string;
  site_address: string;
  shift: string;
  status: string;
  start_date: string;
}

interface Zone {
  id: number;
  name: string;
  site_count: number;
  supervisor_count?: number;
  guard_count: number;
  status: string;
}

interface Resolution {
  id: number;
  down_id: number;
  resolved_at: string;
  resolution_time: string;
  status: string;
}

interface AttendanceRecord {
  id: number;
  date: string;
  check_in: string;
  check_out: string | null;
  site_name: string;
  status: string;
  hours_worked?: number;
}

interface ActivityItem {
  id: number;
  action: string;
  description: string;
  timestamp: string;
  icon?: string;
}

interface ProfilePageProps {
  user: ProfileUser;
  stats?: Stats;
  incentives?: Incentive[];
  assignments?: Assignment[];
  zones?: Zone[];
  resolutions?: Resolution[];
  attendance?: AttendanceRecord[];
  activity?: ActivityItem[];
  isSergeant?: boolean;
  roleLabel?: string;
  updateRoute?: string;
  updateMethod?: 'patch' | 'put';
  passwordRoute?: string;
  notificationOptions?: { key: string; label: string; defaultChecked: boolean }[];
  tabs?: string[];
  pageTitle?: string;
  renderLayout: (children: React.ReactNode) => React.ReactNode;
}

interface RecordItem {
  title: string;
  description?: string;
  status?: string;
  amount?: number;
  date?: string;
}

const statIcons = [Activity, Shield, CheckCircle, Clock3];
const statColors = ['red', 'blue', 'green', 'amber'] as const;

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatCurrency(value: number): string {
  return `MWK ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function humanize(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function InfoItem({ label, value, icon }: { label: string; value?: string | null; icon: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
      <span className="mt-0.5 text-coin-600 dark:text-coin-300">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
          {value || 'Not provided'}
        </p>
      </div>
    </div>
  );
}

function StatsSection({ stats }: { stats: Stats }) {
  const items = Object.entries(stats);
  if (items.length === 0) return null;

  return (
    <StatGrid columns={items.length === 3 ? 3 : 4}>
      {items.map(([key, value], index) => {
        const Icon = statIcons[index % statIcons.length];
        const displayValue =
          typeof value === 'string' && key === 'last_backup' ? new Date(value).toLocaleDateString() : (value ?? 0);

        return (
          <StatCard
            key={key}
            icon={<Icon className="h-5 w-5" />}
            title={humanize(key)}
            value={displayValue}
            subtitle="Your account activity"
            color={statColors[index % statColors.length]}
          />
        );
      })}
    </StatGrid>
  );
}

function RecordList({
  items,
  emptyTitle,
  emptyDescription,
  icon,
}: {
  items: RecordItem[];
  emptyTitle: string;
  emptyDescription: string;
  icon: React.ReactNode;
}) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="mx-auto max-w-md text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              {icon}
            </div>
            <p className="font-medium text-gray-900 dark:text-gray-100">{emptyTitle}</p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{emptyDescription}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <Card key={`${item.title}-${item.date ?? index}`}>
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 rounded-md bg-coin-100 p-2 text-coin-700 dark:bg-coin-900/40 dark:text-coin-300">
                {icon}
              </span>
              <div className="min-w-0">
                <p className="font-medium text-gray-900 dark:text-gray-100">{item.title}</p>
                {item.description && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{item.description}</p>
                )}
                {item.date && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{item.date}</p>}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              {item.status && (
                <Badge variant={item.status === 'active' || item.status === 'approved' ? 'success' : 'secondary'}>
                  {humanize(item.status)}
                </Badge>
              )}
              {item.amount !== undefined && (
                <span className="font-semibold text-gray-900 dark:text-gray-100">{formatCurrency(item.amount)}</span>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  stats = {},
  incentives = [],
  assignments = [],
  zones = [],
  resolutions = [],
  attendance = [],
  activity = [],
  isSergeant = false,
  roleLabel,
  updateRoute = 'profile.update',
  updateMethod = 'patch',
  passwordRoute = 'password.update',
  notificationOptions = [
    { key: 'email', label: 'Email notifications', defaultChecked: true },
    { key: 'security', label: 'Security alerts', defaultChecked: true },
  ],
  tabs = ['overview', 'settings'],
  renderLayout,
}) => {
  const { theme, toggle } = useTheme();
  const profileTabs = tabs.includes('payslips') ? tabs : [...tabs, 'payslips'];
  const [activeTab, setActiveTab] = useState(profileTabs[0]);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
  });
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [showPassword, setShowPassword] = useState({ current: false, new: false, confirm: false });
  const [notifications, setNotifications] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    notificationOptions.forEach((option) => {
      initial[option.key] = option.defaultChecked;
    });
    return initial;
  });

  const displayRole = roleLabel ?? (isSergeant ? 'Sergeant' : humanize(user.role));

  const cancelProfileEdit = () => {
    setIsEditing(false);
    setFormData({ name: user.name, email: user.email, phone: user.phone ?? '' });
    setProfileError(null);
    setProfileErrors({});
  };

  const handleSaveProfile = () => {
    const url = safeRoute(updateRoute);
    if (url === '#') {
      setProfileError('Profile updates are temporarily unavailable. Please try again later.');
      return;
    }

    setProfileError(null);
    setProfileErrors({});
    setIsSaving(true);
    const options = {
      onSuccess: () => setIsEditing(false),
      onFinish: () => setIsSaving(false),
      onError: (errors: Record<string, string>) => {
        setProfileErrors(errors);
        setProfileError('We could not save your profile. Review the highlighted fields and try again.');
      },
    };
    if (updateMethod === 'put') {
      router.put(url, formData, options);
    } else {
      router.patch(url, formData, options);
    }
  };

  const handlePasswordChange = (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordErrors({});
    if (passwordData.password.length < 8) {
      setPasswordErrors({ password: 'Password must be at least 8 characters.' });
      return;
    }
    if (passwordData.password !== passwordData.password_confirmation) {
      setPasswordErrors({ password_confirmation: 'Passwords do not match.' });
      return;
    }

    const url = safeRoute(passwordRoute);
    if (url === '#') {
      setPasswordErrors({ current_password: 'Password changes are temporarily unavailable.' });
      return;
    }

    setPasswordSaving(true);
    router.put(url, passwordData, {
      onSuccess: () => setPasswordData({ current_password: '', password: '', password_confirmation: '' }),
      onError: (errors) => setPasswordErrors(errors),
      onFinish: () => setPasswordSaving(false),
    });
  };

  const renderTabContent = (tab: string) => {
    switch (tab) {
      case 'overview':
        return (
          <div className="space-y-6">
            {Object.keys(stats).length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Your overview</h2>
                <StatsSection stats={stats} />
              </section>
            )}
            {activity.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent activity</h2>
                <RecordList
                  items={activity.map((item) => ({
                    title: item.action,
                    description: item.description,
                    date: new Date(item.timestamp).toLocaleString(),
                  }))}
                  emptyTitle="No recent activity"
                  emptyDescription="Your recent activity will appear here."
                  icon={<Activity className="h-4 w-4" />}
                />
              </section>
            )}
            {Object.keys(stats).length === 0 && activity.length === 0 && (
              <Card>
                <CardContent className="py-8 text-center text-sm text-gray-600 dark:text-gray-400">
                  Your account details and personal settings are available here.
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 'earnings':
      case 'incentives':
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Incentives and earnings</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Review your recorded incentive history.</p>
            </div>
            <RecordList
              items={incentives.map((item) => ({
                title: item.reason,
                amount: item.amount,
                status: item.status,
                date: item.date,
              }))}
              emptyTitle="No incentives recorded"
              emptyDescription="New incentive records will appear here."
              icon={<Award className="h-4 w-4" />}
            />
          </section>
        );
      case 'assignments':
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Assignments</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Your current and recent assigned locations.</p>
            </div>
            <RecordList
              items={assignments.map((item) => ({
                title: item.site_name,
                description: `${item.site_address} · ${item.shift}`,
                status: item.status,
                date: item.start_date ? `Started ${item.start_date}` : undefined,
              }))}
              emptyTitle="No assignments to show"
              emptyDescription="Active assignments will appear here."
              icon={<MapPin className="h-4 w-4" />}
            />
          </section>
        );
      case 'zones':
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">My zones</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Zone coverage and team size.</p>
            </div>
            <RecordList
              items={zones.map((item) => ({
                title: item.name,
                description: `${item.site_count} sites · ${item.supervisor_count ?? 0} supervisors · ${item.guard_count} guards`,
                status: item.status,
              }))}
              emptyTitle="No zones assigned"
              emptyDescription="Zones assigned to you will appear here."
              icon={<Building2 className="h-4 w-4" />}
            />
          </section>
        );
      case 'resolutions':
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent resolutions</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Down reports closed by your team.</p>
            </div>
            <RecordList
              items={resolutions.map((item) => ({
                title: `Down report #${item.down_id}`,
                description: item.resolution_time,
                status: item.status,
                date: item.resolved_at,
              }))}
              emptyTitle="No resolutions recorded"
              emptyDescription="Resolved reports will appear here."
              icon={<CheckCircle className="h-4 w-4" />}
            />
          </section>
        );
      case 'attendance':
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Attendance</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Recent attendance and shift records.</p>
            </div>
            <RecordList
              items={attendance.map((item) => ({
                title: item.site_name || 'Attendance record',
                description: `${item.check_in || 'No check-in'} – ${item.check_out || 'No check-out'}${item.hours_worked ? ` · ${item.hours_worked} hours` : ''}`,
                status: item.status,
                date: new Date(item.date).toLocaleDateString(),
              }))}
              emptyTitle="No attendance records"
              emptyDescription="Your attendance history will appear here."
              icon={<Clock3 className="h-4 w-4" />}
            />
          </section>
        );
      case 'system':
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">System overview</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Administrative statistics for your account.</p>
            </div>
            <StatsSection stats={stats} />
          </section>
        );
      case 'payslips':
        return <PayslipsPanel />;
      case 'settings':
        return (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <PushNotificationSettings />
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-coin-500" />
                    Notification preferences
                  </CardTitle>
                  <CardDescription>Choose which account notifications you want to see.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {notificationOptions.map((option) => (
                    <div key={option.key} className="flex items-center gap-3">
                      <Checkbox
                        id={`notification-${option.key}`}
                        checked={notifications[option.key]}
                        onCheckedChange={(checked) =>
                          setNotifications((previous) => ({ ...previous, [option.key]: checked === true }))
                        }
                      />
                      <Label htmlFor={`notification-${option.key}`}>{option.label}</Label>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {theme === 'dark' ? (
                      <Moon className="h-5 w-5 text-coin-500" />
                    ) : (
                      <Sun className="h-5 w-5 text-coin-500" />
                    )}
                    Appearance
                  </CardTitle>
                  <CardDescription>Set the appearance used across CoinSec.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-4">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Dark mode is {theme === 'dark' ? 'on' : 'off'}.
                  </p>
                  <Button type="button" variant="outline" onClick={toggle}>
                    {theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
                  </Button>
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LockKeyhole className="h-5 w-5 text-coin-500" />
                  Change password
                </CardTitle>
                <CardDescription>Use a unique password with at least eight characters.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  {(
                    [
                      ['current_password', 'Current password', 'current'],
                      ['password', 'New password', 'new'],
                      ['password_confirmation', 'Confirm new password', 'confirm'],
                    ] as const
                  ).map(([field, label, key]) => (
                    <div key={field} className="space-y-2">
                      <Label htmlFor={field}>{label}</Label>
                      <div className="relative">
                        <Input
                          id={field}
                          type={showPassword[key] ? 'text' : 'password'}
                          autoComplete={key === 'current' ? 'current-password' : 'new-password'}
                          value={passwordData[field]}
                          onChange={(event) =>
                            setPasswordData((previous) => ({ ...previous, [field]: event.target.value }))
                          }
                          aria-invalid={Boolean(passwordErrors[field])}
                          className="pr-11"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`${showPassword[key] ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                          className="absolute right-0 top-0 h-10 w-10"
                          onClick={() => setShowPassword((previous) => ({ ...previous, [key]: !previous[key] }))}
                        >
                          {showPassword[key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      {passwordErrors[field] && (
                        <p className="text-sm text-red-600 dark:text-red-400">{passwordErrors[field]}</p>
                      )}
                    </div>
                  ))}
                  <Button type="submit" disabled={passwordSaving}>
                    {passwordSaving ? 'Updating…' : 'Update password'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        );
      default:
        return null;
    }
  };

  const title = 'My Profile';
  const memberSince = user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Not available';

  return renderLayout(
    <PageContainer>
      <PageHero
        eyebrow="PERSONAL ACCOUNT"
        title={title}
        description="Review your account information, work activity, and personal settings."
        icon={<UserRound className="h-6 w-6" />}
      />

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
              <AvatarFallback className="bg-coin-700 text-lg font-semibold text-white dark:bg-coin-600">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <CardTitle className="break-words text-xl">{user.name}</CardTitle>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{displayRole}</Badge>
                {user.employee_id && (
                  <span className="text-xs text-gray-600 dark:text-gray-400">ID: {user.employee_id}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setActiveTab('settings');
                document.getElementById('profile-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <LockKeyhole className="mr-2 h-4 w-4" />
              Security settings
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (isEditing) {
                  cancelProfileEdit();
                } else {
                  setIsEditing(true);
                }
              }}
            >
              {isEditing ? <X className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
              {isEditing ? 'Cancel editing' : 'Edit profile'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Full name</Label>
                  <Input
                    id="profile-name"
                    value={formData.name}
                    onChange={(event) => setFormData((previous) => ({ ...previous, name: event.target.value }))}
                    aria-invalid={Boolean(profileErrors.name)}
                  />
                  {profileErrors.name && <p className="text-sm text-red-600 dark:text-red-400">{profileErrors.name}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-email">Email address</Label>
                  <Input
                    id="profile-email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(event) => setFormData((previous) => ({ ...previous, email: event.target.value }))}
                    aria-invalid={Boolean(profileErrors.email)}
                  />
                  {profileErrors.email && (
                    <p className="text-sm text-red-600 dark:text-red-400">{profileErrors.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-phone">Phone number</Label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(event) => setFormData((previous) => ({ ...previous, phone: event.target.value }))}
                    aria-invalid={Boolean(profileErrors.phone)}
                  />
                  {profileErrors.phone && (
                    <p className="text-sm text-red-600 dark:text-red-400">{profileErrors.phone}</p>
                  )}
                </div>
              </div>
              {profileError && (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {profileError}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={handleSaveProfile} disabled={isSaving}>
                  <Save className="mr-2 h-4 w-4" />
                  {isSaving ? 'Saving…' : 'Save changes'}
                </Button>
                <Button type="button" variant="outline" onClick={cancelProfileEdit}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <InfoItem label="Email address" value={user.email} icon={<Mail className="h-4 w-4" />} />
              <InfoItem label="Phone number" value={user.phone} icon={<Phone className="h-4 w-4" />} />
              <InfoItem label="Role" value={displayRole} icon={<Shield className="h-4 w-4" />} />
              <InfoItem label="Employee ID" value={user.employee_id} icon={<UserRound className="h-4 w-4" />} />
              <InfoItem
                label="Department"
                value={user.department ?? user.position}
                icon={<Building2 className="h-4 w-4" />}
              />
              <InfoItem label="Member since" value={memberSince} icon={<CalendarDays className="h-4 w-4" />} />
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList id="profile-tabs" className="h-auto w-full justify-start gap-1 overflow-x-auto">
          {profileTabs.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="min-h-10 capitalize">
              {tab === 'payslips' ? 'Payslips' : humanize(tab)}
            </TabsTrigger>
          ))}
        </TabsList>
        {profileTabs.map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-4">
            {renderTabContent(tab)}
          </TabsContent>
        ))}
      </Tabs>
    </PageContainer>,
  );
};

export default ProfilePage;
