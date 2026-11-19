import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import { assetUrl } from '@/utils/assetUrl';
import { safeRoute } from '@/utils/route';

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen flex flex-col bg-red-50 dark:bg-gray-950">
      <div className="w-full px-6 py-4 flex items-center justify-between border-b border-red-100 bg-white/95 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-950/80 sticky top-0 z-30">
        <Link href={safeRoute('public.home')} className="flex items-center gap-3">
          <img src={assetUrl('images/Coin-logo.png')} alt="CoinSec" className="h-10 w-auto" />
          <span className="font-semibold text-red-900 dark:text-gray-100">CoinSec</span>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-slideUp transition-all-smooth">{children}</div>
      </div>
    </div>
  );
}
