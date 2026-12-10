// Installable app + offline support: service worker registration, update flow,
// install prompt and connection status, exposed as a tiny external store.
import { useSyncExternalStore } from 'react';

export interface PwaState {
  online: boolean;
  /** The whole game is cached: it will open and play with no connection. */
  offlineReady: boolean;
  /** A newer version is downloaded and waiting. */
  updateReady: boolean;
  /** The browser offered its install prompt (Android / desktop Chrome, Edge). */
  canInstall: boolean;
  /** Running from the home screen as an app. */
  installed: boolean;
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const standalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

let state: PwaState = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  offlineReady: false,
  updateReady: false,
  canInstall: false,
  installed: standalone(),
};
const listeners = new Set<() => void>();
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const pwaStore = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export const usePwa = () => useSyncExternalStore(pwaStore.subscribe, pwaStore.get, pwaStore.get);

/** iPhone / iPad (including iPadOS that reports itself as a Mac). */
export const isIos = () =>
  typeof navigator !== 'undefined' &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** A phone or tablet (touch as the main input). */
export const isTouchDevice = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;

let installEvent: InstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
let applyingUpdate = false;

export function initPwa() {
  const syncOnline = () => {
    if (navigator.onLine !== state.online) set({ online: navigator.onLine });
  };
  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);
  // Phones don't always fire these after waking up: re-check when the app comes back.
  window.addEventListener('pageshow', syncOnline);
  document.addEventListener('visibilitychange', syncOnline);
  syncOnline();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // show our own button instead of the mini-infobar
    installEvent = e as InstallPromptEvent;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    set({ canInstall: false, installed: true });
  });

  // Only the production build has a service worker (dev must always load fresh code).
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applyingUpdate) window.location.reload();
  });

  const watch = (worker: ServiceWorker) => {
    worker.addEventListener('statechange', () => {
      // A new version finished downloading while an older one runs this page.
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        waitingWorker = worker;
        set({ updateReady: true });
      }
    });
  };

  const register = async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorker = reg.waiting;
        set({ updateReady: true });
      }
      if (reg.installing) watch(reg.installing);
      reg.addEventListener('updatefound', () => reg.installing && watch(reg.installing));
      // Look for a new version whenever the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {});
      });
      await navigator.serviceWorker.ready;
      set({ offlineReady: true });
    } catch {
      // Unsupported context (e.g. a file:// page): the game still works online.
    }
  };
  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', () => void register(), { once: true });
}

/** Switches to the downloaded version (the page reloads once it takes over). */
export function applyUpdate() {
  if (!waitingWorker) return;
  applyingUpdate = true;
  waitingWorker.postMessage('SKIP_WAITING');
}

/** Opens the browser's install dialog when it is available. */
export async function promptInstall(): Promise<boolean> {
  if (!installEvent) return false;
  const event = installEvent;
  installEvent = null;
  set({ canInstall: false });
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === 'accepted') set({ installed: true });
  return outcome === 'accepted';
}
