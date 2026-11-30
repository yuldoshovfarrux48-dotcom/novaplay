import { Lightbulb, Play, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { tryNativeRewardedAd } from '../puzzle/adBridge';
import { TRANSLATIONS } from '../puzzle/i18n';
import { Language } from '../puzzle/types';

interface RewardedAdModalProps {
  open: boolean;
  lang: Language;
  onRewardEarned: (amount: number) => void;
  onClose: () => void;
}

export function RewardedAdModal({
  open,
  lang,
  onRewardEarned,
  onClose,
}: RewardedAdModalProps) {
  const t = TRANSLATIONS[lang];
  const [phase, setPhase] = useState<'prompt' | 'watching' | 'ready'>('prompt');
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    if (!open) {
      setPhase('prompt');
      setSecondsLeft(5);
    }
  }, [open]);

  useEffect(() => {
    if (!open || phase !== 'watching') return;
    if (secondsLeft <= 0) {
      setPhase('ready');
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, phase, secondsLeft]);

  if (!open) return null;

  const handleStartAd = async () => {
    const nativeResult = await tryNativeRewardedAd();
    if (nativeResult === 'rewarded') {
      onRewardEarned(5);
      return;
    }
    if (nativeResult === 'cancelled') {
      onClose();
      return;
    }
    setSecondsLeft(5);
    setPhase('watching');
  };

  const handleClaim = () => {
    onRewardEarned(5);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="relative w-full max-w-sm rounded-3xl border-2 border-yellow-400/50 bg-[#131E3A] p-6 text-center shadow-2xl">
        {phase !== 'watching' && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-blue-200 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-yellow-400/40 bg-yellow-400/15 text-yellow-300">
          {phase === 'ready' ? (
            <Sparkles className="h-7 w-7" />
          ) : (
            <Lightbulb className="h-7 w-7" />
          )}
        </div>

        <h3 className="mt-3 font-display text-xl font-extrabold text-white">
          {t.adModalTitle}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm text-blue-100/85">{t.adModalDesc}</p>

        {phase === 'prompt' && (
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void handleStartAd()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-b-4 border-emerald-700 bg-emerald-500 font-display text-base font-extrabold text-white hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>{t.adWatchBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 w-full rounded-xl border border-white/15 text-xs font-semibold text-blue-200 hover:text-white cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        )}

        {phase === 'watching' && (
          <div className="mt-5 rounded-2xl border border-sky-400/30 bg-[#0F172A]/80 p-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-yellow-400 font-mono text-xl font-bold text-yellow-300 tabular-nums">
              {secondsLeft}
            </div>
            <p className="mt-2.5 text-xs font-semibold text-sky-200">{t.adPlayingLabel}</p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-emerald-400 transition-transform duration-500 origin-left"
                style={{ transform: `scaleX(${(5 - secondsLeft) / 5})` }}
              />
            </div>
          </div>
        )}

        {phase === 'ready' && (
          <button
            type="button"
            onClick={handleClaim}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl border-b-4 border-amber-600 bg-yellow-400 font-display text-base font-extrabold text-[#0F172A] hover:bg-yellow-300 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t.adClaimBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
