// Niwelacja: wysokość instrumentu, jeden punkt, lista z kilometrażem, spadek i arkusz.

import { fm, liczbaZTekstu } from '../geodezja/geometria';

export const TOLERANCJA_MM = 2;

export const NAZWY_SZYBKIE = ['oś', 'str L', 'str P'] as const;

/** Stary katalog. Nie wraca sam; użytkownik dodaje własne nazwy. */
const STARE_NAZWY = new Set([
  'Oś', 'Strona L', 'Strona P', 'Krawężnik wysoki', 'Krawężnik niski', 'Obrzeże', 'Opornik', 'Wpust', 'Ściek',
]);

export interface NazwaTyczenia {
  tekst: string;
  /** W szybkim wyborze przy punkcie. Oko na liście to włącza i wyłącza. */
  widoczna: boolean;
}

export const NAZWY_STARTOWE: NazwaTyczenia[] = [
  { tekst: 'oś', widoczna: true },
  { tekst: 'str L', widoczna: true },
  { tekst: 'str P', widoczna: true },
];

/** Nazwy, które zniknęły z listy. Wracają raz, do trwałej pamięci. */
export const NAZWY_PRZYWROCONE = ['Odsunięcie L (0,5m)', 'Odsunięcie P (0,5m)'] as const;

export type ZrodloPola = 'wpis' | 'wyliczenie' | 'puste';
export type KierunekSpadku = 'wyzsza' | 'nizsza';
export type TrybTyczenia = 'podstawowy' | 'zaawansowany' | 'arkusz';

export interface ParaPol {
  rzedna: string;
  odczyt: string;
  /** Centymetry dodawane do rzędnej docelowej. Plus podnosi punkt i zmniejsza odczyt. */
  swiatlo: string;
  zrodloRzednej: ZrodloPola;
  zrodloOdczytu: ZrodloPola;
  zrodloSwiatla: ZrodloPola;
}

export interface PunktTyczenia extends ParaPol {
  id: string;
  opis: string;
  kilometraz: string;
  /** Odległość od osi. Pusta na samym punkcie osi. */
  odleglosc: string;
  /** Spadek poprzeczny w procentach. Pusty na osi. */
  spadek: string;
  kierunek: KierunekSpadku | '';
}

/** Odbicie punktu od osi. Zatwierdzane razem z kilometrażem. */
export interface SpadekSzkic {
  id: string;
  opis: string;
  /** Procent ze znakiem. Minus = niżej od osi. */
  procent: string;
  /** Metry ze znakiem. Minus = na lewo od osi. */
  odleglosc: string;
  kierunek: KierunekSpadku;
  swiatlo: string;
  /** Rzędna odbicia. Zamiennie ze spadkiem: po szerokości program liczy drugie pole. */
  rzedna: string;
  /** Które pole wpisał użytkownik. Drugie jest wyliczone. */
  zrodlo: 'rzedna' | 'spadek' | '';
}

export interface WierszArkusza {
  id: string;
  kilometraz: string;
  os: ParaPol;
  lewa: ParaPol;
  prawa: ParaPol;
}

export interface SesjaTyczenia {
  tryb: TrybTyczenia;
  rzednaRepera: string;
  odczytRepera: string;
  punkt: ParaPol;
  punkty: PunktTyczenia[];
  pokazKilometraz: boolean;
  /** Punkt w trakcie edycji na Zaawansowane. Null = listy kilometraży zwinięte, formularz schowany. */
  szkic: PunktTyczenia | null;
  /** Szkice spadku przy edytowanym punkcie. Pusta lista = spadek zwinięty. */
  spadki: SpadekSzkic[];
  nazwy: NazwaTyczenia[];
  arkusz: WierszArkusza[];
  /** Punkty otwarte w zakładce Arkusz tyczenia. */
  arkuszPunkty: PunktTyczenia[];
  arkuszZapisId: string;
  szkicArkusz: PunktTyczenia | null;
  spadkiArkusz: SpadekSzkic[];
  /** Kilometraże odhaczone w arkuszu. Ptaszek = niwelacja na tym kilometrażu jest zrobiona. */
  arkuszOdhaczone: string[];
  arkuszFiltrOd: string;
  arkuszFiltrDo: string;
  arkuszFiltrAktywny: boolean;
}

export function pustaPara(): ParaPol {
  return {
    rzedna: '', odczyt: '', swiatlo: '',
    zrodloRzednej: 'puste', zrodloOdczytu: 'puste', zrodloSwiatla: 'puste',
  };
}

export function pustaSesja(): SesjaTyczenia {
  return {
    tryb: 'podstawowy',
    rzednaRepera: '',
    odczytRepera: '',
    punkt: pustaPara(),
    punkty: [],
    pokazKilometraz: false,
    szkic: null,
    spadki: [],
    nazwy: NAZWY_STARTOWE.map((n) => ({ ...n })),
    arkusz: [pustyWierszArkusza('a1')],
    arkuszPunkty: [],
    arkuszZapisId: '',
    szkicArkusz: null,
    spadkiArkusz: [],
    arkuszOdhaczone: [],
    arkuszFiltrOd: '',
    arkuszFiltrDo: '',
    arkuszFiltrAktywny: false,
  };
}

export function pustySpadek(id: string, opis = '', swiatlo = ''): SpadekSzkic {
  return { id, opis, procent: '', odleglosc: '', kierunek: 'nizsza', swiatlo, rzedna: '', zrodlo: '' };
}

export function nowySzkicOsi(id: string, kilometraz = ''): PunktTyczenia {
  return pustyPunkt(id, kilometraz);
}

/** Po uruchomieniu Zaawansowane jest puste i czeka na nowe dane. Plik z listy się nie rusza. */
export function sesjaPoUruchomieniu(s: SesjaTyczenia): SesjaTyczenia {
  return { ...s, punkty: [], szkic: null, spadki: [] };
}

/** Czy na ekranie jest cokolwiek, co warto zapytać przy wyjściu. */
export function sesjaMaDane(s: SesjaTyczenia): boolean {
  const para = (p: ParaPol) => !!(p.rzedna.trim() || p.odczyt.trim() || p.swiatlo.trim());
  const punkt = (p: PunktTyczenia | null) => !!p && !!(p.opis.trim() || p.kilometraz.trim() || p.odleglosc.trim() || p.spadek.trim() || para(p));
  const spadek = (x: SpadekSzkic) => !!(x.opis.trim() || x.procent.trim() || x.odleglosc.trim() || x.rzedna.trim() || x.swiatlo.trim());
  return !!(
    s.rzednaRepera.trim() || s.odczytRepera.trim() || para(s.punkt)
    || s.punkty.length || s.arkuszPunkty.length
    || punkt(s.szkic) || punkt(s.szkicArkusz)
    || s.spadki.some(spadek) || s.spadkiArkusz.some(spadek)
  );
}

export function pustyPunkt(id: string, kilometraz = ''): PunktTyczenia {
  return { id, opis: '', kilometraz, odleglosc: '', spadek: '', kierunek: '', ...pustaPara() };
}

export function pustyWierszArkusza(id: string): WierszArkusza {
  return { id, kilometraz: '', os: pustaPara(), lewa: pustaPara(), prawa: pustaPara() };
}

/**
 * Milimetry z tekstu metrów, po obcięciu do 3 miejsc.
 * 102,58 i 102,580 to ta sama liczba 102580. Bez ułamka floata.
 */
export function mmZTekstuM(tekst: string): number | null {
  const n = liczbaZTekstu(tekst);
  if (n == null) return null;
  const zapis = n.toFixed(3);
  const ujemna = zapis.startsWith('-');
  const [cale, ulamek = '000'] = (ujemna ? zapis.slice(1) : zapis).split('.');
  const mm = Number(cale) * 1000 + Number(ulamek);
  return ujemna ? -mm : mm;
}

/** Światło w centymetrach na milimetry. 1,5 cm = 15 mm. Plus podnosi punkt. */
export function mmSwiatlaCm(tekst: string): number {
  const n = liczbaZTekstu(tekst);
  if (n == null) return 0;
  const zapis = n.toFixed(1);
  const ujemna = zapis.startsWith('-');
  const [cale, ulamek = '0'] = (ujemna ? zapis.slice(1) : zapis).split('.');
  const mm = Number(cale) * 10 + Number(ulamek);
  return ujemna ? -mm : mm;
}

