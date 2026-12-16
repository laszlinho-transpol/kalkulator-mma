import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dopiszZeroOdczytu, formatujKilometraz, hiZPol, htmlTyczenia, odczytajSesje, ostatniKilometraz,
  poWpisieOdczytu, poWpisieRzednej, punktZeSpadku, pustaPara, pustaSesja, rzednaOdsadzki,
  tekstOdczytuMm, widokRoznicy, wierszeDoWydruku, wysokoscInstrumentuM,
} from './tyczenieRzednych';

describe('tyczenie po rzędnych', () => {
  it('reper 95,260 m i odczyt 1250 mm dają HI 96,510 m', () => {
    assert.equal(wysokoscInstrumentuM(95.26, 1250), 96.51);
    assert.equal(hiZPol('95,260', '1250'), 96.51);
    assert.equal(hiZPol('95.260', '0923'), 95.26 + 0.923);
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
    const hi = 96.51;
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
    const hi = 96.51;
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
    const para = poWpisieRzednej(96.51, pustaPara(), '97,000');
    assert.equal(para.odczyt, '');
    assert.equal(widokRoznicy(96.51, para).powyzejMm, 490);
  });

  it('spadek w dół i w górę liczy rzędną i odczyt nowego punktu', () => {
    assert.equal(Math.round(rzednaOdsadzki(95.26, 2, 10, 'wyzsza') * 1000), 95460);
    assert.equal(Math.round(rzednaOdsadzki(95.26, 2, 10, 'nizsza') * 1000), 95060);
    const punkt = punktZeSpadku({
      id: 'p2', baza: '95,260', procent: '2', szerokosc: '10', kierunek: 'nizsza', hiM: 96.51, kilometraz: '0+010',
    });
    assert.equal(punkt?.rzedna, '95,060');
    assert.equal(punkt?.odczyt, '1450');
    assert.equal(punkt?.zrodloOdczytu, 'wyliczenie');
  });

  it('wydruk układa ten sam kilometraż razem i robi przerwę przed następnym', () => {
    const wiersze = wierszeDoWydruku([
      { id: '1', opis: 'Oś', kilometraz: '0+020', rzedna: '95,000', odczyt: '1500', zrodloRzednej: 'wpis', zrodloOdczytu: 'wpis' },
      { id: '2', opis: 'Strona L', kilometraz: '0+010', rzedna: '95,100', odczyt: '1400', zrodloRzednej: 'wpis', zrodloOdczytu: 'wpis' },
      { id: '3', opis: 'Strona P', kilometraz: '10', rzedna: '95,200', odczyt: '923', zrodloRzednej: 'wpis', zrodloOdczytu: 'wpis' },
    ]);
    assert.deepEqual(wiersze.map((w) => w.kilometraz), ['0+010', '0+010', '0+020']);
    assert.equal(wiersze[0].przerwaPrzed, false);
    assert.equal(wiersze[1].przerwaPrzed, false);
    assert.equal(wiersze[2].przerwaPrzed, true);
    assert.equal(wiersze[1].odczyt, '0923');
    const html = htmlTyczenia('Poranek', wiersze.map((w, i) => ({
      id: String(i), opis: w.opis, kilometraz: w.kilometraz, rzedna: w.rzedna, odczyt: w.odczyt, zrodloRzednej: 'wpis' as const, zrodloOdczytu: 'wpis' as const,
    })), [], 96.51);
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
