// Tyczenie po rzędnych: odczyt łaty między punktami albo od repera i wysokości instrumentu.

import { fm, liczbaZTekstu, zeZnakiem } from '../geodezja/geometria';

/**
 * Odczyt łaty w punkcie celu. Rzędne w metrach, odczyt w mm — jak na zakładce Łata.
 * Różnicę rzędnych przeliczamy na mm. Wyżej położony punkt ma mniejszy odczyt:
 * odczyt celu = odczyt źródła + rzędna źródła − rzędna celu.
 */
export function odczytLatyZRzednych(odczytMm: number, rzednaZrodlaM: number, rzednaCeluM: number): number {
  return Math.round(odczytMm + (rzednaZrodlaM - rzednaCeluM) * 1000);
}

/** HI [m] = rzędna repera [m] + odczyt na reperze [mm] przeliczony na metry. */
export function wysokoscInstrumentuM(rzednaReperaM: number, odczytReperaMm: number): number {
  return rzednaReperaM + odczytReperaMm / 1000;
}

/** Odczyt łaty [mm], żeby punkt siedział na rzędnej: odczyt = (HI − rzędna) w milimetrach. */
export function odczytZWysokosciInstrumentu(hiM: number, rzednaPunktuM: number): number {
  return Math.round((hiM - rzednaPunktuM) * 1000);
}

export type SlowoOdchylki = 'za wysoko' | 'za nisko' | 'na rzędnej';

export interface OdchylkaPunktu {
  /** (HI − odczyt) − rzędna projektowa, w mm. Plus = punkt za wysoko. */
  mm: number;
  slowo: SlowoOdchylki;
  tekst: string;
}

/** Odchyłka rzeczywistej wysokości punktu od rzędnej projektowej. */
export function odchylkaPunktu(hiM: number, odczytMm: number, rzednaProjektowaM: number): OdchylkaPunktu {
  const mm = Math.round((hiM - odczytMm / 1000 - rzednaProjektowaM) * 1000);
  const slowo: SlowoOdchylki = mm > 0 ? 'za wysoko' : mm < 0 ? 'za nisko' : 'na rzędnej';
  return { mm, slowo, tekst: `${zeZnakiem(mm, 0)} mm, ${slowo}` };
}

export interface PoleTyczenia {
  /** Wpis użytkownika albo wyliczony odczyt. Puste, gdy jeszcze nie da się liczyć. */
  tekst: string;
  zrodlo: 'wpis' | 'cel' | 'puste';
}

export interface WysokoscInstrumentu {
  /** Metry, trzy miejsca — zgodne z milimetrem na łacie. */
  tekst: string;
  zrodlo: 'wpis' | 'reper' | 'brak';
}

export interface WidokTyczenia {
  a: PoleTyczenia;
  b: PoleTyczenia;
  hi: WysokoscInstrumentu;
  odchylkaA: OdchylkaPunktu | null;
  odchylkaB: OdchylkaPunktu | null;
}

function wpisane(tekst: string): boolean {
  return tekst.trim() !== '';
}

/**
 * Puste okienko dostaje cel. Najpierw z wysokości instrumentu (odczyt = HI − rzędna),
 * a gdy HI nie ma — z drugiego punktu. Wpisana liczba zostaje. Dwa wpisy gaszą cel.
 */
export function tyczeniePoRzednych(dane: {
  rzednaA: string;
  rzednaB: string;
  odczytA: string;
  odczytB: string;
  rzednaRepera?: string;
  odczytRepera?: string;
  hi?: string;
}): WidokTyczenia {
  const rzednaRepera = dane.rzednaRepera ?? '';
  const odczytRepera = dane.odczytRepera ?? '';
  const hiWpis = dane.hi ?? '';
  const ra = liczbaZTekstu(dane.rzednaA);
  const rb = liczbaZTekstu(dane.rzednaB);
  const aWpis = wpisane(dane.odczytA);
  const bWpis = wpisane(dane.odczytB);
  const oa = liczbaZTekstu(dane.odczytA);
  const ob = liczbaZTekstu(dane.odczytB);
  const mozna = ra != null && rb != null;

  const hiZWpisu = wpisane(hiWpis) ? liczbaZTekstu(hiWpis) : undefined;
  const rr = liczbaZTekstu(rzednaRepera);
  const ro = liczbaZTekstu(odczytRepera);
  const hiZRepera = wpisane(rzednaRepera) && wpisane(odczytRepera) && rr != null && ro != null
    ? wysokoscInstrumentuM(rr, ro)
    : null;
  const hi = hiZWpisu != null ? hiZWpisu : hiZRepera;
  const hiWidok: WysokoscInstrumentu = hi == null
    ? { tekst: '', zrodlo: 'brak' }
    : { tekst: fm(hi, 3), zrodlo: hiZWpisu != null ? 'wpis' : 'reper' };

  const celZDrugiegoB = !bWpis && aWpis && oa != null && mozna ? odczytLatyZRzednych(oa, ra as number, rb as number) : null;
  const celZDrugiegoA = !aWpis && bWpis && ob != null && mozna ? odczytLatyZRzednych(ob, rb as number, ra as number) : null;
  const celA = !aWpis && hi != null && ra != null ? odczytZWysokosciInstrumentu(hi, ra) : celZDrugiegoA;
  const celB = !bWpis && hi != null && rb != null ? odczytZWysokosciInstrumentu(hi, rb) : celZDrugiegoB;

  const pole = (wpis: string, jestWpis: boolean, cel: number | null): PoleTyczenia => {
    if (jestWpis) return { tekst: wpis, zrodlo: 'wpis' };
    if (cel != null) return { tekst: fm(cel, 0), zrodlo: 'cel' };
    return { tekst: '', zrodlo: 'puste' };
  };

  const odchylka = (jestWpis: boolean, odczyt: number | undefined, rzedna: number | undefined) => {
    if (!jestWpis || odczyt == null || rzedna == null || hi == null) return null;
    return odchylkaPunktu(hi, odczyt, rzedna);
  };

  return {
    a: pole(dane.odczytA, aWpis, celA),
    b: pole(dane.odczytB, bWpis, celB),
    hi: hiWidok,
    odchylkaA: odchylka(aWpis, oa, ra),
    odchylkaB: odchylka(bWpis, ob, rb),
  };
}
