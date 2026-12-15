// Baza ustawień stołu – osobno dla każdej warstwy, zostaje po zamknięciu aplikacji.

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FABRYCZNE_STOLU,
  bazyZZapisu,
  type BazaWarstwyStolu,
  type IdWarstwyStolu,
} from '../utils/ustawieniaStolu';

export const KLUCZ_USTAWIEN_STOLU = '@mma:ustawieniaStolu';

interface UstawieniaStoluStore {
  bazy: Record<IdWarstwyStolu, BazaWarstwyStolu>;
  wczytane: boolean;
  zaladuj: () => Promise<void>;
  zapisz: (id: IdWarstwyStolu, baza: BazaWarstwyStolu) => Promise<void>;
  przywrocFabryczne: (id: IdWarstwyStolu) => Promise<void>;
}

async function zapiszWszystkie(bazy: Record<IdWarstwyStolu, BazaWarstwyStolu>) {
  await AsyncStorage.setItem(KLUCZ_USTAWIEN_STOLU, JSON.stringify(bazy));
}

export const useUstawieniaStoluStore = create<UstawieniaStoluStore>((set, get) => ({
  bazy: FABRYCZNE_STOLU,
  wczytane: false,

  zaladuj: async () => {
    try {
      const json = await AsyncStorage.getItem(KLUCZ_USTAWIEN_STOLU);
      set({ bazy: json ? bazyZZapisu(JSON.parse(json)) : FABRYCZNE_STOLU, wczytane: true });
    } catch {
      set({ bazy: FABRYCZNE_STOLU, wczytane: true });
    }
  },

  zapisz: async (id, baza) => {
    const bazy = { ...get().bazy, [id]: baza };
    set({ bazy });
    await zapiszWszystkie(bazy);
  },

  przywrocFabryczne: async (id) => {
    const bazy = { ...get().bazy, [id]: FABRYCZNE_STOLU[id] };
    set({ bazy });
    await zapiszWszystkie(bazy);
  },
}));
