import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types
export interface User {
  id: string;
  email: string;
  name: string;
}

interface AppState {
  user: User | null;
  currentShopId: string | null;
  login: (user: User) => void;
  logout: () => void;
  setCurrentShop: (id: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      currentShopId: null,
      login: (user: User) => set({ user }),
      logout: () => set({ user: null, currentShopId: null }),
      setCurrentShop: (id: string) => set({ currentShopId: id }),
    }),
    {
      name: 'dairybook-storage',
    }
  )
);