/** Rzędna zawsze z trzema miejscami: 102580 → 102,580. Zero na końcu zostaje. */
export function tekstRzednejZMm(mm: number): string {
  const calkowite = Math.round(mm);
  const ujemna = calkowite < 0;
  const abs = Math.abs(calkowite);
  return `${ujemna ? '-' : ''}${Math.trunc(abs / 1000)},${String(abs % 1000).padStart(3, '0')}`;
}

export function tekstRzednej(tekst: string): string {
  const mm = mmZTekstuM(tekst);
  return mm == null ? tekst : tekstRzednejZMm(mm);
}

/** Rzędna pokazywana w arkuszu: wpisana wysokość plus światło. Zostaje do liczenia odczytu. */
export function rzednaZeSwiatlem(para: ParaPol): string {
  const h = mmZTekstuM(para.rzedna);
  if (h == null) return '';
  return tekstRzednejZMm(h + mmSwiatlaCm(para.swiatlo));
}

/** Światło do nawiasu przy rzędnej: +12 cm, −1,5 cm. Zero nie wchodzi. */
export function tekstSwiatlaCm(tekst: string): string {
  const n = liczbaZTekstu(tekst);
  if (n == null || !tekst.trim() || Math.abs(n) < 0.05) return '';
  const abs = Math.abs(n);
  const body = Math.abs(abs - Math.round(abs)) < 0.05
    ? String(Math.round(abs))
    : abs.toFixed(1).replace('.', ',');
  return `${n < 0 ? '-' : '+'}${body} cm`;
}

/** Komórka rzędnej. Światło jest obok, w nawiasie: 100,546 (+12 cm). */
export function tekstRzednejWKomorce(para: ParaPol): string {
  if (!para.rzedna.trim() || mmZTekstuM(para.rzedna) == null) return '';
  const wysokosc = tekstRzednej(para.rzedna);
  const swiatlo = tekstSwiatlaCm(para.swiatlo);
  return swiatlo ? `${wysokosc} (${swiatlo})` : wysokosc;
}

export function tekstSpadku(punkt: { spadek: string; kierunek: KierunekSpadku | '' }): string {
  const znak = procentZeZnakiem(punkt.spadek, punkt.kierunek);
  if (znak == null) return '—';
  return tekstProcentuZLiczby(znak);
}

/** Numer stacji jak w tabeli geodety: 106+680 to 106680. */
export function numerStacji(kilometraz: string): string {
  const metry = metryKilometrazu(kilometraz);
  return metry == null ? kilometraz.trim() : String(metry);
}

/** Odległość z dwoma miejscami. Minus zostaje: -3,24. */
export function tekstOdleglosci(tekst: string): string {
  const n = liczbaZTekstu(tekst);
  if (n == null) return '';
  const ujemna = n < 0;
  return `${ujemna ? '-' : ''}${Math.abs(n).toFixed(2).replace('.', ',')}`;
}

/** W tabeli plus jest na prawo od osi, minus na lewo. */
export function tekstOdleglosciZeZnakiem(tekst: string): string {
  const n = liczbaZTekstu(tekst);
  const body = tekstOdleglosci(tekst);
  if (n == null || n <= 0) return body;
  return `+${body}`;
}

export function tekstProcentuZLiczby(n: number): string {
  const ujemna = n < 0;
  return `${ujemna ? '-' : ''}${Math.abs(n).toFixed(2).replace('.', ',')}%`;
}

/** Minus = niżej od osi. Sam plus i kierunek „niżej” też schodzi w dół. */
export function procentZeZnakiem(spadek: string, kierunek: KierunekSpadku | ''): number | null {
  const n = liczbaZTekstu(spadek);
  if (n == null || !spadek.trim()) return null;
  if (n < 0) return n;
  return kierunek === 'nizsza' ? -Math.abs(n) : Math.abs(n);
}

function tekstProcentuDoPola(n: number): string {
  const ujemna = n < 0;
  return `${ujemna ? '-' : ''}${Math.abs(n).toFixed(2).replace('.', ',')}`;
}

/**
 * Odbicie: szerokość i spadek dają rzędną, a szerokość i rzędna dają spadek.
 * Znak odległości nie zmienia wysokości, tylko stronę.
 */
export function uzupelnijOdbicie(s: SpadekSzkic, baza: string, zmienione: 'odleglosc' | 'procent' | 'rzedna'): SpadekSzkic {
  const next: SpadekSzkic = { ...s };
  if (zmienione === 'procent') {
    next.zrodlo = 'spadek';
    const wpisany = liczbaZTekstu(next.procent);
    if (wpisany != null) next.kierunek = wpisany < 0 ? 'nizsza' : 'wyzsza';
  }
  if (zmienione === 'rzedna') next.zrodlo = 'rzedna';
  const odl = liczbaZTekstu(next.odleglosc);
  const bazaMm = mmZTekstuM(baza);
  const znak = (n: number): KierunekSpadku => (n < 0 ? 'nizsza' : 'wyzsza');
  if (odl == null || odl === 0 || bazaMm == null) {
    if (next.zrodlo === 'spadek') {
      const p = liczbaZTekstu(next.procent);
      if (p != null) next.kierunek = znak(p);
    }
    return next;
  }
  const absOdl = Math.abs(odl);
  if (next.zrodlo === 'rzedna') {
    const h = mmZTekstuM(next.rzedna);
    if (h == null) return next;
    const procent = Math.round(((h - bazaMm) / 1000 / absOdl) * 10000) / 100;
    next.procent = tekstProcentuDoPola(procent);
    next.kierunek = znak(procent);
    return next;
  }
  const signed = procentZeZnakiem(next.procent, next.kierunek);
  if (signed == null) return next;
  next.kierunek = znak(signed);
  next.rzedna = tekstRzednejZMm(bazaMm + Math.round(signed * absOdl * 10));
  next.zrodlo = next.zrodlo || 'spadek';
  return next;
}

export interface WzorWarstwy {
  odleglosc: string;
  procent: string;
  kierunek: KierunekSpadku;
  swiatlo: string;
}

function wzorZPunktu(odleglosc: string, spadek: string, kierunek: KierunekSpadku | '', swiatlo: string): WzorWarstwy {
  const signed = procentZeZnakiem(spadek, kierunek);
  return {
    odleglosc,
    procent: signed == null ? spadek : tekstProcentuDoPola(signed),
    kierunek: signed == null ? (kierunek === 'wyzsza' ? 'wyzsza' : 'nizsza') : (signed < 0 ? 'nizsza' : 'wyzsza'),
    swiatlo,
  };
}

/** Ostatnia odległość, spadek i światło zapisane pod tą nazwą. Najnowszy wpis wygrywa. */
export function wzorWarstwy(
  punkty: PunktTyczenia[],
  spadki: SpadekSzkic[],
  nazwa: string,
  pominId = '',
): WzorWarstwy | null {
  const cel = nazwa.trim();
  if (!cel) return null;
  const trafione: WzorWarstwy[] = [];
  for (const p of punkty) {
    if (p.opis.trim() !== cel) continue;
    if (!p.odleglosc.trim() && !p.spadek.trim() && !p.swiatlo.trim()) continue;
    trafione.push(wzorZPunktu(p.odleglosc, p.spadek, p.kierunek, p.swiatlo));
  }
  for (const s of spadki) {
    if (s.id === pominId || s.opis.trim() !== cel) continue;
    if (!s.odleglosc.trim() && !s.procent.trim() && !s.swiatlo.trim()) continue;
    trafione.push(wzorZPunktu(s.odleglosc, s.procent, s.kierunek, s.swiatlo));
  }
  return trafione.length > 0 ? trafione[trafione.length - 1] : null;
}

/** HI [m] = rzędna [m] + odczyt wstecz [mm] / 1000. Zostaje dla czytelności wzoru. */
export function wysokoscInstrumentuM(rzednaM: number, odczytWsteczMm: number): number {
  return rzednaM + odczytWsteczMm / 1000;
}

/** HI w milimetrach z pól. Liczenie dalej idzie na tych milimetrach. */
export function hiZPol(rzedna: string, odczyt: string): number | null {
  if (!rzedna.trim() || !odczyt.trim()) return null;
  const h = mmZTekstuM(rzedna);
  const o = liczbaZTekstu(dopiszZeroOdczytu(odczyt));
  if (h == null || o == null) return null;
  return h + Math.round(o);
}

