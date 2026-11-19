/**
 * The width scale shared by the base `Modal` and `Components/ui/dialog`.
 *
 * It lives in its own module, not in `Modal.tsx`, because React Fast Refresh
 * only works when a file exports components and nothing else - a module that
 * exports a component AND a helper gives up hot reload for every consumer
 * (`react-refresh/only-export-components`). `Modal.tsx` re-exports the
 * `ModalMaxWidth` type, so the public surface is unchanged.
 *
 * It extends the original `sm | md | lg | xl | 2xl` set with the wider tiers a
 * long form or a table-in-a-dialog needs, plus `full` and `none`. A raw length
 * (e.g. `"600px"`, `"40rem"`) is also accepted and becomes `sm:max-w-[600px]`
 * (design contract 7.2.6).
 */
export type ModalMaxWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full' | 'none';

const MAX_WIDTH_CLASS: Record<ModalMaxWidth, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
  '3xl': 'sm:max-w-3xl',
  '4xl': 'sm:max-w-4xl',
  '5xl': 'sm:max-w-5xl',
  '6xl': 'sm:max-w-6xl',
  '7xl': 'sm:max-w-7xl',
  full: 'sm:max-w-full',
  none: '',
};

/**
 * Resolves a width token (named or raw length) into the panel's `sm:max-w-*`
 * class. The single source of truth for the panel width.
 */
export function resolveModalMaxWidth(maxWidth: string | undefined): string {
  if (!maxWidth) {
    return MAX_WIDTH_CLASS['2xl'];
  }
  if (maxWidth in MAX_WIDTH_CLASS) {
    return MAX_WIDTH_CLASS[maxWidth as ModalMaxWidth];
  }
  // A raw length such as "600px" or "40rem".
  return `sm:max-w-[${maxWidth}]`;
}
