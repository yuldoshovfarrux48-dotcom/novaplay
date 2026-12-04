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
  secondChanceTitle: string;
  secondChanceDesc: string;
  useHintRevive: string;
  watchAdRevive: string;
  endGameBtn: string;
  newPlayerChallenge: string;
  resetRecordBtn: string;
  competitionTopTitle: string;
  newBadge: string;
  streakDaysLabel: string;
  streakTooltip: string;
  resetStreakBtn: string;
  resetLevelBtn: string;
  playStoreGuideBtn: string;
  feverBadge: string;
  bonusHintEarned: string;
  allClearTitle: string;
  nearRecordNudge: string;
  nearLevelNudge: string;
  masteryStarsLabel: string;
}

export const TRANSLATIONS: Record<Language, PuzzleTranslations> = {
  ru: {
    brandName: 'Nova Block',
    tagline: 'Красочная головоломка из блоков 8×8, уровни и классический тетрис.',
    loadingText: 'Загрузка...',
    modeAdventureTitle: 'Приключение по уровням',
    modeAdventureDesc: 'Проходите уровни со стартовыми блоками и растущей сложностью.',
    modePuzzleTitle: 'Классический Пазл 8×8',
    modePuzzleDesc: 'Бесконечная игра на сетке 8×8: собирайте линии и бейте рекорды.',
    modeTetrisTitle: 'Классический Тетрис',
    modeTetrisDesc: 'Управляйте мышкой на ноутбуке, клавиатурой или касаниями на телефоне и планшете.',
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
    levelCompleteSub: 'Блестяще! На следующем уровне вас ждёт новый цвет и задача.',
    nextLevel: 'Следующий уровень',
    gameOverTitle: 'Игра окончена',
    newRecord: 'Новый рекорд!',
    playAgain: 'Играть снова',
    musicLabel: 'Музыка',
    sfxLabel: 'Звуки',
    onLabel: 'Вкл',
    offLabel: 'Выкл',
    installApp: 'Установить игру',
    installIOS: 'Установить на iPad / iPhone',
    iosTitle: 'Установка на iPad / iPhone',
    iosStep1: 'Нажмите кнопку «Поделиться» (квадрат со стрелкой) в Safari.',
    iosStep2: 'Выберите «На экран «Домой»» (Add to Home Screen) и нажмите «Добавить».',
    laptopTitle: 'Установка на телефон, планшет и ПК',
    laptopStep1: 'На телефоне/планшете (Chrome, Edge, Samsung): откройте меню (⋮) → «Добавить на главный экран» или «Установить приложение».',
    laptopStep2: 'На ноутбуке/ПК: нажмите значок установки (⊕) справа в адресной строке браузера. Если открыт оффлайн — включите интернет на 2 сек и обновите страницу.',
    openNewTabInstall: 'Открыть в новой вкладке для установки',
    close: 'Закрыть',
    offlineMode: 'Офлайн-режим — без интернета',
    puzzleHint: 'Перетащите блок мышкой или пальцем на сетку',
    tetrisHintDesktop: 'Мышь: колонка, клик — поворот, ПКМ — сброс · Или стрелки',
    tetrisHintTouch: 'Свайп вниз: быстрый спуск · Нажатие: поворот · Удержание ↓: ускорение',
    comboWord: 'Комбо',
    noMovesLeft: 'Нет доступных ходов',
    praiseWords: [
      'Oh! Круто!',
      'Great!',
      "Let's go!",
      'Вперёд!',
      'Бум!',
      'Супер!',
      'Блеск!',
      'Так держать!',
      'Чемпион!',
      'Мощно!',
      'Огонь!',
      'Невероятно!',
    ],
    hintLabel: 'Подсказка',
    getHintsAd: 'Реклама +5',
    adModalTitle: 'Подсказки закончились!',
    adModalDesc: 'Посмотрите короткую рекламу и получите +5 подсказок.',
    adWatchBtn: 'Смотреть рекламу (+5)',
    adPlayingLabel: 'Идёт реклама...',
    adClaimBtn: 'Забрать +5 подсказок',
    secondChanceTitle: 'Ходов больше нет!',
    secondChanceDesc: 'Замените блоки на подходящие с помощью подсказки или рекламы и продолжайте уровень.',
    useHintRevive: 'Продолжить (1 подсказка)',
    watchAdRevive: 'Смотреть рекламу (+5 и новые блоки)',
    endGameBtn: 'Завершить игру',
    newPlayerChallenge: 'Следующий игрок (рекорд с 0)',
    resetRecordBtn: 'С нуля',
    competitionTopTitle: 'Топ-3 на этом устройстве',
    newBadge: 'НОВЫЙ!',
    streakDaysLabel: 'дн. подряд',
    streakTooltip: 'Заходите каждый день, чтобы получать +1 бонусную подсказку!',
    resetStreakBtn: 'Сбросить серию',
    resetLevelBtn: 'С уровня 1',
    playStoreGuideBtn: 'Инструкция Play Market и AdMob (скачать)',
    feverBadge: 'FEVER',
    bonusHintEarned: '+1 Подсказка в подарок!',
    allClearTitle: 'ЧИСТАЯ ДОСКА!',
    nearRecordNudge: 'До рекорда осталось всего {n} очков!',
    nearLevelNudge: 'До финиша уровня осталось всего {n} линии!',
    masteryStarsLabel: 'Мастерство',
  },
  en: {
    brandName: 'Nova Block',
    tagline: 'Colorful 8×8 block puzzle levels, combo blasts, and responsive Tetris.',
    loadingText: 'Loading...',
    modeAdventureTitle: 'Adventure Levels',
    modeAdventureDesc: 'Beat progressively engaging 8×8 stages with starter layouts.',
    modePuzzleTitle: 'Classic Block 8×8',
    modePuzzleDesc: 'Endless 8×8 block puzzle — clear lines and chase high scores.',
    modeTetrisTitle: 'Classic Tetris',
    modeTetrisDesc: 'Play seamlessly with mouse, keyboard, or touch on phone, tablet, or PC.',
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
    levelCompleteSub: 'Awesome work! A fresh color atmosphere awaits on the next stage.',
    nextLevel: 'Next Level',
    gameOverTitle: 'Game Over',
    newRecord: 'New Record!',
    playAgain: 'Play Again',
    musicLabel: 'Music',
    sfxLabel: 'SFX',
    onLabel: 'On',
    offLabel: 'Off',
    installApp: 'Install Nova Block',
    installIOS: 'Install on iPad / iPhone',
    iosTitle: 'Install on iPad / iPhone',
    iosStep1: 'Tap the Share button in the Safari toolbar.',
    iosStep2: 'Scroll down and tap Add to Home Screen.',
    laptopTitle: 'Install on Phone, Tablet & PC',
    laptopStep1: 'On Android phone or tablet (Chrome / Edge / Samsung): open browser menu (⋮) → Install app / Add to Home screen.',
    laptopStep2: 'On Windows / Mac / Linux PC: click the Install icon (⊕) in the address bar. If offline, connect briefly and refresh once.',
    openNewTabInstall: 'Open in New Tab to Install',
    close: 'Close',
    offlineMode: 'Offline Mode — Works anywhere',
    puzzleHint: 'Drag a block with mouse or finger onto the board',
    tetrisHintDesktop: 'Mouse: move column, Left-click rotate, Right-click drop · Or Keyboard',
    tetrisHintTouch: 'Swipe down: fast drop · Tap: rotate · Hold ↓: speed drop',
    comboWord: 'Combo',
    noMovesLeft: 'No valid moves left',
    praiseWords: [
      'Oh! Nice!',
      'Great!',
      "Let's go!",
      'Boom!',
      'Awesome!',
      'Super!',
      'Keep Going!',
      'Unstoppable!',
      'On Fire!',
      'Brilliant!',
      'Champion!',
      'Incredible!',
    ],
    hintLabel: 'Hint',
    getHintsAd: 'Ad +5',
    adModalTitle: 'Out of Hints!',
    adModalDesc: 'Watch a short rewarded ad to unlock +5 more hints immediately.',
    adWatchBtn: 'Watch Ad (+5)',
    adPlayingLabel: 'Playing rewarded ad...',
    adClaimBtn: 'Claim +5 Hints',
    secondChanceTitle: 'No Moves Left!',
    secondChanceDesc: 'Swap in fitting pieces using a Hint or Rewarded Ad and keep playing!',
    useHintRevive: 'Continue (1 Hint)',
    watchAdRevive: 'Watch Ad (+5 & Fresh Pieces)',
    endGameBtn: 'End Game',
    newPlayerChallenge: 'Next Player (Fresh Record)',
    resetRecordBtn: 'Reset 0',
    competitionTopTitle: 'Top 3 on This Device',
    newBadge: 'NEW!',
    streakDaysLabel: 'day streak',
    streakTooltip: 'Play every day in a row to earn +1 free bonus Hint!',
    resetStreakBtn: 'Reset streak',
    resetLevelBtn: 'Level 1',
    playStoreGuideBtn: 'Play Market & AdMob Guide (Download)',
    feverBadge: 'FEVER',
    bonusHintEarned: '+1 Bonus Hint!',
    allClearTitle: 'ALL CLEAR!',
    nearRecordNudge: 'Only {n} points away from the record!',
    nearLevelNudge: 'Only {n} clear(s) away from finishing the level!',
    masteryStarsLabel: 'Mastery',
  },
};
