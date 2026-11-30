import { Language } from './types';

export interface PuzzleTranslations {
  brandName: string;
  tagline: string;
  loadingText: string;
  modeAdventureTitle: string;
  modeAdventureDesc: string;
  modePuzzleTitle: string;
  modePuzzleDesc: string;
  modeTetrisTitle: string;
  modeTetrisDesc: string;
  startGame: string;
  bestLabel: string;
  scoreLabel: string;
  linesLabel: string;
  clearsLabel: string;
  levelLabel: string;
  targetLabel: string;
  comboLabel: string;
  holdLabel: string;
  nextLabel: string;
  pausedTitle: string;
  resume: string;
  restart: string;
  mainMenu: string;
  levelCompleteTitle: string;
  levelCompleteSub: string;
  nextLevel: string;
  gameOverTitle: string;
  newRecord: string;
  playAgain: string;
  musicLabel: string;
  sfxLabel: string;
  onLabel: string;
  offLabel: string;
  installApp: string;
  installIOS: string;
  iosTitle: string;
  iosStep1: string;
  iosStep2: string;
  laptopTitle: string;
  laptopStep1: string;
  laptopStep2: string;
  openNewTabInstall: string;
  close: string;
  offlineMode: string;
  puzzleHint: string;
  tetrisHintDesktop: string;
  tetrisHintTouch: string;
  comboWord: string;
  noMovesLeft: string;
  praiseWords: string[];
  hintLabel: string;
  getHintsAd: string;
  adModalTitle: string;
  adModalDesc: string;
  adWatchBtn: string;
  adPlayingLabel: string;
  adClaimBtn: string;
}