export type CelLaty = { rodzaj: 'odczyt'; mm: number } | { rodzaj: 'powyzej'; mm: number };

/** Odczyt [mm] = HI − rzędna − światło. Wszystko w milimetrach. Ujemnego odczytu nie ma. */
export function celLatyMm(hiMm: number, hMm: number, swiatloMm = 0): CelLaty {
  const mm = hiMm - hMm - swiatloMm;
  if (mm < 0) return { rodzaj: 'powyzej', mm: -mm };
  return { rodzaj: 'odczyt', mm };
}

/** Trzy cyfry łaty to odczyt z zerem z przodu: 923 → 0923. Dłuższe i krótsze zostają. */
export function dopiszZeroOdczytu(tekst: string): string {
  const s = tekst.trim();
  if (/^\d{3}$/.test(s)) return `0${s}`;
  return tekst;
}

/** Odczyt wyliczony zawsze na czterech cyfrach, bo łata jest w milimetrach. */
export function tekstOdczytuMm(mm: number): string {
  const n = Math.round(mm);
  if (n < 0 || n >= 10000) return String(n);
  return String(n).padStart(4, '0');
}

/**
 * Kilometraż trasy. Sama liczba to metry: 10 → 0+010, 1050 → 1+050.
 * Zapis z plusem zostaje w tej samej postaci.
 */
export function formatujKilometraz(tekst: string): string {
  const metry = metryKilometrazu(tekst);
  if (metry == null) return tekst.trim() ? tekst.trim() : '';
  const km = Math.floor(metry / 1000);
  const reszta = metry % 1000;
  return `${km}+${String(reszta).padStart(3, '0')}`;
}

/** Metry od zera trasy albo null, gdy pola nie da się czytać. */
export function metryKilometrazu(tekst: string): number | null {
  const s = tekst.trim().replace(',', '.');
  if (!s) return null;
  const plus = s.match(/^(\d+)\+(\d+)$/);
  if (plus) {
    const km = Number(plus[1]);
    const metry = Number(plus[2]);
    if (!Number.isFinite(km) || !Number.isFinite(metry)) return null;
    return km * 1000 + metry;
  }
  const n = liczbaZTekstu(s);
  if (n == null || n < 0) return null;
  return Math.round(n);
}

/**
 * Pole kilometrażu od razu w postaci 0+000.
 * Liczy się liczba cyfr: 10 → 0+010, 106680 → 106+680.
 */
export function kilometrazZCyfr(tekst: string): string {
  const cyfry = tekst.replace(/\D/g, '');
  if (!cyfry) return '';
  return formatujKilometraz(cyfry);
}

/** Do edycji klawiaturą: 0+010 wraca do 10. */
export function kilometrazDoEdycji(tekst: string): string {
  if (!tekst.includes('+')) return tekst;
  const metry = metryKilometrazu(tekst);
  return metry == null ? tekst : String(metry);
}

export function ostatniKilometraz(punkty: { kilometraz: string }[]): string {
  for (let i = punkty.length - 1; i >= 0; i -= 1) {
    const k = punkty[i].kilometraz.trim();
    if (k) return formatujKilometraz(k);
  }
  return '';
}

export interface WidokRoznicy {
  tekst: string | null;
  powyzejMm: number | null;
  hZOdczytu: string | null;
}

/** Różnica wpisanej rzędnej i rzędnej z odczytu, w centymetrach. Plus = punkt za wysoko. */
export function widokRoznicy(hiMm: number | null, para: ParaPol): WidokRoznicy {
  const h = para.rzedna.trim() ? mmZTekstuM(para.rzedna) : null;
  const o = para.odczyt.trim() ? liczbaZTekstu(dopiszZeroOdczytu(para.odczyt)) : undefined;
  const swiatlo = mmSwiatlaCm(para.swiatlo);
  const powyzej = hiMm != null && h != null && para.zrodloRzednej === 'wpis'
    ? celLatyMm(hiMm, h, swiatlo)
    : null;
  const powyzejMm = powyzej?.rodzaj === 'powyzej' ? powyzej.mm : null;
  const hZOdczytu = hiMm != null && o != null ? tekstRzednejZMm(hiMm - Math.round(o) - swiatlo) : null;
  const obaWpisane = para.zrodloRzednej === 'wpis' && para.zrodloOdczytu === 'wpis' && h != null && o != null && hiMm != null;
  if (!obaWpisane || h == null || o == null || hiMm == null) return { tekst: null, powyzejMm, hZOdczytu };
  const mm = hiMm - Math.round(o) - swiatlo - h;
  if (Math.abs(mm) <= TOLERANCJA_MM) return { tekst: 'W poziomie', powyzejMm, hZOdczytu };
  const cm = Math.abs(mm) / 10;
  const tekst = mm > 0 ? `Wykop ${fm(cm, 1)} cm` : `Nasyp ${fm(cm, 1)} cm`;
  return { tekst, powyzejMm, hZOdczytu };
}

/** Po zejściu z pola rzędna dostaje trzy miejsca: 102,58 → 102,580. Źródło wpisu się nie zmienia. */
export function domknijRzedna(para: ParaPol): ParaPol {
  if (!para.rzedna.trim()) return para;
  const tekst = tekstRzednej(para.rzedna);
  return tekst === para.rzedna ? para : { ...para, rzedna: tekst };
}

/** Wpis rzędnej uzupełnia pusty odczyt. Własny odczyt zostaje. Światło jest już w odczycie. */
export function poWpisieRzednej(hiMm: number | null, para: ParaPol, rzedna: string): ParaPol {
  if (!rzedna.trim()) return { ...para, rzedna: '', zrodloRzednej: 'puste' };
  const nastepna: ParaPol = { ...para, rzedna, zrodloRzednej: 'wpis' };
  if (hiMm == null || nastepna.zrodloOdczytu === 'wpis') return nastepna;
  const h = mmZTekstuM(rzedna);
  if (h == null) return nastepna;
  const cel = celLatyMm(hiMm, h, mmSwiatlaCm(para.swiatlo));
  if (cel.rodzaj === 'powyzej') return { ...nastepna, odczyt: '', zrodloOdczytu: 'puste' };
  return { ...nastepna, odczyt: tekstOdczytuMm(cel.mm), zrodloOdczytu: 'wyliczenie' };
}

/** Wpis odczytu uzupełnia pustą rzędną. Własna rzędna zostaje. */
export function poWpisieOdczytu(hiMm: number | null, para: ParaPol, odczyt: string): ParaPol {
  if (!odczyt.trim()) return { ...para, odczyt: '', zrodloOdczytu: 'puste' };
  const nastepna: ParaPol = { ...para, odczyt, zrodloOdczytu: 'wpis' };
  if (hiMm == null || nastepna.zrodloRzednej === 'wpis') return nastepna;
  const o = liczbaZTekstu(dopiszZeroOdczytu(odczyt));
  if (o == null) return nastepna;
  const hMm = hiMm - Math.round(o) - mmSwiatlaCm(para.swiatlo);
  return { ...nastepna, rzedna: tekstRzednejZMm(hMm), zrodloRzednej: 'wyliczenie' };
}

/** Zmiana światła przelicza pole, którego użytkownik sam nie wpisał. */
export function poWpisieSwiatla(hiMm: number | null, para: ParaPol, swiatlo: string): ParaPol {
  const nastepna: ParaPol = {
    ...para,
    swiatlo,
    zrodloSwiatla: swiatlo.trim() ? 'wpis' : 'puste',
  };
  return przeliczPoHi(hiMm, nastepna);
}

/** Po zmianie HI przelicza tylko pole, którego użytkownik sam nie wpisał. */
export function przeliczPoHi(hiMm: number | null, para: ParaPol): ParaPol {
  if (hiMm == null) return para;
  if (para.zrodloOdczytu !== 'wpis' && para.rzedna.trim() && para.zrodloRzednej !== 'puste') {
    const policzone = poWpisieRzednej(hiMm, { ...para, zrodloOdczytu: 'puste', odczyt: '' }, para.rzedna);
    return para.zrodloRzednej === 'wyliczenie' ? { ...policzone, zrodloRzednej: 'wyliczenie' } : policzone;
  }
  if (para.zrodloOdczytu === 'wpis' && para.zrodloRzednej === 'puste') {
    return poWpisieOdczytu(hiMm, para, para.odczyt);
  }
  return para;
}

