import { Dialog, Transition } from '@headlessui/react';
import { PropsWithChildren } from 'react';
import { resolveModalMaxWidth } from '@/Components/modal-width';

/**
 * The width scale lives in `Components/modal-width.ts`, so this module exports
 * a component and nothing else (React Fast Refresh only hot-reloads a module
 * whose every export is a component). The type is re-exported unchanged, so
 * `@/Components/Modal` keeps the same public surface.
 */
export type { ModalMaxWidth } from '@/Components/modal-width';

export default function Modal({
  children,
  show = false,
  maxWidth = '2xl',
  closeable = true,
  onClose = () => {},
}: PropsWithChildren<{
  show: boolean;
  /**
   * Panel width. A named tier (`sm` ... `7xl`, `full`, `none`) or a raw length
   * (`"600px"`). Defaults to `2xl`.
   */
  maxWidth?: string;
  closeable?: boolean;
  onClose: CallableFunction;
}>) {
  const close = () => {
    if (closeable) {
      onClose();
    }
  };

  return (
    <Transition show={show} leave="duration-200">
      <Dialog
        as="div"
        id="modal"
        className="fixed inset-0 z-50 flex transform items-end justify-center overflow-y-auto px-2 py-2 transition-all sm:items-center sm:px-4 sm:py-6"
        onClose={close}
      >
        <Transition.Child
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="absolute inset-0 bg-gray-500/75 dark:bg-gray-950/80" />
        </Transition.Child>

        <Transition.Child
          enter="ease-out duration-300"
          enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          enterTo="opacity-100 translate-y-0 sm:scale-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100 translate-y-0 sm:scale-100"
          leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
        >
          <Dialog.Panel
            className={`mx-auto flex w-full transform flex-col overflow-hidden rounded-t-xl border border-gray-200 bg-white shadow-xl transition-all dark:border-gray-800 dark:bg-gray-950 sm:mb-6 sm:rounded-xl ${resolveModalMaxWidth(
              maxWidth,
            )}`}
          >
            <div className="max-h-[85vh] overflow-y-auto sm:max-h-[90vh]">{children}</div>
          </Dialog.Panel>
        </Transition.Child>
      </Dialog>
    </Transition>
  );
}
