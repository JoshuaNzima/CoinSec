import { Head, Link, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { assetUrl } from '@/utils/assetUrl';

export default function Login({ status, canResetPassword }: { status?: string; canResetPassword: boolean }) {
  const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null)?.content ?? '';
  const { errors = {} } = usePage<PageProps>().props;

  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProcessing(true);
    router.post(
      safeRoute('login'),
      { login, password, remember, _token: csrf },
      {
        onFinish: () => setProcessing(false),
        onError: () => setProcessing(false),
      },
    );
  };

  return (
    <div className="min-h-screen bg-white text-gray-950 dark:bg-gray-950 dark:text-gray-100">
      <Head title="Login — Coin Security" />

      <header className="border-b border-gray-200 dark:border-gray-800">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href={safeRoute('public.home')} className="flex items-center gap-3">
            <img src={assetUrl('images/Coin-logo.png')} alt="" className="h-10 w-10 object-contain" />
            <span className="text-base font-semibold tracking-tight">
              Coin <span className="text-coin-700 dark:text-coin-300">Security</span>
            </span>
          </Link>
          <Link
            href={safeRoute('public.home')}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-colors hover:text-coin-700 dark:text-gray-300 dark:hover:text-coin-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to website
          </Link>
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl lg:grid-cols-2">
        <section className="relative hidden min-h-[38rem] overflow-hidden bg-coin-900 lg:block">
          <img
            src={assetUrl('images/compound.png')}
            alt="Coin Security officer and rapid response vehicle at a secured property"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-coin-900/70" />
          <div className="relative flex h-full flex-col justify-between p-10 text-white xl:p-14">
            <div className="flex items-center gap-3 text-sm font-medium text-coin-100">
              <ShieldCheck className="h-5 w-5" />
              Secure operations, wherever you work
            </div>
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-100">Coin Security portal</p>
              <p className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
                Keeping your operations moving.
              </p>
              <p className="mt-5 max-w-lg text-base leading-7 text-white/80">
                Sign in to manage your security services, stay connected with your team and keep your operations moving.
              </p>
            </div>
            <p className="text-sm text-white/70">Protecting Malawi, one client at a time.</p>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-12 sm:px-10 lg:px-12">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-700 dark:text-coin-300">
                Welcome back
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight">Good to have you back.</h1>
              <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                Enter your email or phone number and password to continue.
              </p>
            </div>

            {status && (
              <div
                role="status"
                className="mb-6 border-l-4 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
              >
                {status}
              </div>
            )}

            <form onSubmit={submit} className="space-y-5">
              <div>
                <label htmlFor="login" className="mb-2 block text-sm font-medium text-gray-800 dark:text-gray-200">
                  Email or phone
                </label>
                <div className="relative">
                  <UserRound
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="login"
                    name="login"
                    type="text"
                    value={login}
                    onChange={(event) => setLogin(event.target.value)}
                    placeholder="Enter your email or phone"
                    autoComplete="username"
                    aria-invalid={Boolean(errors.login)}
                    aria-describedby={errors.login ? 'login-error' : undefined}
                    required
                    className="block w-full border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm text-gray-950 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-600/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                  />
                </div>
                {errors.login && (
                  <p id="login-error" className="mt-2 text-sm text-red-700 dark:text-red-300">
                    {errors.login}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <label htmlFor="password" className="block text-sm font-medium text-gray-800 dark:text-gray-200">
                    Password
                  </label>
                  {canResetPassword && (
                    <Link
                      href={safeRoute('password.request')}
                      className="text-sm font-medium text-coin-700 underline-offset-4 hover:underline dark:text-coin-300"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <LockKeyhole
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    required
                    className="block w-full border border-gray-300 bg-white py-3 pl-10 pr-12 text-sm text-gray-950 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-600/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coin-600 dark:text-gray-400 dark:hover:text-gray-100"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="h-4 w-4" />
                    ) : (
                      <Eye aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className="mt-2 text-sm text-red-700 dark:text-red-300">
                    {errors.password}
                  </p>
                )}
              </div>

              <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="h-4 w-4 border-gray-300 text-coin-700 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900"
                />
                Remember me
              </label>

              <button
                type="submit"
                disabled={processing}
                className="inline-flex w-full items-center justify-center gap-2 bg-coin-700 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-coin-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coin-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-coin-600 dark:hover:bg-coin-500"
              >
                {processing ? (
                  <>
                    <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Login <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-8 border-t border-gray-200 pt-5 text-xs leading-5 text-gray-500 dark:border-gray-800 dark:text-gray-400">
              Need help accessing your account?{' '}
              <a
                href="mailto:info@coinsecuritymw.com"
                className="font-medium text-coin-700 underline-offset-4 hover:underline dark:text-coin-300"
              >
                Contact Coin Security
              </a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