export const TRANSLATIONS: Record<Language, PuzzleTranslations> = {
  uz: {
    brandName: 'NovaPlay',
    tagline: 'Rang-barang bloklar, bosqichli sarguzasht va klassik tetris bir joyda.',
    loadingText: 'Yuklanmoqda...',
    modeAdventureTitle: 'Bosqichli Sarguzasht',
    modeAdventureDesc: '1-bosqichdan boshlab tobora qiyinlashuvchi vazifalarni bajaring.',
    modePuzzleTitle: 'Klassik Blok Pazl',
    modePuzzleDesc: 'Cheksiz 8×8 maydonda bloklarni joylashtirib rekord o‘rnating.',
    modeTetrisTitle: 'Klassik Tetris',
    modeTetrisDesc: 'Sichqoncha, klaviatura yoki sensor bilan tushayotgan bloklarni yig‘ing.',
    startGame: 'O‘yinni boshlash',
    bestLabel: 'Rekord',
    scoreLabel: 'Ball',
    linesLabel: 'Qator',
    clearsLabel: 'Tozalash',
    levelLabel: 'Bosqich',
    targetLabel: 'Maqsad',
    comboLabel: 'Kombo',
    holdLabel: 'Zaxira',
    nextLabel: 'Keyingi',
    pausedTitle: 'Pauza',
    resume: 'Davom ettirish',
    restart: 'Qayta boshlash',
    mainMenu: 'Bosh menyu',
    levelCompleteTitle: 'Bosqich yakunlandi!',
    levelCompleteSub: 'Ajoyib natija! Keyingi bosqich yanada qiziqarli bo‘ladi.',
    nextLevel: 'Keyingi bosqich',
    gameOverTitle: 'O‘yin tugadi',
    newRecord: 'Yangi rekord!',
    playAgain: 'Yana o‘ynash',
    musicLabel: 'Musiqa',
    sfxLabel: 'Ovoz effekti',
    onLabel: 'Yoqilgan',
    offLabel: 'O‘chiq',
    installApp: 'Yuklab olish',
    installIOS: 'iOS o‘rnatish',
    iosTitle: 'iPhone / iPad ga o‘rnatish',
    iosStep1: 'Safari pastki panelidagi «Ulashish» (Share) tugmasini bosing.',
    iosStep2: 'Pastga surib «Bosh ekranga qo‘shish» (Add to Home Screen) ni tanlang.',
    laptopTitle: 'Noutbuk / Kompyuter va Telefonga o‘rnatish',
    laptopStep1: 'Chrome yoki Edge brauzerining manzil satridagi o‘rnatish belgisini (⊕) bosing.',
    laptopStep2: 'Yoki brauzer menyusi (⋮) → «Ilovani o‘rnatish» (Install NovaPlay) ni tanlang — bir xil ikonkali alohida dastur bo‘lib tushadi.',
    openNewTabInstall: 'O‘rnatish uchun alohida oynada ochish',
    close: 'Yopish',
    offlineMode: 'Oflayn rejim — internet shart emas',
    puzzleHint: 'Blokni sudrab qo‘ying yoki bosib joylashtiring',
    tetrisHintDesktop: 'Sichqoncha: suring, bosing (aylantirish), o‘ng tugma (tashlash) · Klaviatura ham ishlaydi',
    tetrisHintTouch: 'Surish: harakat · Bosish: aylantirish · Pastga surish: tez tushirish',
    comboWord: 'Kombo',
    noMovesLeft: 'Bo‘sh joy qolmadi',
    praiseWords: ['Sweet!', 'Ajoyib!', 'Zo‘r!', 'Qoyil!', 'Mukammal!', 'Fantastika!'],
    hintLabel: 'Podskazka',
    getHintsAd: 'Reklama +5',
    adModalTitle: 'Podskazka tugadi!',
    adModalDesc: 'Qisqa reklama ko‘ring va darhol +5 ta qo‘shimcha podskazka oling.',
    adWatchBtn: 'Reklama ko‘rish (+5)',
    adPlayingLabel: 'Reklama ketmoqda...',
    adClaimBtn: '+5 podskazkani olish',
  },
  ru: {
    brandName: 'NovaPlay',
    tagline: 'Красочная головоломка с уровнями, комбо и классическим тетрисом.',
    loadingText: 'Загрузка...',
    modeAdventureTitle: 'Приключение по уровням',
    modeAdventureDesc: 'Проходите уровни со стартовыми блоками и растущей сложностью.',
    modePuzzleTitle: 'Классический Пазл 8×8',
    modePuzzleDesc: 'Бесконечная игра на сетке 8×8: собирайте линии и бейте рекорды.',
    modeTetrisTitle: 'Классический Тетрис',
    modeTetrisDesc: 'Управляйте мышкой на ноутбуке, клавиатурой или касаниями на телефоне.',
    startGame: 'Играть',
    bestLabel: 'Рекорд',
    scoreLabel: 'Очки',
    linesLabel: 'Линии',
    clearsLabel: 'Линии',
    levelLabel: 'Уровень',
    targetLabel: 'Цель',
    comboLabel: 'Комбо',
    holdLabel: 'Запас',
    nextLabel: 'Далее',
    pausedTitle: 'Пауза',
    resume: 'Продолжить',
    restart: 'Начать заново',
    mainMenu: 'Главное меню',
    levelCompleteTitle: 'Уровень пройден!',
    levelCompleteSub: 'Блестяще! Следующий этап станет ещё интереснее.',
    nextLevel: 'Следующий уровень',
    gameOverTitle: 'Игра окончена',
    newRecord: 'Новый рекорд!',
    playAgain: 'Играть снова',
    musicLabel: 'Музыка',
    sfxLabel: 'Звуки',
    onLabel: 'Вкл',
    offLabel: 'Выкл',
    installApp: 'Скачать / Установить',
    installIOS: 'На iOS',
    iosTitle: 'Установка на iPhone / iPad',
    iosStep1: 'Нажмите кнопку «Поделиться» в Safari.',
    iosStep2: 'Выберите «На экран «Домой» (Add to Home Screen).',
    laptopTitle: 'Установка на ноутбук, ПК и телефон',
    laptopStep1: 'Нажмите значок установки (⊕) в адресной строке Chrome или Edge.',
    laptopStep2: 'Или откройте меню (⋮) → «Установить приложение NovaPlay» — появится ярлык с единой иконкой.',
    openNewTabInstall: 'Открыть в новой вкладке для установки',
    close: 'Закрыть',
    offlineMode: 'Офлайн-режим — без интернета',
    puzzleHint: 'Перетащите блок мышкой или пальцем на сетку',
    tetrisHintDesktop: 'Мышь: наведите колонку, клик — поворот, ПКМ — сброс · Или стрелки',
    tetrisHintTouch: 'Свайп: движение · Нажатие: поворот · Свайп вниз: сброс',
    comboWord: 'Комбо',
    noMovesLeft: 'Нет доступных ходов',
    praiseWords: ['Sweet!', 'Отлично!', 'Супер!', 'Браво!', 'Восхитительно!', 'Невероятно!'],
    hintLabel: 'Подсказка',
    getHintsAd: 'Реклама +5',
    adModalTitle: 'Подсказки закончились!',
    adModalDesc: 'Посмотрите короткую рекламу и получите +5 подсказок.',
    adWatchBtn: 'Смотреть рекламу (+5)',
    adPlayingLabel: 'Идёт реклама...',
    adClaimBtn: 'Забрать +5 подсказок',
  },
  en: {
    brandName: 'NovaPlay',
    tagline: 'Colorful block puzzle levels, combo blasts, and mouse-friendly Tetris.',
    loadingText: 'Loading...',
    modeAdventureTitle: 'Adventure Levels',
    modeAdventureDesc: 'Beat progressively harder 8×8 stages with obstacle layouts.',
    modePuzzleTitle: 'Classic Block 8×8',
    modePuzzleDesc: 'Endless 8×8 block puzzle — clear lines and chase high scores.',
    modeTetrisTitle: 'Classic Tetris',
    modeTetrisDesc: 'Play seamlessly with mouse, keyboard, or touch on any device.',
    startGame: 'Play Now',
    bestLabel: 'Best',
    scoreLabel: 'Score',
    linesLabel: 'Lines',
    clearsLabel: 'Clears',
    levelLabel: 'Level',
    targetLabel: 'Goal',
    comboLabel: 'Combo',
    holdLabel: 'Hold',
    nextLabel: 'Next',
    pausedTitle: 'Paused',
    resume: 'Resume',
    restart: 'Restart',
    mainMenu: 'Main Menu',
    levelCompleteTitle: 'Level Complete!',
    levelCompleteSub: 'Awesome work! Ready for a tougher board?',
    nextLevel: 'Next Level',
    gameOverTitle: 'Game Over',
    newRecord: 'New Record!',
    playAgain: 'Play Again',
    musicLabel: 'Music',
    sfxLabel: 'SFX',
    onLabel: 'On',
    offLabel: 'Off',
    installApp: 'Download App',
    installIOS: 'Install iOS',
    iosTitle: 'Install on iPhone / iPad',
    iosStep1: 'Tap the Share button in the Safari toolbar.',
    iosStep2: 'Scroll down and tap Add to Home Screen.',
    laptopTitle: 'Install on Laptop, PC & Phone',
    laptopStep1: 'Click the Install icon (⊕) in the Chrome or Edge address bar.',
    laptopStep2: 'Or open browser menu (⋮) → Install NovaPlay to add the unified app icon to your device.',
    openNewTabInstall: 'Open in New Tab to Install',
    close: 'Close',
    offlineMode: 'Offline Mode — Works anywhere',
    puzzleHint: 'Drag a block with mouse or finger onto the board',
    tetrisHintDesktop: 'Mouse: move column, Left-click rotate, Right-click drop · Or Keyboard',
    tetrisHintTouch: 'Swipe to move · Tap board to rotate · Swipe down to drop',
    comboWord: 'Combo',
    noMovesLeft: 'No valid moves left',
    praiseWords: ['Sweet!', 'Great!', 'Excellent!', 'Amazing!', 'Brilliant!', 'Unbelievable!'],
    hintLabel: 'Hint',
    getHintsAd: 'Ad +5',
    adModalTitle: 'Out of Hints!',
    adModalDesc: 'Watch a short rewarded ad to unlock +5 more hints immediately.',
    adWatchBtn: 'Watch Ad (+5)',
    adPlayingLabel: 'Playing rewarded ad...',
    adClaimBtn: 'Claim +5 Hints',
  },
};
