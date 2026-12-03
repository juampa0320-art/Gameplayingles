import type { ReactNode } from 'react';
import { useModalBehavior } from '../../hooks/useModalBehavior';

interface ModalProps {
  title: string;
  icon?: string;
  onClose: () => void;
  children: ReactNode;
  /** Wider panel for content-heavy modals. */
  size?: 'md' | 'lg';
  footer?: ReactNode;
}

/** Accessible dialog shell with enter animations, used by Settings and Review. */
export function Modal({ title, icon, onClose, children, size = 'md', footer }: ModalProps) {
  useModalBehavior(onClose);
  return (
    <div className="ui-overlay fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-6">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default" onClick={onClose} tabIndex={-1} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`ui-panel relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl sm:rounded-3xl ${
          size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-xl'
        }`}
      >
        <header className="flex items-center gap-3 border-b border-line bg-white px-5 py-3.5">
          {icon && (
            <span className="text-2xl" aria-hidden="true">
              {icon}
            </span>
          )}
          <h2 id="modal-title" className="flex-1 text-lg font-black">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full text-xl font-black text-muted hover:bg-sand hover:text-ink focus-visible:outline-2 focus-visible:outline-xp"
            aria-label="Close"
          >
            ×
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="border-t border-line bg-white px-5 py-3">{footer}</footer>}
      </div>
    </div>
  );
}
