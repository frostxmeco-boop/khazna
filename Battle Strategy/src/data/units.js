// كل أرقام الوحدات هنا. القيم للعصر الأول، وتُضرب في مضاعف العصر.
export const ERAS = [
  { name: 'عصر القوافل', span: 'القرن 7', power: 1, cost: 1, xp: 0 },
  { name: 'عصر الأمصار', span: 'القرنان 8–9', power: 1.8, cost: 1.55, xp: 420 },
  { name: 'عصر النفط والنار', span: 'القرنان 10–11', power: 3.1, cost: 2.4, xp: 1500 },
  { name: 'عصر القلاع', span: 'القرنان 12–13', power: 5.2, cost: 3.6, xp: 4200 },
];

// role = السلوك الأساسي. range بالبكسل، cd بالثواني بين الضربات.
export const ROLES = {
  inf:   { hp: 120, dmg: 15, cd: 1.0, range: 40, speed: 46, gold: 40, food: 20, train: 1.3, block: 0.4 },
  spear: { hp: 105, dmg: 13, cd: 1.1, range: 60, speed: 42, gold: 45, food: 20, train: 1.5, vs: { cav: 2.4, heavy: 2.2 }, brace: true },
  arch:  { hp: 60,  dmg: 13, cd: 1.3, range: 235, speed: 44, gold: 55, food: 25, train: 1.8, shot: 'arrow' },
  cav:   { hp: 150, dmg: 20, cd: 1.0, range: 48, speed: 92, gold: 90, food: 45, train: 2.6, charge: 2.6, vs: { arch: 1.6, naft: 1.6, treb: 2 } },
  ram:   { hp: 320, dmg: 24, cd: 1.8, range: 46, speed: 28, gold: 130, food: 40, train: 4, block: 0.8, baseMul: 4.5 },
  heavy: { hp: 270, dmg: 27, cd: 1.15, range: 50, speed: 66, gold: 150, food: 70, train: 3.8, charge: 2.2, armor: 0.25, vs: { inf: 1.3 } },
  naft:  { hp: 75,  dmg: 17, cd: 2.0, range: 165, speed: 42, gold: 130, food: 45, train: 3.4, shot: 'pot', splash: 60, burn: 7 },
  treb:  { hp: 130, dmg: 42, cd: 4.2, range: 470, minRange: 130, speed: 22, gold: 200, food: 60, train: 5, shot: 'stone', splash: 75, baseMul: 2.6 },
};

// وحدات كل عصر: اسم وتجهيز وقدرة.
export const ROSTER = [
  [
    { role: 'inf',   name: 'سيّاف',        tip: 'ترسه الجلدي يصد السهام' },
    { role: 'spear', name: 'رمّاح',        tip: 'يكسر هجوم الخيل' },
    { role: 'arch',  name: 'رامي النبل',   tip: 'يضرب من بعيد، ضعيف في الالتحام' },
    { role: 'cav',   name: 'فارس خفيف',    tip: 'كرّة أولى قوية، يصطاد الرماة' },
    { role: 'ram',   name: 'كبش الحصار',   tip: 'بطيء، يهدم الأسوار' },
  ],
  [
    { role: 'inf',   name: 'جندي الديوان', tip: 'درع زرد وترس خشبي' },
    { role: 'spear', name: 'رمّاح الصف',   tip: 'صف متراص ضد الخيل' },
    { role: 'arch',  name: 'رامي القوس المركّب', tip: 'قوس أقوى ومدى طويل' },
    { role: 'cav',   name: 'فارس الثغور',  tip: 'سريع، كرّة قوية' },
    { role: 'heavy', name: 'فارس التجفاف', tip: 'هو وفرسه مدرّعان' },
  ],
  [
    { role: 'inf',   name: 'مقاتل ديلمي',  tip: 'ترس مزخرف وصمود عالٍ' },
    { role: 'spear', name: 'حامل الحربة',  tip: 'رمح طويل يوقف الفرسان' },
    { role: 'naft',  name: 'نفّاط',         tip: 'قوارير نفط تحرق مجموعة' },
    { role: 'cav',   name: 'غلام خيّال',   tip: 'فارس محترف سريع' },
    { role: 'heavy', name: 'فارس الجوشن',  tip: 'صفائح معدنية ثقيلة' },
  ],
  [
    { role: 'inf',   name: 'حارس القلعة',  tip: 'سيف وترس طويل' },
    { role: 'spear', name: 'حامل القنطارية', tip: 'أشد عدو للفرسان' },
    { role: 'arch',  name: 'رامي الجرخ',   tip: 'قوس آلي نافذ' },
    { role: 'heavy', name: 'فارس النخبة',  tip: 'كرّة تسحق المشاة' },
    { role: 'treb',  name: 'منجنيق الثقل', tip: 'مدى هائل، يحتاج حماية' },
  ],
];

export const UPGRADES = {
  market: { name: 'السوق', icon: '🪙', tip: 'ذهب أكثر', cost: 90, max: 6 },
  farm:   { name: 'المزرعة', icon: '🌾', tip: 'طعام أكثر', cost: 70, max: 6 },
  wall:   { name: 'السور', icon: '🧱', tip: 'يزيد الحصن ويرممه', cost: 110, max: 5 },
  tower:  { name: 'البرج', icon: '🏹', tip: 'رماة يدافعون عن الحصن', cost: 130, max: 5 },
};
