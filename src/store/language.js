// Create a simple store for managing the current language
let currentLanguage = 'en';
const listeners = new Set();

export const languageStore = {
  getLanguage: () => currentLanguage,
  setLanguage: (lang) => {
    currentLanguage = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    listeners.forEach(listener => listener(lang));
  },
  subscribe: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};