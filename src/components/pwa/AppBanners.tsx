import { useState } from 'react';
import { applyUpdate, isIos, isTouchDevice, usePwa } from '../../pwa/pwa';
import { usePrefs } from '../../store/prefs';
import { InstallHelp } from './InstallHelp';
import { useSaveStatus } from '../../store/persistence';

const DISMISS_KEY = 'fluent-life:install-dismissed';

const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

/** "New version ready" and, on phones, an invitation to install the game for offline play. */
export function AppBanners() {
  const pwa = usePwa();
  const { spanishHelp } = usePrefs();
  const [dismissed, setDismissed] = useState(readDismissed);
  const [showHow, setShowHow] = useState(false);
  const save = useSaveStatus();

  if (save.local === 'failed' && save.backup !== 'ok') {
    return (
      <div role="alert" className="ui-rise mx-auto mt-3 max-w-7xl px-4 lg:px-6">
        <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-black">⚠️ This device is blocking saved data, so your progress will be lost when you close the game.</p>
          <p className="mt-1 font-semibold">
            On iPhone: Settings → Safari → turn off <b>Block All Cookies</b>, and don&apos;t use Private Browsing. Then reopen the game.
          </p>
          {spanishHelp && (
            <p className="mt-1 italic">
              Tu celular está bloqueando el guardado. En iPhone: Ajustes → Safari → desactiva “Bloquear todas las cookies” y no uses
              navegación privada.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (pwa.updateReady) {
    return (
      <div role="status" className="ui-rise mx-auto mt-3 flex max-w-7xl items-center gap-3 px-4 lg:px-6">
        <p className="flex flex-1 items-center gap-2 rounded-2xl bg-xp-soft px-4 py-2.5 text-sm font-bold text-xp-ink">
          <span aria-hidden="true">✨</span>
          <span className="flex-1">A new version of Fluent Life is ready.</span>
          <button type="button" onClick={applyUpdate} className="rounded-lg bg-xp-ink px-3 py-1.5 font-black text-white">
            Update
          </button>
        </p>
      </div>
    );
  }

  const offerInstall = !pwa.installed && !dismissed && isTouchDevice() && (pwa.canInstall || isIos());
  if (!offerInstall) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Private mode: it simply shows again next time.
    }
  };

  return (
    <div className="ui-rise mx-auto mt-3 max-w-7xl px-4 lg:px-6">
      <div className="rounded-2xl border border-line bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <img src="icons/icon-192.png" alt="" className="size-10 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="font-black leading-tight">Play it like an app</p>
            <p className="text-xs font-semibold text-muted">
              Add Fluent Life to your home screen. It opens full screen and plays offline.
              {spanishHelp && <span className="block italic">Instálalo en tu celular y juega sin internet.</span>}
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Not now"
            className="grid size-8 shrink-0 place-items-center rounded-full text-lg font-black text-muted hover:bg-sand"
          >
            ×
          </button>
        </div>
        <div className="mt-2.5">
          {pwa.canInstall || showHow ? (
            <InstallHelp spanish={spanishHelp} />
          ) : (
            <button type="button" onClick={() => setShowHow(true)} className="rounded-xl bg-ink px-4 py-2 text-sm font-black text-white">
              📲 Show me how
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
