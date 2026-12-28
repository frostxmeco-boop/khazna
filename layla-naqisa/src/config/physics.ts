export const PHYSICS = {
  rate: 60,            // خطوات في الثانية، ثابتة مهما كانت سرعة الرسم
  maxSteps: 6,         // أقصى خطوات في الإطار الواحد، حتى لا تتراكم على جهاز بطيء
  gravity: 9.81,
  prediction: 2,       // أمتار يتوقع فيها الاصطدام مسبقاً، وبدونه تخترق الأشياء السريعة الرمل
  groundFriction: 0.9,
  maxDropped: 40,      // أقصى عدد للمجسمات التجريبية
};
// المجسمات التجريبية: الكثافة كغم/م³، والارتداد من 0 إلى 1
export const PROPS = {
  crate: { label: 'صندوق خشب', density: 350, friction: 0.7, bounce: 0.05 },
  jar: { label: 'قمقم نحاس', density: 1400, friction: 0.45, bounce: 0.25 },
  stone: { label: 'حجر', density: 2400, friction: 0.85, bounce: 0.02 },
};
export type PropKind = keyof typeof PROPS;
