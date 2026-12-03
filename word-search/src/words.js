export const RANK_THRESHOLDS = [0, 150, 400, 800, 1400, 2200, 3200, 4500, 6200, 8500];

export const THEME_ICONS = {
  food: '🍎',
  animals: '🐾',
  nature: '🌿',
  space: '🚀',
  city: '🏙️',
  sport: '⚽',
  music: '🎵',
  sea: '🌊',
  home: '🏠',
  travel: '✈️',
  weather: '🌦️',
  science: '🔬',
  professions: '👩‍🚀',
  clothes: '🧥',
  colors: '🎨',
  tech: '💻',
  forest: '🌲',
  kitchen: '🍳'
};

const THEME_IDS = Object.keys(THEME_ICONS);

const HANDCRAFTED_LEVELS = {
  ru: [
    // 3x3 (Levels 1-4)
    { id: 1, size: 3, theme: 'food', words: ['ХЛЕБ', 'ПИРОГ'] },
    { id: 2, size: 3, theme: 'animals', words: ['КОТ', 'ЛЕВ', 'ЖУК'] },
    { id: 3, size: 3, theme: 'nature', words: ['РЕКА', 'ОЗЕРО'] },
    { id: 4, size: 3, theme: 'home', words: ['ДОМ', 'ПОЛ', 'БРА'] },

    // 4x4 (Levels 5-12)
    { id: 5, size: 4, theme: 'food', words: ['КАША', 'БОРЩ', 'ТОРТ', 'МЯСО'] },
    { id: 6, size: 4, theme: 'animals', words: ['ВОЛК', 'ЗЕБРА', 'МЕДВЕДЬ'] },
    { id: 7, size: 4, theme: 'sea', words: ['РАК', 'МОРЕ', 'ВОДА', 'ВОЛНА'] },
    { id: 8, size: 4, theme: 'city', words: ['ГОРОД', 'МЕТРО', 'ДВОРЕЦ'] },
    { id: 9, size: 4, theme: 'colors', words: ['ЦВЕТ', 'АЛЫЙ', 'ОХРА', 'ХАКИ'] },
    { id: 10, size: 4, theme: 'space', words: ['ЛУНА', 'КОСМОС', 'КОМЕТА'] },
    { id: 11, size: 4, theme: 'music', words: ['ХОР', 'НОТА', 'ЗВУК', 'ПЕСНЯ'] },
    { id: 12, size: 4, theme: 'weather', words: ['ВЕТЕР', 'ГРОЗА', 'СОЛНЦЕ'] },

    // 5x5 (Levels 13-24)
    { id: 13, size: 5, theme: 'food', words: ['БАНАН', 'ГРУША', 'АРБУЗ', 'ЛИМОН', 'СЛИВА'] },
    { id: 14, size: 5, theme: 'animals', words: ['ЗАЯЦ', 'БЕЛКА', 'ПАНДА', 'ВЫДРА', 'СОБАКА'] },
    { id: 15, size: 5, theme: 'sport', words: ['БОКС', 'РИНГ', 'ГОНКА', 'ФУТБОЛ', 'ХОККЕЙ'] },
    { id: 16, size: 5, theme: 'forest', words: ['ДУБ', 'ГРИБ', 'СОСНА', 'БЕРЕЗА', 'МУРАВЕЙ'] },
    { id: 17, size: 5, theme: 'kitchen', words: ['ЛОЖКА', 'ВИЛКА', 'ЧАШКА', 'МИСКА', 'ПЛИТА'] },
    { id: 18, size: 5, theme: 'travel', words: ['ПОРТ', 'ПОЕЗД', 'БАГАЖ', 'КАРТА', 'ВОКЗАЛ'] },
    { id: 19, size: 5, theme: 'clothes', words: ['ШУБА', 'ЮБКА', 'ШАПКА', 'КУРТКА', 'ПАЛЬТО'] },
    { id: 20, size: 5, theme: 'science', words: ['НАУКА', 'ФИЗИКА', 'АЛГЕБРА', 'ФОРМУЛА'] },
    { id: 21, size: 5, theme: 'sea', words: ['КИТ', 'КРАБ', 'АКУЛА', 'ОСТРОВ', 'КОРАБЛЬ'] },
    { id: 22, size: 5, theme: 'city', words: ['ПАРК', 'СКВЕР', 'ТЕАТР', 'МУЗЕЙ', 'ФОНТАН'] },
    { id: 23, size: 5, theme: 'home', words: ['СТУЛ', 'ШКАФ', 'ДИВАН', 'КРЕСЛО', 'ЛЮСТРА'] },
    { id: 24, size: 5, theme: 'space', words: ['ЗЕМЛЯ', 'РАКЕТА', 'ПЛАНЕТА', 'СПУТНИК'] },

    // 6x6 (Levels 25-36)
    { id: 25, size: 6, theme: 'food', words: ['ЯБЛОКО', 'МОЛОКО', 'СЫРНИК', 'ПРЯНИК', 'ПЕРСИК', 'ЙОГУРТ'] },
    { id: 26, size: 6, theme: 'animals', words: ['КОАЛА', 'ОЛЕНЬ', 'ЛИСИЦА', 'ТЮЛЕНЬ', 'ПИНГВИН', 'ЛЕОПАРД'] },
    { id: 27, size: 6, theme: 'professions', words: ['ВРАЧ', 'ПОВАР', 'ПЕКАРЬ', 'ДОКТОР', 'УЧИТЕЛЬ', 'ХУДОЖНИК'] },
    { id: 28, size: 6, theme: 'nature', words: ['ОКЕАН', 'ДОЛИНА', 'ОПУШКА', 'РАДУГА', 'ОБЛАКО', 'ВОДОПАД'] },
    { id: 29, size: 6, theme: 'tech', words: ['БОЛТ', 'ЭКРАН', 'РОБОТ', 'СКАНЕР', 'СМАРТФОН', 'ИНТЕРНЕТ'] },
    { id: 30, size: 6, theme: 'music', words: ['ВАЛЬС', 'ТАНЕЦ', 'ГИТАРА', 'ФЛЕЙТА', 'ОРКЕСТР', 'ПИАНИНО'] },
    { id: 31, size: 6, theme: 'weather', words: ['СНЕГ', 'ДОЖДЬ', 'МЕТЕЛЬ', 'РАССВЕТ', 'ПРОГНОЗ', 'СУМЕРКИ'] },
    { id: 32, size: 6, theme: 'sport', words: ['ТУРНИК', 'РЕКОРД', 'МЕДАЛЬ', 'ШТАНГА', 'ВОРОТА', 'ПРИЗЕР'] },
    { id: 33, size: 6, theme: 'travel', words: ['БИЛЕТ', 'РЮКЗАК', 'КОМПАС', 'ТУРИСТ', 'КУРОРТ', 'САМОЛЕТ'] },
    { id: 34, size: 6, theme: 'science', words: ['АТОМ', 'ЗАКОН', 'ТЕОРИЯ', 'КОСМОС', 'КАФЕДРА', 'БИОЛОГИЯ'] },
    { id: 35, size: 6, theme: 'forest', words: ['ОСИНА', 'ЯСЕНЬ', 'БЕРЕЗА', 'КАЛИНА', 'ЧЕРНИКА', 'ЕЖЕВИКА'] },
    { id: 36, size: 6, theme: 'space', words: ['ЗЕМЛЯ', 'ВЕНЕРА', 'САТУРН', 'НЕПТУН', 'ОРБИТА', 'ЛУНОХОД'] }
  ],

  en: [
    // 3x3 (Levels 1-4)
    { id: 1, size: 3, theme: 'food', words: ['CAKE', 'PIZZA'] },
    { id: 2, size: 3, theme: 'animals', words: ['CAT', 'DOG', 'FOX'] },
    { id: 3, size: 3, theme: 'nature', words: ['TREE', 'RIVER'] },
    { id: 4, size: 3, theme: 'home', words: ['BED', 'RUG', 'CUP'] },

    // 4x4 (Levels 5-12)
    { id: 5, size: 4, theme: 'food', words: ['MILK', 'SOUP', 'PEAR', 'PLUM'] },
    { id: 6, size: 4, theme: 'animals', words: ['WOLF', 'ZEBRA', 'DOLPHIN'] },
    { id: 7, size: 4, theme: 'sea', words: ['SEA', 'WAVE', 'CRAB', 'CORAL'] },
    { id: 8, size: 4, theme: 'city', words: ['METRO', 'TOWER', 'STREET'] },
    { id: 9, size: 4, theme: 'colors', words: ['BLUE', 'GOLD', 'PINK', 'GRAY'] },
    { id: 10, size: 4, theme: 'space', words: ['MOON', 'PLANET', 'METEOR'] },
    { id: 11, size: 4, theme: 'music', words: ['POP', 'JAZZ', 'SONG', 'PIANO'] },
    { id: 12, size: 4, theme: 'weather', words: ['STORM', 'CLOUD', 'BREEZE'] },

    // 5x5 (Levels 13-24)
    { id: 13, size: 5, theme: 'food', words: ['APPLE', 'BREAD', 'MANGO', 'PASTA', 'LEMON'] },
    { id: 14, size: 5, theme: 'animals', words: ['BEAR', 'TIGER', 'PANDA', 'KOALA', 'MONKEY'] },
    { id: 15, size: 5, theme: 'sport', words: ['GOLF', 'SWIM', 'RUGBY', 'TENNIS', 'SOCCER'] },
    { id: 16, size: 5, theme: 'forest', words: ['OAK', 'PINE', 'MAPLE', 'BRANCH', 'BLOSSOM'] },
    { id: 17, size: 5, theme: 'kitchen', words: ['SPOON', 'KNIFE', 'PLATE', 'GLASS', 'STOVE'] },
    { id: 18, size: 5, theme: 'travel', words: ['TRIP', 'TRAIN', 'HOTEL', 'PLANE', 'TICKET'] },
    { id: 19, size: 5, theme: 'clothes', words: ['COAT', 'SUIT', 'SHIRT', 'JACKET', 'GLOVES'] },
    { id: 20, size: 5, theme: 'science', words: ['ROBOT', 'THEORY', 'BIOLOGY', 'GRAVITY'] },
    { id: 21, size: 5, theme: 'sea', words: ['EEL', 'SEAL', 'SHARK', 'ISLAND', 'OCTOPUS'] },
    { id: 22, size: 5, theme: 'city', words: ['CAFE', 'PLAZA', 'STAGE', 'METRO', 'BRIDGE'] },
    { id: 23, size: 5, theme: 'home', words: ['SOFA', 'LAMP', 'CHAIR', 'MIRROR', 'WINDOW'] },
    { id: 24, size: 5, theme: 'space', words: ['ORBIT', 'GALAXY', 'ECLIPSE', 'NEUTRON'] },

    // 6x6 (Levels 25-36)
    { id: 25, size: 6, theme: 'food', words: ['BANANA', 'ORANGE', 'TOMATO', 'COOKIE', 'CHEESE', 'WAFFLE'] },
    { id: 26, size: 6, theme: 'animals', words: ['CAMEL', 'OTTER', 'FALCON', 'RABBIT', 'PENGUIN', 'GIRAFFE'] },
    { id: 27, size: 6, theme: 'professions', words: ['CHEF', 'PILOT', 'DOCTOR', 'LAWYER', 'TEACHER', 'ENGINEER'] },
    { id: 28, size: 6, theme: 'nature', words: ['OCEAN', 'VALLEY', 'CANYON', 'DESERT', 'MEADOW', 'VOLCANO'] },
    { id: 29, size: 6, theme: 'tech', words: ['CODE', 'MOUSE', 'CABLE', 'SCREEN', 'KEYBOARD', 'INTERNET'] },
    { id: 30, size: 6, theme: 'music', words: ['FLUTE', 'TEMPO', 'GUITAR', 'VIOLIN', 'TRUMPET', 'CONCERT'] },
    { id: 31, size: 6, theme: 'weather', words: ['HAIL', 'FROST', 'SHOWER', 'RAINBOW', 'THUNDER', 'TORNADO'] },
    { id: 32, size: 6, theme: 'sport', words: ['HOCKEY', 'BOXING', 'SPRINT', 'TROPHY', 'KARATE', 'SKIING'] },
    { id: 33, size: 6, theme: 'travel', words: ['BEACH', 'CRUISE', 'RESORT', 'SAFARI', 'FLIGHT', 'COMPASS'] },
    { id: 34, size: 6, theme: 'science', words: ['ATOM', 'LASER', 'ENERGY', 'MAGNET', 'CRYSTAL', 'MOLECULE'] },
    { id: 35, size: 6, theme: 'forest', words: ['BIRCH', 'CEDAR', 'WILLOW', 'FLOWER', 'SAPLING', 'THICKET'] },
    { id: 36, size: 6, theme: 'space', words: ['COMET', 'SATURN', 'URANUS', 'COSMOS', 'ROCKET', 'JUPITER'] }
  ],

  tr: [
    // 3x3 (Levels 1-4)
    { id: 1, size: 3, theme: 'food', words: ['ELMA', 'EKMEK'] },
    { id: 2, size: 3, theme: 'animals', words: ['KUŞ', 'AYI', 'ARI'] },
    { id: 3, size: 3, theme: 'nature', words: ['AĞAÇ', 'DENİZ'] },
    { id: 4, size: 3, theme: 'home', words: ['ODA', 'CAM', 'RAF'] },

    // 4x4 (Levels 5-12)
    { id: 5, size: 4, theme: 'food', words: ['ÜZÜM', 'ERİK', 'PİDE', 'TOST'] },
    { id: 6, size: 4, theme: 'animals', words: ['KEDİ', 'KÖPEK', 'KELEBEK'] },
    { id: 7, size: 4, theme: 'sea', words: ['KUM', 'GEMİ', 'MAVİ', 'DALGA'] },
    { id: 8, size: 4, theme: 'city', words: ['ŞEHİR', 'CADDE', 'MEYDAN'] },
    { id: 9, size: 4, theme: 'colors', words: ['MAVİ', 'SARI', 'KREM', 'LİLA'] },
    { id: 10, size: 4, theme: 'space', words: ['UZAY', 'YILDIZ', 'METEOR'] },
    { id: 11, size: 4, theme: 'music', words: ['SAZ', 'NOTA', 'FLÜT', 'ŞARKI'] },
    { id: 12, size: 4, theme: 'weather', words: ['BULUT', 'GÜNEŞ', 'YAĞMUR'] },

    // 5x5 (Levels 13-24)
    { id: 13, size: 5, theme: 'food', words: ['ARMUT', 'KİRAZ', 'LİMON', 'ÇİLEK', 'KAVUN'] },
    { id: 14, size: 5, theme: 'animals', words: ['KURT', 'ASLAN', 'ZEBRA', 'PANDA', 'KAPLAN'] },
    { id: 15, size: 5, theme: 'sport', words: ['KOŞU', 'BOKS', 'TENİS', 'FUTBOL', 'KARATE'] },
    { id: 16, size: 5, theme: 'forest', words: ['DAL', 'DERE', 'ORMAN', 'YAPRAK', 'KOZALAK'] },
    { id: 17, size: 5, theme: 'kitchen', words: ['KAŞIK', 'ÇATAL', 'TABAK', 'CEZVE', 'FIRIN'] },
    { id: 18, size: 5, theme: 'travel', words: ['TREN', 'VAPUR', 'VALİZ', 'BİLET', 'OTOBÜS'] },
    { id: 19, size: 5, theme: 'clothes', words: ['MONT', 'ETEK', 'CEKET', 'GÖMLEK', 'TERLİK'] },
    { id: 20, size: 5, theme: 'science', words: ['BİLİM', 'MERCEK', 'GEZEGEN', 'MOLEKÜL'] },
    { id: 21, size: 5, theme: 'sea', words: ['ADA', 'KAYA', 'YUNUS', 'KORSAN', 'OKYANUS'] },
    { id: 22, size: 5, theme: 'city', words: ['PARK', 'SOKAK', 'METRO', 'KÖPRÜ', 'OTOGAR'] },
    { id: 23, size: 5, theme: 'home', words: ['MASA', 'KAPI', 'LAMBA', 'KOLTUK', 'MUTFAK'] },
    { id: 24, size: 5, theme: 'space', words: ['GÜNEŞ', 'SATÜRN', 'GÖKTAŞI', 'YÖRÜNGE'] },

    // 6x6 (Levels 25-36)
    { id: 25, size: 6, theme: 'food', words: ['KARPUZ', 'PEYNİR', 'ZEYTİN', 'YOĞURT', 'KAYISI', 'MANTAR'] },
    { id: 26, size: 6, theme: 'animals', words: ['TİLKİ', 'GEYİK', 'TAVŞAN', 'KARTAL', 'PENGUEN', 'PAPAĞAN'] },
    { id: 27, size: 6, theme: 'professions', words: ['AŞÇI', 'PİLOT', 'DOKTOR', 'BERBER', 'HEMŞİRE', 'MÜHENDİS'] },
    { id: 28, size: 6, theme: 'nature', words: ['NEHİR', 'TOPRAK', 'KANYON', 'RÜZGAR', 'ŞELALE', 'GÖKYÜZÜ'] },
    { id: 29, size: 6, theme: 'tech', words: ['VERİ', 'EKRAN', 'ROBOT', 'SİNYAL', 'İNTERNET', 'BAĞLANTI'] },
    { id: 30, size: 6, theme: 'music', words: ['MÜZİK', 'DAVUL', 'MELODİ', 'KONSER', 'TROMPET', 'SENFONİ'] },
    { id: 31, size: 6, theme: 'weather', words: ['AYAZ', 'LODOS', 'POYRAZ', 'FIRTINA', 'KASIRGA', 'SAĞANAK'] },
    { id: 32, size: 6, theme: 'sport', words: ['YÜZÜCÜ', 'KAPTAN', 'SPORCU', 'KOŞUCU', 'DERECE', 'KULVAR'] },
    { id: 33, size: 6, theme: 'travel', words: ['TATİL', 'TURİST', 'PUSULA', 'HARİTA', 'GÜMRÜK', 'GEZİNTİ'] },
    { id: 34, size: 6, theme: 'science', words: ['UZAY', 'DENEY', 'KAPSÜL', 'SİSTEM', 'ELEMENT', 'TELESKOP'] },
    { id: 35, size: 6, theme: 'forest', words: ['KAVAK', 'SÖĞÜT', 'MANTAR', 'SÜMBÜL', 'PAPATYA', 'AĞAÇLIK'] },
    { id: 36, size: 6, theme: 'space', words: ['EVREN', 'MERKÜR', 'NEPTÜN', 'KRATER', 'KOZMOS', 'JÜPİTER'] }
  ]
};

