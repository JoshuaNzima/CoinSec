import React from 'react';
import { Head, router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';

interface ChooseRoleProps {
  roles: string[];
}

export default function ChooseRole({ roles }: ChooseRoleProps) {
  const [processingRole, setProcessingRole] = React.useState<string | null>(null);

  const chooseRole = (role: string) => {
    setProcessingRole(role);
    router.post(safeRoute('role-context.switch'), { role }, {
      onFinish: () => setProcessingRole(null),
    });
  };

  return (
    <>
      <Head title="Choose your role" />
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-gray-950">
        <section className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-lg dark:bg-gray-900 sm:p-8">
          <h1 className="text-2xl font-semibold text-gray-950 dark:text-white">Choose your work role</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            Your access will be limited to the permissions for the selected role.
          </p>
          <div className="mt-6 grid gap-3">
            {roles.map((role) => (
              <button
                key={role}
                type="button"
                disabled={processingRole !== null}
                onClick={() => chooseRole(role)}
                className="flex min-h-12 items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-left font-medium capitalize text-gray-900 hover:border-coin-500 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800"
              >
                <span>{role.replaceAll('_', ' ')}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {processingRole === role ? 'Opening...' : 'Continue'}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => router.post(safeRoute('logout'))}
            className="mt-6 text-sm font-medium text-gray-600 underline hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
          >
            Sign out
          </button>
        </section>
      </main>
    </>
  );
}
