// Niwelacja: wysokość instrumentu, tyczenie rzędnej, pomiar, spadek i zamknięcie ciągu.

import { fm, liczbaZTekstu, zeZnakiem } from '../geodezja/geometria';

/** Odchyłka, przy której punkt jest jeszcze „w poziomie”. */
export const TOLERANCJA_MM = 2;

/** HI [m] = rzędna [m] + odczyt wstecz [mm] / 1000. */
export function wysokoscInstrumentuM(rzednaM: number, odczytWsteczMm: number): number {
  return rzednaM + odczytWsteczMm / 1000;
}

/** Rzędna punktu wiążącego z ostatniego odczytu w przód: H = HI − odczyt / 1000. */
export function rzednaZOdczytu(hiM: number, odczytMm: number): number {
  return hiM - odczytMm / 1000;
}

export type CelLaty =
  | { rodzaj: 'odczyt'; mm: number }
  | { rodzaj: 'powyzej'; mm: number };

/**
 * Odczyt docelowy [mm] = (HI − H projektowana) × 1000.
 * Ujemnego odczytu nie zwracamy: gdy rzędna jest nad instrumentem, podajemy o ile milimetrów.
 */
export function celLaty(hiM: number, hProjM: number): CelLaty {
  const mm = Math.round((hiM - hProjM) * 1000);
  if (mm < 0) return { rodzaj: 'powyzej', mm: -mm };
  return { rodzaj: 'odczyt', mm };
}

export type PolecenieRoboty =
  | { rodzaj: 'poziom'; tekst: 'W POZIOMIE (0 mm)' }
  | { rodzaj: 'wykop'; mm: number; tekst: string }
  | { rodzaj: 'nasyp'; mm: number; tekst: string };

/** Różnica rzeczywistej wysokości i projektu. Plus = punkt za wysoko. */
export function polecenieRoboty(hiM: number, hProjM: number, odczytMm: number): PolecenieRoboty & { hRzeczywistaM: number; roznicaMm: number } {
  const hRzeczywistaM = rzednaZOdczytu(hiM, odczytMm);
  const roznicaMm = Math.round((hRzeczywistaM - hProjM) * 1000);
  if (Math.abs(roznicaMm) <= TOLERANCJA_MM) {
    return { rodzaj: 'poziom', tekst: 'W POZIOMIE (0 mm)', hRzeczywistaM, roznicaMm };
  }
  if (roznicaMm > 0) {
    return { rodzaj: 'wykop', mm: roznicaMm, tekst: `WYKOP / OBNIŻYĆ o ${roznicaMm} mm`, hRzeczywistaM, roznicaMm };
  }
  const mm = -roznicaMm;
  return { rodzaj: 'nasyp', mm, tekst: `NASYP / PODNIEŚĆ o ${mm} mm`, hRzeczywistaM, roznicaMm };
}

/** Rzędna projektowana ze spadku. Procent: Δh = p/100 × L. Promil: Δh = p/1000 × L. Plus podnosi punkt. */
export function rzednaZeSpadku(bazaM: number, spadek: number, jednostka: '%' | '‰', odlegloscM: number): number {
  const ulamek = jednostka === '%' ? spadek / 100 : spadek / 1000;
  return bazaM + ulamek * odlegloscM;
}

export type StatusZamkniecia = 'OK' | 'Przekroczona';

/** Odchyłka zamknięcia: (HI − odczyt końcowy) − rzędna repera końcowego, w mm. */
export function odchylkaZamkniecia(hiM: number, odczytKoncowyMm: number, hReperaKoncowegoM: number): { mm: number; status: StatusZamkniecia; tekst: string } {
  const mm = Math.round((rzednaZOdczytu(hiM, odczytKoncowyMm) - hReperaKoncowegoM) * 1000);
  const status: StatusZamkniecia = Math.abs(mm) <= TOLERANCJA_MM ? 'OK' : 'Przekroczona';
  return { mm, status, tekst: `${zeZnakiem(mm, 0)} mm, ${status}` };
}

export interface DaneStanowiska {
  numer: number;
  sposob: 'reper' | 'wiazacy' | 'nowy-reper';
  /** Rzędna repera albo wysokość punktu wiążącego, tak jak wpisana. */
  rzedna: string;
  odczytWstecz: string;
}

export function hiStanowiska(s: DaneStanowiska): number | null {
  if (!s.rzedna.trim() || !s.odczytWstecz.trim()) return null;
  const rzedna = liczbaZTekstu(s.rzedna);
  const odczyt = liczbaZTekstu(s.odczytWstecz);
  if (rzedna == null || odczyt == null) return null;
  return wysokoscInstrumentuM(rzedna, odczyt);
}

/** H punktu wiążącego z odczytu w przód na bieżącym HI. */
export function wysokoscWiazacaZOdczytu(hiM: number, odczytWPrzod: string): number | null {
  if (!odczytWPrzod.trim()) return null;
  const odczyt = liczbaZTekstu(odczytWPrzod);
  if (odczyt == null) return null;
  return rzednaZOdczytu(hiM, odczyt);
}

export interface WidokPunktu {
  celMm: number | null;
  powyzejMm: number | null;
  hRzeczywistaM: number | null;
  polecenie: (PolecenieRoboty & { hRzeczywistaM: number; roznicaMm: number }) | null;
  rzednaZeSpadkuM: number | null;
}

