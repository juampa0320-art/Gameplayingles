import { isIos, promptInstall, usePwa } from '../../pwa/pwa';

/** How to put the game on the home screen, tailored to this device. */
export function InstallHelp({ spanish }: { spanish: boolean }) {
  const pwa = usePwa();
  if (pwa.installed) {
    return (
      <p className="text-sm font-bold text-qol-ink">
        ✓ Installed. Open Fluent Life from your home screen.
        {spanish && <span className="block font-semibold italic">Instalado: ábrelo desde tu pantalla de inicio.</span>}
      </p>
    );
  }
  if (pwa.canInstall) {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        className="rounded-xl bg-ink px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5"
      >
        📲 Install the app
      </button>
    );
  }
  if (isIos()) {
    return (
      <ol className="list-inside list-decimal space-y-0.5 text-sm font-semibold">
        <li>Open this page in <b>Safari</b>.</li>
        <li>
          Tap <b>Share</b> <span aria-hidden="true">(□↑)</span>.
        </li>
        <li>
          Choose <b>Add to Home Screen</b>.
        </li>
        {spanish && (
          <li className="list-none pt-1 italic text-muted">
            En Safari: toca Compartir (□↑) → “Agregar a inicio”.
          </li>
        )}
      </ol>
    );
  }
  return (
    <p className="text-sm font-semibold">
      In Chrome, open the menu <b>⋮</b> and choose <b>Install app</b> (or <b>Add to Home screen</b>).
      {spanish && <span className="block italic text-muted">En Chrome: menú ⋮ → “Instalar app” o “Agregar a la pantalla principal”.</span>}
    </p>
  );
}
