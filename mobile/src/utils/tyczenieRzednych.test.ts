import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { odczytLatyZRzednych, tyczeniePoRzednych } from './tyczenieRzednych';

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
});
