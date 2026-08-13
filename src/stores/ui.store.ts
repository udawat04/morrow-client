import { create } from "zustand";

interface UIStore {
  globalBusy: boolean;
  setGlobalBusy: (busy: boolean) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  globalBusy: false,
  setGlobalBusy: (globalBusy) => set({ globalBusy }),
}));
