import { safeRoute } from '@/utils/route';

export function assetUrl(path: string): string {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) {
    return path;
  }

  const home = safeRoute('public.home');
  if (home === '#') {
    throw new Error('Cannot resolve public asset URL because the public.home route is unavailable.');
  }

  const base = home.endsWith('/') ? home : `${home}/`;
  return new URL(path.replace(/^\/+/, ''), base).toString();
}
