// قصة خيالية. المدن والبيئات والشعوب إلهام فقط، ولا شخصيات أو معارك حقيقية.
// ai: income مضاعف دخل العدو، weights ميله للأدوار.
export const PEOPLES = {
  player: { name: 'مملكتك',        main: '#1f6b57', dark: '#134438', trim: '#e2b94f', skin: '#b98558', hat: 'turban', shield: 'round' },
  desert: { name: 'قبائل البادية',  main: '#8a3b2a', dark: '#5c251a', trim: '#e8cfa0', skin: '#a87449', hat: 'wrap',   shield: 'round' },
  iraq:   { name: 'أهل السواد',     main: '#5a4a86', dark: '#3a2f5a', trim: '#d8c48a', skin: '#b98558', hat: 'cone',   shield: 'round' },
  rum:    { name: 'جند الروم',      main: '#9c2f45', dark: '#661c2c', trim: '#e6c766', skin: '#d2a27c', hat: 'crest',  shield: 'oval' },
  nile:   { name: 'حامية النيل',    main: '#2f5f8c', dark: '#1d3d5c', trim: '#ecdcae', skin: '#94623d', hat: 'cap',    shield: 'oval' },
  persia: { name: 'فرسان الهضبة',   main: '#7a2f7a', dark: '#4d1c4e', trim: '#f0cd6a', skin: '#c08d62', hat: 'plume',  shield: 'round' },
};

export const LEVELS = [
  { city: 'تيماء',    region: 'الجزيرة العربية', lon: 38.5, lat: 27.6, biome: 'oasis',   people: 'desert', income: 0.8,  hp: 1500, par: 120,  maxEra: 0, w: { inf: 4, spear: 1, arch: 2 },            trait: null, note: 'واحة صغيرة. تعلّم التجنيد والتقدم.' },
  { city: 'نجران',    region: 'الجزيرة العربية', lon: 44.2, lat: 17.5, biome: 'desert',  people: 'desert', income: 1.15, hp: 2000, par: 150,  maxEra: 1, w: { inf: 2, spear: 1, arch: 2, cav: 5 },    trait: 'sand', note: 'العدو يحب الخيل: جهّز الرمّاحة.' },
  { city: 'الحيرة',   region: 'العراق',          lon: 44.4, lat: 31.5, biome: 'river',   people: 'iraq',   income: 1.35, hp: 2500, par: 180, maxEra: 1, w: { inf: 4, spear: 3, arch: 3, cav: 1 },    trait: 'ford', note: 'مخاضة في الوسط تبطئ كل من يعبرها.' },
  { city: 'المدائن',  region: 'العراق',          lon: 44.6, lat: 33.9, biome: 'river',   people: 'persia', income: 1.45, hp: 3000, par: 190, maxEra: 2, w: { inf: 2, spear: 2, arch: 2, cav: 2, heavy: 4 }, trait: 'ford', note: 'فرسان مدرعون يحرسون الإيوان.' },
  { city: 'بُصرى',    region: 'الشام',           lon: 36.5, lat: 32.0, biome: 'hills',   people: 'rum',    income: 1.5,  hp: 3400, par: 210, maxEra: 2, w: { inf: 5, spear: 3, arch: 2, cav: 1 },    trait: 'hills', note: 'التلال تزيد مدى الرماة.' },
  { city: 'دمشق',     region: 'الشام',           lon: 36.3, lat: 34.4, biome: 'hills',   people: 'rum',    income: 1.4, hp: 3600, par: 230, maxEra: 2, w: { inf: 3, spear: 3, arch: 4, naft: 4 },   trait: 'hills', tower: 2, note: 'أسوار عالية وأبراج: ركّز على الحصار.' },
  { city: 'الفرما',   region: 'مصر',             lon: 33.0, lat: 31.1, biome: 'nile',    people: 'nile',   income: 1.65,  hp: 3900, par: 240, maxEra: 3, w: { inf: 2, spear: 2, arch: 5, naft: 3 },   trait: 'ford', note: 'رماة كثيرون: الفرسان مفتاحك.' },
  { city: 'بابليون',  region: 'مصر',             lon: 30.9, lat: 29.2, biome: 'nile',    people: 'nile',   income: 1.4, hp: 3600, par: 260, maxEra: 3, w: { inf: 4, spear: 3, arch: 4, treb: 2 },   trait: null, tower: 3, note: 'حصن منيع عند النيل.' },
  { city: 'نهاوند',   region: 'بلاد فارس',       lon: 48.8, lat: 35.0, biome: 'mountain',people: 'persia', income: 1.85, hp: 4600, par: 260, maxEra: 3, w: { spear: 1, arch: 2, cav: 5, heavy: 5 },  trait: 'snow', note: 'ثلوج الجبال تبطئ الجميع.' },
  { city: 'إصطخر',    region: 'بلاد فارس',       lon: 53.0, lat: 29.9, biome: 'mountain',people: 'persia', income: 1.5,  hp: 4600, par: 300, maxEra: 3, w: { inf: 2, spear: 3, arch: 3, naft: 3, heavy: 5, treb: 2 }, trait: null, tower: 3, note: 'المعركة الأخيرة: كل الأسلحة على الميدان.' },
];

