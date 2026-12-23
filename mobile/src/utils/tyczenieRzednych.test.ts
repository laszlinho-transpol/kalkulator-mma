import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dopiszZeroOdczytu, formatujKilometraz, hiZPol, htmlTyczenia, kilometrazZCyfr, nazwyDoZapisu, odczytajSesje, odczytajZapiski, ostatniKilometraz, polaczNazwy,
  grupyKilometrazu, kolejnoscKolumn, odczytajFoldery, poWpisieOdczytu, poWpisieRzednej, poWpisieSwiatla, przeliczPoHi, punktZeSpadku, pustaPara, pustaSesja, punktyWFiltrze, sesjaDoZapisu, sesjaMaDane,
  pustyPunkt, pustySpadek, punktyZTekstuTabeli, rozdzielGrupe, rzednaOdsadzkiMm, rzednaZeSwiatlem, tabelaGeodety,
  sesjaPoUruchomieniu, tekstCzasuZapisu, tekstOdczytuMm, tekstRzednej, tekstRzednejWKomorce, ukladTabeli, uzupelnijOdbicie, widokRoznicy, wierszeDoWydruku, wysokoscInstrumentuM, wzorWarstwy,
  przesuniecieKolumnyKilometrazu, przesuniecieNaglowka, zakresKilometrazu, zapisekArkusza, zatwierdzGrupe, type PunktTyczenia,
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
    assert.match(html, /Kilometraż/);
    assert.doesNotMatch(html, /Krawędź lewa/);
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
    assert.equal(tabela.length, 2);
    assert.equal(tabela[0].kilometraz, '106+680');
    assert.equal(tabela[1].kilometraz, '107+570');
    assert.equal(tabela[0].komorki['str L'].rzedna, '135,125');
    assert.equal(tabela[0].komorki['str L'].spadek, '2,00%');
    assert.equal(tabela[0].komorki['-3,74'].rzedna, '135,125');
    assert.equal(tabela[0].komorki['str P'].rzedna, '135,650');
    assert.equal(tabela[0].komorki['3,80'].spadek, '2,00%');
    assert.equal(tabela[1].komorki['str P'].rzedna, '132,123');
    const kolejnosc = kolejnoscKolumn(punkty.filter((p) => p.kilometraz === '106+680')).map((k) => k.nazwa);
    assert.deepEqual(kolejnosc[0], '-3,74');
    assert.ok(kolejnosc.indexOf('-3,74') < kolejnosc.indexOf('str L'));
    assert.ok(kolejnosc.indexOf('str L') < kolejnosc.indexOf('oś'));
    assert.ok(kolejnosc.indexOf('oś') < kolejnosc.indexOf('str P'));
    assert.ok(kolejnosc.indexOf('str P') < kolejnosc.indexOf('3,80'));
    const zHtml = punktyZTekstuTabeli(htmlTyczenia('DK25', punkty, [], null));
    assert.equal(zHtml.length, punkty.length);
    assert.equal(zHtml[0].kilometraz, '106+680');
    const html = htmlTyczenia('DK25', punkty, [], null);
    assert.match(html, /Kilometraż/);
    assert.doesNotMatch(html.split('MMA-TYCZENIE')[0], /Krawędź/);
    const linka = [
      punkt({ id: 'os', opis: 'oś', kilometraz: '0', rzedna: '100,000', odleglosc: '' }),
      punkt({ id: 'l', opis: 'str L', kilometraz: '0', rzedna: '99,930', odleglosc: '-3,50', spadek: '2', kierunek: 'nizsza' }),
      punkt({ id: 'k', opis: 'linka', kilometraz: '0', rzedna: '99,900', odleglosc: '-5,00', spadek: '2', kierunek: 'nizsza' }),
      punkt({ id: 'p', opis: 'str P', kilometraz: '0', rzedna: '100,070', odleglosc: '3,50', spadek: '2', kierunek: 'wyzsza' }),
    ];
    const nazwy = kolejnoscKolumn(linka).map((k) => k.nazwa);
    assert.deepEqual(nazwy, ['linka', 'str L', 'oś', 'str P']);
    assert.equal(tabelaGeodety(linka)[0].kilometraz, '0+000');
    const ukryty = ukladTabeli(linka, { arkusz: true, wybor: { 'str P|spadek': false } });
    assert.ok(ukryty.widoczne.some((k) => k.klucz === 'str L|spadek'));
    assert.ok(!ukryty.widoczne.some((k) => k.klucz === 'str P|spadek'));
    const pustaOs = ukladTabeli(linka, { arkusz: true });
    assert.ok(!pustaOs.widoczne.some((k) => k.klucz === 'oś|spadek'));
    const odkryta = ukladTabeli(linka, { arkusz: true, wybor: { 'oś|spadek': true } });
    assert.ok(odkryta.widoczne.some((k) => k.klucz === 'oś|spadek'));
    const pdf = htmlTyczenia('Arkusz', linka, [], null, { arkusz: true, wybor: { 'str P|spadek': false } });
    const tabelaHtml = pdf.split('MMA-TYCZENIE')[0];
    assert.match(tabelaHtml, /str L/);
    assert.equal((tabelaHtml.match(/Spadek %/g) ?? []).length, 2);
    assert.equal(sesjaMaDane(pustaSesja()), false);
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
    assert.deepEqual(zPowrotem.nazwy.map((n) => n.tekst), ['oś', 'str L', 'str P']);
    assert.equal(zPowrotem.szkic, null);
    const stary = odczytajSesje(JSON.stringify({
      tryb: 'zaawansowany',
      rzednaRepera: '102,580',
      punkty: [{ id: 'p1', opis: 'Oś', kilometraz: '0+010', rzedna: '102,580', odczyt: '1869' }],
      nazwy: ['Oś', 'Strona L'],
    }));
    assert.equal(stary.punkty[0].odleglosc, '');
    assert.deepEqual(stary.nazwy.map((n) => n.tekst), ['oś', 'str L', 'str P']);
    assert.ok(!stary.nazwy.some((n) => n.tekst === 'Strona L'));
    assert.equal(odczytajSesje('nie-json').tryb, 'podstawowy');
  });

  it('odbicie bierze ostatnią warstwę, a własne nazwy zostają', () => {
    const punkty = [
      punkt({ id: '1', opis: 'str L', odleglosc: '-3,24', spadek: '2', kierunek: 'nizsza', swiatlo: '1,5' }),
      punkt({ id: '2', opis: 'str L', odleglosc: '-3,50', spadek: '-2,00', kierunek: 'nizsza', swiatlo: '2' }),
      punkt({ id: '3', opis: 'str P', odleglosc: '3,50', spadek: '2', kierunek: 'wyzsza', swiatlo: '' }),
    ];
    const wzor = wzorWarstwy(punkty, [], 'str L');
    assert.equal(wzor?.odleglosc, '-3,50');
    assert.equal(wzor?.procent, '-2,00');
    assert.equal(wzor?.kierunek, 'nizsza');
    assert.equal(wzor?.swiatlo, '2');
    const uzupelnione = uzupelnijOdbicie({ ...pustySpadek('s', 'str L'), ...wzor, zrodlo: 'spadek' }, '135,650', 'odleglosc');
    assert.equal(uzupelnione.rzedna, '135,580');
    const zeSzkicu = wzorWarstwy(punkty, [
      { ...pustySpadek('s9', 'Odsunięcie L (0,5m)'), odleglosc: '-0,50', procent: '2', kierunek: 'nizsza', swiatlo: '0,5' },
    ], 'Odsunięcie L (0,5m)', 'inny');
    assert.equal(zeSzkicu?.odleglosc, '-0,50');
    assert.equal(zeSzkicu?.swiatlo, '0,5');
    const puste = polaczNazwy(pustaSesja().nazwy, null);
    assert.deepEqual(puste.map((n) => n.tekst), ['oś', 'str L', 'str P', 'Odsunięcie L (0,5m)', 'Odsunięcie P (0,5m)']);
    assert.deepEqual(polaczNazwy(pustaSesja().nazwy, []).map((n) => n.tekst), ['oś', 'str L', 'str P']);
    const zLinka = polaczNazwy(
      [{ tekst: 'linka', widoczna: true }],
      [{ tekst: 'Odsunięcie L (0,5m)', widoczna: true }],
    );
    assert.ok(zLinka.some((n) => n.tekst === 'linka'));
    assert.ok(zLinka.some((n) => n.tekst === 'Odsunięcie P (0,5m)') === false);
    assert.deepEqual(nazwyDoZapisu(puste).map((n) => n.tekst), ['Odsunięcie L (0,5m)', 'Odsunięcie P (0,5m)']);
  });

  it('zaawansowany pokazuje odległość, a po uruchomieniu zakładka jest pusta', () => {
    const linka = [
      punkt({ id: 'os', opis: 'oś', kilometraz: '0', rzedna: '135,650', odleglosc: '' }),
      punkt({ id: 'l', opis: 'str L', kilometraz: '0', rzedna: '135,580', odleglosc: '-3,50', spadek: '2', kierunek: 'nizsza' }),
      punkt({ id: 'k', opis: 'linka', kilometraz: '0', rzedna: '135,550', odleglosc: '-5', spadek: '2', kierunek: 'nizsza' }),
      punkt({ id: 'p', opis: 'str P', kilometraz: '0', rzedna: '135,720', odleglosc: '3,50', spadek: '2', kierunek: 'wyzsza' }),
    ];
    const zaaw = ukladTabeli(linka);
    assert.ok(zaaw.widoczne.some((k) => k.klucz === 'str L|odleglosc'));
    assert.ok(zaaw.widoczne.some((k) => k.klucz === 'str P|odleglosc'));
    assert.ok(zaaw.widoczne.some((k) => k.klucz === 'linka|odleglosc'));
    assert.equal(zaaw.wiersze[0].komorki['str L'].odleglosc, '-3,50');
    assert.equal(zaaw.wiersze[0].komorki['linka'].odleglosc, '-5,00');
    assert.ok(!zaaw.widoczne.some((k) => k.klucz === 'oś|odleglosc'));
    assert.equal(zaaw.wiersze[0].komorki['str P'].odleglosc, '+3,50');
    const arkusz = ukladTabeli(linka, { arkusz: true, wybor: { 'str P|spadek': false, 'str L|odleglosc': false } });
    assert.ok(arkusz.widoczne.some((k) => k.klucz === 'str P|odleglosc'));
    assert.ok(!arkusz.widoczne.some((k) => k.klucz === 'str L|odleglosc'));
    assert.ok(arkusz.widoczne.some((k) => k.klucz === 'str L|spadek'));
    assert.ok(!arkusz.widoczne.some((k) => k.klucz === 'str P|spadek'));
    const sesja = pustaSesja();
    sesja.punkty = linka;
    sesja.szkic = linka[0];
    sesja.spadki = [pustySpadek('s', 'str L')];
    sesja.rzednaRepera = '95,260';
    sesja.arkuszPunkty = [linka[0]];
    const start = sesjaPoUruchomieniu(sesja);
    assert.equal(start.punkty.length, 0);
    assert.equal(start.szkic, null);
    assert.equal(start.spadki.length, 0);
    assert.equal(start.rzednaRepera, '95,260');
    assert.equal(start.arkuszPunkty.length, 1);
    const zapis = odczytajZapiski(JSON.stringify([{ id: 'z1', nazwa: 'Trląg', sesja }]));
    assert.equal(zapis.length, 1);
    assert.equal(zapis[0].nazwa, 'Trląg');
    assert.equal(zapis[0].sesja.punkty.length, 4);
    assert.equal(zapis[0].sesja.punkty[1].odleglosc, '-3,50');
  });

  it('zapis wraca ze spadkiem, odległością i światłem, a odczyt liczy się ze światłem', () => {
    const zatwierdzone = zatwierdzGrupe([], punkt({
      id: 'os', opis: 'oś', kilometraz: '0', rzedna: '135,650',
    }), [
      { ...pustySpadek('s', 'str L'), odleglosc: '-3,50', procent: '-2', kierunek: 'nizsza', swiatlo: '12' },
      { ...pustySpadek('p', 'str P'), odleglosc: '3,80', procent: '2', kierunek: 'wyzsza', swiatlo: '0' },
    ], null);
    assert.equal(zatwierdzone.blad, '');
    const sesja = pustaSesja();
    sesja.punkty = zatwierdzone.punkty;
    const plik = sesjaDoZapisu(sesja);
    const json = JSON.stringify([{ id: 'z1', nazwa: 'Trląg', sesja: plik }]);
    const wczytany = odczytajZapiski(json)[0].sesja.punkty;
    const lewa = wczytany.find((p) => p.opis === 'str L');
    const prawa = wczytany.find((p) => p.opis === 'str P');
    assert.equal(lewa?.odleglosc, '-3,50');
    assert.equal(lewa?.spadek, '-2');
    assert.equal(lewa?.kierunek, 'nizsza');
    assert.equal(lewa?.swiatlo, '12');
    assert.equal(lewa?.rzedna, '135,580');
    assert.equal(prawa?.odleglosc, '3,80');
    assert.equal(tekstRzednejWKomorce(lewa!), '135,580 (+12 cm)');
    assert.equal(tekstRzednejWKomorce({ ...pustaPara(), rzedna: '100,546', swiatlo: '12' }), '100,546 (+12 cm)');
    const tabela = ukladTabeli(wczytany);
    assert.equal(tabela.wiersze[0].komorki['str L'].rzedna, '135,580 (+12 cm)');
    assert.equal(tabela.wiersze[0].komorki['str L'].odleglosc, '-3,50');
    assert.equal(tabela.wiersze[0].komorki['str L'].spadek, '-2,00%');
    assert.equal(tabela.wiersze[0].komorki['str P'].odleglosc, '+3,80');
    const arkusz = ukladTabeli(wczytany, { arkusz: true });
    assert.ok(arkusz.widoczne.some((k) => k.klucz === 'str L|odleglosc'));
    assert.ok(arkusz.widoczne.some((k) => k.klucz === 'str P|odleglosc'));
    const bezLewej = ukladTabeli(wczytany, { arkusz: true, wybor: { 'str L|odleglosc': false } });
    assert.ok(!bezLewej.widoczne.some((k) => k.klucz === 'str L|odleglosc'));
    assert.ok(bezLewej.widoczne.some((k) => k.klucz === 'str P|odleglosc'));
    const pustaOdleglosc = ukladTabeli(wczytany, { arkusz: true });
    assert.ok(!pustaOdleglosc.widoczne.some((k) => k.klucz === 'oś|odleglosc'));
    const odkryta = ukladTabeli(wczytany, { arkusz: true, wybor: { 'oś|odleglosc': true } });
    assert.ok(odkryta.widoczne.some((k) => k.klucz === 'oś|odleglosc'));
    const pdf = htmlTyczenia('Trląg', wczytany, [], null, { arkusz: true, wybor: { 'str P|odleglosc': false } });
    const html = pdf.split('MMA-TYCZENIE')[0];
    assert.match(html, /135,580 \(\+12 cm\)/);
    assert.match(html, /-3,50/);
    assert.equal((html.match(/Odległość/g) ?? []).length, 1);
    const hi = hiZPol('95,260', '1250');
    const zLaty = poWpisieRzednej(hi, { ...pustaPara(), swiatlo: '12' }, '95,260');
    assert.equal(zLaty.odczyt, '1130');
    assert.equal(poWpisieRzednej(hi, pustaPara(), '95,260').odczyt, '1250');
    const start = sesjaPoUruchomieniu(odczytajSesje(JSON.stringify(plik)));
    assert.equal(start.punkty.length, 0);
    assert.equal(odczytajZapiski(json)[0].sesja.punkty.length, 3);
  });

  it('filtr arkusza zostawia kilometraże od–do, a zapis arkusza nie rusza pliku z Zaawansowane', () => {
    const punkty = [
      punkt({ id: 'a', opis: 'oś', kilometraz: '0', rzedna: '135,650' }),
      punkt({ id: 'b', opis: 'oś', kilometraz: '10', rzedna: '135,640' }),
      punkt({ id: 'c', opis: 'oś', kilometraz: '20', rzedna: '135,630' }),
    ];
    assert.deepEqual(zakresKilometrazu(punkty), { od: '0+000', doKm: '0+020' });
    const wZakresie = punktyWFiltrze(punkty, true, '0+010', '0+010');
    assert.equal(wZakresie.length, 1);
    assert.equal(formatujKilometraz(wZakresie[0].kilometraz), '0+010');
    assert.equal(punktyWFiltrze(punkty, true, '10', '20').map((p) => formatujKilometraz(p.kilometraz)).join(','), '0+010,0+020');
    assert.equal(punktyWFiltrze(punkty, false, '0+010', '0+010').length, 3);

    const zaawansowany = pustaSesja();
    zaawansowany.punkty = punkty;
    const plikZaawansowany = {
      id: 'z1',
      nazwa: 'Trląg',
      sesja: sesjaDoZapisu(zaawansowany),
    };
    const arkusz = pustaSesja();
    arkusz.arkuszPunkty = punkty;
    arkusz.punkty = punkty;
    arkusz.arkuszOdhaczone = ['0+010'];
    arkusz.arkuszFiltrOd = '0+010';
    arkusz.arkuszFiltrDo = '0+010';
    arkusz.arkuszFiltrAktywny = true;
    const kiedy = '2026-12-23T09:15:00.000Z';
    const json = JSON.stringify([
      plikZaawansowany,
      {
        id: 'z2',
        nazwa: 'Trląg arkusz',
        rodzaj: 'arkusz',
        folder: 'Budowa A',
        zmieniono: kiedy,
        sesja: sesjaDoZapisu(arkusz),
      },
    ]);
    const lista = odczytajZapiski(json);
    assert.equal(lista.length, 2);
    assert.equal(zapisekArkusza(lista[0]), false);
    assert.equal(lista[0].nazwa, 'Trląg');
    assert.equal(lista[0].sesja.punkty.length, 3);
    assert.equal(lista[0].sesja.punkty[0].rzedna, '135,650');
    assert.equal(zapisekArkusza(lista[1]), true);
    assert.equal(lista[1].folder, 'Budowa A');
    assert.equal(lista[1].sesja.arkuszOdhaczone.join(','), '0+010');
    assert.equal(lista[1].sesja.arkuszFiltrAktywny, true);
    assert.equal(lista[1].sesja.arkuszFiltrOd, '0+010');
    assert.equal(lista[1].sesja.arkuszFiltrDo, '0+010');
    assert.equal(tekstCzasuZapisu(lista[1].zmieniono), '23.12.2026 10:15');
    assert.deepEqual(odczytajFoldery(JSON.stringify(['Budowa A', ' budowa a ', ''])), ['Budowa A']);
    const stary = odczytajZapiski(JSON.stringify([{ id: 'z1', nazwa: 'Trląg', sesja: sesjaDoZapisu(zaawansowany) }]));
    assert.equal(stary[0].rodzaj, 'zaawansowany');
    assert.equal(tekstRzednejWKomorce({ ...pustaPara(), rzedna: '135,580', swiatlo: '12' }), '135,580 (+12 cm)');
  });

  it('nagłówek arkusza zostaje przy przewijaniu i puszcza dopiero na górze tabeli', () => {
    assert.equal(przesuniecieNaglowka(100, 400, 800, 56), 0);
    assert.equal(przesuniecieNaglowka(400, 400, 800, 56), 0);
    assert.equal(przesuniecieNaglowka(520, 400, 800, 56), 120);
    assert.equal(przesuniecieNaglowka(2000, 400, 800, 56), 744);
    assert.equal(przesuniecieNaglowka(400, 400, 800, 56), 0);
  });

  it('kolumna Kilometraż zostaje na miejscu przy przewijaniu w bok', () => {
    assert.equal(przesuniecieKolumnyKilometrazu(0), 0);
    assert.equal(przesuniecieKolumnyKilometrazu(140), 0);
    assert.equal(przesuniecieKolumnyKilometrazu(480), 0);
  });

  it('pole kilometrażu uzupełnia 0+000 od liczby cyfr', () => {
    assert.equal(kilometrazZCyfr(''), '');
    assert.equal(kilometrazZCyfr('10'), '0+010');
    assert.equal(kilometrazZCyfr('106680'), '106+680');
    assert.equal(kilometrazZCyfr('0+010'), '0+010');
    assert.equal(formatujKilometraz('106680'), '106+680');
  });
});
