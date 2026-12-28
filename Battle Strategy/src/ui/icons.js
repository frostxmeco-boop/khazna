// أيقونات خطية بسيطة، المفتاح هو الرمز المستخدم في ملفات البيانات.
const I = {
  '🪙': '<circle cx="12" cy="12" r="8.5" fill="#e2b94f" stroke="#8d6a1f"/><path d="M12 7l1.5 3.5L17 12l-3.500 1.500L12 17l-1.500-3.500L7 12l3.500-1.500z" fill="#8d6a1f" stroke="none"/>',
  '🌾': '<path d="M12 22V6" /><path d="M12 7c-3-1-3-4 0-6 3 2 3 5 0 6zM12 12c-4 0-5-2-5-5 3 0 5 2 5 5zM12 12c4 0 5-2 5-5-3 0-5 2-5 5zM12 17c-4 0-5-2-5-5 3 0 5 2 5 5zM12 17c4 0 5-2 5-5-3 0-5 2-5 5z" fill="#d9b04a"/>',
  '🧱': '<path d="M3 6h18v13H3zM3 10.500h18M3 15h18M9 6v4.500M15 10.500V15M9 15v4"  fill="#b0683d"/>',
  '🏹': '<path d="M6 3c9 2 13 6 15 15M6 3l15 15" fill="none"/><path d="M4 20L16 8M16 8h-5M16 8v5" fill="none"/>',
  '🐎': '<path d="M5 21c0-6 1-9 4-12l1-6 3 3c4 1 6 4 7 8l-3 2-4-2c0 3 2 4 2 7z" fill="#9b683f"/>',
  '✴️': '<path d="M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" fill="#a9afb1"/>',
  '🛠️': '<path d="M4 20L14 10M12 6l4-3 5 5-3 4z" fill="#a9afb1"/>',
  '🛡️': '<path d="M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z" fill="#1f6b57"/><circle cx="12" cy="12" r="4.500" fill="#e2b94f"/>',
  '🗡️': '<path d="M20 3l-1 5L9 18l-3-3L16 5zM4 14l6 6M6 18l-3 3" fill="#cfd4d5"/>',
  '💰': '<path d="M9 7h6c5 4 6 8 5 12-1 3-15 3-16 0-1-4 0-8 5-12zM8 3h8l-1 4H9z" fill="#a5743f"/>',
  '⛺': '<path d="M12 4L2 20h20zM12 4v16M12 11l-3 9M12 11l3 9" fill="#c9a26a"/>',
  '🧪': '<path d="M9 2h6v5l4 9c1 4-1 6-3 6H8c-2 0-4-2-3-6l4-9z" fill="#6ea08c"/>',
  '🔥': '<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 3-7 1 2 2 2 2 3 2-3 2-6 2-9z" fill="#e0702a"/>',
  '🏰': '<path d="M3 21V7h3v3h3V5h6v5h3V7h3v14zM10 21v-5h4v5" fill="#c0a16d"/>',
  '📯': '<path d="M3 15c6 0 10-3 15-9l3 9c-6 1-9 6-15 5z" fill="#dcb765"/>',
  star: '<path d="M12 2l3 7 7 .6-5.400 4.700 1.700 7.200L12 17.600 5.700 21.500l1.700-7.200L2 9.600 9 9z" fill="currentColor" stroke="none"/>',
  lock: '<path d="M6 11h12v10H6zM8 11V8a4 4 0 018 0v3" fill="#77654c"/>',
  crown: '<path d="M3 19V8l5 4 4-7 4 7 5-4v11z" fill="#e2b94f"/>',
};
export const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="#2a1a0e" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${I[k] || ''}</svg>`;
