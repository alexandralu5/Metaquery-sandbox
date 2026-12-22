import { createJSONStorage, type StateStorage } from 'zustand/middleware';

// Браузер может запретить localStorage или исчерпать квоту. Песочница при этом продолжает работать.
const storage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      // Данные останутся в памяти до закрытия вкладки.
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      // Удалять нечего.
    }
  },
};

export function safeStorage<T>() {
  return createJSONStorage<T>(() => storage);
}
