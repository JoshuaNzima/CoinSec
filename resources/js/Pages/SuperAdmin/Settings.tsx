import { safeRoute } from '@/utils/route';
import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage, router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { useTheme } from '@/Providers/ThemeProvider';
import useToast from '@/Components/ui/use-toast';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import AdditionalSettingsTabs from '@/Pages/SuperAdmin/Settings/AdditionalSettingsTabs';
import GuardGradesPanel, { type GuardGrade } from '@/Pages/SuperAdmin/Settings/GuardGradesPanel';
import FinanceSettingsPanel, {
  type FinanceDefaults,
  type PayProfile,
} from '@/Pages/SuperAdmin/Settings/FinanceSettingsPanel';
import OperationalSettingsPanel, {
  type OperationalSettings,
} from '@/Pages/SuperAdmin/Settings/OperationalSettingsPanel';

type PageProps = {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
      roles: string[];
    };
  };
  system: {
    database_status: string;
    database_size: string;
    cache_size: string;
    storage_free: string;
    memory_usage: string;
    uptime: string;
  };
  finance?: {
    payrollDefaults: FinanceDefaults;
    payProfiles: PayProfile[];
    payrollGroups: Record<string, string>;
    payeeOptions?: {
      guards: { id: number; label: string }[];
      users: { id: number; label: string }[];
    };
  };
  hr?: {
    guardGrades: GuardGrade[];
  };
  attendance?: {
    methods?: {
      auto_absent?: boolean;
      auto_present?: boolean;
      require_site_scan?: boolean;
    };
  };
  operationalSettings: OperationalSettings;
};

const settingsTabs = [
  { id: 'appearance', label: 'Appearance', icon: 'Sun' },
  { id: 'finance', label: 'Finance', icon: 'DollarSign' },
  { id: 'hr', label: 'HR', icon: 'Users2' },
  { id: 'attendance', label: 'Attendance', icon: 'Clock' },
  { id: 'scanner', label: 'Scanning', icon: 'MapPin' },
  { id: 'notifications', label: 'Notifications', icon: 'Bell' },
  { id: 'system', label: 'System', icon: 'Server' },
] as const;

type SettingsTab = (typeof settingsTabs)[number]['id'];

