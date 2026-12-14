// Tyczenie po rzędnych: drugi odczyt łaty, żeby utrzymać rzędne projektowe.

import { fm, liczbaZTekstu } from '../geodezja/geometria';

/**
 * Odczyt łaty w punkcie celu. Rzędne w metrach, odczyt w mm — jak na zakładce Łata.
 * Różnicę rzędnych przeliczamy na mm. Wyżej położony punkt ma mniejszy odczyt:
 * odczyt celu = odczyt źródła + rzędna źródła − rzędna celu.
 */
export function odczytLatyZRzednych(odczytMm: number, rzednaZrodlaM: number, rzednaCeluM: number): number {
  return Math.round(odczytMm + (rzednaZrodlaM - rzednaCeluM) * 1000);
}

export interface PoleTyczenia {
  /** Wpis użytkownika albo wyliczony odczyt. Puste, gdy jeszcze nie da się liczyć. */
  tekst: string;
  zrodlo: 'wpis' | 'cel' | 'puste';
}

/** Jedno puste okienko dostaje cel. Wpisana liczba zostaje. Dwa wpisy gaszą wyliczenie. */
export function tyczeniePoRzednych(dane: {
  rzednaA: string;
  rzednaB: string;
  odczytA: string;
  odczytB: string;
}): { a: PoleTyczenia; b: PoleTyczenia } {
  const ra = liczbaZTekstu(dane.rzednaA);
  const rb = liczbaZTekstu(dane.rzednaB);
  const aWpis = dane.odczytA.trim() !== '';
  const bWpis = dane.odczytB.trim() !== '';
  const oa = liczbaZTekstu(dane.odczytA);
  const ob = liczbaZTekstu(dane.odczytB);
  const mozna = ra != null && rb != null;
  const celB = !bWpis && aWpis && oa != null && mozna ? odczytLatyZRzednych(oa, ra, rb) : null;
  const celA = !aWpis && bWpis && ob != null && mozna ? odczytLatyZRzednych(ob, rb, ra) : null;
  const pole = (wpis: string, jestWpis: boolean, cel: number | null): PoleTyczenia => {
    if (jestWpis) return { tekst: wpis, zrodlo: 'wpis' };
    if (cel != null) return { tekst: fm(cel, 0), zrodlo: 'cel' };
    return { tekst: '', zrodlo: 'puste' };
  };
  return { a: pole(dane.odczytA, aWpis, celA), b: pole(dane.odczytB, bWpis, celB) };
}
