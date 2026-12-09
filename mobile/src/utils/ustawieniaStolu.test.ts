import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  FABRYCZNE_STOLU,
  GRUBOSC_KROK,
  GRUBOSC_MAX,
  GRUBOSC_MIN,
  PREDKOSC_KROK,
  PREDKOSC_MAX,
  PREDKOSC_MIN,
  bazyZZapisu,
  obliczUstawieniaStolu,
  przesunSuwak,
  wartoscStartowaSuwaka,
} from './ustawieniaStolu';

describe('ustawienia stołu', () => {
  it('przy bazowej prędkości i grubości oddaje wartości z bazy', () => {
    const baza = FABRYCZNE_STOLU.podbudowa;
    const w = obliczUstawieniaStolu(baza, baza.predkosc, baza.grubosc);
    assert.equal(w.tamper, 1250);
    assert.equal(w.wibracja, 1400);
    assert.equal(w.ostrzezenieMaksTamper, false);
    assert.ok(Math.abs(w.uderzeniaNaMetr - 1250 / 3.5) < 1e-9);
  });

  it('sma zostaje na swoim maksimum wibracji', () => {
    const baza = FABRYCZNE_STOLU.sma;
    const w = obliczUstawieniaStolu(baza, baza.predkosc, baza.grubosc);
    assert.equal(w.tamper, 950);
    assert.equal(w.wibracja, 850);
  });

  it('grubsza warstwa podnosi nastawę, a cieńsza obniża, w granicach mnożnika', () => {
    const baza = FABRYCZNE_STOLU.podbudowa;
    const grubsza = obliczUstawieniaStolu(baza, 3.5, 16);
    assert.equal(grubsza.tamper, 1500);
    assert.equal(grubsza.wibracja, 1650);
    const ciensza = obliczUstawieniaStolu(baza, 3.5, 2);
    assert.equal(ciensza.tamper, 1000);
    assert.equal(ciensza.wibracja, 1100);
  });

  it('tamper powyżej 1800 blokuje się na maksimum maszyny', () => {
    const w = obliczUstawieniaStolu(FABRYCZNE_STOLU.podbudowa, 7, 10);
    assert.equal(w.tamper, 1800);
    assert.equal(w.ostrzezenieMaksTamper, true);
    assert.equal(w.uderzeniaNaMetr, 1800 / 7);
  });

  it('wibracja nie przekracza maksimum warstwy', () => {
    const w = obliczUstawieniaStolu(FABRYCZNE_STOLU.wiazaca, 7, 6);
    assert.equal(w.wibracja, 1300);
    assert.equal(w.tamper, 1800);
  });

  it('tamper nie schodzi poniżej 500', () => {
    const w = obliczUstawieniaStolu(FABRYCZNE_STOLU.podbudowa, 1, 2);
    assert.equal(w.tamper, 500);
    assert.equal(w.ostrzezenieMaksTamper, false);
  });

  it('zerowa wibracja w bazie zostaje wyłączona', () => {
    const baza = { ...FABRYCZNE_STOLU.scieralna, wibracja: 0 };
    const w = obliczUstawieniaStolu(baza, 3.5, 4);
    assert.equal(w.wibracja, 0);
    assert.equal(w.wibracjaWylaczona, true);
    assert.equal(w.tamper, 1000);
  });

  it('zapis uzupełnia brakującą warstwę fabryką i odrzuca prędkość zero', () => {
    const bazy = bazyZZapisu({
      podbudowa: { tamper: 1300, wibracja: 1500, predkosc: 0, grubosc: 8, maxWibracja: 1700 },
    });
    assert.equal(bazy.podbudowa.tamper, 1300);
    assert.equal(bazy.podbudowa.predkosc, FABRYCZNE_STOLU.podbudowa.predkosc);
    assert.equal(bazy.sma.tamper, FABRYCZNE_STOLU.sma.tamper);
  });

  it('suwak prędkości idzie co 0,1 i staje na krańcach', () => {
    assert.equal(przesunSuwak(3.5, 1, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK), 3.6);
    assert.equal(przesunSuwak(7, 1, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK), 7);
    assert.equal(przesunSuwak(1, -1, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK), 1);
    assert.equal(przesunSuwak(4, 1, GRUBOSC_MIN, GRUBOSC_MAX, GRUBOSC_KROK), 4.5);
    assert.equal(wartoscStartowaSuwaka(8, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK), 7);
  });
});
