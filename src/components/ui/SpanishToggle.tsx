/** "ES" switch that reveals Spanish help text. */
export function SpanishToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      title="Show Spanish help (Mostrar ayuda en español)"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-black transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp ${
        on ? 'bg-coral text-white' : 'bg-sand text-muted hover:text-ink'
      }`}
    >
      <span className={`size-2 rounded-full ${on ? 'bg-white' : 'bg-muted/50'}`} aria-hidden="true" />
      <span className="sm:hidden">ES</span>
      <span className="hidden sm:inline">Español {on ? 'on' : 'off'}</span>
    </button>
  );
}
