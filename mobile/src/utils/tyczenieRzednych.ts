// Niwelacja: wysokość instrumentu, jeden punkt, lista z kilometrażem, spadek i arkusz.

import { fm, liczbaZTekstu } from '../geodezja/geometria';

export const TOLERANCJA_MM = 2;

export const NAZWY_SZYBKIE = ['Oś', 'Strona L', 'Strona P'] as const;

export const NAZWY_STARTOWE = [
  'Krawężnik wysoki',
  'Krawężnik niski',
  'Obrzeże',
  'Opornik',
  'Wpust',
  'Ściek',
];

export type ZrodloPola = 'wpis' | 'wyliczenie' | 'puste';
export type KierunekSpadku = 'wyzsza' | 'nizsza';

export interface ParaPol {
  rzedna: string;
  odczyt: string;
  zrodloRzednej: ZrodloPola;
  zrodloOdczytu: ZrodloPola;
}

export interface PunktTyczenia extends ParaPol {
  id: string;
  opis: string;
  kilometraz: string;
}

export interface WierszArkusza {
  id: string;
  kilometraz: string;
  os: ParaPol;
  lewa: ParaPol;
  prawa: ParaPol;
}

export interface SesjaTyczenia {
  tryb: 'podstawowy' | 'zaawansowany';
  rzednaRepera: string;
  odczytRepera: string;
  punkt: ParaPol;
  punkty: PunktTyczenia[];
  pokazKilometraz: boolean;
  spadekWlaczony: boolean;
  spadBaza: string;
  spadProcent: string;
  spadSzerokosc: string;
  spadKierunek: KierunekSpadku;
  nazwy: string[];
  arkusz: WierszArkusza[];
}

export function pustaPara(): ParaPol {
  return { rzedna: '', odczyt: '', zrodloRzednej: 'puste', zrodloOdczytu: 'puste' };
}

export function pustaSesja(): SesjaTyczenia {
  return {
    tryb: 'podstawowy',
    rzednaRepera: '',
    odczytRepera: '',
    punkt: pustaPara(),
    punkty: [pustyPunkt('p1')],
    pokazKilometraz: false,
    spadekWlaczony: false,
    spadBaza: '',
    spadProcent: '',
    spadSzerokosc: '',
    spadKierunek: 'nizsza',
    nazwy: [...NAZWY_STARTOWE],
    arkusz: [pustyWierszArkusza('a1')],
  };
}

export function pustyPunkt(id: string, kilometraz = ''): PunktTyczenia {
  return { id, opis: '', kilometraz, ...pustaPara() };
}

export function pustyWierszArkusza(id: string): WierszArkusza {
  return { id, kilometraz: '', os: pustaPara(), lewa: pustaPara(), prawa: pustaPara() };
}

/** HI [m] = rzędna [m] + odczyt wstecz [mm] / 1000. */
export function wysokoscInstrumentuM(rzednaM: number, odczytWsteczMm: number): number {
  return rzednaM + odczytWsteczMm / 1000;
}

export function rzednaZOdczytu(hiM: number, odczytMm: number): number {
  return hiM - odczytMm / 1000;
}

export function hiZPol(rzedna: string, odczyt: string): number | null {
  if (!rzedna.trim() || !odczyt.trim()) return null;
  const h = liczbaZTekstu(rzedna);
  const o = liczbaZTekstu(dopiszZeroOdczytu(odczyt));
  if (h == null || o == null) return null;
  return wysokoscInstrumentuM(h, o);
}

export type CelLaty = { rodzaj: 'odczyt'; mm: number } | { rodzaj: 'powyzej'; mm: number };

