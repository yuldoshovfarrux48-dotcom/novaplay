import { Download, ExternalLink, FileDown, Laptop, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { TRANSLATIONS } from '../puzzle/i18n';
import { Language } from '../puzzle/types';

interface PWAInstallButtonProps {
  lang: Language;
  compact?: boolean;
}

export function PWAInstallButton({ lang, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState<'ios' | 'laptop' | null>(null);
  const t = TRANSLATIONS[lang];

  if (isInstalled) {
    return null;
  }

  const inIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    if (isIOS) {
      setShowGuide('ios');
    } else {
      setShowGuide('laptop');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-yellow-400/55 bg-[#131E3A]/90 font-display font-bold text-yellow-300 hover:bg-[#1A2950] hover:border-yellow-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300 ${
          compact ? 'h-10 sm:h-11 px-3 text-xs' : 'h-11 sm:h-14 w-full sm:w-auto px-5 text-sm sm:text-base'
        }`}
      >
        {isIOS || isInstallable ? (
          <Download className="h-4 w-4 shrink-0" />
        ) : (
          <Laptop className="h-4 w-4 shrink-0" />
        )}
        <span>{isIOS ? t.installIOS : t.installApp}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl border-2 border-blue-400/35 bg-[#131E3A] p-6 text-left shadow-2xl">
            <div className="flex items-center gap-3">
              <img
                src="/pwa-192x192.png"
                alt="Nova Block Icon"
                className="h-12 w-12 rounded-xl border border-white/20 shrink-0"
              />
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                {showGuide === 'ios' ? t.iosTitle : t.laptopTitle}
              </h3>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm text-blue-100/90">
              {showGuide === 'ios' ? (
                <>
                  <li>1. {t.iosStep1}</li>
                  <li>2. {t.iosStep2}</li>
                </>
              ) : (
                <>
                  <li>1. {t.laptopStep1}</li>
                  <li>2. {t.laptopStep2}</li>
                </>
              )}
            </ol>

            {inIframe && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/20 text-xs sm:text-sm font-bold text-sky-200 hover:bg-sky-500/30 transition-colors"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                <span>{t.openNewTabInstall}</span>
              </a>
            )}

            <a
              href="/Nova_Block_Play_Market_Qollanma.html"
              download="Nova_Block_Play_Market_Qollanma.html"
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-400/25 transition-colors"
            >
              <FileDown className="h-4 w-4 shrink-0" />
              <span>{t.playStoreGuideBtn}</span>
            </a>

            <button
              type="button"
              onClick={() => setShowGuide(null)}
              className="mt-3 h-11 w-full rounded-xl border-b-4 border-emerald-700 bg-emerald-500 font-semibold text-white hover:bg-emerald-400 transition-colors duration-150 cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();
  const t = TRANSLATIONS[lang];

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-[#162038] px-3 py-2 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      <span>{t.offlineMode}</span>
    </div>
  );
}