const THEME_BANKS = {
  ru: {
    food: [
      'СУП', 'СЫР', 'ЧАЙ', 'СОК', 'МЕД', 'ЛУК', 'КАША', 'БОРЩ', 'ТОРТ', 'МЯСО',
      'ХЛЕБ', 'БЛИН', 'РЫБА', 'ДЫНЯ', 'ИКРА', 'ПИРОГ', 'БАНАН', 'ГРУША', 'АРБУЗ',
      'ЛИМОН', 'СЛИВА', 'ПИЦЦА', 'ПАСТА', 'САЛАТ', 'ОМЛЕТ', 'БУЛКА', 'ВАФЛЯ',
      'ЯБЛОКО', 'МОЛОКО', 'СЫРНИК', 'ПРЯНИК', 'ПЕРСИК', 'ЙОГУРТ', 'ТВОРОГ', 'МАЛИНА',
      'СМЕТАНА', 'КОТЛЕТА', 'ПЕЧЕНЬЕ', 'БУЛОЧКА', 'ВАРЕНЬЕ', 'КОНФЕТА', 'ШОКОЛАД',
      'ВИНОГРАД', 'АПЕЛЬСИН', 'МАНДАРИН', 'КЛУБНИКА', 'КАРТОШКА'
    ],
    animals: [
      'КОТ', 'ЛЕВ', 'ЖУК', 'ПЕС', 'РАК', 'ВОЛ', 'КИТ', 'ВОЛК', 'ЗАЯЦ', 'ЛИСА',
      'ТИГР', 'СЛОН', 'КОНЬ', 'ЛОСЬ', 'ЗУБР', 'ЕНОТ', 'КРОТ', 'УТКА', 'ГУСЬ',
      'ЗЕБРА', 'БЕЛКА', 'ПАНДА', 'ВЫДРА', 'ОЛЕНЬ', 'КОШКА', 'КОАЛА', 'ЖИРАФ',
      'МЫШКА', 'БАРАН', 'ЛЕМУР', 'СОБАКА', 'ЛИСИЦА', 'ТЮЛЕНЬ', 'КРОЛИК', 'БАРСУК',
      'ГЕПАРД', 'МЕДВЕДЬ', 'ПИНГВИН', 'ЛЕОПАРД', 'ДЕЛЬФИН', 'ВЕРБЛЮД', 'БЕГЕМОТ',
      'ХОМЯЧОК', 'КЕНГУРУ', 'НОСОРОГ', 'КРОКОДИЛ', 'ЧЕРЕПАХА', 'ОБЕЗЬЯНА', 'ДИКОБРАЗ'
    ],
    nature: [
      'ЛЕС', 'ЛУГ', 'БОР', 'МОХ', 'ЛЕД', 'ПАР', 'РЕКА', 'ГОРА', 'ПОЛЕ', 'НЕБО',
      'РОСА', 'ЛУНА', 'ТУЧА', 'КРАЙ', 'ОЗЕРО', 'ОКЕАН', 'ЗЕМЛЯ', 'ТРАВА', 'РУЧЕЙ',
      'СКАЛА', 'ХОЛМЫ', 'ПЕСОК', 'БЕРЕГ', 'ДОЛИНА', 'ОПУШКА', 'РАДУГА', 'ОБЛАКО',
      'ЗАКАТЫ', 'ПОЛЯНА', 'БОЛОТО', 'ВОСХОД', 'ТУНДРА', 'ПЕЩЕРЫ', 'ПРИБОЙ', 'ВОДОПАД',
      'РАВНИНА', 'ВУЛКАНЫ', 'ЛЕДНИКИ', 'РОДНИКИ', 'ПРИРОДА', 'ПУСТЫНЯ', 'ГОРИЗОНТ',
      'ПЕРЕВАЛЫ', 'СНЕГОПАД', 'ВОДОЕМЫ'
    ],
    space: [
      'МИР', 'ЛУЧ', 'ГАЗ', 'ЭРА', 'ЛУНА', 'МАРС', 'НЕБО', 'ЗОНД', 'УРАН', 'ДАЛЬ',
      'ЗЕМЛЯ', 'ПОЛЕТ', 'СТАРТ', 'БОЛИД', 'ФОТОН', 'КОСМОС', 'КОМЕТА', 'РАКЕТА',
      'ВЕНЕРА', 'САТУРН', 'НЕПТУН', 'ОРБИТА', 'ЗВЕЗДА', 'МЕТЕОР', 'ЮПИТЕР', 'КРАТЕР',
      'ПЛУТОН', 'КВАЗАР', 'ВАКУУМ', 'ВОСТОК', 'ПЛАНЕТА', 'СПУТНИК', 'ЛУНОХОД',
      'ПУЛЬСАР', 'МЕРКУРИЙ', 'ТЕЛЕСКОП', 'МАРСОХОД', 'ЗАТМЕНИЕ', 'АСТЕРОИД', 'ГРАВИТОН'
    ],
    city: [
      'ДОМ', 'МЭР', 'БАР', 'ЗАЛ', 'ПАРК', 'МОСТ', 'ДВОР', 'БАНК', 'ХРАМ', 'ПОРТ',
      'ГОРОД', 'МЕТРО', 'СКВЕР', 'ТЕАТР', 'МУЗЕЙ', 'УЛИЦА', 'РЫНОК', 'БАШНЯ', 'РАЙОН',
      'ПОЧТА', 'ШКОЛА', 'КИОСК', 'ДВОРЕЦ', 'ФОНТАН', 'ВОКЗАЛ', 'ЗАВОДЫ', 'АПТЕКА',
      'ТРАМВАЙ', 'ПЛОЩАДЬ', 'БУЛЬВАР', 'СТАДИОН', 'ТРОТУАР', 'АВТОБУС', 'КВАРТАЛ',
      'СТОЛИЦА', 'ПРОСПЕКТ', 'МАГАЗИНЫ', 'АЭРОПОРТ', 'ПЕРЕУЛОК', 'СВЕТОФОР'
    ],
    sport: [
      'БОЙ', 'ГОЛ', 'БЕГ', 'МЯЧ', 'ТУР', 'БОКС', 'РИНГ', 'МАТЧ', 'КУБОК', 'ГОНКА',
      'СТАРТ', 'ФИНИШ', 'КРОСС', 'СЕТКА', 'ТЕННИС', 'ФУТБОЛ', 'ХОККЕЙ', 'ТУРНИК',
      'РЕКОРД', 'МЕДАЛЬ', 'ШТАНГА', 'ВОРОТА', 'ПРИЗЕР', 'ФУТЗАЛ', 'СЛАЛОМ', 'СПРИНТ',
      'ТРЕНЕР', 'БОРЬБА', 'ПРЫЖОК', 'КАРАТЭ', 'ЛЫЖНИК', 'СТАДИОН', 'РАКЕТКА', 'ШАХМАТЫ',
      'ЧЕМПИОН', 'ГИМНАСТ', 'МАРАФОН', 'БИАТЛОН', 'ЭСТАФЕТА', 'ПЛАВАНИЕ', 'ВОЛЕЙБОЛ',
      'ТРИАТЛОН', 'СНОУБОРД'
    ],
    music: [
      'ХОР', 'БАС', 'ЛАД', 'ТОН', 'РОК', 'ДЖАЗ', 'НОТА', 'ЗВУК', 'РИТМ', 'ТАКТ',
      'АЛЬТ', 'ГОНГ', 'АРФА', 'БАЯН', 'ТРЕК', 'ПЕСНЯ', 'ВАЛЬС', 'ТАНЕЦ', 'ОПЕРА',
      'РОЯЛЬ', 'ТРУБА', 'БУБЕН', 'ГОЛОС', 'ГИТАРА', 'ФЛЕЙТА', 'МУЗЫКА', 'СОНАТА',
      'БАЛАДА', 'КЛАВИШ', 'АККОРД', 'СКРИПКА', 'ОРКЕСТР', 'ПИАНИНО', 'КОНЦЕРТ',
      'МЕЛОДИЯ', 'ДИРИЖЕР', 'БАРАБАН', 'МАЭСТРО', 'ПИАНИСТ', 'КЛАРНЕТ', 'АЛЬТИСТ',
      'САКСОФОН', 'СИМФОНИЯ', 'ГАРМОНИЯ', 'ВОКАЛИСТ'
    ],
    sea: [
      'КИТ', 'РАК', 'ДНО', 'БУЙ', 'МЫС', 'МОРЕ', 'ВОДА', 'КРАБ', 'ПОРТ', 'ПЛЯЖ',
      'ЛАСТ', 'БОРТ', 'ТРАП', 'РИФЫ', 'БРИЗ', 'ВОЛНА', 'АКУЛА', 'КАТЕР', 'ЛОДКА',
      'ПАРУС', 'ЯКОРЬ', 'БЕРЕГ', 'ПЕСОК', 'ОКЕАН', 'ЗАЛИВ', 'БУХТА', 'ЧАЙКА',
      'ОСТРОВ', 'ПРИЧАЛ', 'МЕДУЗА', 'ПРИЛИВ', 'ШТОРМЫ', 'ПРОЛИВ', 'КОРАЛЛ',
      'КОРАБЛЬ', 'ДЕЛЬФИН', 'КАПИТАН', 'КРЕЙСЕР', 'МАТРОСЫ', 'МОРЕХОД', 'ПАРОХОД',
      'ПАРУСНИК', 'АКВАЛАНГ', 'РАКОВИНА'
    ],
    home: [
      'ДОМ', 'ПОЛ', 'БРА', 'ЗАЛ', 'ДУШ', 'СТУЛ', 'ШКАФ', 'СТОЛ', 'ОКНО', 'УГОЛ',
      'СЕЙФ', 'ХОЛЛ', 'ДИВАН', 'ДВЕРЬ', 'КОВЕР', 'ЛАМПА', 'КУХНЯ', 'СТЕНА', 'КЛЮЧИ',
      'ПЛЕДЫ', 'ШТОРА', 'ВАННА', 'ПОЛКА', 'КРЫША', 'КРЕСЛО', 'ЛЮСТРА', 'ОДЕЯЛО',
      'ПАРКЕТ', 'КРОВАТЬ', 'ЗЕРКАЛО', 'ПОДУШКА', 'КАРТИНА', 'СПАЛЬНЯ', 'БАЛКОНЫ',
      'КОМНАТА', 'КОРИДОР', 'КАБИНЕТ', 'ПОТОЛОК', 'ТАБУРЕТ', 'ПОДЪЕЗД', 'ГАРДЕРОБ',
      'ПРИХОЖАЯ', 'ГОСТИНАЯ'
    ],
    travel: [
      'ТУР', 'ГИД', 'ПУТЬ', 'ПОРТ', 'РЕЙС', 'ВИЗА', 'ТРАП', 'ДАЛЬ', 'ГОРЫ', 'ПОЕЗД',
      'БАГАЖ', 'КАРТА', 'БИЛЕТ', 'ОТЕЛЬ', 'ПЛЯЖИ', 'ПОХОД', 'АТЛАС', 'ТРОПА', 'ТАКСИ',
      'ВОКЗАЛ', 'РЮКЗАК', 'КОМПАС', 'ТУРИСТ', 'КУРОРТ', 'КРУИЗЫ', 'ПЕРРОН', 'ПАЛАТКА',
      'САМОЛЕТ', 'ПОЕЗДКА', 'ПРИВАЛЫ', 'МАРШРУТ', 'ЧЕМОДАН', 'ПЕРЕЛЕТ', 'КЕМПИНГ',
      'ПРИЧАЛЫ', 'ПАСПОРТ', 'АВТОБУС', 'МАТЕРИК', 'ОСТРОВА', 'АЭРОПОРТ'
    ],
    weather: [
      'ЛЕД', 'ЖАР', 'ПАР', 'ЗНОЙ', 'СНЕГ', 'ГРАД', 'ИНЕЙ', 'ПЫЛЬ', 'ВЕТЕР', 'ГРОЗА',
      'ДОЖДЬ', 'МОРОЗ', 'ТУМАН', 'ХОЛОД', 'ТЕПЛО', 'СМЕРЧ', 'ВИХРЬ', 'СОЛНЦЕ', 'МЕТЕЛЬ',
      'ЛИВЕНЬ', 'УРАГАН', 'ЦИКЛОН', 'ОБЛАКА', 'РАДУГА', 'МОЛНИЯ', 'ЗАСУХА', 'КАПЕЛЬ',
      'ШТОРМЫ', 'РАССВЕТ', 'ПРОГНОЗ', 'СУМЕРКИ', 'ГОЛОЛЕД', 'ЗАМОРОЗ', 'ТАЙФУНЫ',
      'НЕПОГОДА', 'СНЕГОПАД', 'ЛИСТОПАД'
    ],
    science: [
      'ИОН', 'ГЕН', 'КОД', 'ТОК', 'ЛУЧ', 'АТОМ', 'ОПЫТ', 'ЗНАК', 'ФАКТ', 'ФАЗА',
      'МАССА', 'НАУКА', 'ЗАКОН', 'ХИМИЯ', 'СХЕМА', 'ПОИСК', 'СРЕДА', 'ЛАЗЕР', 'ФИЗИКА',
      'ТЕОРИЯ', 'МЕТОДЫ', 'АНАЛИЗ', 'МАГНИТ', 'ОПТИКА', 'СПЕКТР', 'ВАКУУМ', 'ПРИЗМА',
      'МИКРОБ', 'РАДИУС', 'АЛГЕБРА', 'ФОРМУЛА', 'КАФЕДРА', 'НЕЙТРОН', 'ЭНЕРГИЯ',
      'КРИСТАЛЛ', 'МОЛЕКУЛА', 'БИОЛОГИЯ', 'ЭЛЕКТРОН', 'ГИПОТЕЗА', 'ПРОГРЕСС'
    ],
    professions: [
      'МЭР', 'ГИД', 'КОК', 'ШЕФ', 'ВРАЧ', 'НЯНЯ', 'ШВЕЯ', 'ПОЭТ', 'ПОВАР', 'ЮРИСТ',
      'АКТЕР', 'МАЛЯР', 'ШОФЕР', 'СУДЬЯ', 'ПИЛОТ', 'АГЕНТ', 'ПЕКАРЬ', 'ДОКТОР', 'ФЕРМЕР',
      'МАСТЕР', 'МОРЯКИ', 'ХИРУРГ', 'ДИКТОР', 'ГЕОЛОГ', 'ЛЕСНИК', 'БОЦМАН', 'СТОЛЯР',
      'САДОВОД', 'УЧИТЕЛЬ', 'ИНЖЕНЕР', 'МЕХАНИК', 'АГРОНОМ', 'КАПИТАН', 'ХУДОЖНИК',
      'ДИЗАЙНЕР', 'ПОЖАРНЫЙ', 'ПРОДАВЕЦ', 'НОТАРИУС', 'ПРОКУРОР'
    ],
    clothes: [
      'МЕХ', 'ШОВ', 'ШУБА', 'ЮБКА', 'КЕПКА', 'ШАПКА', 'ШЛЯПА', 'КОФТА', 'МАЙКА',
      'ТУФЛИ', 'БРЮКИ', 'НОСКИ', 'ЖИЛЕТ', 'ХАЛАТ', 'ЖАКЕТ', 'ВОРОТ', 'ПЛАТЬЕ', 'КУРТКА',
      'ПАЛЬТО', 'САПОГИ', 'СВИТЕР', 'ДЖИНСЫ', 'РУБАХА', 'ПИДЖАК', 'КАРМАН', 'РЕМЕНЬ',
      'КОСТЮМ', 'ПАНАМА', 'РУБАШКА', 'БОТИНКИ', 'САРАФАН', 'ВАЛЕНКИ', 'ПУХОВИК',
      'САНДАЛИ', 'ВАРЕЖКИ', 'ГАЛСТУК', 'КАРДИГАН', 'КОЛГОТКИ', 'ПЕРЧАТКА', 'ФУТБОЛКА'
    ],
    colors: [
      'ТОН', 'ЛАК', 'МЕЛ', 'ЦВЕТ', 'АЛЫЙ', 'ОХРА', 'ХАКИ', 'СВЕТ', 'БЛЕСК', 'СИНИЙ',
      'БЕЛЫЙ', 'СЕРЫЙ', 'БУРЫЙ', 'РЫЖИЙ', 'СИЗЫЙ', 'ЯРКИЙ', 'ГЛЯНЕЦ', 'ЧЕРНЫЙ', 'ЖЕЛТЫЙ',
      'ИНДИГО', 'ПУРПУР', 'ЗОЛОТО', 'МЕДНЫЙ', 'ТЕМНЫЙ', 'ГРАФИТ', 'РОЗОВЫЙ', 'ЗЕЛЕНЫЙ',
      'КРАСНЫЙ', 'ГОЛУБОЙ', 'ЛИЛОВЫЙ', 'МАТОВЫЙ', 'МЕДОВЫЙ', 'СЕРЕБРО', 'ПАСТЕЛЬ',
      'БАГРОВЫЙ', 'ЛАЗУРНЫЙ', 'ПЕСОЧНЫЙ', 'ОГНЕННЫЙ', 'БОРДОВЫЙ'
    ],
    tech: [
      'КОД', 'ЧИП', 'ТОК', 'СЕТЬ', 'БОЛТ', 'ВИНТ', 'ПОРТ', 'ФАЙЛ', 'ДИСК', 'КЛИК',
      'БАЙТ', 'ЭКРАН', 'РОБОТ', 'МЫШКА', 'МОДЕМ', 'ВИДЕО', 'АУДИО', 'РАДИО', 'ЛАЗЕР',
      'ЗАРЯД', 'СКАНЕР', 'МОДУЛЬ', 'КАБЕЛЬ', 'СЕРВЕР', 'СЕНСОР', 'КАМЕРА', 'СИГНАЛ',
      'ДАТЧИК', 'РОУТЕР', 'ГАДЖЕТ', 'МОНИТОР', 'ТЕЛЕФОН', 'ПРИНТЕР', 'НОУТБУК',
      'ПЛАНШЕТ', 'ДИСПЛЕЙ', 'ПРОЦЕСС', 'КОЛОНКА', 'БАТАРЕЯ', 'ТЕХНИКА', 'АНТЕННА',
      'БРАУЗЕР', 'СМАРТФОН', 'ИНТЕРНЕТ', 'ДЖОЙСТИК', 'ТЕРМИНАЛ', 'МИКРОФОН'
    ],
    forest: [
      'ДУБ', 'БОР', 'ЕЛЬ', 'ИВА', 'МОХ', 'ГРИБ', 'КЛЕН', 'ЛИПА', 'ПЕНЬ', 'КУСТ',
      'КОРА', 'ЧАЩА', 'СОВА', 'ЕЖИК', 'СОСНА', 'ОСИНА', 'ЯСЕНЬ', 'ПИХТА', 'ТРОПА',
      'ВЕТКА', 'ШИШКА', 'ОРЕХИ', 'ЯГОДА', 'ДЯТЛЫ', 'ОПЯТА', 'БЕРЕЗА', 'МАЛИНА',
      'КАЛИНА', 'ЛАНДЫШ', 'ТОПОЛЬ', 'ДЕРЕВО', 'ОПУШКА', 'ПОЛЯНА', 'РЯБИНА', 'ЛИСТВА',
      'ВОЛЧОК', 'МУРАВЕЙ', 'ЧЕРНИКА', 'ЕЖЕВИКА', 'БУРЕЛОМ', 'ЛЕСНИКИ', 'ПРОСЕКА',
      'БОРОВИК', 'ЛИСИЧКА', 'МУХОМОР', 'ЗЕЛЕНЕЦ', 'ХВОЙНИК', 'ДУБРАВА', 'СОСНЯКИ',
      'ЖУРАВЛЬ', 'КУКУШКА', 'БЕРЕЗНЯК', 'БУРУНДУК', 'ТРОПИНКА'
    ],
    kitchen: [
      'СУП', 'ЧАЙ', 'СОК', 'НОЖ', 'ЖАР', 'ГАЗ', 'СОЛЬ', 'МУКА', 'СИТО', 'КРАН',
      'ПЕЧЬ', 'СТОЛ', 'ТОСТ', 'ЛОЖКА', 'ВИЛКА', 'ЧАШКА', 'МИСКА', 'ПЛИТА', 'ТУРКА',
      'КУХНЯ', 'САХАР', 'ПЕРЕЦ', 'МАСЛО', 'БЛЮДО', 'ТЕРКА', 'БАНКА', 'БУФЕТ',
      'КОВШИК', 'ЧАЙНИК', 'СТАКАН', 'СКАЛКА', 'ПОСУДА', 'ФАРТУК', 'БЛЮДЦЕ', 'МИКСЕР',
      'ТОСТЕР', 'ДУХОВКА', 'ТАРЕЛКА', 'СОЛОНКА', 'ДУРШЛАГ', 'БЛЕНДЕР', 'ЗАВАРКА',
      'ПОЛОВНИК', 'МАСЛЕНКА', 'САЛФЕТКА', 'КАСТРЮЛЯ'
    ]
  },

  en: {
    food: [
      'TEA', 'PIE', 'HAM', 'JAM', 'OAT', 'NUT', 'CAKE', 'MILK', 'SOUP', 'PEAR',
      'PLUM', 'CORN', 'RICE', 'MEAT', 'TART', 'BEET', 'PIZZA', 'APPLE', 'BREAD',
      'MANGO', 'PASTA', 'LEMON', 'SALAD', 'DONUT', 'STEAK', 'PEACH', 'GRAPE', 'ONION',
      'OLIVE', 'TOAST', 'CURRY', 'HONEY', 'BAGEL', 'BANANA', 'ORANGE', 'TOMATO',
      'COOKIE', 'CHEESE', 'WAFFLE', 'MUFFIN', 'CHERRY', 'CARROT', 'PEPPER', 'NOODLE',
      'YOGURT', 'BUTTER', 'PRETZEL', 'PANCAKE', 'AVOCADO', 'BROWNIE', 'CUSTARD',
      'APRICOT', 'PUMPKIN', 'SANDWICH', 'MUSHROOM', 'CHESTNUT', 'CINNAMON', 'HAZELNUT',
      'MACARONI'
    ],
    animals: [
      'CAT', 'DOG', 'FOX', 'OWL', 'BEE', 'ANT', 'COW', 'PIG', 'BAT', 'WOLF',
      'BEAR', 'DEER', 'DUCK', 'GOAT', 'LION', 'FROG', 'HARE', 'SWAN', 'HAWK',
      'SEAL', 'ZEBRA', 'TIGER', 'PANDA', 'KOALA', 'CAMEL', 'OTTER', 'HORSE', 'SHEEP',
      'MOUSE', 'EAGLE', 'SNAKE', 'WHALE', 'SHARK', 'LLAMA', 'HIPPO', 'MOOSE', 'HYENA',
      'SLOTH', 'MONKEY', 'FALCON', 'RABBIT', 'TURTLE', 'DONKEY', 'BEAVER', 'BADGER',
      'JAGUAR', 'COUGAR', 'PARROT', 'ALPACA', 'FERRET', 'DOLPHIN', 'PENGUIN', 'GIRAFFE',
      'GORILLA', 'CHEETAH', 'PANTHER', 'HAMSTER', 'LOBSTER', 'LEOPARD', 'OCTOPUS',
      'ELEPHANT', 'KANGAROO', 'SQUIRREL', 'HEDGEHOG', 'FLAMINGO', 'ANTELOPE', 'PLATYPUS'
    ],
    nature: [
      'SUN', 'SKY', 'AIR', 'DEW', 'FOG', 'MUD', 'TREE', 'LEAF', 'HILL', 'PEAK',
      'ROCK', 'SAND', 'LAKE', 'POND', 'CAVE', 'SOIL', 'WOOD', 'WIND', 'RIVER', 'OCEAN',
      'PLANT', 'STONE', 'CLIFF', 'CREEK', 'FIELD', 'GRASS', 'OASIS', 'FLORA', 'VALLEY',
      'CANYON', 'DESERT', 'MEADOW', 'FOREST', 'ISLAND', 'STREAM', 'JUNGLE', 'SPRING',
      'GEYSER', 'TUNDRA', 'LAGOON', 'GLACIER', 'VOLCANO', 'HORIZON', 'PRAIRIE',
      'SAVANNA', 'ICEBERG', 'PLATEAU', 'CASCADE', 'FOUNTAIN', 'SUNLIGHT', 'HIGHLAND',
      'MOUNTAIN', 'WILDLIFE', 'WETLANDS'
    ],
    space: [
      'SUN', 'SKY', 'ORB', 'RAY', 'ION', 'GAS', 'MOON', 'STAR', 'MARS', 'VOID',
      'HALO', 'NOVA', 'DUSK', 'ORBIT', 'COMET', 'SOLAR', 'LUNAR', 'ASTRO', 'EARTH',
      'VENUS', 'PLUTO', 'SPACE', 'LIGHT', 'QUARK', 'PLANET', 'METEOR', 'GALAXY',
      'SATURN', 'URANUS', 'COSMOS', 'ROCKET', 'PULSAR', 'QUASAR', 'NEBULA', 'PHOTON',
      'CRATER', 'ECLIPSE', 'NEUTRON', 'JUPITER', 'MERCURY', 'NEPTUNE', 'SHUTTLE',
      'GRAVITY', 'HORIZON', 'CAPSULE', 'STARDUST', 'UNIVERSE', 'ASTEROID', 'SOLSTICE',
      'STARSHIP', 'MOONBEAM'
    ],
    city: [
      'BUS', 'CAB', 'PUB', 'ZOO', 'GYM', 'LOT', 'ROAD', 'PARK', 'CAFE', 'LANE',
      'MALL', 'BANK', 'SHOP', 'PORT', 'HALL', 'GATE', 'TOWN', 'METRO', 'TOWER',
      'PLAZA', 'STAGE', 'HOTEL', 'STORE', 'COURT', 'BLOCK', 'DINER', 'URBAN', 'TRAIN',
      'STREET', 'BRIDGE', 'AVENUE', 'SUBWAY', 'MARKET', 'MUSEUM', 'SQUARE', 'CINEMA',
      'SCHOOL', 'CHURCH', 'OFFICE', 'HARBOR', 'THEATER', 'STADIUM', 'AIRPORT',
      'STATION', 'LIBRARY', 'FACTORY', 'TRAFFIC', 'GALLERY', 'CAPITAL', 'HIGHWAY',
      'BUILDING', 'HOSPITAL', 'SIDEWALK', 'MONUMENT', 'CROSSING', 'DOWNTOWN'
    ],
    sport: [
      'RUN', 'GYM', 'WIN', 'SKI', 'BAT', 'NET', 'GOLF', 'SWIM', 'GOAL', 'RACE',
      'JUMP', 'TEAM', 'BALL', 'JUDO', 'KICK', 'PASS', 'DUNK', 'SURF', 'RUGBY',
      'SCORE', 'TRACK', 'MEDAL', 'COACH', 'MATCH', 'ARENA', 'CHESS', 'CYCLE', 'DERBY',
      'FIELD', 'TENNIS', 'SOCCER', 'HOCKEY', 'BOXING', 'SPRINT', 'TROPHY', 'KARATE',
      'SKIING', 'ROWING', 'DIVING', 'HURDLE', 'ARCHERY', 'CYCLING', 'BOWLING',
      'CRICKET', 'FENCING', 'SKATING', 'STADIUM', 'ATHLETE', 'JAVELIN', 'BASEBALL',
      'FOOTBALL', 'SWIMMING', 'MARATHON', 'HANDBALL', 'LACROSSE'
    ],
    music: [
      'POP', 'RAP', 'SAX', 'MIC', 'GIG', 'HUM', 'JAZZ', 'SONG', 'NOTE', 'BEAT',
      'BASS', 'BAND', 'TUNE', 'DRUM', 'HARP', 'FOLK', 'ROCK', 'SING', 'DUET',
      'SOLO', 'ALTO', 'PIANO', 'FLUTE', 'TEMPO', 'CHORD', 'OPERA', 'SOUND', 'VOICE',
      'CELLO', 'DISCO', 'LYRIC', 'BANJO', 'ORGAN', 'GUITAR', 'VIOLIN', 'RHYTHM',
      'MELODY', 'CHORUS', 'SINGER', 'SONATA', 'RECORD', 'BALLAD', 'GOSPEL', 'ANTHEM',
      'TRUMPET', 'CONCERT', 'HARMONY', 'UKULELE', 'SOPRANO', 'DRUMMER', 'CLARINET',
      'SYMPHONY', 'FESTIVAL', 'KEYBOARD', 'BAGPIPES', 'MANDOLIN'
    ],
    sea: [
      'SEA', 'BAY', 'EEL', 'COD', 'FIN', 'OAR', 'WAVE', 'CRAB', 'SEAL', 'BOAT',
      'SHIP', 'SAIL', 'TIDE', 'REEF', 'PORT', 'SAND', 'KELP', 'GULL', 'BUOY',
      'CLAM', 'CORAL', 'SHARK', 'WHALE', 'OCEAN', 'BEACH', 'COAST', 'SHELL', 'SQUID',
      'YACHT', 'FERRY', 'SHORE', 'BRINE', 'ISLAND', 'ANCHOR', 'HARBOR', 'OYSTER',
      'MUSSEL', 'SHRIMP', 'WALRUS', 'MARINA', 'CRUISE', 'LAGOON', 'SAILOR', 'DOLPHIN',
      'OCTOPUS', 'LOBSTER', 'SEAGULL', 'MANATEE', 'CAPTAIN', 'MERMAID', 'SEASHELL',
      'SEAHORSE', 'STARFISH', 'BARNACLE', 'NAUTILUS'
    ],
    home: [
      'BED', 'RUG', 'CUP', 'MAT', 'COT', 'KEY', 'SOFA', 'LAMP', 'DOOR', 'WALL',
      'ROOF', 'ROOM', 'HALL', 'DESK', 'SINK', 'BATH', 'TILE', 'YARD', 'CHAIR',
      'TABLE', 'FLOOR', 'COUCH', 'SHELF', 'ATTIC', 'PORCH', 'CLOCK', 'FRAME', 'PLANT',
      'STAIR', 'MIRROR', 'WINDOW', 'PILLOW', 'CARPET', 'CLOSET', 'GARDEN', 'GARAGE',
      'SHOWER', 'TOILET', 'DRAWER', 'KITCHEN', 'BEDROOM', 'BALCONY', 'CURTAIN',
      'CABINET', 'CHIMNEY', 'BLANKET', 'HALLWAY', 'LANTERN', 'DOORBELL', 'ARMCHAIR',
      'BOOKCASE', 'BATHROOM', 'MATTRESS', 'WARDROBE', 'BASEMENT'
    ],
    travel: [
      'MAP', 'BUS', 'CAB', 'JET', 'WAY', 'VAN', 'TRIP', 'TOUR', 'VISA', 'PORT',
      'ROAD', 'CAMP', 'BIKE', 'BOAT', 'SHIP', 'RAIL', 'PACK', 'TRAIN', 'HOTEL',
      'PLANE', 'BEACH', 'TRAIL', 'GUIDE', 'ROUTE', 'CABIN', 'FERRY', 'YACHT', 'GLOBE',
      'ATLAS', 'TICKET', 'CRUISE', 'RESORT', 'SAFARI', 'FLIGHT', 'ISLAND', 'HARBOR',
      'HOSTEL', 'VOYAGE', 'HIKING', 'BORDER', 'COMPASS', 'AIRPORT', 'LUGGAGE',
      'JOURNEY', 'TOURIST', 'EXPRESS', 'CUSTOMS', 'CAMPING', 'STATION', 'PASSPORT',
      'SUITCASE', 'BACKPACK', 'VACATION', 'TERMINAL', 'SOUVENIR'
    ],
    weather: [
      'SUN', 'FOG', 'ICE', 'WET', 'HOT', 'DEW', 'RAIN', 'SNOW', 'WIND', 'HAIL',
      'MIST', 'GALE', 'HEAT', 'COLD', 'WARM', 'COOL', 'GUST', 'DUSK', 'DAWN',
      'STORM', 'CLOUD', 'FROST', 'SLEET', 'SUNNY', 'WINDY', 'FOGGY', 'HUMID', 'FLOOD',
      'CLEAR', 'BREEZE', 'SHOWER', 'CHILLY', 'STORMY', 'CLOUDY', 'FREEZE', 'CYCLONE',
      'RAINBOW', 'THUNDER', 'TORNADO', 'MONSOON', 'DROUGHT', 'TYPHOON', 'DRIZZLE',
      'CLIMATE', 'WEATHER', 'BLIZZARD', 'FORECAST', 'SUNSHINE', 'OVERCAST', 'RAINDROP',
      'HUMIDITY'
    ],
    science: [
      'LAB', 'ION', 'GAS', 'DNA', 'RAY', 'OHM', 'ATOM', 'GENE', 'CELL', 'TEST',
      'DATA', 'VOLT', 'WATT', 'MASS', 'LENS', 'ACID', 'BASE', 'WAVE', 'ROBOT',
      'LASER', 'FORCE', 'ORBIT', 'PRISM', 'QUARK', 'LOGIC', 'PROOF', 'SCALE', 'SOLID',
      'THEORY', 'ENERGY', 'MAGNET', 'PROTON', 'PHOTON', 'OPTICS', 'MATTER', 'LIQUID',
      'CARBON', 'OXYGEN', 'FOSSIL', 'BIOLOGY', 'GRAVITY', 'CRYSTAL', 'PHYSICS',
      'SCIENCE', 'NEUTRON', 'ELEMENT', 'FORMULA', 'NUCLEUS', 'ISOTOPE', 'ECLIPSE',
      'MOLECULE', 'ELECTRON', 'SPECTRUM', 'REACTION', 'MAGNETIC', 'RESEARCH'
    ],
    professions: [
      'VET', 'CEO', 'COP', 'SPY', 'DOC', 'CHEF', 'MAID', 'COOK', 'HOST', 'MONK',
      'POET', 'CREW', 'AIDE', 'PILOT', 'NURSE', 'JUDGE', 'ACTOR', 'CLERK', 'GUARD',
      'BAKER', 'MINER', 'COACH', 'GUIDE', 'AGENT', 'DOCTOR', 'LAWYER', 'ARTIST',
      'FARMER', 'DRIVER', 'WRITER', 'SINGER', 'BANKER', 'BARBER', 'DANCER', 'SAILOR',
      'TAILOR', 'WAITER', 'TEACHER', 'PAINTER', 'PLUMBER', 'SURGEON', 'CAPTAIN',
      'MANAGER', 'SOLDIER', 'CASHIER', 'CHEMIST', 'DENTIST', 'BUTCHER', 'BUILDER',
      'ENGINEER', 'MECHANIC', 'DESIGNER', 'DIRECTOR', 'SCULPTOR', 'MUSICIAN'
    ],
    clothes: [
      'HAT', 'CAP', 'TIE', 'BRA', 'FUR', 'TEE', 'COAT', 'SUIT', 'SHOE', 'BOOT',
      'SOCK', 'VEST', 'BELT', 'GOWN', 'JEAN', 'HOOD', 'KNIT', 'SILK', 'SHIRT',
      'DRESS', 'SKIRT', 'SCARF', 'PANTS', 'JEANS', 'GLOVE', 'SOCKS', 'BOOTS', 'SHOES',
      'CLOAK', 'PARKA', 'JACKET', 'GLOVES', 'HOODIE', 'BLOUSE', 'SHORTS', 'COLLAR',
      'SLEEVE', 'POCKET', 'ZIPPER', 'BUTTON', 'SANDAL', 'BLAZER', 'SWEATER', 'PYJAMAS',
      'UNIFORM', 'TROUSER', 'SLIPPER', 'COSTUME', 'CARDIGAN', 'RAINCOAT', 'SNEAKERS',
      'OVERCOAT', 'PULLOVER', 'LEGGINGS'
    ],
    colors: [
      'RED', 'TAN', 'SKY', 'INK', 'ASH', 'JET', 'BLUE', 'GOLD', 'PINK', 'GRAY',
      'CYAN', 'LIME', 'NAVY', 'TEAL', 'PLUM', 'JADE', 'RUBY', 'RUST', 'AQUA',
      'MINT', 'ROSE', 'GREEN', 'BLACK', 'WHITE', 'BROWN', 'CORAL', 'IVORY', 'PEARL',
      'AMBER', 'OLIVE', 'PEACH', 'BEIGE', 'MAUVE', 'LILAC', 'AZURE', 'CREAM', 'PURPLE',
      'ORANGE', 'YELLOW', 'SILVER', 'INDIGO', 'VIOLET', 'MAROON', 'BRONZE', 'COBALT',
      'COPPER', 'SALMON', 'ORCHID', 'CRIMSON', 'MAGENTA', 'EMERALD', 'SCARLET',
      'FUCHSIA', 'APRICOT', 'LAVENDER', 'CHARCOAL', 'BURGUNDY', 'CHESTNUT', 'SAPPHIRE',
      'CERULEAN'
    ],
    tech: [
      'APP', 'CPU', 'USB', 'RAM', 'WEB', 'BOT', 'NET', 'CODE', 'BYTE', 'CHIP',
      'DATA', 'DISK', 'WIFI', 'LINK', 'FILE', 'ICON', 'NODE', 'PORT', 'WIRE',
      'SYNC', 'MOUSE', 'CABLE', 'ROBOT', 'AUDIO', 'VIDEO', 'LASER', 'CLOUD', 'PIXEL',
      'DRIVE', 'RADIO', 'MODEM', 'INPUT', 'SCREEN', 'SERVER', 'ROUTER', 'LAPTOP',
      'TABLET', 'DEVICE', 'SENSOR', 'CAMERA', 'MEMORY', 'SIGNAL', 'BINARY', 'SYSTEM',
      'PRINTER', 'MONITOR', 'BATTERY', 'NETWORK', 'DISPLAY', 'BROWSER', 'DIGITAL',
      'SCANNER', 'CIRCUIT', 'CHARGER', 'KEYBOARD', 'INTERNET', 'SOFTWARE', 'HARDWARE',
      'DATABASE', 'TERMINAL', 'WIRELESS'
    ],
    forest: [
      'OAK', 'FIR', 'ELM', 'ASH', 'LOG', 'OWL', 'FOX', 'PINE', 'MOSS', 'FERN',
      'BARK', 'LEAF', 'TWIG', 'ROOT', 'CONE', 'TREE', 'DEER', 'BEAR', 'WOOD',
      'MAPLE', 'BIRCH', 'CEDAR', 'ACORN', 'TRAIL', 'GROVE', 'SHADE', 'FLORA', 'FUNGI',
      'TRUNK', 'BOUGH', 'BRANCH', 'WILLOW', 'FLOWER', 'FOREST', 'TIMBER', 'SPRUCE',
      'CANOPY', 'LICHEN', 'BADGER', 'POPLAR', 'MEADOW', 'BLOSSOM', 'SAPLING',
      'THICKET', 'REDWOOD', 'CONIFER', 'BRAMBLE', 'JUNIPER', 'CYPRESS', 'WOODLAND',
      'MUSHROOM', 'SQUIRREL', 'HEDGEHOG', 'WILDWOOD', 'CHESTNUT', 'SYCAMORE'
    ],
    kitchen: [
      'CUP', 'POT', 'PAN', 'MUG', 'JAR', 'LID', 'FORK', 'BOWL', 'OVEN', 'SINK',
      'DISH', 'TRAY', 'CHEF', 'SALT', 'MILK', 'BAKE', 'BOIL', 'COOK', 'SPOON',
      'KNIFE', 'PLATE', 'GLASS', 'STOVE', 'LADLE', 'WHISK', 'APRON', 'MIXER', 'TOAST',
      'GRILL', 'STEAM', 'FLOUR', 'SUGAR', 'SPICE', 'KETTLE', 'FRIDGE', 'TEAPOT',
      'SAUCER', 'GRATER', 'PANTRY', 'PEELER', 'NAPKIN', 'CUTTER', 'MUGFUL', 'COOKER',
      'RECIPE', 'BLENDER', 'TOASTER', 'SKILLET', 'PLATTER', 'SPATULA', 'FREEZER',
      'PITCHER', 'CABINET', 'ROASTER', 'CUTLERY', 'COLANDER', 'SAUCEPAN', 'STRAINER',
      'DISHWASH'
    ]
  },

  tr: {
    food: [
      'BAL', 'SÜT', 'ÇAY', 'MUZ', 'DUT', 'NAR', 'KEK', 'TUZ', 'ELMA', 'ÜZÜM',
      'ERİK', 'PİDE', 'TOST', 'AYVA', 'UNLU', 'EKMEK', 'ARMUT', 'KİRAZ', 'LİMON',
      'ÇİLEK', 'KAVUN', 'BÖREK', 'SİMİT', 'HELVA', 'ÇORBA', 'PASTA', 'HURMA', 'İNCİR',
      'ŞEKER', 'MISIR', 'TAVUK', 'CEVİZ', 'SUCUK', 'KÖFTE', 'KARPUZ', 'PEYNİR',
      'ZEYTİN', 'YOĞURT', 'KAYISI', 'MANTAR', 'POĞAÇA', 'FINDIK', 'FISTIK', 'LAHANA',
      'MAKARNA', 'BAKLAVA', 'DOMATES', 'PATATES', 'ISPANAK', 'ŞEFTALİ', 'FASULYE',
      'LAHMACUN', 'PORTAKAL', 'MANDALİN', 'DONDURMA', 'MERCİMEK', 'ÇİKOLATA'
    ],
    animals: [
      'KUŞ', 'AYI', 'ARI', 'FİL', 'KAZ', 'KOÇ', 'BİT', 'FOK', 'KEDİ', 'KURT',
      'KEÇİ', 'DEVE', 'FARE', 'YILAN', 'KÖPEK', 'ASLAN', 'ZEBRA', 'PANDA', 'TİLKİ',
      'GEYİK', 'KOYUN', 'HOROZ', 'TAVUK', 'ÖRDEK', 'BALIK', 'YUNUS', 'KOALA', 'SERÇE',
      'AKREP', 'KUMRU', 'ÇAKAL', 'KİRPİ', 'SİNCAP', 'KAPLAN', 'TAVŞAN', 'KARTAL',
      'MAYMUN', 'ZÜRAFA', 'LEYLEK', 'KUNDUZ', 'TİMSAH', 'BAYKUŞ', 'KELEBEK',
      'PENGUEN', 'PAPAĞAN', 'ÖRÜMCEK', 'KARINCA', 'ÇEKİRGE', 'KANGURU', 'AHTAPOT',
      'FLAMİNGO', 'SUAYGIRI', 'BUKALEMU', 'SALYANGO'
    ],
    nature: [
      'DAĞ', 'GÖL', 'OVA', 'TAŞ', 'KUM', 'ÇAY', 'KIR', 'ÇÖL', 'AĞAÇ', 'DERE',
      'KAYA', 'TEPE', 'KUYU', 'DOĞA', 'VADİ', 'UFUK', 'KIYI', 'BATI', 'DENİZ',
      'ORMAN', 'NEHİR', 'ÇİMEN', 'ÇİÇEK', 'BULUT', 'GÜNEŞ', 'BUZUL', 'KUMUL', 'YAYLA',
      'BATIK', 'SAHİL', 'IRMAK', 'TOPRAK', 'KANYON', 'RÜZGAR', 'ŞELALE', 'YAPRAK',
      'KRATER', 'VOLKAN', 'BOZKIR', 'MAĞARA', 'ADACIK', 'AKARSU', 'KÖRFEZ',
      'KAYALIK', 'GÖKYÜZÜ', 'OKYANUS', 'YERYÜZÜ', 'FIRTINA', 'ÇAĞLAYAN', 'YANARDAĞ',
      'GÜNDOĞUM'
    ],
    space: [
      'GÖK', 'IŞIN', 'UZAY', 'MARS', 'HALO', 'NOVA', 'UYDU', 'GÜNEŞ', 'DÜNYA',
      'VENÜS', 'ROKET', 'KOMET', 'EVREN', 'FOTON', 'ÇEKİM', 'YILDIZ', 'METEOR',
      'SATÜRN', 'MERKÜR', 'NEPTÜN', 'KRATER', 'KOZMOS', 'PLÜTON', 'KUASAR', 'NEBULA',
      'KAPSÜL', 'GEZEGEN', 'GÖKTAŞI', 'YÖRÜNGE', 'JÜPİTER', 'GALAKSİ', 'TUTULMA',
      'AYIŞIĞI', 'ASTEROİT', 'TELESKOP', 'ASTRONOT', 'YILDIZLI', 'UZAYGEMİ',
      'GÖKBİLİM', 'SAMANYOL'
    ],
    city: [
      'YOL', 'HAN', 'GAR', 'KÖY', 'HAL', 'PARK', 'KENT', 'BİNA', 'BLOK', 'GİŞE',
      'KULE', 'OKUL', 'MÜZE', 'SEMT', 'İLÇE', 'ANIT', 'CAMİ', 'ŞEHİR', 'CADDE',
      'SOKAK', 'METRO', 'KÖPRÜ', 'PAZAR', 'ÇARŞI', 'SARAY', 'LİMAN', 'BANKA',
      'MEYDAN', 'OTOGAR', 'BULVAR', 'SİNEMA', 'MAĞAZA', 'OTOBÜS', 'ECZANE', 'KAVŞAK',
      'STADYUM', 'TİYATRO', 'TRAMVAY', 'HASTANE', 'FABRİKA', 'BAŞKENT', 'MAHALLE',
      'OTOPARK', 'KÜTÜPHAN', 'HAVALİMA', 'GÖKDELEN', 'BELEDİYE', 'ÜSTGEÇİT'
    ],
    sport: [
      'MAÇ', 'GOL', 'TOP', 'TUR', 'SET', 'KOŞU', 'BOKS', 'KUPA', 'PUAN', 'SAHA',
      'KAMP', 'OKÇU', 'SÖRF', 'ATLET', 'TENİS', 'YÜZME', 'KAYAK', 'GÜREŞ', 'RAKET',
      'HAKEM', 'FİNAL', 'HOKEY', 'TAKIM', 'KÜREK', 'ZAFER', 'DALIŞ', 'FUTBOL',
      'KARATE', 'YÜZÜCÜ', 'KAPTAN', 'SPORCU', 'KOŞUCU', 'DERECE', 'KULVAR', 'BASKET',
      'HALTER', 'KAYKAY', 'ESKRİM', 'YELKEN', 'MADALYA', 'TURNUVA', 'MARATON',
      'STADYUM', 'VOLEYBOL', 'ANTRENÖR', 'BİSİKLET', 'ŞAMPİYON'
    ],
    music: [
      'SAZ', 'SES', 'TON', 'SOL', 'POP', 'RAP', 'ZİL', 'TEF', 'NEY', 'NOTA',
      'FLÜT', 'JAZZ', 'DÜET', 'SOLO', 'KORO', 'TUBA', 'AKOR', 'ŞARKI', 'MÜZİK',
      'DAVUL', 'GİTAR', 'KEMAN', 'BESTE', 'TEMPO', 'RİTİM', 'OPERA', 'SANAT',
      'TÜRKÜ', 'BANDO', 'KANUN', 'TULUM', 'PİYANO', 'MELODİ', 'KONSER', 'SOLİST',
      'ARMONİ', 'TROMPET', 'SENFONİ', 'KLARNET', 'BESTECİ', 'KEMANCI', 'NAKARAT',
      'MAESTRO', 'BAĞLAMA', 'DARBUKA', 'AKUSTİK', 'SAKSOFON', 'ORKESTRA'
    ],
    sea: [
      'KUM', 'ADA', 'KOY', 'YAT', 'FOK', 'KIYI', 'GEMİ', 'MAVİ', 'KAYA', 'OLTA',
      'ÇAPA', 'DALGA', 'BALIK', 'YUNUS', 'MARTI', 'SAHİL', 'LİMAN', 'VAPUR', 'TEKNE',
      'KÜREK', 'DENİZ', 'MİDYE', 'FENER', 'LAGÜN', 'MERCAN', 'KORSAN', 'KÖRFEZ',
      'YELKEN', 'İSKELE', 'BALİNA', 'KAPTAN', 'YÜZGEÇ', 'DALGIÇ', 'AKINTI', 'GELGİT',
      'PUSULA', 'OKYANUS', 'AHTAPOT', 'ISTAKOZ', 'KARİDES', 'DENİZCİ', 'FIRTINA',
      'DENİZKIZ', 'DENİZATI', 'DENİZYIL'
    ],
    home: [
      'ODA', 'CAM', 'RAF', 'DUŞ', 'KÜP', 'MASA', 'KAPI', 'HALI', 'SOBA', 'PANO',
      'ÇATI', 'VAZO', 'AYNA', 'LAMBA', 'YATAK', 'DUVAR', 'TAVAN', 'TABLO', 'SEHPA',
      'PERDE', 'DOLAP', 'KİLİM', 'BANYO', 'SALON', 'TERAS', 'KİLİT', 'AVİZE',
      'ZEMİN', 'BAHÇE', 'KÜVET', 'KOLTUK', 'MUTFAK', 'BALKON', 'YASTIK', 'YORGAN',
      'PASPAS', 'KANEPE', 'OTURMA', 'ÇARŞAF', 'PENCERE', 'KORİDOR', 'KOMODİN',
      'SANDALYE', 'KİTAPLIK', 'GARDIROP', 'BATTANİY'
    ],
    travel: [
      'YOL', 'TUR', 'HAN', 'GAR', 'VİZE', 'TREN', 'UÇAK', 'PLAJ', 'OTEL', 'GEZİ',
      'KAMP', 'ROTA', 'UÇUŞ', 'VAPUR', 'VALİZ', 'BİLET', 'TATİL', 'SEFER', 'SAHİL',
      'ADRES', 'GİDİŞ', 'DÖNÜŞ', 'BAVUL', 'KEŞİF', 'BAGAJ', 'OTOBÜS', 'TURİST',
      'PUSULA', 'HARİTA', 'GÜMRÜK', 'SEYYAH', 'OTOGAR', 'SAFARİ', 'REHBER', 'MACERA',
      'GEZİNTİ', 'PASAPORT', 'YOLCULUK', 'HAVAYOLU', 'TERMİNAL', 'PANSİYON',
      'KONAKLAM', 'İSTASYON', 'KRUVAZİY'
    ],
    weather: [
      'KAR', 'BUZ', 'SİS', 'YEL', 'ÇİĞ', 'NEM', 'DON', 'AYAZ', 'DOLU', 'HAVA',
      'SICAK', 'SOĞUK', 'LODOS', 'SERİN', 'NEMLİ', 'PUSLU', 'GÜNEŞ', 'BULUT', 'YAĞIŞ',
      'SİSLİ', 'KARLI', 'BUZLU', 'İKLİM', 'BAHAR', 'DONMA', 'POYRAZ', 'YAĞMUR',
      'RÜZGAR', 'ŞİMŞEK', 'MELTEM', 'MEVSİM', 'KAPALI', 'TAHMİN', 'KIRAĞI', 'FIRTINA',
      'KASIRGA', 'SAĞANAK', 'KARAYEL', 'YILDIRIM', 'GÖKKUŞAĞ', 'SONBAHAR', 'İLKBAHAR',
      'ÇİSELEME'
    ],
    science: [
      'KOD', 'GEN', 'İYON', 'UZAY', 'ATOM', 'VERİ', 'TEST', 'SAYI', 'KÜTLE', 'BİLİM',
      'FİZİK', 'KİMYA', 'TEORİ', 'DENEY', 'OPTİK', 'LAZER', 'FOTON', 'FOSİL', 'MERCEK',
      'FORMÜL', 'ENERJİ', 'KAPSÜL', 'SİSTEM', 'PROTON', 'NÖTRON', 'MİKROP', 'KARBON',
      'GEZEGEN', 'MOLEKÜL', 'ELEMENT', 'KRİSTAL', 'HİPOTEZ', 'ELEKTRON', 'TELESKOP',
      'BİYOLOJİ', 'KİMYASAL', 'BİLİMSEL', 'MIKNATIS', 'SPEKTRUM', 'ÇEKİRDEK',
      'GEOMETRİ', 'MİKROSKO', 'REAKSİYO'
    ],
    professions: [
      'ŞEF', 'AŞÇI', 'İŞÇİ', 'VALE', 'PİLOT', 'MİMAR', 'HAKİM', 'MEMUR', 'BEKÇİ',
      'POLİS', 'TERZİ', 'KASAP', 'MANAV', 'YAZAR', 'ŞOFÖR', 'ASKER', 'AKTÖR', 'SAVCI',
      'DİŞÇİ', 'DOKTOR', 'BERBER', 'AVUKAT', 'RESSAM', 'BAKKAL', 'GARSON', 'KAPTAN',
      'ECZACI', 'DANSÇI', 'SPORCU', 'ÇİFTÇİ', 'HEMŞİRE', 'YAZILIM', 'BALIKÇI',
      'POSTACI', 'ÖĞRETMEN', 'MÜHENDİS', 'GAZETECİ', 'MÜZİSYEN', 'YÖNETMEN',
      'MUHASEBE', 'GÜVENLİK'
    ],
    clothes: [
      'ŞAL', 'BOT', 'KEP', 'TAÇ', 'CEP', 'KOT', 'MONT', 'ETEK', 'ATKI', 'BERE',
      'ŞORT', 'YAKA', 'BLUZ', 'ETOL', 'KAZAK', 'ŞAPKA', 'CEKET', 'ÇORAP', 'KEMER',
      'KABAN', 'PALTO', 'YELEK', 'DÜĞME', 'ÇİZME', 'ATLET', 'HAVLU', 'TUNİK',
      'GÖMLEK', 'TERLİK', 'ELBİSE', 'TİŞÖRT', 'KRAVAT', 'PİJAMA', 'GÖZLÜK', 'MENDİL',
      'BORNOZ', 'FERMUAR', 'ELDİVEN', 'PANTOLON', 'AYAKKABI', 'YAĞMURLU', 'SANDALET',
      'KAZAKLAR'
    ],
    colors: [
      'MOR', 'GRİ', 'BEJ', 'GÜL', 'MAVİ', 'SARI', 'KREM', 'LİLA', 'KARA', 'AÇIK',
      'KOYU', 'KIZIL', 'PEMBE', 'BEYAZ', 'SİYAH', 'YEŞİL', 'ALTIN', 'GÜMÜŞ', 'BRONZ',
      'BAKIR', 'BORDO', 'FUŞYA', 'SOMON', 'ZÜMRÜT', 'HARDAL', 'ZEYTİN', 'İNDİGO',
      'MERCAN', 'SAFRAN', 'KOBALT', 'MÜRDÜM', 'LEYLAK', 'PARLAK', 'TURUNCU', 'KIRMIZI',
      'TURKUAZ', 'EFLATUN', 'ERGUVAN', 'FİLDİŞİ', 'KESTANE', 'LACİVERT', 'ŞAMPANYA',
      'KAHVEREN', 'CAMGÖBEĞ', 'ANTRASİT'
    ],
    tech: [
      'KOD', 'PİL', 'USB', 'CEP', 'BİT', 'MOD', 'ÇİP', 'VERİ', 'KLİK', 'BAYT',
      'LİNK', 'ŞARJ', 'DİSK', 'FARE', 'EKRAN', 'ROBOT', 'KABLO', 'MODEM', 'SESLİ',
      'VİDEO', 'LAZER', 'MOBİL', 'RADYO', 'DOSYA', 'AĞLAR', 'SİNYAL', 'YAZICI',
      'KLAVYE', 'KAMERA', 'SİSTEM', 'SENSÖR', 'SUNUCU', 'HAFIZA', 'TABLET', 'TELEFON',
      'YAZILIM', 'DONANIM', 'BATARYA', 'MONİTÖR', 'PROGRAM', 'İNTERNET', 'BAĞLANTI',
      'TEKNOLOJ', 'TARAYICI', 'HOPARLÖR', 'MİKROFON', 'KULAKLIK'
    ],
    forest: [
      'ÇAM', 'DAL', 'KÖK', 'KUŞ', 'AYI', 'GÖL', 'MEŞE', 'DERE', 'AĞAÇ', 'YUVA',
      'KAVAK', 'SÖĞÜT', 'LADİN', 'ÇINAR', 'ARDIÇ', 'ORMAN', 'FİDAN', 'BİTKİ', 'ÇİÇEK',
      'TOHUM', 'GÖVDE', 'KABUK', 'KÜTÜK', 'TİLKİ', 'GEYİK', 'DEFNE', 'SEDİR', 'YOSUN',
      'YAPRAK', 'MANTAR', 'SÜMBÜL', 'BAYKUŞ', 'SİNCAP', 'ZEYTİN', 'KOZALAK', 'PAPATYA',
      'AĞAÇLIK', 'PALAMUT', 'KESTANE', 'IHLAMUR', 'KORULUK', 'EĞRELTİ', 'KELEBEK',
      'GELİNCİK', 'YEŞİLLİK', 'KARINCAL', 'GÖLGELİK', 'ORMANLIK'
    ],
    kitchen: [
      'ÇAY', 'TUZ', 'SÜT', 'BAL', 'KAP', 'RAF', 'TAVA', 'OCAK', 'KASE', 'MASA',
      'TOST', 'KAŞIK', 'ÇATAL', 'TABAK', 'CEZVE', 'FIRIN', 'BIÇAK', 'KEPÇE', 'RENDE',
      'TEPSİ', 'DOLAP', 'SOFRA', 'ÖNLÜK', 'BARDAK', 'FİNCAN', 'DEMLİK', 'MUTFAK',
      'SÜZGEÇ', 'SÜRAHİ', 'OKLAVA', 'PEÇETE', 'TEZGAH', 'MİKSER', 'TOSTÇU', 'TENCERE',
      'MERDANE', 'KAVANOZ', 'BULAŞIK', 'HAŞLAMA', 'PİŞİRME', 'BUZDOLAB', 'DONDURUC',
      'KIZARTMA', 'KAŞIKLIK', 'TABAKLIK', 'BULAŞIKL', 'ÇORBALIK'
    ]
  }
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PATTERNS_5X5 = [
  [4, 5, 5, 5, 6],
  [5, 5, 5, 5, 5],
  [4, 4, 5, 6, 6],
  [3, 4, 5, 6, 7],
  [5, 6, 7, 7],
  [3, 5, 5, 6, 6],
  [4, 4, 4, 5, 8],
  [3, 4, 6, 6, 6],
  [4, 5, 8, 8],
  [3, 3, 5, 6, 8]
];

const PATTERNS_6X6 = [
  [6, 6, 6, 6, 6, 6],
  [5, 5, 6, 6, 7, 7],
  [4, 5, 6, 6, 7, 8],
  [5, 6, 6, 6, 6, 7],
  [4, 5, 5, 6, 8, 8],
  [4, 5, 6, 7, 7, 7],
  [5, 5, 5, 6, 7, 8],
  [4, 4, 6, 7, 7, 8],
  [3, 5, 6, 7, 7, 8],
  [3, 6, 6, 6, 7, 8],
  [3, 4, 6, 7, 8, 8],
  [4, 4, 5, 7, 8, 8]
];

function pickUniqueWordset(pool, size, patterns, usedSets, rng) {
  const byLen = { 3: [], 4: [], 5: [], 6: [], 7: [], 8: [] };
  for (const w of pool) {
    if (byLen[w.length]) byLen[w.length].push(w);
  }

  for (let attempt = 0; attempt < 180; attempt++) {
    const pat = patterns[(attempt + Math.floor(rng() * patterns.length)) % patterns.length];
    const usedWords = new Set();
    const chosen = [];
    let ok = true;

    for (const len of pat) {
      const candidates = (byLen[len] || []).filter((w) => !usedWords.has(w));
      if (!candidates.length) {
        ok = false;
        break;
      }
      const word = candidates[Math.floor(rng() * candidates.length)];
      usedWords.add(word);
      chosen.push(word);
    }

    if (!ok) continue;
    const sum = chosen.reduce((acc, w) => acc + w.length, 0);
    if (sum !== size * size) continue;

    const sig = chosen.slice().sort().join('|');
    if (usedSets.has(sig)) continue;
    usedSets.add(sig);
    return chosen;
  }

  return null;
}

function build135Pack(lang) {
  const base = HANDCRAFTED_LEVELS[lang] || HANDCRAFTED_LEVELS.ru;
  const banks = THEME_BANKS[lang] || THEME_BANKS.ru;
  const levels = base.map((lvl) => ({ ...lvl, words: [...lvl.words] }));
  const usedSets = new Set(levels.map((l) => l.words.slice().sort().join('|')));

  const TARGET_LEVELS = 135;
  for (let id = levels.length + 1; id <= TARGET_LEVELS; id++) {
    const size = id <= 72 ? 5 : 6;
    const patterns = size === 5 ? PATTERNS_5X5 : PATTERNS_6X6;
    const rng = createRng(hashString(`${lang}_pack135_${id}`));

    // Cycle smoothly across all 18 themes, avoiding consecutive duplicates
    const prevTheme = levels[levels.length - 1]?.theme;
    let themeIdx = (id - 1 + (id > 72 ? 5 : 0)) % THEME_IDS.length;
    if (THEME_IDS[themeIdx] === prevTheme) {
      themeIdx = (themeIdx + 1) % THEME_IDS.length;
    }

    let pickedTheme = THEME_IDS[themeIdx];
    let words = pickUniqueWordset(banks[pickedTheme] || [], size, patterns, usedSets, rng);

    // Fallback to another theme if current theme's combinations were exhausted
    if (!words) {
      for (let offset = 1; offset < THEME_IDS.length; offset++) {
        const altTheme = THEME_IDS[(themeIdx + offset) % THEME_IDS.length];
        if (altTheme === prevTheme) continue;
        words = pickUniqueWordset(banks[altTheme] || [], size, patterns, usedSets, rng);
        if (words) {
          pickedTheme = altTheme;
          break;
        }
      }
    }

    if (!words) {
      throw new Error(`Could not compose unique level ${id} for ${lang}`);
    }

    levels.push({ id, size, theme: pickedTheme, words });
  }

  return levels;
}

export const LEVEL_PACKS = {
  ru: build135Pack('ru'),
  en: build135Pack('en'),
  tr: build135Pack('tr')
};

const EXTRA_COMMON_WORDS = {
  ru: [
    'СОН', 'МИР', 'ЛЕС', 'САД', 'ЧАЙ', 'СОК', 'СУП', 'СЫР', 'МЕД', 'ЛЕД', 'ЖАР', 'ДЫМ',
    'ЛУЧ', 'ЗОВ', 'РОД', 'БОЙ', 'ГОЛ', 'БЕГ', 'ШАГ', 'ПУТЬ', 'КРАЙ', 'ПОЛЕ', 'ГОРА', 'НЕБО',
    'ЗВУК', 'СВЕТ', 'ТЕНИ', 'ТЕНЬ', 'ДЕНЬ', 'НОЧЬ', 'УТРО', 'ЛЕТО', 'ЗИМА', 'ОСЕНЬ', 'ВЕСНА',
    'РОЗА', 'ЛИПА', 'КЛЕН', 'ЕЛЬ', 'ИВА', 'МАК', 'РОЖЬ', 'ОВЕС', 'ЛУГ', 'БОР', 'МОХ', 'ТОПЬ',
    'ДРУГ', 'БРАТ', 'МАМА', 'ПАПА', 'ДЕД', 'СЫН', 'ДОЧЬ', 'ВНУК', 'ГОСТЬ', 'ЛЮДИ', 'ДЕТИ',
    'РУКА', 'НОГА', 'ГЛАЗ', 'УХО', 'НОС', 'РОТ', 'ЗУБ', 'ЛОБ', 'ЩЕКА', 'СЕРДЦЕ', 'ДУША',
    'СТОЛ', 'ОКНО', 'ДВЕРЬ', 'КРЫША', 'СТЕНА', 'КЛЮЧ', 'ЗАМОК', 'КНИГА', 'ЛИСТ', 'ПЕРО',
    'СЛОВО', 'БУКВА', 'МЫСЛЬ', 'ИДЕЯ', 'ТАЙНА', 'СКАЗКА', 'ЧУДО', 'СИЛА', 'ВОЛЯ', 'СМЕХ',
    'РЫБА', 'УТКА', 'ГУСЬ', 'КОЗА', 'ОВЦА', 'КОНЬ', 'СЛОН', 'ТИГР', 'ЗУБР', 'ЛОСЬ', 'ЕНОТ',
    'КРОТ', 'МЫШЬ', 'КРЫСА', 'ОРЕЛ', 'СОВА', 'АИСТ', 'ЧАЙКА', 'ГРАЧ', 'ВОРОН', 'СОКОЛ',
    'ЗЕРНО', 'МУКА', 'СОЛЬ', 'ПЕРЕЦ', 'САХАР', 'МАСЛО', 'ТВОРОГ', 'БЛИН', 'ПИЦЦА', 'ПАСТА',
    'МОСТ', 'ДВОР', 'УЛИЦА', 'ШКОЛА', 'БАНК', 'ПОЧТА', 'ЛАВКА', 'БАЗАР', 'РЫНОК', 'ЛАГЕРЬ',
    'КАТЕР', 'ЛОДКА', 'ПАРУС', 'ЯКОРЬ', 'МАЯК', 'ПРИЧАЛ', 'БЕРЕГ', 'ПЛЯЖ', 'ПЕСОК', 'КАМЕНЬ',
    'ВЕТКА', 'КОРА', 'ПЕНЬ', 'КУСТ', 'ТРАВА', 'ЦВЕТОК', 'ЯГОДА', 'ОРЕХ', 'ШИШКА', 'ЖЕЛУДЬ'
  ],
  en: [
    'SUN', 'SKY', 'AIR', 'ICE', 'FIRE', 'WIND', 'RAIN', 'SNOW', 'STAR', 'MOON', 'ROCK', 'SAND',
    'SOIL', 'LEAF', 'ROOT', 'BARK', 'SEED', 'ROSE', 'LILY', 'FERN', 'MOSS', 'HERB', 'CORN',
    'BIRD', 'FISH', 'FROG', 'BEAR', 'DEER', 'DUCK', 'GOAT', 'LION', 'WOLF', 'HARE', 'CROW',
    'HAWK', 'SWAN', 'OWLS', 'BEES', 'ANTS', 'MICE', 'RATS', 'CATS', 'DOGS', 'PIGS', 'COWS',
    'FOOD', 'MEAL', 'CAKE', 'TART', 'ROLL', 'RICE', 'MEAT', 'PORK', 'BEEF', 'SALT', 'HERB',
    'PEAS', 'BEANS', 'CORN', 'OATS', 'JUICE', 'TEA', 'SODA', 'WINE', 'BEER', 'JAM', 'PIE',
    'HOME', 'ROOM', 'HALL', 'DOOR', 'WALL', 'ROOF', 'YARD', 'GATE', 'PATH', 'ROAD', 'LANE',
    'BOOK', 'PAGE', 'WORD', 'TEXT', 'NOTE', 'LINE', 'SIGN', 'CARD', 'GIFT', 'RING', 'GOLD',
    'COIN', 'CASH', 'TIME', 'HOUR', 'WEEK', 'YEAR', 'DAWN', 'DUSK', 'NOON', 'DARK', 'GLOW',
    'HAND', 'FOOT', 'HEAD', 'FACE', 'EYES', 'EARS', 'NOSE', 'HAIR', 'MIND', 'SOUL', 'LIFE',
    'LOVE', 'HOPE', 'JOY', 'SMILE', 'LAUGH', 'GAME', 'PLAY', 'TEAM', 'GOAL', 'RACE', 'JUMP',
    'BOAT', 'SHIP', 'SAIL', 'PORT', 'WAVE', 'TIDE', 'LAKE', 'POND', 'HILL', 'PEAK', 'CAVE',
    'BLUE', 'RED', 'PINK', 'DARK', 'WARM', 'COOL', 'FAST', 'SLOW', 'GOOD', 'NICE', 'FINE'
  ],
  tr: [
    'GÜN', 'GÖK', 'SU', 'KAR', 'BUZ', 'SIS', 'ÇİĞ', 'YEL', 'TAŞ', 'KUM', 'DAĞ', 'OVA',
    'GÖL', 'ÇAY', 'YOL', 'HAN', 'KÖY', 'EV', 'ODA', 'CAM', 'ÇAT', 'DÜŞ', 'SÖZ', 'SES',
    'IŞIK', 'RENK', 'YAZI', 'KİTAP', 'KALEM', 'KAĞIT', 'SIRA', 'OKUL', 'DERS', 'SINIF',
    'ANNE', 'BABA', 'DEDE', 'NİNE', 'ABLA', 'ABİ', 'DOST', 'AİLE', 'ÇOCUK', 'BEBEK', 'GENÇ',
    'ELMA', 'ARMUT', 'ERİK', 'ÜZÜM', 'İNCİR', 'AYVA', 'NAR', 'DUT', 'MUZ', 'BAL', 'SÜT',
    'ET', 'TUZ', 'UN', 'YAĞ', 'ÇORBA', 'BÖREK', 'SİMİT', 'POĞAÇA', 'KEK', 'PASTA', 'TATLI',
    'KEDİ', 'KÖPEK', 'KUŞ', 'AT', 'İT', 'KOYUN', 'KEÇİ', 'İNEK', 'HOROZ', 'TAVUK', 'ÖRDEK',
    'KAZ', 'KURT', 'AYI', 'ASLAN', 'KAPLAN', 'FİL', 'MAYMUN', 'BÖCEK', 'ARI', 'SİNEK',
    'BAŞ', 'GÖZ', 'KULAK', 'BURUN', 'AĞIZ', 'DİŞ', 'EL', 'KOL', 'AYAK', 'BACAK', 'KALP',
    'CAN', 'KAN', 'RUH', 'AKIL', 'FİKİR', 'BİLGİ', 'SEVGİ', 'UMUT', 'NEŞE', 'GÜLÜŞ', 'OYUN',
    'MAÇ', 'GOL', 'TOP', 'KOŞU', 'YÜZME', 'KAYAK', 'DENİZ', 'DALGA', 'KAYA', 'ADA', 'GEMİ',
    'YAT', 'KAYIK', 'KÜREK', 'AĞ', 'OLTA', 'ORMAN', 'AĞAÇ', 'DAL', 'YAPRAK', 'ÇİÇEK', 'GÜL',
    'LALE', 'SARI', 'MAVİ', 'YEŞİL', 'AL', 'AK', 'KARA', 'MOR', 'GRİ', 'SİYAH', 'BEYAZ'
  ]
};

// Build fast lookup sets for bonus words across all packs and common vocabulary
const BONUS_SETS = {};
for (const lang of ['ru', 'en', 'tr']) {
  const set = new Set();
  for (const w of EXTRA_COMMON_WORDS[lang]) {
    if (w.length >= 3) set.add(w);
  }
  for (const themeWords of Object.values(THEME_BANKS[lang])) {
    for (const w of themeWords) {
      if (w.length >= 3) set.add(w);
    }
  }
  for (const lvl of LEVEL_PACKS[lang]) {
    for (const w of lvl.words) {
      if (w.length >= 3) set.add(w);
    }
  }
  BONUS_SETS[lang] = set;
}

export function isValidBonusWord(lang, word) {
  if (!word || word.length < 3) return false;
  return BONUS_SETS[lang]?.has(word) ?? false;
}

const DAILY_PUZZLES = {
  ru: [
    { theme: 'nature', spotlight: 'РАССВЕТ', words: ['РАССВЕТ', 'ЗЕЛЕНЬ', 'СОСНА', 'РЕКА', 'ДУБ'] },
    { theme: 'space', spotlight: 'ПЛАНЕТА', words: ['ПЛАНЕТА', 'ОРБИТА', 'ЗЕМЛЯ', 'ЛУНА', 'МИР'] },
    { theme: 'food', spotlight: 'ВИТАМИН', words: ['ВИТАМИН', 'АНАНАС', 'БАНАН', 'КИВИ', 'СОК'] },
    { theme: 'sea', spotlight: 'КОРАБЛЬ', words: ['КОРАБЛЬ', 'ОСТРОВ', 'ВОЛНА', 'МОРЕ', 'КИТ'] },
    { theme: 'music', spotlight: 'МЕЛОДИЯ', words: ['МЕЛОДИЯ', 'ГИТАРА', 'ПЕСНЯ', 'НОТА', 'ХОР'] },
    { theme: 'animals', spotlight: 'МЕДВЕДЬ', words: ['МЕДВЕДЬ', 'СОБАКА', 'БЕЛКА', 'ЛИСА', 'КОТ'] },
    { theme: 'city', spotlight: 'СТОЛИЦА', words: ['СТОЛИЦА', 'ФОНТАН', 'ТЕАТР', 'ПАРК', 'ДОМ'] }
  ],
  en: [
    { theme: 'nature', spotlight: 'HORIZON', words: ['HORIZON', 'MEADOW', 'RIVER', 'TREE', 'SUN'] },
    { theme: 'space', spotlight: 'ECLIPSE', words: ['ECLIPSE', 'GALAXY', 'ORBIT', 'MOON', 'SKY'] },
    { theme: 'food', spotlight: 'BROWNIE', words: ['BROWNIE', 'WAFFLE', 'MANGO', 'CAKE', 'TEA'] },
    { theme: 'sea', spotlight: 'DOLPHIN', words: ['DOLPHIN', 'ISLAND', 'CORAL', 'WAVE', 'SEA'] },
    { theme: 'music', spotlight: 'HARMONY', words: ['HARMONY', 'GUITAR', 'PIANO', 'SONG', 'POP'] },
    { theme: 'animals', spotlight: 'GIRAFFE', words: ['GIRAFFE', 'MONKEY', 'TIGER', 'WOLF', 'FOX'] },
    { theme: 'city', spotlight: 'CAPITAL', words: ['CAPITAL', 'BRIDGE', 'PLAZA', 'CAFE', 'BUS'] }
  ],
  tr: [
    { theme: 'nature', spotlight: 'GÖKYÜZÜ', words: ['GÖKYÜZÜ', 'YAPRAK', 'ORMAN', 'DERE', 'GÖL'] },
    { theme: 'space', spotlight: 'GEZEGEN', words: ['GEZEGEN', 'YILDIZ', 'GÜNEŞ', 'UZAY', 'GÖK'] },
    { theme: 'food', spotlight: 'BAKLAVA', words: ['BAKLAVA', 'PEYNİR', 'KİRAZ', 'ELMA', 'BAL'] },
    { theme: 'sea', spotlight: 'OKYANUS', words: ['OKYANUS', 'KORSAN', 'DALGA', 'GEMİ', 'KUM'] },
    { theme: 'music', spotlight: 'SENFONİ', words: ['SENFONİ', 'KONSER', 'ŞARKI', 'NOTA', 'SAZ'] },
    { theme: 'animals', spotlight: 'KELEBEK', words: ['KELEBEK', 'KAPLAN', 'ASLAN', 'KEDİ', 'KUŞ'] },
    { theme: 'city', spotlight: 'BAŞKENT', words: ['BAŞKENT', 'MEYDAN', 'CADDE', 'PARK', 'YOL'] }
  ]
};

export const DAILY_REWARDS = [
  { day: 1, coins: 25, hints: 0 },
  { day: 2, coins: 40, hints: 0 },
  { day: 3, coins: 50, hints: 1 },
  { day: 4, coins: 75, hints: 0 },
  { day: 5, coins: 100, hints: 2 },
  { day: 6, coins: 150, hints: 2 },
  { day: 7, coins: 250, hints: 5 }
];

export function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey() {
  const now = new Date(Date.now() - 86400000);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyLevelConfig(lang, dateKey = getTodayDateKey()) {
  const pool = DAILY_PUZZLES[lang] || DAILY_PUZZLES.ru;
  const seed = hashString(`daily_${lang}_${dateKey}`);
  const picked = pool[seed % pool.length];
  return {
    id: 0,
    isDaily: true,
    dateKey,
    size: 5,
    theme: picked.theme,
    spotlightWord: picked.spotlight,
    words: [...picked.words],
    seed
  };
}

export function getLevelConfig(lang, levelNum) {
  const pack = LEVEL_PACKS[lang] || LEVEL_PACKS.ru;
  if (levelNum >= 1 && levelNum <= pack.length) {
    const base = pack[levelNum - 1];
    return {
      ...base,
      isDaily: false,
      seed: hashString(`${lang}_lvl_${levelNum}`)
    };
  }

  // Endless cycling beyond level 135
  const idx = (levelNum - 1) % pack.length;
  const fallback = pack[idx];
  return {
    ...fallback,
    id: levelNum,
    isDaily: false,
    seed: hashString(`${lang}_endless_${levelNum}`)
  };
}

export function getRankInfo(score) {
  let index = 0;
  for (let i = 0; i < RANK_THRESHOLDS.length; i++) {
    if (score >= RANK_THRESHOLDS[i]) index = i;
  }
  const currentMin = RANK_THRESHOLDS[index];
  const nextMin = index < RANK_THRESHOLDS.length - 1 ? RANK_THRESHOLDS[index + 1] : null;
  const progress = nextMin
    ? Math.min(1, Math.max(0, (score - currentMin) / (nextMin - currentMin)))
    : 1;
  return {
    index,
    currentMin,
    nextMin,
    pointsLeft: nextMin ? Math.max(0, nextMin - score) : 0,
    progress
  };
}