/** Rzędna odsadzki w milimetrach. Kierunek jest jawny. 2% na 10 m to 200 mm. */
export function rzednaOdsadzkiMm(bazaMm: number, procent: number, odlegloscM: number, kierunek: KierunekSpadku): number {
  const delta = Math.round(Math.abs(procent) * odlegloscM * 10);
  return kierunek === 'wyzsza' ? bazaMm + delta : bazaMm - delta;
}

export function punktZeSpadku(dane: {
  id: string;
  opis?: string;
  baza: string;
  procent: string;
  odleglosc: string;
  kierunek: KierunekSpadku;
  hiMm: number | null;
  kilometraz: string;
  swiatlo?: string;
}): PunktTyczenia | null {
  const baza = mmZTekstuM(dane.baza);
  const procent = liczbaZTekstu(dane.procent);
  const odleglosc = liczbaZTekstu(dane.odleglosc);
  if (baza == null || procent == null || odleglosc == null) return null;
  if (!dane.baza.trim() || !dane.procent.trim() || !dane.odleglosc.trim()) return null;
  const hMm = baza + Math.round((procentZeZnakiem(dane.procent, dane.kierunek) ?? 0) * Math.abs(odleglosc) * 10);
  const swiatlo = dane.swiatlo ?? '';
  const para = poWpisieRzednej(dane.hiMm, { ...pustaPara(), swiatlo, zrodloSwiatla: swiatlo.trim() ? 'wyliczenie' : 'puste' }, tekstRzednejZMm(hMm));
  return {
    id: dane.id,
    opis: dane.opis ?? '',
    kilometraz: dane.kilometraz,
    odleglosc: dane.odleglosc,
    spadek: dane.procent,
    kierunek: dane.kierunek,
    ...para,
    rzedna: tekstRzednejZMm(hMm),
    zrodloRzednej: 'wyliczenie',
  };
}

/** Odbicie z własną rzędną zostawia tę rzędną. Sam spadek liczy wysokość od osi. */
export function punktZOdbicia(s: SpadekSzkic, baza: string, hiMm: number | null, kilometraz: string): PunktTyczenia | null {
  const odl = liczbaZTekstu(s.odleglosc);
  if (odl == null || odl === 0 || !s.odleglosc.trim()) return null;
  const opis = s.opis.trim() || (odl < 0 ? 'str L' : 'str P');
  if (s.zrodlo === 'rzedna' && mmZTekstuM(s.rzedna) != null) {
    const swiatlo = s.swiatlo;
    const para = poWpisieRzednej(hiMm, { ...pustaPara(), swiatlo, zrodloSwiatla: swiatlo.trim() ? 'wyliczenie' : 'puste' }, tekstRzednej(s.rzedna));
    return {
      id: s.id,
      opis,
      kilometraz,
      odleglosc: s.odleglosc,
      spadek: s.procent,
      kierunek: s.kierunek,
      ...para,
      rzedna: tekstRzednej(s.rzedna),
      zrodloRzednej: 'wpis',
    };
  }
  return punktZeSpadku({
    id: s.id,
    opis,
    baza,
    procent: s.procent,
    odleglosc: s.odleglosc,
    kierunek: s.kierunek,
    hiMm,
    kilometraz,
    swiatlo: s.swiatlo,
  });
}

export interface GrupaKilometrazu {
  kilometraz: string;
  punkty: PunktTyczenia[];
}

/** Punkty jednego kilometrażu, w kolejności trasy. */
export function grupyKilometrazu(punkty: PunktTyczenia[]): GrupaKilometrazu[] {
  const kolejnosc = [...punkty].sort((a, b) => {
    const ma = metryKilometrazu(a.kilometraz);
    const mb = metryKilometrazu(b.kilometraz);
    if (ma == null && mb == null) return 0;
    if (ma == null) return 1;
    if (mb == null) return -1;
    return ma - mb;
  });
  const grupy: GrupaKilometrazu[] = [];
  for (const punkt of kolejnosc) {
    const km = formatujKilometraz(punkt.kilometraz) || punkt.kilometraz.trim();
    const ostatnia = grupy[grupy.length - 1];
    if (ostatnia && ostatnia.kilometraz === km) ostatnia.punkty.push(punkt);
    else grupy.push({ kilometraz: km, punkty: [punkt] });
  }
  return grupy.filter((g) => g.kilometraz);
}

/** Oś to punkt bez odległości i spadku. Reszta grupy wraca jako szkice spadku. */
export function rozdzielGrupe(punkty: PunktTyczenia[]): { os: PunktTyczenia; spadki: SpadekSzkic[] } {
  const os = punkty.find((p) => !p.odleglosc.trim() && !p.spadek.trim()) ?? punkty[0];
  const spadki = punkty.filter((p) => p.id !== os.id).map((p) => ({
    id: p.id,
    opis: p.opis,
    procent: p.spadek,
    odleglosc: p.odleglosc,
    kierunek: p.kierunek === 'wyzsza' ? 'wyzsza' as const : 'nizsza' as const,
    swiatlo: p.swiatlo,
    rzedna: p.rzedna,
    zrodlo: p.zrodloRzednej === 'wpis' ? 'rzedna' as const : 'spadek' as const,
  }));
  return { os, spadki };
}

/**
 * Zatwierdza oś i punkty ze spadków jako jeden kilometraż.
 * Pusty kilometraż nic nie zapisuje. Ten sam kilometraż jest podmieniany.
 */
export function zatwierdzGrupe(
  punkty: PunktTyczenia[],
  os: PunktTyczenia,
  spadki: SpadekSzkic[],
  hiMm: number | null,
): { punkty: PunktTyczenia[]; blad: string } {
  const km = formatujKilometraz(os.kilometraz);
  if (!km) return { punkty, blad: 'Wpisz kilometraż.' };
  const uzupelnione = spadki.map((s) => uzupelnijOdbicie(s, os.rzedna, s.zrodlo === 'rzedna' ? 'rzedna' : 'odleglosc'));
  const niepelny = uzupelnione.some((s) => {
    const cos = s.procent.trim() || s.odleglosc.trim() || s.rzedna.trim() || s.swiatlo.trim();
    const maWysokosc = s.procent.trim() || s.rzedna.trim();
    return cos && (!s.odleglosc.trim() || !maWysokosc || mmZTekstuM(os.rzedna) == null);
  });
  if (niepelny) return { punkty, blad: 'W odbiciu wpisz odległość oraz spadek albo rzędną.' };
  const paraOsi = domknijRzedna(przeliczPoHi(hiMm, os));
  const osGotowa: PunktTyczenia = {
    ...os,
    ...paraOsi,
    kilometraz: km,
    opis: os.opis.trim() || 'oś',
    odleglosc: '',
    spadek: '',
    kierunek: '',
  };
  const zeSpadkow = uzupelnione.flatMap((s) => {
    const punkt = punktZOdbicia(s, osGotowa.rzedna, hiMm, km);
    return punkt ? [punkt] : [];
  });
  const zestaw = [osGotowa, ...zeSpadkow];
  const przed: PunktTyczenia[] = [];
  const po: PunktTyczenia[] = [];
  let trafiony = false;
  for (const p of punkty) {
    if (formatujKilometraz(p.kilometraz) === km) {
      trafiony = true;
      continue;
    }
    (trafiony ? po : przed).push(p);
  }
  return { punkty: [...przed, ...zestaw, ...po], blad: '' };
}

export interface WierszWydruku {
  kilometraz: string;
  opis: string;
  rzedna: string;
  odczyt: string;
  /** Prawda na pierwszym wierszu nowej grupy kilometrażu, poza pierwszym wierszem tabeli. */
  przerwaPrzed: boolean;
}

