export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  type: ToastType;
  title?: string;
  message: string;
  duration: number;
  leaving?: boolean;
}

type Listener = (toasts: ToastItem[]) => void;

let nextId = 1;
let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) {
    listener(toasts);
  }
}

export function dismissToast(id: number) {
  const existingTimer = timers.get(id);
  if (existingTimer) {
    clearTimeout(existingTimer);
    timers.delete(id);
  }
  const target = toasts.find((t) => t.id === id);
  if (!target || target.leaving) return;

  toasts = toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();

  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 260);
}

export function showToast(options: {
  message: string;
  title?: string;
  type?: ToastType;
  duration?: number;
}) {
  const id = nextId++;
  const duration = options.duration ?? 3600;
  const item: ToastItem = {
    id,
    type: options.type ?? 'success',
    title: options.title,
    message: options.message,
    duration,
  };

  // Keep at most 4 active toasts so the stack stays clean
  toasts = [...toasts.slice(-3), item];
  emit();

  const timer = setTimeout(() => {
    dismissToast(id);
  }, duration);
  timers.set(id, timer);

  return id;
}

export const toast = {
  success(message: string, title?: string) {
    return showToast({ type: 'success', message, title });
  },
  error(message: string, title?: string) {
    return showToast({ type: 'error', message, title, duration: 4500 });
  },
  info(message: string, title?: string) {
    return showToast({ type: 'info', message, title });
  },
};

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}
