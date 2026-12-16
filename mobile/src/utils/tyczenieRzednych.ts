// Niwelacja: wysokość instrumentu, jeden punkt, lista z kilometrażem, spadek i arkusz.

import { fm, liczbaZTekstu } from '../geodezja/geometria';

export const TOLERANCJA_MM = 2;

export const NAZWY_SZYBKIE = ['Oś', 'str L', 'str P'] as const;

export interface NazwaTyczenia {
  tekst: string;
  /** W szybkim wyborze przy punkcie. Oko na liście to włącza i wyłącza. */
  widoczna: boolean;
}

export const NAZWY_STARTOWE: NazwaTyczenia[] = [
  { tekst: 'Oś', widoczna: true },
  { tekst: 'str L', widoczna: true },
  { tekst: 'str P', widoczna: true },
  { tekst: 'Strona L', widoczna: true },
  { tekst: 'Strona P', widoczna: true },
  { tekst: 'Krawężnik wysoki', widoczna: true },
  { tekst: 'Krawężnik niski', widoczna: true },
  { tekst: 'Obrzeże', widoczna: true },
  { tekst: 'Opornik', widoczna: true },
  { tekst: 'Wpust', widoczna: true },
  { tekst: 'Ściek', widoczna: true },
];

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

/** Spadek liczony z bieżącego punktu, zatwierdzany razem z nim. */
export interface SpadekSzkic {
  id: string;
  opis: string;
  procent: string;
  odleglosc: string;
  kierunek: KierunekSpadku;
  swiatlo: string;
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
    szkic: nowySzkicOsi('p1'),
    spadki: [],
    nazwy: NAZWY_STARTOWE.map((n) => ({ ...n })),
    arkusz: [pustyWierszArkusza('a1')],
    arkuszPunkty: [],
    arkuszZapisId: '',
    szkicArkusz: null,
    spadkiArkusz: [],
  };
}

export function pustySpadek(id: string, opis = '', swiatlo = ''): SpadekSzkic {
  return { id, opis, procent: '', odleglosc: '', kierunek: 'nizsza', swiatlo };
}

