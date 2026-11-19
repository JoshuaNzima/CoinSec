/**
 * The dialog panel width scale, mirroring `Components/Modal` (design contract
 * 7.2.6). `2xl` is the default so a dialog that passes no width never changes
 * size.
 *
 * It lives in its own module, not in `dialog.tsx`, because React Fast Refresh
 * only works when a file exports components and nothing else - a module that
 * exports a component AND a helper gives up hot reload for every consumer
 * (`react-refresh/only-export-components`). `dialog.tsx` re-exports both types,
 * so the public surface is unchanged.
 */
export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full';

/**
 * A named tier, or an exact CSS length - `"525px"`, `"48rem"`.
 *
 * The exact length is for a panel whose width was tuned at a specific size and
 * must not move. It still sizes the whole panel rather than a block inside it,
 * which is the point of the width being a prop at all (contract 7.2.6).
 */
export type DialogWidth = DialogSize | `${number}px` | `${number}rem`;

const SIZE_TO_MODAL: Record<DialogSize, string> = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
  '2xl': '2xl',
  '3xl': '3xl',
  '4xl': '4xl',
  '5xl': '5xl',
  '6xl': '6xl',
  '7xl': '7xl',
  full: 'full',
};

/**
 * A named tier resolves through the map; any other token - an exact length such
 * as `"525px"` - is handed to `Modal` unchanged, which turns it into
 * `sm:max-w-[525px]`.
 */
export function resolveDialogWidth(size: DialogWidth): string {
  return Object.prototype.hasOwnProperty.call(SIZE_TO_MODAL, size) ? SIZE_TO_MODAL[size as DialogSize] : size;
}
