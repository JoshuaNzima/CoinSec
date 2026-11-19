import React from 'react';
import Modal from '@/Components/Modal';

interface ModalFormProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title: string;
}

export function ModalForm({ open, onClose, children, title }: ModalFormProps) {
  return (
    <Modal show={open} onClose={onClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">{children}</div>
    </Modal>
  );
}
