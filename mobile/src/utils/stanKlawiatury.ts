// Stan własnej klawiatury liczbowej. Osobny plik, żeby wiersz formularza mógł się do niego podeprzeć bez pętli importów.

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { View, type ScrollView } from 'react-native';

export type PoleKlawiatury = {
  current: { wartosc: string; zmien: (t: string) => void; onGotowe?: () => void };
};

export type AktywnePole = {
  id: string;
  strefa: string;
  pole: PoleKlawiatury;
};

let aktywne: AktywnePole | null = null;
let widokAktywnegoPola: View | null = null;
const sluchacze = new Set<() => void>();
const powiadom = () => sluchacze.forEach((f) => f());

export function subskrybujKlawiature(f: () => void) {
  sluchacze.add(f);
  return () => {
    sluchacze.delete(f);
  };
}

export function aktywnePole(): AktywnePole | null {
  return aktywne;
}

export function ustawAktywnePole(p: AktywnePole | null) {
  aktywne = p;
  if (!p) widokAktywnegoPola = null;
  powiadom();
}

export function ustawWidokAktywnegoPola(v: View | null) {
  widokAktywnegoPola = v;
}

export function zamknijKlawiature() {
  if (!aktywne) return;
  ustawAktywnePole(null);
}

export function useKlawiaturaOtwarta(): boolean {
  return !!useSyncExternalStore(subskrybujKlawiature, aktywnePole, aktywnePole);
}

export function useAktywnaStrefa(): string | null {
  return useSyncExternalStore(subskrybujKlawiature, aktywnePole, aktywnePole)?.strefa ?? null;
}

export function useIdAktywnegoPola(): string | null {
  return useSyncExternalStore(subskrybujKlawiature, aktywnePole, aktywnePole)?.id ?? null;
}

function przewinDoPola(sv: ScrollView | null, zapas: View | null) {
  const wnetrze = sv?.getInnerViewNode?.();
  const cel = widokAktywnegoPola ?? zapas;
  if (!aktywne || !sv || !cel || !wnetrze) return;
  cel.measureLayout(wnetrze, (_x, y) => sv.scrollTo({ y: Math.max(0, y - 8), animated: true }), () => {});
}

/** Strona z formularzem: po otwarciu klawiatury przewija do edytowanego pola. */
export function usePrzewijanieDoDanych() {
  const przewijanie = useRef<ScrollView>(null);
  const dane = useRef<View>(null);
  const id = useIdAktywnegoPola();
  useEffect(() => {
    przewinDoPola(przewijanie.current, dane.current);
  }, [id]);
  return { przewijanie, dane };
}

/** Strona z kilkoma strefami: przewija do pola, a gdy go nie ma – do strefy. */
export function usePrzewijanieDoStref() {
  const przewijanie = useRef<ScrollView>(null);
  const widoki = useRef<Record<string, View | null>>({});
  const id = useIdAktywnegoPola();
  const strefa = useAktywnaStrefa();
  useEffect(() => {
    przewinDoPola(przewijanie.current, strefa ? widoki.current[strefa] : null);
  }, [id, strefa]);
  const widokStrefy = (nazwa: string) => (v: View | null) => {
    widoki.current[nazwa] = v;
  };
  return { przewijanie, widokStrefy };
}