/** Odczyt docelowy [mm] = (HI − H) × 1000. Ujemnego odczytu nie zwracamy. */
export function celLaty(hiM: number, hM: number): CelLaty {
  const mm = Math.round((hiM - hM) * 1000);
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
export function widokRoznicy(hiM: number | null, para: ParaPol): WidokRoznicy {
  const h = liczbaZTekstu(para.rzedna);
  const o = para.odczyt.trim() ? liczbaZTekstu(dopiszZeroOdczytu(para.odczyt)) : undefined;
  const powyzej = hiM != null && h != null && para.rzedna.trim() && para.zrodloRzednej === 'wpis'
    ? celLaty(hiM, h)
    : null;
  const powyzejMm = powyzej?.rodzaj === 'powyzej' ? powyzej.mm : null;
  const hZOdczytu = hiM != null && o != null ? fm(rzednaZOdczytu(hiM, o), 3) : null;
  const obaWpisane = para.zrodloRzednej === 'wpis' && para.zrodloOdczytu === 'wpis' && h != null && o != null && hiM != null;
  if (!obaWpisane || h == null || o == null || hiM == null) return { tekst: null, powyzejMm, hZOdczytu };
  const mm = Math.round((rzednaZOdczytu(hiM, o) - h) * 1000);
  if (Math.abs(mm) <= TOLERANCJA_MM) return { tekst: 'W poziomie', powyzejMm, hZOdczytu };
  const cm = Math.abs(mm) / 10;
  const tekst = mm > 0 ? `Wykop ${fm(cm, 1)} cm` : `Nasyp ${fm(cm, 1)} cm`;
  return { tekst, powyzejMm, hZOdczytu };
}

/** Wpis rzędnej uzupełnia pusty odczyt. Własny odczyt zostaje. */
export function poWpisieRzednej(hiM: number | null, para: ParaPol, rzedna: string): ParaPol {
  if (!rzedna.trim()) return { ...para, rzedna: '', zrodloRzednej: 'puste' };
  const nastepna: ParaPol = { ...para, rzedna, zrodloRzednej: 'wpis' };
  if (hiM == null || nastepna.zrodloOdczytu === 'wpis') return nastepna;
  const h = liczbaZTekstu(rzedna);
  if (h == null) return nastepna;
  const cel = celLaty(hiM, h);
  if (cel.rodzaj === 'powyzej') return { ...nastepna, odczyt: '', zrodloOdczytu: 'puste' };
  return { ...nastepna, odczyt: tekstOdczytuMm(cel.mm), zrodloOdczytu: 'wyliczenie' };
}

/** Wpis odczytu uzupełnia pustą rzędną. Własna rzędna zostaje. */
export function poWpisieOdczytu(hiM: number | null, para: ParaPol, odczyt: string): ParaPol {
  if (!odczyt.trim()) return { ...para, odczyt: '', zrodloOdczytu: 'puste' };
  const nastepna: ParaPol = { ...para, odczyt, zrodloOdczytu: 'wpis' };
  if (hiM == null || nastepna.zrodloRzednej === 'wpis') return nastepna;
  const o = liczbaZTekstu(dopiszZeroOdczytu(odczyt));
  if (o == null) return nastepna;
  return { ...nastepna, rzedna: fm(rzednaZOdczytu(hiM, o), 3), zrodloRzednej: 'wyliczenie' };
}

/** Po zmianie HI przelicza tylko pole, którego użytkownik sam nie wpisał. */
export function przeliczPoHi(hiM: number | null, para: ParaPol): ParaPol {
  if (hiM == null) return para;
  if (para.zrodloRzednej === 'wpis' && para.zrodloOdczytu !== 'wpis') {
    return poWpisieRzednej(hiM, { ...para, zrodloOdczytu: 'puste', odczyt: '' }, para.rzedna);
  }
  if (para.zrodloOdczytu === 'wpis' && para.zrodloRzednej !== 'wpis') {
    return poWpisieOdczytu(hiM, { ...para, zrodloRzednej: 'puste', rzedna: '' }, para.odczyt);
  }
  return para;
}

/** Rzędna odsadzki. Kierunek jest jawny: wyższa albo niższa. Procent na metrach szerokości. */
export function rzednaOdsadzki(bazaM: number, procent: number, szerokoscM: number, kierunek: KierunekSpadku): number {
  const delta = (Math.abs(procent) / 100) * szerokoscM;
  return kierunek === 'wyzsza' ? bazaM + delta : bazaM - delta;
}

export function punktZeSpadku(dane: {
  id: string;
  baza: string;
  procent: string;
  szerokosc: string;
  kierunek: KierunekSpadku;
  hiM: number | null;
  kilometraz: string;
}): PunktTyczenia | null {
  const baza = liczbaZTekstu(dane.baza);
  const procent = liczbaZTekstu(dane.procent);
  const szerokosc = liczbaZTekstu(dane.szerokosc);
  if (baza == null || procent == null || szerokosc == null) return null;
  if (!dane.baza.trim() || !dane.procent.trim() || !dane.szerokosc.trim()) return null;
  const h = rzednaOdsadzki(baza, procent, szerokosc, dane.kierunek);
  const para = poWpisieRzednej(dane.hiM, pustaPara(), fm(h, 3));
  return { id: dane.id, opis: '', kilometraz: dane.kilometraz, ...para };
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
      rzedna: p.rzedna.trim(),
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
export function htmlTyczenia(nazwa: string, punkty: PunktTyczenia[], arkusz: WierszArkusza[], hiM: number | null): string {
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
<p>Wysokość instrumentu: ${hiM == null ? '—' : `${fm(hiM, 3)} m`}</p>
<table><thead><tr><th>Kilometraż</th><th>Opis</th><th>Rzędna</th><th>Odczyt</th></tr></thead><tbody>${body}</tbody></table>
${tabelaArkusza}
</body></html>`;
}

export function tekstTyczenia(nazwa: string, punkty: PunktTyczenia[], hiM: number | null): string {
  const linie = [nazwa || 'Tyczenie po rzędnych', `HI: ${hiM == null ? '—' : `${fm(hiM, 3)} m`}`, 'Kilometraż; Opis; Rzędna; Odczyt'];
  for (const w of wierszeDoWydruku(punkty)) {
    if (w.przerwaPrzed) linie.push('');
    linie.push([w.kilometraz, w.opis, w.rzedna, w.odczyt].join('; '));
  }
  return linie.join('\n');
}

function paraZJson(x: unknown): ParaPol {
  const o = x && typeof x === 'object' ? x as Partial<ParaPol> : {};
  const zrodlo = (z: unknown): ZrodloPola => (z === 'wpis' || z === 'wyliczenie' ? z : 'puste');
  return {
    rzedna: typeof o.rzedna === 'string' ? o.rzedna : '',
    odczyt: typeof o.odczyt === 'string' ? o.odczyt : '',
    zrodloRzednej: zrodlo(o.zrodloRzednej),
    zrodloOdczytu: zrodlo(o.zrodloOdczytu),
  };
}

/** Odczyt zapisanej sesji. Uszkodzony zapis wraca do pustego ekranu. */
export function odczytajSesje(json: string | null): SesjaTyczenia {
  const pusta = pustaSesja();
  if (!json) return pusta;
  try {
    const d = JSON.parse(json) as Partial<SesjaTyczenia>;
    const punkty = Array.isArray(d.punkty) && d.punkty.length > 0
      ? d.punkty.map((p, i) => {
        const x = p as Partial<PunktTyczenia>;
        return {
          ...paraZJson(x),
          id: typeof x.id === 'string' ? x.id : `p${i + 1}`,
          opis: typeof x.opis === 'string' ? x.opis : '',
          kilometraz: typeof x.kilometraz === 'string' ? x.kilometraz : '',
        };
      })
      : pusta.punkty;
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
    const nazwy = Array.isArray(d.nazwy) ? d.nazwy.filter((n): n is string => typeof n === 'string' && n.trim() !== '') : pusta.nazwy;
    return {
      tryb: d.tryb === 'zaawansowany' ? 'zaawansowany' : 'podstawowy',
      rzednaRepera: typeof d.rzednaRepera === 'string' ? d.rzednaRepera : '',
      odczytRepera: typeof d.odczytRepera === 'string' ? d.odczytRepera : '',
      punkt: paraZJson(d.punkt),
      punkty,
      pokazKilometraz: d.pokazKilometraz === true,
      spadekWlaczony: d.spadekWlaczony === true,
      spadBaza: typeof d.spadBaza === 'string' ? d.spadBaza : '',
      spadProcent: typeof d.spadProcent === 'string' ? d.spadProcent : '',
      spadSzerokosc: typeof d.spadSzerokosc === 'string' ? d.spadSzerokosc : '',
      spadKierunek: d.spadKierunek === 'wyzsza' ? 'wyzsza' : 'nizsza',
      nazwy: nazwy.length > 0 ? nazwy : pusta.nazwy,
      arkusz,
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
