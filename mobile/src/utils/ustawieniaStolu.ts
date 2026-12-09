// Ustawienia stołu rozkładarki: tamper i wibracja z zapisanej bazy warstwy.

export type IdWarstwyStolu = 'podbudowa' | 'wiazaca' | 'scieralna' | 'sma';

export interface BazaWarstwyStolu {
  tamper: number;
  wibracja: number;
  /** Prędkość bazowa [m/min]. Musi być większa od zera – od niej liczone są stałe. */
  predkosc: number;
  /** Grubość bazowa po zagęszczeniu [cm]. */
  grubosc: number;
  /** Górna granica wibracji tej warstwy [obr./min]. */
  maxWibracja: number;
}

export const WARSTWY_STOLU: { id: IdWarstwyStolu; nazwa: string }[] = [
  { id: 'podbudowa', nazwa: 'Podbudowa' },
  { id: 'wiazaca', nazwa: 'Wiążąca' },
  { id: 'scieralna', nazwa: 'Ścieralna' },
  { id: 'sma', nazwa: 'SMA' },
];

export const FABRYCZNE_STOLU: Record<IdWarstwyStolu, BazaWarstwyStolu> = {
  podbudowa: { tamper: 1250, wibracja: 1400, predkosc: 3.5, grubosc: 10, maxWibracja: 1800 },
  wiazaca: { tamper: 1100, wibracja: 1000, predkosc: 3.5, grubosc: 6, maxWibracja: 1300 },
  scieralna: { tamper: 1000, wibracja: 900, predkosc: 3.5, grubosc: 4, maxWibracja: 1100 },
  sma: { tamper: 950, wibracja: 850, predkosc: 3.5, grubosc: 4, maxWibracja: 850 },
};

export const TAMPER_MIN = 500;
export const TAMPER_MAX_MASZYNY = 1800;
export const WIBRACJA_MIN = 500;
export const WIBRACJA_MAX_MASZYNY = 2200;

export const PREDKOSC_MIN = 1;
export const PREDKOSC_MAX = 7;
export const PREDKOSC_KROK = 0.1;
export const GRUBOSC_MIN = 2;
export const GRUBOSC_MAX = 16;
export const GRUBOSC_KROK = 0.5;

const MNOZNIK_MIN = 0.8;
const MNOZNIK_MAX = 1.2;
const WSPOLCZYNNIK_GRUBOSCI = 0.03;

export interface WynikUstawienStolu {
  tamper: number;
  /** 0, gdy w bazie wibracja jest wyłączona. */
  wibracja: number;
  wibracjaWylaczona: boolean;
  /** Uderzenia tampera na metr: tamper [obr./min] / prędkość [m/min]. */
  uderzeniaNaMetr: number;
  /** Surowy tamper był wyższy niż 1800 obr./min i został zablokowany. */
  ostrzezenieMaksTamper: boolean;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Do pełnych 50, jak na nastawie maszyny. */
export function zaokraglijDo50(val: number): number {
  return Math.round(val / 50) * 50;
}

export function przesunSuwak(wartosc: number, kierunek: -1 | 1, min: number, max: number, krok: number): number {
  const jednostki = Math.round(1 / krok);
  const nastepna = Math.round((wartosc + kierunek * krok) * jednostki) / jednostki;
  return clamp(nastepna, min, max);
}

/** Bieżący suwak startuje od bazy, ale nie wychodzi poza swój zakres. */
export function wartoscStartowaSuwaka(baza: number, min: number, max: number, krok: number): number {
  const jednostki = Math.round(1 / krok);
  return clamp(Math.round(baza * jednostki) / jednostki, min, max);
}

/**
 * Tamper i wibracja z bazy danej zakładki.
 * Stała = wartość bazowa / prędkość bazowa. Grubość mnoży wynik w zakresie 0,80–1,20.
 */
export function obliczUstawieniaStolu(
  baza: BazaWarstwyStolu,
  predkosc: number,
  grubosc: number,
): WynikUstawienStolu {
  const mnoznik = clamp(1 + (grubosc - baza.grubosc) * WSPOLCZYNNIK_GRUBOSCI, MNOZNIK_MIN, MNOZNIK_MAX);
  const surowyTamper = predkosc * (baza.tamper / baza.predkosc) * mnoznik;
  const surowaWibracja = predkosc * (baza.wibracja / baza.predkosc) * mnoznik;
  const ostrzezenieMaksTamper = surowyTamper > TAMPER_MAX_MASZYNY;
  const tamper = ostrzezenieMaksTamper
    ? TAMPER_MAX_MASZYNY
    : clamp(zaokraglijDo50(surowyTamper), TAMPER_MIN, TAMPER_MAX_MASZYNY);

  const wibracjaWylaczona = baza.wibracja === 0;
  let wibracja = 0;
  if (!wibracjaWylaczona) {
    const sufit = Math.min(baza.maxWibracja, WIBRACJA_MAX_MASZYNY);
    const zaokr = zaokraglijDo50(surowaWibracja);
    wibracja = sufit < WIBRACJA_MIN ? Math.min(zaokr, sufit) : clamp(zaokr, WIBRACJA_MIN, sufit);
  }

  return {
    tamper,
    wibracja,
    wibracjaWylaczona,
    uderzeniaNaMetr: predkosc > 0 ? tamper / predkosc : 0,
    ostrzezenieMaksTamper,
  };
}

function liczbaDodatnia(v: unknown, fabryka: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fabryka;
}

function liczbaNieujemna(v: unknown, fabryka: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fabryka;
}

/** Uzupełnia brakujące i odrzuca prędkość albo grubość, od której nie da się liczyć stałych. */
export function bazaZZapisu(surowe: unknown, fabryka: BazaWarstwyStolu): BazaWarstwyStolu {
  const o = surowe && typeof surowe === 'object' ? surowe as Record<string, unknown> : {};
  return {
    tamper: liczbaNieujemna(o.tamper, fabryka.tamper),
    wibracja: liczbaNieujemna(o.wibracja, fabryka.wibracja),
    predkosc: liczbaDodatnia(o.predkosc, fabryka.predkosc),
    grubosc: liczbaDodatnia(o.grubosc, fabryka.grubosc),
    maxWibracja: liczbaNieujemna(o.maxWibracja, fabryka.maxWibracja),
  };
}

export function bazyZZapisu(surowe: unknown): Record<IdWarstwyStolu, BazaWarstwyStolu> {
  const o = surowe && typeof surowe === 'object' ? surowe as Record<string, unknown> : {};
  return {
    podbudowa: bazaZZapisu(o.podbudowa, FABRYCZNE_STOLU.podbudowa),
    wiazaca: bazaZZapisu(o.wiazaca, FABRYCZNE_STOLU.wiazaca),
    scieralna: bazaZZapisu(o.scieralna, FABRYCZNE_STOLU.scieralna),
    sma: bazaZZapisu(o.sma, FABRYCZNE_STOLU.sma),
  };
}