export const TRAITS = {
  sand:  { name: 'رمال عميقة', text: 'الخيل أبطأ 15%' },
  ford:  { name: 'مخاضة', text: 'العبور في الوسط أبطأ 45%' },
  hills: { name: 'تلال', text: 'مدى الرماة أطول 15%' },
  snow:  { name: 'ثلوج', text: 'الحركة أبطأ 12%' },
};

export const COMMANDERS = [
  { id: 'rider',  name: 'سيف البادية',  title: 'قائد الخيل',  need: 0,  icon: '🐎', perk: 'الفرسان أقوى 20%', mods: { dmg: { cav: .2, heavy: .2 } }, skill: { id: 'riders', name: 'كتيبة الفرسان', icon: '🐎', cd: 70, tip: 'يصل ثلاثة فرسان فورًا' } },
  { id: 'archer', name: 'نجمة الشام',   title: 'قائدة الرماة', need: 5,  icon: '🏹', perk: 'مدى الرماة أطول 12%', mods: { range: .12 }, skill: { id: 'stakes', name: 'حسك الأرض', icon: '✴️', cd: 55, tip: 'يبطئ الأعداء ويجرحهم 7 ثوانٍ' } },
  { id: 'eng',    name: 'بنّاء القلاع', title: 'مهندس الحصار', need: 12, icon: '🛠️', perk: 'ضرر الحصون +30%', mods: { siege: .3 }, skill: { id: 'repair', name: 'ترميم عاجل', icon: '🧱', cd: 65, tip: 'يعيد 30% من الحصن ويصد المهاجمين' } },
];

// بطاقات يختار اللاعب واحدة من ثلاث عند كل عصر جديد.
export const BOONS = [
  { id: 'b1',  icon: '🐎', name: 'خيل أصيلة',     text: 'ضرر الفرسان +30%', mods: { dmg: { cav: .3, heavy: .3 } } },
  { id: 'b2',  icon: '🏹', name: 'أوتار دمشقية',   text: 'مدى الرماة +15% وضررهم +15%', mods: { range: .15, dmg: { arch: .15 } } },
  { id: 'b3',  icon: '🛡️', name: 'تروس متينة',     text: 'صحة المشاة والرمّاحة +30%', mods: { hp: { inf: .3, spear: .3 } } },
  { id: 'b4',  icon: '🗡️', name: 'فولاذ جيد',       text: 'ضرر المشاة والرمّاحة +30%', mods: { dmg: { inf: .3, spear: .3 } } },
  { id: 'b5',  icon: '🪙', name: 'طريق البخور',    text: 'دخل الذهب +25%', mods: { gold: .25 } },
  { id: 'b6',  icon: '🌾', name: 'موسم خصب',       text: 'دخل الطعام +35%', mods: { food: .35 } },
  { id: 'b7',  icon: '💰', name: 'غنائم وفيرة',    text: 'ذهب الانتصار على الوحدات +40%', mods: { loot: .4 } },
  { id: 'b8',  icon: '⛺', name: 'معسكر منظم',     text: 'التجنيد أسرع 35%', mods: { train: .35 } },
  { id: 'b9',  icon: '🧪', name: 'بيمارستان ميداني', text: 'جنودك يتعافون ببطء', mods: { regen: .012 } },
  { id: 'b10', icon: '🔥', name: 'خلطة النفّاطين', text: 'ضرر النفط والحصار +40%', mods: { dmg: { naft: .4, treb: .4, ram: .4 }, siege: .15 } },
  { id: 'b11', icon: '🏰', name: 'بنّاؤون مهرة',   text: 'يرمم 35% من الحصن وضرر الأبراج +50%', mods: { tower: .5 }, heal: .35 },
  { id: 'b12', icon: '📯', name: 'نفير متواصل',    text: 'أوامر القائد تجهز أسرع 30%', mods: { cdr: .3 } },
];

// تطويرات دائمة تُشترى بالدنانير.
export const META = [
  { id: 'gold',  icon: '🪙', name: 'بيت المال',   text: 'دخل الذهب +5%', mods: { gold: .05 } },
  { id: 'food',  icon: '🌾', name: 'المخازن',     text: 'دخل الطعام +6%', mods: { food: .06 } },
  { id: 'foot',  icon: '🛡️', name: 'تدريب المشاة', text: 'صحة المشاة والرمّاحة +5%', mods: { hp: { inf: .05, spear: .05 } } },
  { id: 'shot',  icon: '🏹', name: 'ميدان الرماية', text: 'ضرر الرماة والنفّاطين +5%', mods: { dmg: { arch: .05, naft: .05 } } },
  { id: 'horse', icon: '🐎', name: 'الإسطبلات',   text: 'صحة الفرسان وضررهم +4%', mods: { hp: { cav: .04, heavy: .04 }, dmg: { cav: .04, heavy: .04 } } },
  { id: 'fort',  icon: '🏰', name: 'التحصينات',   text: 'صحة الحصن +8%', mods: { base: .08 } },
];
export const META_MAX = 6;
export const metaCost = l => 60 + l * 55;
