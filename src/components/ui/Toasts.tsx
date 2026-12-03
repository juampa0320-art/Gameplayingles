import type { Toast } from '../../hooks/useToasts';

export function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="ui-toast flex max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-xl shadow-ink/20"
        >
          <span className="text-2xl" aria-hidden="true">
            {t.icon}
          </span>
          <div>
            <p className="font-extrabold leading-tight">{t.title}</p>
            {t.detail && <p className="text-sm text-white/75">{t.detail}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
