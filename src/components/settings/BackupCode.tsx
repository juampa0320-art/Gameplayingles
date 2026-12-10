import { useState } from 'react';
import { useGame } from '../../store/useGame';
import { sanitize } from '../../store/storage';
import { decodeSaveCode, encodeSaveCode } from '../../store/persistence';

/**
 * Copy / paste a backup code: the easiest way on a phone to keep progress safe
 * (in Notes or WhatsApp) or move it between Safari, the installed app and other devices.
 */
export function BackupCode({ compact = false, onRestored }: { compact?: boolean; onRestored?: (name: string) => void }) {
  const { state, importSave } = useGame();
  const [copied, setCopied] = useState<'idle' | 'ok' | 'manual'>('idle');
  const [code, setCode] = useState('');
  const [pasting, setPasting] = useState(compact);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [manualCode, setManualCode] = useState('');

  const copy = async () => {
    const text = encodeSaveCode(state);
    try {
      await navigator.clipboard.writeText(text);
      setCopied('ok');
    } catch {
      // No clipboard permission: show the code so it can be copied by hand.
      setManualCode(text);
      setCopied('manual');
    }
  };

  const restore = () => {
    const raw = decodeSaveCode(code);
    const next = raw ? sanitize(raw) : null;
    if (!next || !next.player.name) {
      setMessage({ ok: false, text: "That code doesn't look right. Paste the whole code, starting with FLSAVE1:" });
      return;
    }
    importSave(next);
    setCode('');
    setMessage({ ok: true, text: `Welcome back, ${next.player.name}! Progress restored (Day ${next.player.day}, ${next.player.coins} coins).` });
    onRestored?.(next.player.name);
  };

  return (
    <div>
      {!compact && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void copy()} disabled={!state.player.name} className={btn}>
            📋 Copy backup code
          </button>
          <button type="button" onClick={() => setPasting((v) => !v)} className={btn} aria-expanded={pasting}>
            📥 Restore from code
          </button>
        </div>
      )}
      {copied === 'ok' && (
        <p role="status" className="mt-2 text-sm font-bold text-qol-ink">
          ✓ Copied. Paste it in Notes or send it to yourself on WhatsApp to keep your progress safe.
        </p>
      )}
      {copied === 'manual' && (
        <div className="mt-2">
          <p className="text-sm font-bold">Select and copy this code:</p>
          <textarea
            readOnly
            value={manualCode}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Backup code"
            rows={3}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-base sm:text-xs"
          />
        </div>
      )}
      {pasting && (
        <div className="mt-2">
          <label htmlFor="backup-code" className="text-sm font-bold">
            Paste your backup code
          </label>
          <textarea
            id="backup-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={3}
            placeholder="FLSAVE1:…"
            autoComplete="off"
            spellCheck={false}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-base outline-none focus:border-xp focus:ring-2 focus:ring-xp/20 sm:text-xs"
          />
          <button type="button" onClick={restore} disabled={!code.trim()} className={`mt-2 ${btnPrimary}`}>
            Restore progress
          </button>
        </div>
      )}
      {message && (
        <p role="status" className={`mt-2 text-sm font-bold ${message.ok ? 'text-qol-ink' : 'text-red-700'}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}

const btn =
  'rounded-xl bg-white px-3 py-2 text-sm font-black text-ink ring-1 ring-line transition hover:bg-sand disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-xp';
const btnPrimary =
  'rounded-xl bg-ink px-4 py-2 text-sm font-black text-white transition disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40';
