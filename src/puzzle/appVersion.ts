import { Language } from './types';

export const APP_VERSION = '1.2.0';
export const APP_VERSION_CODE = 3;

export interface ReleaseNotes {
  title: string;
  subtitle: string;
  items: string[];
  cta: string;
}

export const RELEASE_NOTES: Record<Language, ReleaseNotes> = {
  ru: {
    title: 'Nova Block обновлён!',
    subtitle: `Версия ${APP_VERSION} — все рекорды и уровни сохранены`,
    items: [
      'Единое имя Nova Block и установка на телефон, планшет и ПК',
      'Ускоренное опускание блоков касанием в Классическом Тетрисе',
      'Кнопки музыки и звука теперь видны на каждом экране',
    ],
    cta: 'Отлично! Играть',
  },
  en: {
    title: 'Nova Block Updated!',
    subtitle: `Version ${APP_VERSION} — all your scores & levels are safe`,
    items: [
      'Renamed to Nova Block with full install support on phone, tablet & PC',
      'Faster touch drop & hold-to-drop responsiveness in Classic Tetris',
      'Music & SFX controls visible across every screen size',
    ],
    cta: 'Awesome! Play',
  },
};

export const REMOTE_NEWS_URL =
  import.meta.env.VITE_NEWS_FEED_URL?.trim() || '/news.json';