export function nowySzkicOsi(id: string, kilometraz = ''): PunktTyczenia {
  return { ...pustyPunkt(id, kilometraz), opis: 'Oś' };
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

/** Rzędna pokazywana w arkuszu: wpisana wysokość plus światło. */
export function rzednaZeSwiatlem(para: ParaPol): string {
  const h = mmZTekstuM(para.rzedna);
  if (h == null) return '';
  return tekstRzednejZMm(h + mmSwiatlaCm(para.swiatlo));
}

export function tekstSpadku(punkt: { spadek: string; kierunek: KierunekSpadku | '' }): string {
  if (!punkt.spadek.trim()) return '—';
  const kierunek = punkt.kierunek === 'wyzsza' ? 'wyżej' : 'niżej';
  return `${punkt.spadek}% ${kierunek}`;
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
  const hMm = rzednaOdsadzkiMm(baza, procent, odleglosc, dane.kierunek);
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
  const niepelny = spadki.some((s) => {
    const cos = s.procent.trim() || s.odleglosc.trim() || s.swiatlo.trim();
    return cos && (!s.procent.trim() || !s.odleglosc.trim() || mmZTekstuM(os.rzedna) == null);
  });
  if (niepelny) return { punkty, blad: 'W spadku wpisz odległość, spadek i rzędną osi.' };
  const paraOsi = domknijRzedna(przeliczPoHi(hiMm, os));
  const osGotowa: PunktTyczenia = {
    ...os,
    ...paraOsi,
    kilometraz: km,
    opis: os.opis.trim() || 'Oś',
    odleglosc: '',
    spadek: '',
    kierunek: '',
  };
  const zeSpadkow = spadki.flatMap((s) => {
    const punkt = punktZeSpadku({
      id: s.id,
      opis: s.opis.trim() || 'str L',
      baza: osGotowa.rzedna,
      procent: s.procent,
      odleglosc: s.odleglosc,
      kierunek: s.kierunek,
      hiMm,
      kilometraz: km,
      swiatlo: s.swiatlo,
    });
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
      rzedna: rzednaZeSwiatlem(p) || p.rzedna.trim(),
      odczyt: p.odczyt.trim() ? dopiszZeroOdczytu(p.odczyt.trim()) : '',
      przerwaPrzed,
    };
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function komorka(t: string): string {
  return `<td>${escapeHtml(t)}</td>`;
}

/** Tabela do druku: kilometraż, opis, rzędna, odczyt. Nowa grupa kilometrażu ma przerwę. */
export function htmlTyczenia(nazwa: string, punkty: PunktTyczenia[], arkusz: WierszArkusza[], hiMm: number | null): string {
  const wiersze = wierszeDoWydruku(punkty.filter((p) => p.opis.trim() || p.rzedna.trim() || p.odczyt.trim() || p.kilometraz.trim()));
  const body = wiersze.map((w) => `<tr class="${w.przerwaPrzed ? 'przerwa' : ''}">${[w.kilometraz, w.opis, w.rzedna, w.odczyt].map(komorka).join('')}</tr>`).join('');
  const ark = arkusz
    .filter((w) => w.kilometraz.trim() || w.os.rzedna.trim() || w.lewa.rzedna.trim() || w.prawa.rzedna.trim())
    .map((w) => {
      const odczyt = (para: ParaPol) => para.zrodloOdczytu === 'wpis' ? dopiszZeroOdczytu(para.odczyt) : (para.odczyt || '');
      return `<tr>${[formatujKilometraz(w.kilometraz), w.os.rzedna, odczyt(w.os), w.lewa.rzedna, odczyt(w.lewa), w.prawa.rzedna, odczyt(w.prawa)].map(komorka).join('')}</tr>`;
    })
    .join('');
  const tabelaArkusza = ark
    ? `<h2>Arkusz</h2><table><thead><tr><th>Kilometraż</th><th>Oś</th><th>Odczyt</th><th>Strona L</th><th>Odczyt</th><th>Strona P</th><th>Odczyt</th></tr></thead><tbody>${ark}</tbody></table>`
    : '';
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${escapeHtml(nazwa || 'Tyczenie')}</title>
<style>
  body { font-family: Arial, sans-serif; color: #1a1a1a; margin: 18px; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  p { margin: 0 0 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #E8A020; color: #1a1a1a; text-align: left; padding: 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #E5E7EB; }
  tr.przerwa td { padding-top: 16px; }
  h2 { font-size: 13px; margin: 18px 0 6px; }
</style></head><body>
<h1>${escapeHtml(nazwa || 'Tyczenie po rzędnych')}</h1>
<p>Wysokość instrumentu: ${hiMm == null ? '—' : `${tekstRzednejZMm(hiMm)} m`}</p>
<table><thead><tr><th>Kilometraż</th><th>Opis</th><th>Rzędna</th><th>Odczyt</th></tr></thead><tbody>${body}</tbody></table>
${tabelaArkusza}
</body></html>`;
}

export function tekstTyczenia(nazwa: string, punkty: PunktTyczenia[], hiMm: number | null): string {
  const linie = [nazwa || 'Tyczenie po rzędnych', `HI: ${hiMm == null ? '—' : `${tekstRzednejZMm(hiMm)} m`}`, 'Kilometraż; Opis; Rzędna; Odczyt'];
  for (const w of wierszeDoWydruku(punkty)) {
    if (w.przerwaPrzed) linie.push('');
    linie.push([w.kilometraz, w.opis, w.rzedna, w.odczyt].join('; '));
  }
  return linie.join('\n');
}

function zrodloZ(z: unknown): ZrodloPola {
  return z === 'wpis' || z === 'wyliczenie' ? z : 'puste';
}

function paraZJson(x: unknown): ParaPol {
  const o = x && typeof x === 'object' ? x as Partial<ParaPol> : {};
  return {
    rzedna: typeof o.rzedna === 'string' ? o.rzedna : '',
    odczyt: typeof o.odczyt === 'string' ? o.odczyt : '',
    swiatlo: typeof o.swiatlo === 'string' ? o.swiatlo : '',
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
  };
}

function punktZJson(x: Partial<PunktTyczenia>, i: number): PunktTyczenia {
  return {
    ...paraZJson(x),
    id: typeof x.id === 'string' ? x.id : `p${i + 1}`,
    opis: typeof x.opis === 'string' ? x.opis : '',
    kilometraz: typeof x.kilometraz === 'string' ? x.kilometraz : '',
    odleglosc: typeof x.odleglosc === 'string' ? x.odleglosc : '',
    spadek: typeof x.spadek === 'string' ? x.spadek : '',
    kierunek: x.kierunek === 'wyzsza' || x.kierunek === 'nizsza' ? x.kierunek : '',
  };
}

function wyroznijSzybkie(nazwy: NazwaTyczenia[]): NazwaTyczenia[] {
  const kolejnosc: string[] = [...NAZWY_SZYBKIE];
  const lista = [...nazwy];
  for (const start of NAZWY_STARTOWE) {
    if (!lista.some((n) => n.tekst === start.tekst)) lista.push({ ...start });
  }
  const szybkie = kolejnosc.map((t) => lista.find((n) => n.tekst === t)).filter((n): n is NazwaTyczenia => n != null);
  return [...szybkie, ...lista.filter((n) => !kolejnosc.includes(n.tekst))];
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
    };
  } catch {
    return pusta;
  }
}

export interface ZapisekTyczenia {
  id: string;
  nazwa: string;
  sesja: SesjaTyczenia;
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
      return [{ id: x.id, nazwa: x.nazwa.trim(), sesja: odczytajSesje(JSON.stringify(x.sesja ?? {})) }];
    });
  } catch {
    return [];
  }
}