export default function SuperAdminSettings() {
  const { auth, system, finance, hr, attendance, operationalSettings } = usePage<PageProps>().props;
  const { theme, toggle } = useTheme();
  const [tab, setTab] = React.useState<SettingsTab>('finance');

  // Loading states
  const [loading, setLoading] = React.useState<Record<string, boolean>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const { toast } = useToast();

  const setLoadingState = (key: string, value: boolean) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  };

  const setErrorState = (key: string, value: string) => {
    setErrors((prev) => ({ ...prev, [key]: value }));
    if (value) {
      setTimeout(() => setErrors((prev) => ({ ...prev, [key]: '' })), 5000);
    }
  };

  const [attendanceMethods, setAttendanceMethods] = React.useState(() => ({
    auto_absent: Boolean(attendance?.methods?.auto_absent ?? true),
    auto_present: Boolean(attendance?.methods?.auto_present ?? false),
    require_site_scan: Boolean(attendance?.methods?.require_site_scan ?? false),
  }));

  const [operations, setOperations] = React.useState(operationalSettings);

  const submitOperationalSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState('operationalSettings', true);
    setErrorState('operationalSettings', '');
    router.put(safeRoute('superadmin.settings.operations.update'), operations, {
      preserveScroll: true,
      onFinish: () => setLoadingState('operationalSettings', false),
      onSuccess: () => toast({ title: 'Operational settings saved' }),
      onError: (errs: Record<string, string>) =>
        setErrorState(
          'operationalSettings',
          (Object.values(errs)[0] as string) || 'Failed to save operational settings',
        ),
    });
  };

  const submitAttendanceMethods = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState('attendanceMethods', true);
    setErrorState('attendanceMethods', '');
    router.post(
      safeRoute('superadmin.attendance.methods.update'),
      {
        auto_absent: attendanceMethods.auto_absent ? 1 : 0,
        auto_present: attendanceMethods.auto_present ? 1 : 0,
        require_site_scan: attendanceMethods.require_site_scan ? 1 : 0,
      },
      {
        preserveScroll: true,
        onFinish: () => setLoadingState('attendanceMethods', false),
        onSuccess: () => toast({ title: 'Attendance settings saved' }),
        onError: (errs: any) =>
          setErrorState(
            'attendanceMethods',
            (Object.values(errs)[0] as string) || 'Failed to save attendance settings',
          ),
      },
    );
  };

  // Payroll Defaults state
  const [defaults, setDefaults] = React.useState<FinanceDefaults>(() => ({
    guard_absence_deduction_per_day: Number(finance?.payrollDefaults?.guard_absence_deduction_per_day ?? 0),
    staff_absence_deduction_per_day: Number(finance?.payrollDefaults?.staff_absence_deduction_per_day ?? 0),
    overtime_multiplier_default: Number(finance?.payrollDefaults?.overtime_multiplier_default ?? 1.5),
  }));

  // Pay Profiles state
  const [profiles, setProfiles] = React.useState<PayProfile[]>(() => finance?.payProfiles ?? []);
  const [newProfile, setNewProfile] = React.useState<PayProfile>({
    id: 0,
    payee_type: 'guard',
    payee_id: 0,
    payroll_group: 'troopers',
    monthly_salary: 0,
    overtime_multiplier: 1.5,
    advance_amount: 0,
    allowances: [],
    absence_deduction_per_day: 0,
  });

  const submitDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState('payrollDefaults', true);
    setErrorState('payrollDefaults', '');
    router.post(safeRoute('admin.settings.finance.payroll-defaults'), defaults, {
      preserveScroll: true,
      onFinish: () => setLoadingState('payrollDefaults', false),
      onError: (errs: any) =>
        setErrorState('payrollDefaults', (Object.values(errs)[0] as string) || 'Failed to save payroll defaults'),
    });
  };

  const submitNewProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState('newProfile', true);
    setErrorState('newProfile', '');
    const payload: any = {
      ...newProfile,
      allowances:
        typeof newProfile.allowances === 'string' ? newProfile.allowances : JSON.stringify(newProfile.allowances ?? []),
    };
    router.post(safeRoute('admin.settings.finance.pay-profiles.store'), payload, {
      preserveScroll: true,
      onSuccess: () => {
        setNewProfile({
          id: 0,
          payee_type: 'guard',
          payee_id: 0,
          payroll_group: 'troopers',
          monthly_salary: 0,
          overtime_multiplier: 1.5,
          advance_amount: 0,
          allowances: [],
          absence_deduction_per_day: 0,
        });
      },
      onFinish: () => setLoadingState('newProfile', false),
      onError: (errs: any) =>
        setErrorState('newProfile', (Object.values(errs)[0] as string) || 'Failed to create pay profile'),
    });
  };

  const updateProfile = (p: PayProfile) => {
    setLoadingState(`profile_${p.id}`, true);
    setErrorState(`profile_${p.id}`, '');
    const payload: any = {
      payroll_group: p.payroll_group,
      monthly_salary: p.monthly_salary,
      overtime_multiplier: p.overtime_multiplier,
      advance_amount: p.advance_amount,
      allowances: typeof p.allowances === 'string' ? p.allowances : JSON.stringify(p.allowances ?? []),
      absence_deduction_per_day: p.absence_deduction_per_day,
    };
    router.put(safeRoute('admin.settings.finance.pay-profiles.update', p.id), payload, {
      preserveScroll: true,
      onFinish: () => setLoadingState(`profile_${p.id}`, false),
      onError: (errs: any) =>
        setErrorState(`profile_${p.id}`, (Object.values(errs)[0] as string) || 'Failed to update profile'),
    });
  };

  const deleteProfile = (id: number) => {
    if (!confirm('Remove this pay profile?')) return;
    setLoadingState(`delete_profile_${id}`, true);
    router.delete(safeRoute('admin.settings.finance.pay-profiles.destroy', id), {
      preserveScroll: true,
      onFinish: () => setLoadingState(`delete_profile_${id}`, false),
      onError: () => setErrorState(`delete_profile_${id}`, 'Failed to delete profile'),
    });
  };

  // HR: Guard Grades state & handlers
  const [showGradeModal, setShowGradeModal] = React.useState(false);
  const [editingGrade, setEditingGrade] = React.useState<GuardGrade | null>(null);
  const [gradeForm, setGradeForm] = React.useState<Partial<GuardGrade>>({
    code: '',
    name: '',
    description: '',
    overtime_multiplier: 1.5,
    allowances: [],
    absence_deduction_per_day: 0,
  });

  const openNewGrade = () => {
    setEditingGrade(null);
    setGradeForm({
      code: '',
      name: '',
      description: '',
      overtime_multiplier: 1.5,
      allowances: [],
      absence_deduction_per_day: 0,
    });
    setShowGradeModal(true);
  };
  const openEditGrade = (g: GuardGrade) => {
    setEditingGrade(g);
    setGradeForm({ ...g, allowances: g.allowances ?? [] });
    setShowGradeModal(true);
  };
  const submitGrade = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState('grade', true);
    setErrorState('grade', '');
    const payload: any = {
      ...gradeForm,
      allowances:
        typeof gradeForm.allowances === 'string' ? gradeForm.allowances : JSON.stringify(gradeForm.allowances ?? []),
    };
    const onFinish = () => setLoadingState('grade', false);
    const onError = (errs: any) => setErrorState('grade', (Object.values(errs)[0] as string) || 'Failed to save grade');
    if (editingGrade) {
      router.put(safeRoute('admin.settings.hr.guard-grades.update', editingGrade.id), payload, {
        preserveScroll: true,
        onSuccess: () => setShowGradeModal(false),
        onFinish,
        onError,
      });
    } else {
      router.post(safeRoute('admin.settings.hr.guard-grades.store'), payload, {
        preserveScroll: true,
        onSuccess: () => setShowGradeModal(false),
        onFinish,
        onError,
      });
    }
  };
  const deleteGrade = (g: GuardGrade) => {
    if (!confirm(`Delete grade ${g.code}?`)) return;
    setLoadingState(`delete_grade_${g.id}`, true);
    router.delete(safeRoute('admin.settings.hr.guard-grades.destroy', g.id), {
      preserveScroll: true,
      onFinish: () => setLoadingState(`delete_grade_${g.id}`, false),
      onError: () => setErrorState(`delete_grade_${g.id}`, 'Failed to delete grade'),
    });
  };

  return (
    <AuthenticatedLayout header="System Settings" user={auth?.user}>
      <Head title="System Settings" />
      <PageContainer>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <SuperAdminPageHeader
            title="System Settings"
            description="Manage workforce, payroll, attendance, scanning and personal preferences."
            iconName="Settings"
            eyebrow="CONFIGURATION"
          />
          {/* Tabs */}
          <div className="w-full overflow-x-auto">
            <div
              role="group"
              aria-label="Settings categories"
              className="flex w-full flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-700 dark:bg-gray-800"
            >
              {settingsTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    tab === t.id
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <IconMapper name={t.icon} size={16} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            {tab === 'appearance' && (
              <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Account</h2>
                  <dl className="mt-4 space-y-3">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Name
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">{auth.user.name}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Email
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">{auth.user.email}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Roles
                      </dt>
                      <dd className="mt-2 flex flex-wrap gap-2">
                        {auth.user.roles.map((role) => (
                          <span
                            key={role}
                            className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200"
                          >
                            {role}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Appearance</h2>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    Your theme is saved in this browser and applies across the app.
                  </p>
                  <label className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                    <span className="flex items-center gap-3">
                      <IconMapper name={theme === 'dark' ? 'Moon' : 'Sun'} size={20} />
                      <span>
                        <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">Dark mode</span>
                        <span className="block text-xs text-gray-600 dark:text-gray-400">
                          {theme === 'dark' ? 'Enabled' : 'Disabled'}
                        </span>
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={theme === 'dark'}
                      onChange={toggle}
                      className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                    />
                  </label>
                </div>
              </section>
            )}
            <AdditionalSettingsTabs
              tab={tab}
              attendanceMethods={attendanceMethods}
              setAttendanceMethods={setAttendanceMethods}
              submitAttendanceMethods={submitAttendanceMethods}
              loading={loading}
              errors={errors}
              system={system}
            />
            {(tab === 'attendance' || tab === 'scanner') && (
              <OperationalSettingsPanel
                section={tab === 'attendance' ? 'attendance' : 'scanner'}
                settings={operations}
                setSettings={setOperations}
                onSubmit={submitOperationalSettings}
                processing={!!loading.operationalSettings}
                error={errors.operationalSettings}
              />
            )}
            {tab === 'hr' && (
              <GuardGradesPanel
                grades={hr?.guardGrades ?? []}
                showGradeModal={showGradeModal}
                editingGrade={editingGrade}
                gradeForm={gradeForm}
                loading={loading}
                errors={errors}
                setShowGradeModal={setShowGradeModal}
                setGradeForm={setGradeForm}
                openNewGrade={openNewGrade}
                openEditGrade={openEditGrade}
                submitGrade={submitGrade}
                deleteGrade={deleteGrade}
              />
            )}
            {tab === 'finance' && (
              <FinanceSettingsPanel
                defaults={defaults}
                setDefaults={setDefaults}
                profiles={profiles}
                setProfiles={setProfiles}
                newProfile={newProfile}
                setNewProfile={setNewProfile}
                payeeOptions={finance?.payeeOptions}
                payrollGroups={finance?.payrollGroups ?? {}}
                loading={loading}
                errors={errors}
                submitDefaults={submitDefaults}
                submitNewProfile={submitNewProfile}
                updateProfile={updateProfile}
                deleteProfile={deleteProfile}
              />
            )}
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
