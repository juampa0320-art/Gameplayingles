interface ProgressBarProps {
  /** 0–1 */
  value: number;
  color: string;
  label: string;
  className?: string;
}

export function ProgressBar({ value, color, label, className = '' }: ProgressBarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`h-2.5 w-full overflow-hidden rounded-full bg-ink/10 ${className}`}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}
