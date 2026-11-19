import React from 'react';
import Modal from '@/Components/Modal';
import { resolveDialogWidth, type DialogWidth } from '@/Components/ui/dialog-width';

type DialogContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const DialogContext = React.createContext<DialogContextValue | null>(null);

/**
 * The panel width scale lives in `Components/ui/dialog-width.ts`, so this file
 * exports components and type-only re-exports and nothing else - a second,
 * non-component export is what turns off React Fast Refresh for the module.
 * Both types are re-exported unchanged, so `@/Components/ui/dialog` keeps the
 * same public surface.
 */
export type { DialogSize, DialogWidth } from '@/Components/ui/dialog-width';

export function Dialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return <DialogContext.Provider value={{ open, setOpen: onOpenChange }}>{children}</DialogContext.Provider>;
}

export function DialogTrigger({ asChild, children }: { asChild?: boolean; children: React.ReactElement }) {
  const ctx = React.useContext(DialogContext);
  if (!ctx) return children;
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    ctx.setOpen(true);
  };
  if (asChild) {
    return React.cloneElement(children, { onClick: handleClick } as Record<string, unknown>);
  }
  return (
    <button onClick={handleClick} type="button">
      {children}
    </button>
  );
}

/**
 * The dialog surface. It sizes the whole panel to `size` (never a block inside
 * it), so the panel width equals the content width and nothing can sit in a
 * void. The content is a full-width flex column; the header, body and footer
 * each own their own gutter, so all three share one symmetry.
 *
 * `className` is for layout only. A width (`max-w-*`, `w-*`), a surface
 * (`bg-*`, `border*`, `rounded*`, `shadow*`), a scroll ceiling (`max-h-*`,
 * `overflow-*`) or a gutter (`p-*`) belongs to the panel and is rejected by
 * `tools/modal-audit.cjs` (contract Rules 7.2.6-7.2.10, banned 8.19-8.21).
 */
export function DialogContent({
  className = '',
  size,
  children,
  ...rest
}: {
  className?: string;
  size?: DialogWidth;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
  const ctx = React.useContext(DialogContext);

  if (!ctx) return null;

  return (
    <Modal
      show={ctx.open}
      onClose={() => ctx.setOpen(false)}
      closeable={true}
      maxWidth={size ? resolveDialogWidth(size) : '2xl'}
    >
      <div
        className={`flex w-full flex-col ${className}`.trim()}
        {...rest}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </Modal>
  );
}

export function DialogHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`shrink-0 border-b border-gray-100 bg-white/80 px-5 py-4 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-950/80 sm:px-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function DialogTitle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <h3 className={`text-base font-semibold leading-6 text-gray-900 dark:text-gray-100 sm:text-lg ${className}`}>
      {children}
    </h3>
  );
}

/**
 * The dialog's padded content region. Wrapping the body in this is what keeps
 * its gutter identical to `DialogHeader` and `DialogFooter` (rule 7.2.7).
 */
export function DialogBody({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`px-5 py-5 sm:px-6 ${className}`}>{children}</div>;
}

export function DialogFooter({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`shrink-0 border-t border-gray-100 bg-gray-50 px-5 py-4 dark:border-gray-800 dark:bg-gray-900 sm:px-6 ${className}`}
    >
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>
    </div>
  );
}

export default Dialog;
