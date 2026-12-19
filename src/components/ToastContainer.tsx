import { useEffect, useState } from 'preact/hooks';
import { dismissToast, subscribeToasts, type ToastItem } from '../utils/toast';

function ToastIcon({ type }: { type: ToastItem['type'] }) {
  if (type === 'success') {
    return (
      <span class="toast-icon toast-icon-success" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    );
  }
  if (type === 'error') {
    return (
      <span class="toast-icon toast-icon-error" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </span>
    );
  }
  return (
    <span class="toast-icon toast-icon-info" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    </span>
  );
}

export function ToastContainer() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToasts(setItems);
  }, []);

  if (items.length === 0) return null;

  return (
    <div class="toast-viewport" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          class={`toast-card toast-${item.type} ${item.leaving ? 'toast-leaving' : ''}`}
          onClick={() => dismissToast(item.id)}
        >
          <ToastIcon type={item.type} />
          <div class="toast-body">
            {item.title && <div class="toast-title">{item.title}</div>}
            <div class="toast-message">{item.message}</div>
          </div>
          <button
            type="button"
            class="toast-close"
            aria-label="Dismiss notification"
            onClick={(e) => {
              e.stopPropagation();
              dismissToast(item.id);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <span
            class="toast-progress"
            style={{ animationDuration: `${item.duration}ms` }}
            aria-hidden="true"
          />
        </div>
      ))}
    </div>
  );
}