/** Cel jest osobno od wpisu. Pusty odczyt nie jest zastępowany liczbą w polu. */
export function widokPunktu(dane: {
  tryb: 'tyczenie' | 'pomiar';
  hiM: number | null;
  hProj: string;
  odczyt: string;
  spadBaza?: string;
  spad?: string;
  spadJednostka?: '%' | '‰';
  spadL?: string;
}): WidokPunktu {
  const hi = dane.hiM;
  const hProj = liczbaZTekstu(dane.hProj);
  const odczytWpisany = dane.odczyt.trim() !== '';
  const odczyt = liczbaZTekstu(dane.odczyt);
  let celMm: number | null = null;
  let powyzejMm: number | null = null;
  if (dane.tryb === 'tyczenie' && hi != null && hProj != null && dane.hProj.trim()) {
    const cel = celLaty(hi, hProj);
    if (cel.rodzaj === 'odczyt') celMm = cel.mm;
    else powyzejMm = cel.mm;
  }
  const hRzeczywistaM = hi != null && odczytWpisany && odczyt != null ? rzednaZOdczytu(hi, odczyt) : null;
  const polecenie = dane.tryb === 'tyczenie' && hi != null && hProj != null && dane.hProj.trim() && odczytWpisany && odczyt != null
    ? polecenieRoboty(hi, hProj, odczyt)
    : null;
  const baza = liczbaZTekstu(dane.spadBaza);
  const spadek = liczbaZTekstu(dane.spad);
  const dlugosc = liczbaZTekstu(dane.spadL);
  const rzednaSpadku = baza != null && spadek != null && dlugosc != null && (dane.spadBaza ?? '').trim() && (dane.spad ?? '').trim() && (dane.spadL ?? '').trim()
    ? rzednaZeSpadku(baza, spadek, dane.spadJednostka === '‰' ? '‰' : '%', dlugosc)
    : null;
  return { celMm, powyzejMm, hRzeczywistaM, polecenie, rzednaZeSpadkuM: rzednaSpadku };
}

export interface WierszRaportu {
  stanowisko: string;
  hi: string;
  punkt: string;
  tryb: string;
  hProj: string;
  odczytDocelowy: string;
  odczyt: string;
  hRzeczywista: string;
  polecenie: string;
  notatka: string;
}

export function wierszeRaportu(dane: {
  stanowiska: (DaneStanowiska & { id: string })[];
  punkty: { nazwa: string; notatka: string; tryb: 'tyczenie' | 'pomiar'; stanowiskoId: string; hProj: string; odczyt: string }[];
}): WierszRaportu[] {
  const hiPoId = new Map(dane.stanowiska.map((s) => [s.id, hiStanowiska(s)]));
  return dane.punkty.map((p) => {
    const stanowisko = dane.stanowiska.find((s) => s.id === p.stanowiskoId);
    const hi = hiPoId.get(p.stanowiskoId) ?? null;
    const widok = widokPunktu({ tryb: p.tryb, hiM: hi, hProj: p.hProj, odczyt: p.odczyt });
    return {
      stanowisko: stanowisko ? `#${stanowisko.numer}` : '',
      hi: hi == null ? '' : fm(hi, 3),
      punkt: p.nazwa,
      tryb: p.tryb === 'tyczenie' ? 'tyczenie' : 'pomiar',
      hProj: p.hProj.trim(),
      odczytDocelowy: widok.celMm == null ? '' : String(widok.celMm),
      odczyt: p.odczyt.trim(),
      hRzeczywista: widok.hRzeczywistaM == null ? '' : fm(widok.hRzeczywistaM, 3),
      polecenie: widok.powyzejMm != null
        ? `Rzędna powyżej linii celowania o ${widok.powyzejMm} mm`
        : (widok.polecenie?.tekst ?? ''),
      notatka: p.notatka.trim(),
    };
  });
}

export function tekstRaportu(wiersze: WierszRaportu[], zamkniecie: string | null): string {
  const linie = ['Tyczenie po rzędnych'];
  for (const w of wiersze) {
    linie.push(`Stanowisko ${w.stanowisko}, HI ${w.hi || '—'} m`);
    linie.push(`${w.punkt} (${w.tryb})`);
    if (w.hProj) linie.push(`H proj ${w.hProj} m, odczyt docelowy ${w.odczytDocelowy || '—'} mm`);
    if (w.odczyt) linie.push(`Odczyt ${w.odczyt} mm, H ${w.hRzeczywista || '—'} m`);
    if (w.polecenie) linie.push(w.polecenie);
    if (w.notatka) linie.push(w.notatka);
  }
  if (zamkniecie) linie.push(`Zamknięcie: ${zamkniecie}`);
  return linie.join('\n');
}

export function csvTyczenia(wiersze: WierszRaportu[], zamkniecie: string | null = null): string {
  const naglowek = ['stanowisko', 'HI_m', 'punkt', 'tryb', 'Hproj_m', 'odczyt_docelowy_mm', 'odczyt_mm', 'Hrzecz_m', 'polecenie', 'notatka'];
  const komorka = (t: string) => `"${t.replace(/"/g, '""')}"`;
  const linie = [naglowek.join(';')];
  for (const w of wiersze) {
    linie.push([w.stanowisko, w.hi, w.punkt, w.tryb, w.hProj, w.odczytDocelowy, w.odczyt, w.hRzeczywista, w.polecenie, w.notatka].map(komorka).join(';'));
  }
  if (zamkniecie) linie.push(['', '', 'Zamknięcie', '', '', '', '', '', zamkniecie, ''].map(komorka).join(';'));
  return linie.join('\n');
}
