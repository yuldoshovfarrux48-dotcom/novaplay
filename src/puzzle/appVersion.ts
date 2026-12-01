import { Language } from './types';

// Har safar o'yinga yangilik qo'shib Play Marketga yuklashdan oldin
// shu versiyani oshiring (masalan: '1.1.0' -> '1.2.0')
export const APP_VERSION = '1.1.0';
export const APP_VERSION_CODE = 2;

export interface ReleaseNotes {
  title: string;
  subtitle: string;
  items: string[];
  cta: string;
}

export const RELEASE_NOTES: Record<Language, ReleaseNotes> = {
  uz: {
    title: 'NovaPlay yangilandi!',
    subtitle: `Versiya ${APP_VERSION} — barcha rekord va bosqichlaringiz saqlandi`,
    items: [
      '3D teshikchali yangi yorqin blok dizayni',
      'Har bosqichda o‘zgaruvchi jonli kosmik orqa fon',
      'Aqlli Podskazka va yutqazishdan oldin Ikkinchi Imkoniyat',
    ],
    cta: 'Ajoyib! O‘ynash',
  },
  ru: {
    title: 'NovaPlay обновлён!',
    subtitle: `Версия ${APP_VERSION} — все рекорды и уровни сохранены`,
    items: [
      'Новый объёмный дизайн блоков с 3D-углублением',
      'Живой динамический фон, меняющийся с уровнями',
      'Умная подсказка и Второй Шанс перед проигрышем',
    ],
    cta: 'Отлично! Играть',
  },
  en: {
    title: 'NovaPlay Updated!',
    subtitle: `Version ${APP_VERSION} — all your scores & levels are safe`,
    items: [
      'New tactile 3D blocks with recessed center sockets',
      'Dynamic cosmic background that evolves as you level up',
      'Smarter lookahead Hints and Second Chance rescue',
    ],
    cta: 'Awesome! Play',
  },
};

export const REMOTE_NEWS_URL =
  import.meta.env.VITE_NEWS_FEED_URL?.trim() || '/news.json';
