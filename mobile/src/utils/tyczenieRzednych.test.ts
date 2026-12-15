import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  celLaty, csvTyczenia, hiStanowiska, odchylkaZamkniecia, polecenieRoboty, rzednaZeSpadku,
  widokPunktu, wierszeRaportu, wysokoscInstrumentuM, wysokoscWiazacaZOdczytu,
} from './tyczenieRzednych';

describe('tyczenie po rzędnych', () => {
  it('reper 95,260 m i odczyt 1250 mm dają HI 96,510 m', () => {
    assert.equal(wysokoscInstrumentuM(95.26, 1250), 96.51);
    const hi = hiStanowiska({ numer: 1, sposob: 'reper', rzedna: '95,260', odczytWstecz: '1250' });
    assert.equal(hi, 96.51);
    assert.equal(hiStanowiska({ numer: 1, sposob: 'reper', rzedna: '95.260', odczytWstecz: '1250' }), 96.51);
  });

  it('odczyt docelowy to (HI − H proj) w milimetrach, bez ujemnej liczby', () => {
    const hi = 96.51;
    assert.deepEqual(celLaty(hi, 95.26), { rodzaj: 'odczyt', mm: 1250 });
    const ponad = celLaty(hi, 97);
    assert.equal(ponad.rodzaj, 'powyzej');
    if (ponad.rodzaj === 'powyzej') assert.equal(ponad.mm, 490);
  });

  it('1230 mm na projekcie 95,260 m każe obniżyć o 20 mm', () => {
    const w = polecenieRoboty(96.51, 95.26, 1230);
    assert.equal(w.rodzaj, 'wykop');
    assert.equal(w.tekst, 'WYKOP / OBNIŻYĆ o 20 mm');
    assert.equal(Math.round(w.hRzeczywistaM * 1000), 95280);
  });

  it('za nisko każe podnieść, a ±2 mm jest w poziomie', () => {
    assert.equal(polecenieRoboty(96.51, 95.26, 1280).tekst, 'NASYP / PODNIEŚĆ o 30 mm');
    assert.equal(polecenieRoboty(96.51, 95.26, 1251).tekst, 'W POZIOMIE (0 mm)');
  });

  it('wpisany odczyt zostaje osobno od celu', () => {
    const pusty = widokPunktu({ tryb: 'tyczenie', hiM: 96.51, hProj: '95,260', odczyt: '' });
    assert.equal(pusty.celMm, 1250);
    assert.equal(pusty.polecenie, null);
    const wpis = widokPunktu({ tryb: 'tyczenie', hiM: 96.51, hProj: '95,260', odczyt: '1230' });
    assert.equal(wpis.celMm, 1250);
    assert.equal(wpis.polecenie?.tekst, 'WYKOP / OBNIŻYĆ o 20 mm');
  });

  it('pomiar liczy samą rzędną z odczytu', () => {
    const w = widokPunktu({ tryb: 'pomiar', hiM: 96.51, hProj: '', odczyt: '1480' });
    assert.equal(w.celMm, null);
    assert.equal(Math.round((w.hRzeczywistaM ?? 0) * 1000), 95030);
  });

  it('spadek 2% na 10 m podnosi bazę o 0,200 m', () => {
    assert.equal(Math.round(rzednaZeSpadku(95.26, 2, '%', 10) * 1000), 95460);
    assert.equal(Math.round(rzednaZeSpadku(95.26, 5, '‰', 20) * 1000), 95360);
  });

  it('zamknięcie ±2 mm jest OK, większe jest przekroczone', () => {
    assert.equal(odchylkaZamkniecia(96.51, 1252, 95.26).status, 'OK');
    const duza = odchylkaZamkniecia(96.51, 1200, 95.26);
    assert.equal(duza.status, 'Przekroczona');
    assert.equal(duza.mm, 50);
  });

  it('nowe stanowisko bierze wysokość punktu wiążącego i nowy odczyt wstecz', () => {
    const h = wysokoscWiazacaZOdczytu(96.51, '1480');
    assert.equal(Math.round((h ?? 0) * 1000), 95030);
    const hi = hiStanowiska({ numer: 2, sposob: 'wiazacy', rzedna: '95,030', odczytWstecz: '1320' });
    assert.equal(hi, 96.35);
  });

  it('raport i CSV pamiętają HI stanowiska punktu', () => {
    const wiersze = wierszeRaportu({
      stanowiska: [
        { id: 's1', numer: 1, sposob: 'reper', rzedna: '95,260', odczytWstecz: '1250' },
        { id: 's2', numer: 2, sposob: 'wiazacy', rzedna: '95,280', odczytWstecz: '1400' },
      ],
      punkty: [
        { nazwa: 'Oś', notatka: 'oś', tryb: 'tyczenie', stanowiskoId: 's1', hProj: '95,260', odczyt: '1230' },
        { nazwa: 'Punkt 2', notatka: '', tryb: 'pomiar', stanowiskoId: 's2', hProj: '', odczyt: '1000' },
      ],
    });
    assert.equal(wiersze[0].hi, '96,510');
    assert.equal(wiersze[0].polecenie, 'WYKOP / OBNIŻYĆ o 20 mm');
    assert.equal(wiersze[1].stanowisko, '#2');
    assert.equal(wiersze[1].hi, '96,680');
    assert.match(csvTyczenia(wiersze), /Oś/);
    assert.match(csvTyczenia(wiersze), /96,510/);
  });
});