/** Sortowanie po kilometrażu, gdy choć jeden punkt go ma. Ten sam kilometraż zostaje razem. */
export function wierszeDoWydruku(punkty: PunktTyczenia[]): WierszWydruku[] {
  const zKm = punkty.some((p) => metryKilometrazu(p.kilometraz) != null);
  const kolejnosc = zKm
    ? punkty
      .map((p, i) => ({ p, i }))
      .sort((a, b) => {
        const ma = metryKilometrazu(a.p.kilometraz);
        const mb = metryKilometrazu(b.p.kilometraz);
        if (ma == null && mb == null) return a.i - b.i;
        if (ma == null) return 1;
        if (mb == null) return -1;
        if (ma !== mb) return ma - mb;
        return a.i - b.i;
      })
      .map((x) => x.p)
    : punkty;
  let poprzedni: number | null | undefined;
  return kolejnosc.map((p, i) => {
    const metry = metryKilometrazu(p.kilometraz);
    const przerwaPrzed = i > 0 && metry != null && metry !== poprzedni;
    poprzedni = metry;
    return {
      kilometraz: metry == null ? '' : formatujKilometraz(p.kilometraz),
      opis: p.opis.trim(),
      rzedna: tekstRzednejWKomorce(p),
      odczyt: p.odczyt.trim() ? dopiszZeroOdczytu(p.odczyt.trim()) : '',
      przerwaPrzed,
    };
  });
}

export interface KomorkaNazwy {
  rzedna: string;
  rzednaWyliczona: boolean;
  odczyt: string;
  odczytWyliczony: boolean;
  odleglosc: string;
  spadek: string;
}

export interface WierszGeodety {
  /** Zapis 0+000, raz na cały wiersz. */
  kilometraz: string;
  komorki: Record<string, KomorkaNazwy>;
  punkty: PunktTyczenia[];
}

export interface KolumnaNazwy {
  klucz: string;
  nazwa: string;
  odleglosc: number;
}

export type PoleKolumny = 'rzedna' | 'odczyt' | 'odleglosc' | 'spadek';

export interface KolumnaPola {
  klucz: string;
  nazwa: string;
  pole: PoleKolumny;
  etykieta: string;
}

export interface OpcjeTabeli {
  /** Arkusz dokłada odczyt i sam chowa puste kolumny. */
  arkusz?: boolean;
  /** true = pokaż mimo pustki, false = schowaj. Brak klucza = sam decyduje. */
  wybor?: Record<string, boolean>;
}

export const NAZWA_OSI = 'oś';
export const NAZWA_LEWA = 'str L';
export const NAZWA_PRAWA = 'str P';

/** Nazwa kolumny. Oś, str L i str P łapią też starszy zapis. */
export function kluczNazwy(opis: string, odleglosc: string): string {
  const t = opis.trim();
  if (/^o[śs]$/i.test(t)) return NAZWA_OSI;
  if (/^str\s*l$/i.test(t)) return NAZWA_LEWA;
  if (/^str\s*p$/i.test(t)) return NAZWA_PRAWA;
  if (t) return t;
  const n = liczbaZTekstu(odleglosc);
  if (n == null || n === 0) return NAZWA_OSI;
  return n < 0 ? NAZWA_LEWA : NAZWA_PRAWA;
}

function pustaKomorkaNazwy(): KomorkaNazwy {
  return { rzedna: '', rzednaWyliczona: false, odczyt: '', odczytWyliczony: false, odleglosc: '', spadek: '' };
}

function dolaczTekst(dotychczas: string, kolejna: string): string {
  if (!kolejna) return dotychczas;
  if (!dotychczas) return kolejna;
  if (dotychczas.split(' / ').includes(kolejna)) return dotychczas;
  return `${dotychczas} / ${kolejna}`;
}

function tekstSpadkuPunktu(p: PunktTyczenia): string {
  const n = procentZeZnakiem(p.spadek, p.kierunek);
  return n == null ? '' : tekstProcentuZLiczby(n);
}

/** Domyślnie str L, oś, str P. Dalej od osi niż str L idzie w lewo, dalej niż str P w prawo. */
export function kolejnoscKolumn(punkty: PunktTyczenia[]): KolumnaNazwy[] {
  const odleglosci = new Map<string, number>();
  for (const p of punkty) {
    const klucz = kluczNazwy(p.opis, p.odleglosc);
    const n = liczbaZTekstu(p.odleglosc) ?? 0;
    const poprzednia = odleglosci.get(klucz);
    if (poprzednia == null || Math.abs(n) > Math.abs(poprzednia)) odleglosci.set(klucz, n);
  }
  const bok = (klucz: string, domyslna: number): KolumnaNazwy => {
    const n = odleglosci.get(klucz);
    return { klucz, nazwa: klucz, odleglosc: n == null || n === 0 ? domyslna : n };
  };
  const kolumny: KolumnaNazwy[] = [
    bok(NAZWA_LEWA, -0.001),
    { klucz: NAZWA_OSI, nazwa: NAZWA_OSI, odleglosc: 0 },
    bok(NAZWA_PRAWA, 0.001),
  ];
  for (const [klucz, n] of odleglosci) {
    if (klucz === NAZWA_LEWA || klucz === NAZWA_OSI || klucz === NAZWA_PRAWA) continue;
    kolumny.push({ klucz, nazwa: klucz, odleglosc: n });
  }
  return kolumny.sort((a, b) => a.odleglosc - b.odleglosc || a.nazwa.localeCompare(b.nazwa, 'pl'));
}

/** Jeden wiersz na kilometraż. Pierwsza kolumna to sam kilometraż. */
export function tabelaGeodety(punkty: PunktTyczenia[]): WierszGeodety[] {
  return grupyKilometrazu(punkty).map((grupa) => {
    const komorki: Record<string, KomorkaNazwy> = {};
    for (const p of grupa.punkty) {
      const klucz = kluczNazwy(p.opis, p.odleglosc);
      const kom = komorki[klucz] ?? pustaKomorkaNazwy();
      const rzedna = tekstRzednejWKomorce(p);
      kom.rzednaWyliczona = kom.rzednaWyliczona || p.zrodloRzednej === 'wyliczenie';
      kom.rzedna = dolaczTekst(kom.rzedna, rzedna);
      const odczyt = p.odczyt.trim() ? dopiszZeroOdczytu(p.odczyt) : '';
      kom.odczytWyliczony = kom.odczytWyliczony || p.zrodloOdczytu === 'wyliczenie';
      kom.odczyt = dolaczTekst(kom.odczyt, odczyt);
      kom.odleglosc = dolaczTekst(kom.odleglosc, tekstOdleglosciZeZnakiem(p.odleglosc));
      kom.spadek = dolaczTekst(kom.spadek, tekstSpadkuPunktu(p));
      komorki[klucz] = kom;
    }
    return { kilometraz: grupa.kilometraz, komorki, punkty: grupa.punkty };
  });
}

const ETYKIETA_POLA: Record<PoleKolumny, string> = {
  rzedna: 'Rzędna',
  odczyt: 'Odczyt',
  odleglosc: 'Odległość',
  spadek: 'Spadek %',
};

export function definicjeKolumn(nazwy: KolumnaNazwy[], zOdczytem: boolean): KolumnaPola[] {
  const pola: PoleKolumny[] = zOdczytem
    ? ['rzedna', 'odleglosc', 'odczyt', 'spadek']
    : ['rzedna', 'odleglosc', 'spadek'];
  return nazwy.flatMap((n) => pola
    .filter((pole) => !(n.klucz === NAZWA_OSI && pole === 'spadek' && !zOdczytem))
    .map((pole) => ({
      klucz: `${n.klucz}|${pole}`,
      nazwa: n.nazwa,
      pole,
      etykieta: ETYKIETA_POLA[pole],
    })));
}

export function wartoscKolumny(wiersz: WierszGeodety, nazwa: string, pole: PoleKolumny): string {
  const kom = wiersz.komorki[nazwa];
  if (!kom) return '';
  if (pole === 'rzedna') return kom.rzedna;
  if (pole === 'odczyt') return kom.odczyt;
  if (pole === 'odleglosc') return kom.odleglosc;
  return kom.spadek;
}

export function kolumnaWidoczna(
  wiersze: WierszGeodety[],
  kolumna: KolumnaPola,
  opcje: OpcjeTabeli = {},
): boolean {
  const wybor = opcje.wybor?.[kolumna.klucz];
  if (wybor === false) return false;
  if (wybor === true) return true;
  const pusta = wiersze.every((w) => !wartoscKolumny(w, kolumna.nazwa, kolumna.pole).trim());
  if (opcje.arkusz) return !pusta;
  if (pusta && kolumna.nazwa !== NAZWA_LEWA && kolumna.nazwa !== NAZWA_OSI && kolumna.nazwa !== NAZWA_PRAWA) return false;
  if (pusta && (kolumna.pole === 'spadek' || kolumna.pole === 'odleglosc') && kolumna.nazwa === NAZWA_OSI) return false;
  return true;
}

