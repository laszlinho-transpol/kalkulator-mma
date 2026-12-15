import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { odchylkaPunktu, odczytLatyZRzednych, odczytZWysokosciInstrumentu, tyczeniePoRzednych, wysokoscInstrumentuM } from './tyczenieRzednych';

describe('tyczenie po rzędnych', () => {
  it('niższy punkt B ma większy odczyt', () => {
    assert.equal(odczytLatyZRzednych(1500, 100, 99.85), 1650);
  });

  it('wyższy punkt B ma mniejszy odczyt', () => {
    assert.equal(odczytLatyZRzednych(1420, 100, 100.12), 1300);
    assert.equal(odczytLatyZRzednych(1300, 100.12, 100), 1420);
  });

  it('puste okienko dostaje cel, a wpis zostaje', () => {
    const w = tyczeniePoRzednych({ rzednaA: '100', rzednaB: '99,85', odczytA: '1500', odczytB: '' });
    assert.equal(w.a.zrodlo, 'wpis');
    assert.equal(w.a.tekst, '1500');
    assert.equal(w.b.zrodlo, 'cel');
    assert.equal(w.b.tekst, '1650');
  });

  it('liczy w drugą stronę, gdy wpisany jest tylko odczyt B', () => {
    const w = tyczeniePoRzednych({ rzednaA: '100,00', rzednaB: '99,85', odczytA: '', odczytB: '1650' });
    assert.equal(w.a.zrodlo, 'cel');
    assert.equal(w.a.tekst, '1500');
    assert.equal(w.b.zrodlo, 'wpis');
  });

  it('dwa ręczne odczyty gaszą wyliczenie', () => {
    const w = tyczeniePoRzednych({ rzednaA: '100', rzednaB: '99,85', odczytA: '1500', odczytB: '1700' });
    assert.equal(w.a.zrodlo, 'wpis');
    assert.equal(w.b.zrodlo, 'wpis');
    assert.equal(w.b.tekst, '1700');
  });

  it('bez obu rzędnych puste okienko zostaje puste', () => {
    const w = tyczeniePoRzednych({ rzednaA: '100', rzednaB: '', odczytA: '1500', odczytB: '' });
    assert.equal(w.a.zrodlo, 'wpis');
    assert.equal(w.b.zrodlo, 'puste');
    assert.equal(w.b.tekst, '');
  });

  it('reper 100 m i odczyt 1500 mm dają HI 101,500 m', () => {
    assert.equal(wysokoscInstrumentuM(100, 1500), 101.5);
    const w = tyczeniePoRzednych({
      rzednaA: '', rzednaB: '', odczytA: '', odczytB: '',
      rzednaRepera: '100', odczytRepera: '1500',
    });
    assert.equal(w.hi.zrodlo, 'reper');
    assert.equal(w.hi.tekst, '101,500');
  });

  it('z HI liczy odczyt pustego punktu i nie rusza wpisu', () => {
    assert.equal(odczytZWysokosciInstrumentu(101.5, 99.85), 1650);
    const w = tyczeniePoRzednych({
      rzednaA: '100', rzednaB: '99,85', odczytA: '', odczytB: '1700',
      rzednaRepera: '100', odczytRepera: '1500',
    });
    assert.equal(w.a.zrodlo, 'cel');
    assert.equal(w.a.tekst, '1500');
    assert.equal(w.b.zrodlo, 'wpis');
    assert.equal(w.b.tekst, '1700');
    assert.equal(w.odchylkaB?.mm, -50);
    assert.equal(w.odchylkaB?.slowo, 'za nisko');
  });

  it('wpisane HI ma pierwszeństwo przed reperem', () => {
    const w = tyczeniePoRzednych({
      rzednaA: '100', rzednaB: '', odczytA: '', odczytB: '',
      rzednaRepera: '100', odczytRepera: '1500', hi: '102',
    });
    assert.equal(w.hi.zrodlo, 'wpis');
    assert.equal(w.hi.tekst, '102,000');
    assert.equal(w.a.tekst, '2000');
  });

  it('odchyłka: plus za wysoko, minus za nisko, zero na rzędnej', () => {
    const hi = 101.5;
    assert.deepEqual(
      { mm: odchylkaPunktu(hi, 1630, 99.85).mm, slowo: odchylkaPunktu(hi, 1630, 99.85).slowo },
      { mm: 20, slowo: 'za wysoko' },
    );
    assert.equal(odchylkaPunktu(hi, 1665, 99.85).tekst, '-15 mm, za nisko');
    assert.equal(odchylkaPunktu(hi, 1650, 99.85).tekst, '0 mm, na rzędnej');
  });

  it('bez HI nie ma odchyłki, a dwa punkty liczą się po staremu', () => {
    const w = tyczeniePoRzednych({ rzednaA: '100', rzednaB: '99,85', odczytA: '1500', odczytB: '1700' });
    assert.equal(w.hi.zrodlo, 'brak');
    assert.equal(w.odchylkaA, null);
    assert.equal(w.odchylkaB, null);
  });
});
