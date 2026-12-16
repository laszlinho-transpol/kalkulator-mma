import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dopiszZeroOdczytu, formatujKilometraz, hiZPol, htmlTyczenia, odczytajSesje, ostatniKilometraz,
  grupyKilometrazu, poWpisieOdczytu, poWpisieRzednej, poWpisieSwiatla, przeliczPoHi, punktZeSpadku, pustaPara, pustaSesja,
  pustyPunkt, pustySpadek, punktyZTekstuTabeli, rozdzielGrupe, rzednaOdsadzkiMm, rzednaZeSwiatlem, tabelaGeodety,
  tekstOdczytuMm, tekstRzednej, uzupelnijOdbicie, widokRoznicy, wierszeDoWydruku, wysokoscInstrumentuM,
  zatwierdzGrupe, type PunktTyczenia,
} from './tyczenieRzednych';

const HI = 96510;

function punkt(p: Partial<PunktTyczenia> & { id: string }): PunktTyczenia {
  return {
    opis: '', kilometraz: '', rzedna: '', odczyt: '', swiatlo: '', odleglosc: '', spadek: '', kierunek: '',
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
    assert.equal(rzednaZeSwiatlem(zeSwiatlem), '102,595');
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
    const biezacy = punkt({ id: 'p1', opis: 'Oś', kilometraz: '10', rzedna: '95,260', odczyt: '1250', swiatlo: '0', zrodloSwiatla: 'wpis' });
    const wynik = zatwierdzGrupe(
      [],
      biezacy,
      [{ ...pustySpadek('s1', 'str P'), procent: '2', odleglosc: '10', kierunek: 'nizsza', swiatlo: '12' }],
      HI,
    );
    assert.equal(wynik.blad, '');
    assert.equal(wynik.punkty.length, 2);
    assert.equal(wynik.punkty[0].opis, 'Oś');
    assert.equal(wynik.punkty[0].kilometraz, '0+010');
    assert.equal(wynik.punkty[1].opis, 'str P');
    assert.equal(wynik.punkty[1].rzedna, '95,060');
    assert.equal(rzednaZeSwiatlem(wynik.punkty[1]), '95,180');
    assert.equal(wynik.punkty[1].odczyt, '1330');
    assert.equal(wynik.punkty[1].odleglosc, '10');
    assert.equal(wynik.punkty[1].spadek, '2');
    assert.equal(wynik.punkty[1].kierunek, 'nizsza');
    const grupy = grupyKilometrazu(wynik.punkty);
    assert.equal(grupy.length, 1);
    assert.equal(grupy[0].kilometraz, '0+010');
    const zPowrotem = rozdzielGrupe(wynik.punkty);
    assert.equal(zPowrotem.os.opis, 'Oś');
    assert.equal(zPowrotem.spadki[0].opis, 'str P');
    assert.equal(zPowrotem.spadki[0].procent, '2');
    assert.equal(zPowrotem.spadki[0].swiatlo, '12');
    assert.equal(zatwierdzGrupe([], pustyPunkt('x', ''), [], null).blad, 'Wpisz kilometraż.');
    const podmiana = zatwierdzGrupe(wynik.punkty, { ...biezacy, opis: 'Oś' }, [], HI);
    assert.equal(podmiana.punkty.length, 1);
    assert.equal(podmiana.punkty[0].opis, 'Oś');
    const polowa = zatwierdzGrupe([], biezacy, [{ ...pustySpadek('s2', 'str L'), procent: '2' }], HI);
    assert.equal(polowa.blad, 'W odbiciu wpisz odległość oraz spadek albo rzędną.');
    const bezHi = zatwierdzGrupe([], punkt({ id: 'a', opis: 'Oś', kilometraz: '0', rzedna: '102,580', zrodloOdczytu: 'puste' }), [
      { ...pustySpadek('s3', 'str L'), procent: '2', odleglosc: '4', kierunek: 'nizsza', swiatlo: '1,5' },
    ], null);
    const poReperze = bezHi.punkty.map((p) => ({ ...p, ...przeliczPoHi(102580 + 1869, p) }));
    assert.equal(poReperze[0].odczyt, '1869');
    assert.equal(poReperze[1].zrodloRzednej, 'wyliczenie');
    assert.equal(poReperze[1].rzedna, '102,500');
    assert.equal(rzednaZeSwiatlem(poReperze[1]), '102,515');
    assert.equal(poReperze[1].odczyt, '1934');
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
    assert.match(html, /Krawędź lewa/);
    assert.match(html, /96,510 m/);
    assert.match(html, /MMA-TYCZENIE/);
  });

  it('tabela DK25 trzyma lewą i prawą krawędź w jednym wierszu', () => {
    const tekst = [
      '106680 | 135,125 | 135,125 | -3,24 | -3,74 | 2,00% | 106680 | 135,650 | 135,650 | 3,04 | 3,80 | 2,00%',
      '107570 | 132,063 | 132,063 | -3,50 | -4,00 | 2,00% | 107570 | 132,123 | 132,123 | 3,50 | 4,00 | 2,00%',
    ].join('\n');
    const punkty = punktyZTekstuTabeli(tekst);
    const tabela = tabelaGeodety(punkty);
    assert.equal(tabela[0].lewa.numer, '106680');
    assert.deepEqual(tabela[0].lewa.rzedne.map((r) => r.tekst), ['135,125', '135,125']);
    assert.deepEqual(tabela[0].lewa.odleglosci, ['-3,24', '-3,74']);
    assert.equal(tabela[0].lewa.spadek, '2,00%');
    assert.equal(tabela[0].os, '');
    assert.deepEqual(tabela[0].prawa.odleglosci, ['3,04', '3,80']);
    assert.equal(tabela[0].prawa.rzedne[0].tekst, '135,650');
    assert.equal(tabela[1].lewa.numer, '107570');
    assert.deepEqual(tabela[1].lewa.odleglosci, ['-3,50', '-4,00']);
    assert.equal(tabela[1].prawa.rzedne[1].tekst, '132,123');
    assert.equal(tabela[1].prawa.spadek, '2,00%');
    const zHtml = punktyZTekstuTabeli(htmlTyczenia('DK25', punkty, [], null));
    assert.equal(zHtml.length, punkty.length);
    assert.equal(zHtml[0].kilometraz, '106+680');
    const zRzędnej = uzupelnijOdbicie({ ...pustySpadek('s'), odleglosc: '-3,50', rzedna: '102,510', zrodlo: 'rzedna' }, '102,580', 'rzedna');
    assert.equal(zRzędnej.procent, '-2,00');
    assert.equal(zRzędnej.kierunek, 'nizsza');
    const zeSpadku = uzupelnijOdbicie({ ...pustySpadek('s'), odleglosc: '3,80', procent: '2,00', zrodlo: 'spadek' }, '135,650', 'procent');
    assert.equal(zeSpadku.rzedna, '135,726');
  });

  it('sesja wraca z pamięci, a uszkodzony zapis daje pusty ekran', () => {
    const sesja = pustaSesja();
    sesja.rzednaRepera = '95,260';
    sesja.odczytRepera = '1250';
    sesja.tryb = 'zaawansowany';
    const zPowrotem = odczytajSesje(JSON.stringify(sesja));
    assert.equal(zPowrotem.rzednaRepera, '95,260');
    assert.equal(zPowrotem.tryb, 'zaawansowany');
    assert.deepEqual(zPowrotem.nazwy.slice(0, 3).map((n) => n.tekst), ['Oś', 'str L', 'str P']);
    const stary = odczytajSesje(JSON.stringify({
      tryb: 'zaawansowany',
      rzednaRepera: '102,580',
      punkty: [{ id: 'p1', opis: 'Oś', kilometraz: '0+010', rzedna: '102,580', odczyt: '1869' }],
      nazwy: ['Oś', 'Strona L'],
    }));
    assert.equal(stary.punkty[0].odleglosc, '');
    assert.equal(stary.nazwy[0].tekst, 'Oś');
    assert.ok(stary.nazwy.some((n) => n.tekst === 'str L'));
    assert.equal(odczytajSesje('nie-json').tryb, 'podstawowy');
  });
});
