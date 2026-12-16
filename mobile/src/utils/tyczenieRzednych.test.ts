import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dopiszZeroOdczytu, formatujKilometraz, hiZPol, htmlTyczenia, odczytajSesje, ostatniKilometraz,
  poWpisieOdczytu, poWpisieRzednej, poWpisieSwiatla, punktZeSpadku, pustaPara, pustaSesja, pustyPunkt,
  rzednaOdsadzkiMm, tekstOdczytuMm, tekstRzednej, widokRoznicy, wierszeDoWydruku, wysokoscInstrumentuM,
  zatwierdzPunkty, type PunktTyczenia,
} from './tyczenieRzednych';

const HI = 96510;

function punkt(p: Partial<PunktTyczenia> & { id: string }): PunktTyczenia {
  return {
    opis: '', kilometraz: '', rzedna: '', odczyt: '', swiatlo: '',
    zrodloRzednej: 'wpis', zrodloOdczytu: 'wpis', zrodloSwiatla: 'puste',
    ...p,
  };
}

describe('tyczenie po rzędnych', () => {
  it('reper 95,260 m i odczyt 1250 mm dają HI 96,510 m', () => {
    assert.equal(wysokoscInstrumentuM(95.26, 1250), 96.51);
    assert.equal(hiZPol('95,260', '1250'), HI);
    assert.equal(hiZPol('95.260', '0923'), 95260 + 923);
  });

  it('trzy cyfry odczytu dostają zero z przodu', () => {
    assert.equal(dopiszZeroOdczytu('923'), '0923');
    assert.equal(dopiszZeroOdczytu('1250'), '1250');
    assert.equal(dopiszZeroOdczytu('92'), '92');
    assert.equal(tekstOdczytuMm(923), '0923');
  });

  it('wpis 10 daje kilometraż 0+010', () => {
    assert.equal(formatujKilometraz('10'), '0+010');
    assert.equal(formatujKilometraz('1050'), '1+050');
    assert.equal(formatujKilometraz('0+010'), '0+010');
    assert.equal(ostatniKilometraz([{ kilometraz: '' }, { kilometraz: '10' }]), '0+010');
  });

  it('jedna wpisana wartość uzupełnia drugie okienko i nie nadpisuje własnego wpisu', () => {
    const hi = HI;
    const zRzednej = poWpisieRzednej(hi, pustaPara(), '95,260');
    assert.equal(zRzednej.odczyt, '1250');
    assert.equal(zRzednej.zrodloOdczytu, 'wyliczenie');
    const wlasny = poWpisieOdczytu(hi, zRzednej, '1230');
    assert.equal(wlasny.rzedna, '95,260');
    assert.equal(wlasny.odczyt, '1230');
    const dalej = poWpisieRzednej(hi, wlasny, '95,200');
    assert.equal(dalej.odczyt, '1230');
  });

  it('różnica dwóch własnych wpisów jest w centymetrach', () => {
    const hi = HI;
    const para = poWpisieOdczytu(hi, poWpisieRzednej(hi, pustaPara(), '95,260'), '1230');
    const widok = widokRoznicy(hi, para);
    assert.equal(widok.tekst, 'Wykop 2,0 cm');
    assert.equal(widok.hZOdczytu, '95,280');
    const nisko = poWpisieOdczytu(hi, poWpisieRzednej(hi, pustaPara(), '95,260'), '1280');
    assert.equal(widokRoznicy(hi, nisko).tekst, 'Nasyp 3,0 cm');
    const poziom = poWpisieOdczytu(hi, poWpisieRzednej(hi, pustaPara(), '95,260'), '1251');
    assert.equal(widokRoznicy(hi, poziom).tekst, 'W poziomie');
  });

  it('rzędna nad instrumentem nie dostaje ujemnego odczytu', () => {
    const para = poWpisieRzednej(HI, pustaPara(), '97,000');
    assert.equal(para.odczyt, '');
    assert.equal(widokRoznicy(HI, para).powyzejMm, 490);
  });

  it('102,58 pokazuje się jako 102,580, a 1869 mm i 102,595 dają 1854 mm', () => {
    assert.equal(tekstRzednej('102,58'), '102,580');
    assert.equal(tekstRzednej('102,580'), '102,580');
    const hi = hiZPol('102,580', '1869');
    assert.equal(hi, 102580 + 1869);
    const drugi = poWpisieRzednej(hi, pustaPara(), '102,595');
    assert.equal(drugi.odczyt, '1854');
    const zeSwiatlem = poWpisieSwiatla(hi, poWpisieRzednej(hi, pustaPara(), '102,580'), '1,5');
    assert.equal(zeSwiatlem.odczyt, '1854');
  });

  it('spadek w dół i w górę liczy rzędną i odczyt, a Dodaj punkt bierze też światło', () => {
    assert.equal(rzednaOdsadzkiMm(95260, 2, 10, 'wyzsza'), 95460);
    assert.equal(rzednaOdsadzkiMm(95260, 2, 10, 'nizsza'), 95060);
    const zeSpadku = punktZeSpadku({
      id: 'p2', opis: 'Strona L', baza: '95,260', procent: '2', odleglosc: '10', kierunek: 'nizsza', hiMm: HI, kilometraz: '0+010', swiatlo: '0',
    });
    assert.equal(zeSpadku?.rzedna, '95,060');
    assert.equal(zeSpadku?.odczyt, '1450');
    assert.equal(zeSpadku?.zrodloRzednej, 'wyliczenie');
    let n = 2;
    const biezacy = punkt({ id: 'p1', opis: 'Oś', kilometraz: '10', rzedna: '95,260', odczyt: '1250', swiatlo: '12', zrodloSwiatla: 'wpis' });
    const wynik = zatwierdzPunkty(
      [biezacy],
      [{ id: 's1', opis: 'Strona P', procent: '2', odleglosc: '10', kierunek: 'nizsza' }],
      HI,
      () => `p${n++}`,
      true,
    );
    assert.equal(wynik.punkty.length, 3);
    assert.equal(wynik.punkty[1].opis, 'Strona P');
    assert.equal(wynik.punkty[1].rzedna, '95,060');
    assert.equal(wynik.punkty[1].kilometraz, '0+010');
    assert.equal(wynik.punkty[1].swiatlo, '12');
    assert.equal(wynik.punkty[2].swiatlo, '12');
    assert.equal(wynik.punkty[2].zrodloSwiatla, 'wyliczenie');
    assert.equal(wynik.punkty[2].kilometraz, '0+010');
    assert.deepEqual(wynik.spadki, []);
    assert.ok(pustyPunkt('x'));
  });

  it('wydruk układa ten sam kilometraż razem i robi przerwę przed następnym', () => {
    const wiersze = wierszeDoWydruku([
      punkt({ id: '1', opis: 'Oś', kilometraz: '0+020', rzedna: '95,000', odczyt: '1500' }),
      punkt({ id: '2', opis: 'Strona L', kilometraz: '0+010', rzedna: '95,100', odczyt: '1400' }),
      punkt({ id: '3', opis: 'Strona P', kilometraz: '10', rzedna: '95,200', odczyt: '923' }),
    ]);
    assert.deepEqual(wiersze.map((w) => w.kilometraz), ['0+010', '0+010', '0+020']);
    assert.equal(wiersze[0].przerwaPrzed, false);
    assert.equal(wiersze[1].przerwaPrzed, false);
    assert.equal(wiersze[2].przerwaPrzed, true);
    assert.equal(wiersze[1].odczyt, '0923');
    const html = htmlTyczenia('Poranek', wiersze.map((w, i) => punkt({
      id: String(i), opis: w.opis, kilometraz: w.kilometraz, rzedna: w.rzedna, odczyt: w.odczyt,
    })), [], HI);
    assert.match(html, /class="przerwa"/);
    assert.match(html, /96,510 m/);
  });

  it('sesja wraca z pamięci, a uszkodzony zapis daje pusty ekran', () => {
    const sesja = pustaSesja();
    sesja.rzednaRepera = '95,260';
    sesja.odczytRepera = '1250';
    sesja.tryb = 'zaawansowany';
    const zPowrotem = odczytajSesje(JSON.stringify(sesja));
    assert.equal(zPowrotem.rzednaRepera, '95,260');
    assert.equal(zPowrotem.tryb, 'zaawansowany');
    assert.equal(odczytajSesje('nie-json').tryb, 'podstawowy');
  });
});