export function ukladTabeli(punkty: PunktTyczenia[], opcje: OpcjeTabeli = {}) {
  const wiersze = tabelaGeodety(punkty);
  const definicje = definicjeKolumn(kolejnoscKolumn(punkty), !!opcje.arkusz);
  const widoczne = definicje.filter((k) => kolumnaWidoczna(wiersze, k, opcje));
  return { wiersze, definicje, widoczne };
}

const ZNACZNIK_TYCZENIA = 'MMA-TYCZENIE ';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function komorkaHtml(t: string): string {
  return `<td>${escapeHtml(t)}</td>`;
}

/** PDF z aktualnie widocznych kolumn. Nazwy są nagłówkami, kilometraż jest raz. */
export function htmlTyczenia(
  nazwa: string,
  punkty: PunktTyczenia[],
  _arkusz: WierszArkusza[],
  hiMm: number | null,
  opcje: OpcjeTabeli = {},
): string {
  const { wiersze, widoczne } = ukladTabeli(punkty.filter((p) => p.opis.trim() || p.rzedna.trim() || p.odczyt.trim() || p.kilometraz.trim()), opcje);
  const grupy: { nazwa: string; kolumny: KolumnaPola[] }[] = [];
  for (const kol of widoczne) {
    const ostatnia = grupy[grupy.length - 1];
    if (ostatnia && ostatnia.nazwa === kol.nazwa) ostatnia.kolumny.push(kol);
    else grupy.push({ nazwa: kol.nazwa, kolumny: [kol] });
  }
  const pierwszy = `<th rowspan="2">Kilometraż</th>${grupy.map((g) => `<th colspan="${g.kolumny.length}">${escapeHtml(g.nazwa)}</th>`).join('')}`;
  const drugi = grupy.flatMap((g) => g.kolumny).map((k) => `<th>${escapeHtml(k.etykieta)}</th>`).join('');
  const body = wiersze.map((w) => {
    const pola = [w.kilometraz, ...widoczne.map((k) => wartoscKolumny(w, k.nazwa, k.pole))];
    return `<tr>${pola.map(komorkaHtml).join('')}</tr>`;
  }).join('');
  const skrot = encodeURIComponent(JSON.stringify(punkty.map((p) => ({
    id: p.id, opis: p.opis, kilometraz: p.kilometraz, rzedna: p.rzedna, odczyt: p.odczyt,
    odleglosc: p.odleglosc, spadek: p.spadek, kierunek: p.kierunek, swiatlo: p.swiatlo,
  }))));
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${escapeHtml(nazwa || 'Tyczenie')}</title>
<style>
  body { font-family: Arial, sans-serif; color: #1a1a1a; margin: 12px; }
  h1 { font-size: 16px; margin: 0 0 4px; }
  p { margin: 0 0 8px; font-size: 12px; }
  table { border-collapse: collapse; font-size: 10px; }
  th { background: #E8A020; color: #1a1a1a; text-align: center; padding: 3px 4px; border: 1px solid #1a1a1a; }
  td { padding: 2px 4px; border: 1px solid #1a1a1a; text-align: center; white-space: nowrap; }
  .znacznik { font-size: 1px; color: #fff; }
</style></head><body>
<h1>${escapeHtml(nazwa || 'Tyczenie po rzędnych')}</h1>
<p>Wysokość instrumentu: ${hiMm == null ? '—' : `${tekstRzednejZMm(hiMm)} m`}</p>
<table>
<thead>
<tr>${pierwszy}</tr>
<tr>${drugi}</tr>
</thead>
<tbody>${body}</tbody>
</table>
<p class="znacznik">${ZNACZNIK_TYCZENIA}${skrot}</p>
</body></html>`;
}

export function tekstTyczenia(nazwa: string, punkty: PunktTyczenia[], hiMm: number | null, opcje: OpcjeTabeli = {}): string {
  const { wiersze, widoczne } = ukladTabeli(punkty, opcje);
  const linie = [nazwa || 'Tyczenie po rzędnych', `HI: ${hiMm == null ? '—' : `${tekstRzednejZMm(hiMm)} m`}`];
  const naglowek = ['Kilometraż', ...widoczne.map((k) => `${k.nazwa} ${k.etykieta}`)];
  linie.push(naglowek.join(' | '));
  for (const w of wiersze) {
    linie.push([w.kilometraz, ...widoczne.map((k) => wartoscKolumny(w, k.nazwa, k.pole))].join(' | '));
  }
  return linie.join('\n');
}

type TokenTabeli = { rodzaj: 'stacja' | 'rzedna' | 'odleglosc' | 'spadek'; tekst: string; n: number };

function tokenyTabeli(tekst: string): TokenTabeli[] {
  const znalezione = tekst.match(/-?\d+(?:[.,]\d+)?%?/g) ?? [];
  const tokeny: TokenTabeli[] = [];
  for (const surowy of znalezione) {
    const procent = surowy.endsWith('%');
    const liczba = surowy.replace('%', '').replace(',', '.');
    const n = Number(liczba);
    if (!Number.isFinite(n)) continue;
    const ulamek = (liczba.split('.')[1] ?? '').length;
    if (procent) tokeny.push({ rodzaj: 'spadek', tekst: surowy, n });
    else if (ulamek >= 3) tokeny.push({ rodzaj: 'rzedna', tekst: surowy, n });
    else if (ulamek === 2) tokeny.push({ rodzaj: 'odleglosc', tekst: surowy, n });
    else if (ulamek === 0) tokeny.push({ rodzaj: 'stacja', tekst: surowy, n });
  }
  return tokeny;
}

function punktImportu(id: string, stacja: number, rzedna: number, odleglosc: number, spadek: number, opis: string): PunktTyczenia {
  const kierunek: KierunekSpadku = spadek < 0 ? 'nizsza' : 'wyzsza';
  return {
    id,
    opis,
    kilometraz: formatujKilometraz(String(stacja)),
    odleglosc: odleglosc === 0 ? '' : tekstOdleglosci(String(odleglosc).replace('.', ',')),
    spadek: odleglosc === 0 ? '' : tekstProcentuDoPola(spadek),
    kierunek: odleglosc === 0 ? '' : kierunek,
    ...pustaPara(),
    rzedna: tekstRzednejZMm(Math.round(rzedna * 1000)),
    zrodloRzednej: 'wpis',
  };
}

/** Czyta wiersze DK25 albo znacznik z naszego PDF. */
export function punktyZTekstuTabeli(tekst: string): PunktTyczenia[] {
  const znacznik = tekst.indexOf(ZNACZNIK_TYCZENIA);
  if (znacznik >= 0) {
    const surowy = tekst.slice(znacznik + ZNACZNIK_TYCZENIA.length).split(/[\s<]/)[0];
    try {
      const dane = JSON.parse(decodeURIComponent(surowy));
      if (Array.isArray(dane)) {
        return dane.map((p, i) => punktZJson(p as Partial<PunktTyczenia>, i)).filter((p) => p.kilometraz.trim() || p.rzedna.trim());
      }
    } catch {
      /* zostaje odczyt liczb */
    }
  }
  const tokeny = tokenyTabeli(tekst);
  const punkty: PunktTyczenia[] = [];
  let i = 0;
  let nr = 1;
  const strona = (stacja: number, r1: number, r2: number, d1: number, d2: number, spadek: number) => {
    const pary = [{ r: r1, d: d1 }, { r: r2, d: d2 }].filter((x) => x.d !== 0);
    pary.sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
    pary.forEach((x, indeks) => {
      const blizej = indeks === 0;
      const opis = blizej
        ? (x.d < 0 ? 'str L' : 'str P')
        : tekstOdleglosci(String(x.d).replace('.', ','));
      punkty.push(punktImportu(`imp${nr++}`, stacja, x.r, x.d, spadek, opis));
    });
  };
  while (i + 11 < tokeny.length) {
    const wzor = ['stacja', 'rzedna', 'rzedna', 'odleglosc', 'odleglosc', 'spadek'];
    const lewaOk = wzor.every((r, k) => tokeny[i + k]?.rodzaj === r);
    if (!lewaOk) {
      i += 1;
      continue;
    }
    let j = i + 6;
    let os: number | null = null;
    if (tokeny[j]?.rodzaj === 'rzedna' && tokeny[j + 1]?.rodzaj === 'stacja') {
      os = tokeny[j].n;
      j += 1;
    }
    const prawaOk = wzor.every((r, k) => tokeny[j + k]?.rodzaj === r);
    if (!prawaOk) {
      i += 1;
      continue;
    }
    const stacja = tokeny[i].n;
    strona(stacja, tokeny[i + 1].n, tokeny[i + 2].n, tokeny[i + 3].n, tokeny[i + 4].n, tokeny[i + 5].n);
    if (os != null) punkty.push(punktImportu(`imp${nr++}`, stacja, os, 0, 0, 'oś'));
    strona(stacja, tokeny[j + 1].n, tokeny[j + 2].n, tokeny[j + 3].n, tokeny[j + 4].n, tokeny[j + 5].n);
    i = j + 6;
  }
  return punkty;
}

function zrodloZ(z: unknown): ZrodloPola {
  return z === 'wpis' || z === 'wyliczenie' ? z : 'puste';
}

function tekstZ(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v).replace('.', ',');
  return '';
}

/** Kopia punktu do pliku. Spadek, odległość, znak i światło mają wrócić po restarcie. */
export function punktDoZapisu(p: PunktTyczenia): PunktTyczenia {
  return {
    id: p.id,
    opis: p.opis,
    kilometraz: p.kilometraz,
    rzedna: p.rzedna,
    odczyt: p.odczyt,
    swiatlo: p.swiatlo,
    zrodloRzednej: p.zrodloRzednej,
    zrodloOdczytu: p.zrodloOdczytu,
    zrodloSwiatla: p.zrodloSwiatla,
    odleglosc: p.odleglosc,
    spadek: p.spadek,
    kierunek: p.kierunek,
  };
}

export function sesjaDoZapisu(s: SesjaTyczenia): SesjaTyczenia {
  return {
    ...s,
    punkty: s.punkty.map(punktDoZapisu),
    arkuszPunkty: s.arkuszPunkty.map(punktDoZapisu),
    szkic: s.szkic ? punktDoZapisu(s.szkic) : null,
    szkicArkusz: s.szkicArkusz ? punktDoZapisu(s.szkicArkusz) : null,
    spadki: s.spadki.map((x) => ({ ...x })),
    spadkiArkusz: s.spadkiArkusz.map((x) => ({ ...x })),
    arkuszOdhaczone: [...s.arkuszOdhaczone],
  };
}

function paraZJson(x: unknown): ParaPol {
  const o = x && typeof x === 'object' ? x as Partial<ParaPol> : {};
  return {
    rzedna: tekstZ(o.rzedna),
    odczyt: tekstZ(o.odczyt),
    swiatlo: tekstZ(o.swiatlo),
    zrodloRzednej: zrodloZ(o.zrodloRzednej),
    zrodloOdczytu: zrodloZ(o.zrodloOdczytu),
    zrodloSwiatla: zrodloZ(o.zrodloSwiatla),
  };
}

function nazwaZ(x: unknown): NazwaTyczenia | null {
  if (typeof x === 'string' && x.trim()) return { tekst: x.trim(), widoczna: true };
  if (!x || typeof x !== 'object') return null;
  const o = x as Partial<NazwaTyczenia>;
  if (typeof o.tekst !== 'string' || !o.tekst.trim()) return null;
  return { tekst: o.tekst.trim(), widoczna: o.widoczna !== false };
}

function spadekZ(x: unknown, i: number): SpadekSzkic | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Partial<SpadekSzkic>;
  return {
    id: typeof o.id === 'string' ? o.id : `s${i + 1}`,
    opis: typeof o.opis === 'string' ? o.opis : '',
    procent: typeof o.procent === 'string' ? o.procent : '',
    odleglosc: typeof o.odleglosc === 'string' ? o.odleglosc : '',
    kierunek: o.kierunek === 'wyzsza' ? 'wyzsza' : 'nizsza',
    swiatlo: typeof o.swiatlo === 'string' ? o.swiatlo : '',
    rzedna: typeof o.rzedna === 'string' ? o.rzedna : '',
    zrodlo: o.zrodlo === 'rzedna' || o.zrodlo === 'spadek' ? o.zrodlo : '',
  };
}

function punktZJson(x: Partial<PunktTyczenia>, i: number): PunktTyczenia {
  return {
    ...paraZJson(x),
    id: typeof x.id === 'string' ? x.id : `p${i + 1}`,
    opis: tekstZ(x.opis),
    kilometraz: tekstZ(x.kilometraz),
    odleglosc: tekstZ(x.odleglosc),
    spadek: tekstZ(x.spadek),
    kierunek: x.kierunek === 'wyzsza' || x.kierunek === 'nizsza' ? x.kierunek : '',
  };
}

function czyNazwaSzybka(tekst: string): boolean {
  return NAZWY_SZYBKIE.includes(tekst as typeof NAZWY_SZYBKIE[number]);
}

function wyroznijSzybkie(nazwy: NazwaTyczenia[]): NazwaTyczenia[] {
  const wlasne = nazwy.filter((n) => !STARE_NAZWY.has(n.tekst) && !czyNazwaSzybka(n.tekst));
  const szybkie = NAZWY_SZYBKIE.map((t) => nazwy.find((n) => n.tekst === t) ?? { tekst: t, widoczna: true });
  const juz = new Set<string>(NAZWY_SZYBKIE);
  return [...szybkie, ...wlasne.filter((n) => (juz.has(n.tekst) ? false : (juz.add(n.tekst), true)))];
}

/** Nazwy dodane przez użytkownika. Domyślne oś, str L i str P tu nie wchodzą. */
export function nazwyDoZapisu(nazwy: NazwaTyczenia[]): NazwaTyczenia[] {
  return nazwy.filter((n) => n.tekst.trim() && !STARE_NAZWY.has(n.tekst) && !czyNazwaSzybka(n.tekst));
}

export function odczytajNazwy(json: string | null): NazwaTyczenia[] | null {
  if (json == null) return null;
  try {
    const dane = JSON.parse(json);
    if (!Array.isArray(dane)) return [];
    return dane.map(nazwaZ).filter((n): n is NazwaTyczenia => n != null);
  } catch {
    return [];
  }
}

/**
 * Skleja nazwy z sesji i z trwałej pamięci.
 * Brak zapisu (null) przywraca odsunięcia, które zniknęły. Pusta tablica zostaje pusta.
 */
export function polaczNazwy(zSesji: NazwaTyczenia[], trwale: NazwaTyczenia[] | null): NazwaTyczenia[] {
  const przywrocone = trwale ?? NAZWY_PRZYWROCONE.map((tekst) => ({ tekst, widoczna: true }));
  return wyroznijSzybkie([...przywrocone, ...nazwyDoZapisu(zSesji)]);
}

/** Odczyt zapisanej sesji. Uszkodzony zapis wraca do pustego ekranu. */
function punktyZeStaregoArkusza(wiersze: WierszArkusza[]): PunktTyczenia[] {
  const wynik: PunktTyczenia[] = [];
  for (const w of wiersze) {
    const km = w.kilometraz;
    const dodaj = (id: string, opis: string, para: ParaPol) => {
      if (!km.trim() && !para.rzedna.trim() && !para.odczyt.trim() && !para.swiatlo.trim()) return;
      wynik.push({ id, opis, kilometraz: km, odleglosc: '', spadek: '', kierunek: '', ...para });
    };
    dodaj(`${w.id}-os`, 'Oś', w.os);
    if (w.lewa.rzedna.trim() || w.lewa.odczyt.trim() || w.lewa.swiatlo.trim()) dodaj(`${w.id}-l`, 'str L', w.lewa);
    if (w.prawa.rzedna.trim() || w.prawa.odczyt.trim() || w.prawa.swiatlo.trim()) dodaj(`${w.id}-p`, 'str P', w.prawa);
  }
  return wynik;
}

export function odczytajSesje(json: string | null): SesjaTyczenia {
  const pusta = pustaSesja();
  if (!json) return pusta;
  try {
    const d = JSON.parse(json) as Partial<SesjaTyczenia>;
    const punkty = Array.isArray(d.punkty)
      ? d.punkty.map((p, i) => punktZJson(p as Partial<PunktTyczenia>, i))
      : pusta.punkty;
    const arkuszPunkty = Array.isArray(d.arkuszPunkty)
      ? d.arkuszPunkty.map((p, i) => punktZJson(p as Partial<PunktTyczenia>, i))
      : [];
    const arkusz = Array.isArray(d.arkusz) && d.arkusz.length > 0
      ? d.arkusz.map((w, i) => {
        const x = w as Partial<WierszArkusza>;
        return {
          id: typeof x.id === 'string' ? x.id : `a${i + 1}`,
          kilometraz: typeof x.kilometraz === 'string' ? x.kilometraz : '',
          os: paraZJson(x.os),
          lewa: paraZJson(x.lewa),
          prawa: paraZJson(x.prawa),
        };
      })
      : pusta.arkusz;
    const nazwy = Array.isArray(d.nazwy) ? d.nazwy.map(nazwaZ).filter((n): n is NazwaTyczenia => n != null) : pusta.nazwy;
    const spadki = Array.isArray(d.spadki) ? d.spadki.map(spadekZ).filter((s): s is SpadekSzkic => s != null) : [];
    const spadkiArkusz = Array.isArray(d.spadkiArkusz) ? d.spadkiArkusz.map(spadekZ).filter((s): s is SpadekSzkic => s != null) : [];
    const tryb: TrybTyczenia = d.tryb === 'zaawansowany' || d.tryb === 'arkusz' ? d.tryb : 'podstawowy';
    const szkic = d.szkic && typeof d.szkic === 'object' ? punktZJson(d.szkic, 0) : null;
    const szkicArkusz = d.szkicArkusz && typeof d.szkicArkusz === 'object' ? punktZJson(d.szkicArkusz, 0) : null;
    const zeStarego = arkuszPunkty.length === 0 ? punktyZeStaregoArkusza(arkusz) : [];
    return {
      tryb,
      rzednaRepera: typeof d.rzednaRepera === 'string' ? d.rzednaRepera : '',
      odczytRepera: typeof d.odczytRepera === 'string' ? d.odczytRepera : '',
      punkt: paraZJson(d.punkt),
      punkty,
      pokazKilometraz: d.pokazKilometraz === true,
      szkic,
      spadki,
      nazwy: wyroznijSzybkie(nazwy.length > 0 ? nazwy : pusta.nazwy),
      arkusz,
      arkuszPunkty: arkuszPunkty.length > 0 ? arkuszPunkty : zeStarego,
      arkuszZapisId: typeof d.arkuszZapisId === 'string' ? d.arkuszZapisId : '',
      szkicArkusz,
      spadkiArkusz,
      arkuszOdhaczone: listaKilometrazy(d.arkuszOdhaczone),
      arkuszFiltrOd: typeof d.arkuszFiltrOd === 'string' ? d.arkuszFiltrOd : '',
      arkuszFiltrDo: typeof d.arkuszFiltrDo === 'string' ? d.arkuszFiltrDo : '',
      arkuszFiltrAktywny: d.arkuszFiltrAktywny === true,
    };
  } catch {
    return pusta;
  }
}

export type RodzajZapisku = 'zaawansowany' | 'arkusz';

export interface ZapisekTyczenia {
  id: string;
  nazwa: string;
  sesja: SesjaTyczenia;
  /** Brak pola w starym pliku znaczy zapis z Zaawansowane. */
  rodzaj: RodzajZapisku;
  folder: string;
  /** ISO ostatniej zmiany. Pusty, gdy plik powstał przed datą zapisu. */
  zmieniono: string;
}

export function zapisekArkusza(z: ZapisekTyczenia): boolean {
  return z.rodzaj === 'arkusz';
}

export function odczytajZapiski(json: string | null): ZapisekTyczenia[] {
  if (!json) return [];
  try {
    const lista = JSON.parse(json);
    if (!Array.isArray(lista)) return [];
    return lista.flatMap((z) => {
      if (!z || typeof z !== 'object') return [];
      const x = z as Partial<ZapisekTyczenia>;
      if (typeof x.id !== 'string' || typeof x.nazwa !== 'string' || !x.nazwa.trim()) return [];
      return [{
        id: x.id,
        nazwa: x.nazwa.trim(),
        sesja: odczytajSesje(JSON.stringify(x.sesja ?? {})),
        rodzaj: x.rodzaj === 'arkusz' ? 'arkusz' : 'zaawansowany',
        folder: typeof x.folder === 'string' ? x.folder.trim() : '',
        zmieniono: typeof x.zmieniono === 'string' ? x.zmieniono : '',
      }];
    });
  } catch {
    return [];
  }
}

function listaKilometrazy(x: unknown): string[] {
  if (!Array.isArray(x)) return [];
  const wynik: string[] = [];
  for (const wpis of x) {
    if (typeof wpis !== 'string') continue;
    const km = formatujKilometraz(wpis);
    if (!km || wynik.includes(km)) continue;
    wynik.push(km);
  }
  return wynik;
}

/** Najmniejszy i największy kilometraż z wpisanych wierszy. */
export function zakresKilometrazu(punkty: { kilometraz: string }[]): { od: string; doKm: string } {
  const metry = punkty.map((p) => metryKilometrazu(p.kilometraz)).filter((n): n is number => n != null);
  if (metry.length === 0) return { od: '', doKm: '' };
  return {
    od: formatujKilometraz(String(Math.min(...metry))),
    doKm: formatujKilometraz(String(Math.max(...metry))),
  };
}

/** Kilometraż leży w zakresie od–do, łącznie z krańcami. Puste pole nie zawęża tej strony. */
export function kilometrazWZakresie(km: string, od: string, doKm: string): boolean {
  const m = metryKilometrazu(km);
  if (m == null) return false;
  const a = metryKilometrazu(od);
  const b = metryKilometrazu(doKm);
  if (a == null && b == null) return true;
  const dol = a == null ? b! : b == null ? a : Math.min(a, b);
  const gora = a == null ? b! : b == null ? a : Math.max(a, b);
  return m >= dol && m <= gora;
}

export function punktyWFiltrze(
  punkty: PunktTyczenia[],
  aktywny: boolean,
  od: string,
  doKm: string,
): PunktTyczenia[] {
  if (!aktywny) return punkty;
  return punkty.filter((p) => kilometrazWZakresie(p.kilometraz, od, doKm));
}

/** Data i godzina zapisu w czasie polskim, na przykład 23.12.2026 10:15. */
export function tekstCzasuZapisu(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const czesci = new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const wez = (typ: Intl.DateTimeFormatPartTypes) => czesci.find((c) => c.type === typ)?.value ?? '';
  return `${wez('day')}.${wez('month')}.${wez('year')} ${wez('hour')}:${wez('minute')}`;
}

/**
 * O ile przesunąć nagłówek arkusza w dół, żeby został na miejscu przy przewijaniu.
 * 0 = nagłówek jest na górze tabeli. Koniec tabeli zatrzymuje nagłówek przy ostatnim wierszu.
 */
export function przesuniecieNaglowka(
  scrollY: number,
  goraTabeli: number,
  wysokoscTabeli: number,
  wysokoscNaglowka: number,
): number {
  const max = Math.max(0, wysokoscTabeli - wysokoscNaglowka);
  const raw = scrollY - goraTabeli;
  if (raw <= 0) return 0;
  return Math.min(raw, max);
}

/**
 * Kolumna Kilometraż w arkuszu stoi poza poziomym przewijaniem.
 * Przesunięcie 0: kolumna zostaje na miejscu, a ruszają się tylko pozostałe kolumny.
 */
export function przesuniecieKolumnyKilometrazu(_scrollX: number): number {
  return 0;
}

export function odczytajFoldery(json: string | null): string[] {
  if (!json) return [];
  try {
    const lista = JSON.parse(json);
    if (!Array.isArray(lista)) return [];
    const wynik: string[] = [];
    for (const x of lista) {
      if (typeof x !== 'string') continue;
      const nazwa = x.trim();
      if (!nazwa || wynik.some((f) => f.toLowerCase() === nazwa.toLowerCase())) continue;
      wynik.push(nazwa);
    }
    return wynik;
  } catch {
    return [];
  }
}
