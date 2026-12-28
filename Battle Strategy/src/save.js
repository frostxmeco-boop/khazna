const KEY = 'battle-strategy-v1', base = { stars: {}, dinars: 0, meta: {}, commander: 'rider', bestWave: 0, sound: true, seen: false };
export const save = { ...base };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* التخزين غير متاح */ }
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* نكمل بلا حفظ */ } };
export const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
