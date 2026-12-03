import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface DeferredBeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __novaDeferredInstallPrompt?: DeferredBeforeInstallPromptEvent | null;
    __novaPWAInstalled?: boolean;
  }
}

window.addEventListener('beforeinstallprompt', (e: Event) => {
  e.preventDefault();
  window.__novaDeferredInstallPrompt = e as DeferredBeforeInstallPromptEvent;
  window.dispatchEvent(new CustomEvent('nova-pwa-prompt-ready'));
});

window.addEventListener('appinstalled', () => {
  window.__novaDeferredInstallPrompt = null;
  window.__novaPWAInstalled = true;
  window.dispatchEvent(new CustomEvent('nova-pwa-installed'));
});

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateSW(true);
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        registration.update().catch(() => {});
      }
    });
  },
});

createRoot(document.getElementById('root')!).render(<App />);
