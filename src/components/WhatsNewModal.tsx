import { Sparkles } from 'lucide-react';
import { RELEASE_NOTES } from '../puzzle/appVersion';
import { TRANSLATIONS } from '../puzzle/i18n';
import { RemoteNewsPayload } from '../puzzle/storage';
import { Language } from '../puzzle/types';

interface WhatsNewModalProps {
  open: boolean;
  lang: Language;
  liveNews?: RemoteNewsPayload | null;
  onClose: () => void;
}

export function WhatsNewModal({ open, lang, liveNews, onClose }: WhatsNewModalProps) {
  if (!open) return null;

  const fallback = RELEASE_NOTES[lang];
  const t = TRANSLATIONS[lang];

  const title = liveNews?.title?.[lang] ?? fallback.title;
  const subtitle = liveNews?.subtitle?.[lang] ?? fallback.subtitle;
  const items = liveNews?.items?.[lang] ?? fallback.items;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-amber-400/40 bg-[#101C3B] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/15">
          <Sparkles className="h-6 w-6 text-amber-300" />
        </div>

        <h3 className="font-display text-xl font-extrabold text-white">{title}</h3>
        <p className="mt-1 text-xs font-medium text-sky-200/85">{subtitle}</p>

        <ul className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-[#0B1530]/80 p-3.5 text-left text-xs sm:text-sm text-blue-100">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-snug">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-500 font-display text-sm font-extrabold text-slate-950 shadow-[0_4px_0_#047857] active:translate-y-0.5 cursor-pointer"
        >
          {fallback.cta || t.resume}
        </button>
      </div>
    </div>
  );
}
