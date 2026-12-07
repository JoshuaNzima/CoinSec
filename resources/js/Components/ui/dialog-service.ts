export type DialogKind = 'alert' | 'confirm' | 'prompt';

export interface DialogRequest {
  id: number;
  kind: DialogKind;
  title: string;
  message: string;
  defaultValue: string;
  resolve: (value: DialogResult) => void;
}

type DialogResult = void | boolean | string | null;

let nextId = 0;
const queue: DialogRequest[] = [];
const listeners = new Set<(request: DialogRequest | null) => void>();

function notify() {
  const active = queue[0] ?? null;
  listeners.forEach((listener) => listener(active));
}

function enqueue(kind: 'alert', title: string, message: string): Promise<void>;
function enqueue(kind: 'confirm', title: string, message: string): Promise<boolean>;
function enqueue(kind: 'prompt', title: string, message: string, defaultValue?: string): Promise<string | null>;
function enqueue(
  kind: DialogKind,
  title: string,
  message: string,
  defaultValue = '',
): Promise<DialogResult> {
  return new Promise<DialogResult>((resolve) => {
    queue.push({
      id: nextId++,
      kind,
      title,
      message,
      defaultValue,
      resolve,
    });
    notify();
  });
}

export function showAlert(message: string): Promise<void> {
  return enqueue('alert', 'Notice', message);
}

export function showConfirm(message: string): Promise<boolean> {
  return enqueue('confirm', 'Confirm action', message);
}

export function showPrompt(message: string, defaultValue = ''): Promise<string | null> {
  return enqueue('prompt', 'Enter a value', message, defaultValue);
}

export function subscribeToDialogs(listener: (request: DialogRequest | null) => void): () => void {
  listeners.add(listener);
  listener(queue[0] ?? null);
  return () => listeners.delete(listener);
}

export function resolveDialog(id: number, value: DialogResult): void {
  const active = queue[0];
  if (!active || active.id !== id) return;

  queue.shift();
  active.resolve(value);
  notify();
}
