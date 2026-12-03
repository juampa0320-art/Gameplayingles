import type { ReactNode } from 'react';

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { id: T; label: ReactNode }[];
  onChange: (id: T) => void;
  className?: string;
}

/** Accessible segmented tab control. */
export function Segmented<T extends string>({ label, value, options, onChange, className = '' }: SegmentedProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={`flex gap-1 rounded-2xl bg-sand p-1 ${className}`}>
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(o.id)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 py-2 text-[13px] font-black transition sm:gap-1.5 sm:px-2 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp ${
              selected ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
