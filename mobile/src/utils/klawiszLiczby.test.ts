import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { klawiszLiczby } from './klawiszLiczby';

describe('klawiatura liczbowa', () => {
  it('wcześniejsze dane zostają, a C czyści pole do nowego wpisu', () => {
    let v = klawiszLiczby('1300', '1');
    assert.equal(v, '13001');
    v = klawiszLiczby(v, 'C');
    assert.equal(v, '');
    for (const k of ['1', '2', '4', '5']) v = klawiszLiczby(v, k);
    assert.equal(v, '1245');
  });

  it('przecinek tylko raz, z zerem na początku', () => {
    assert.equal(klawiszLiczby('', ','), '0,');
    assert.equal(klawiszLiczby('2', ','), '2,');
    assert.equal(klawiszLiczby('2,5', ','), '2,5');
    assert.equal(klawiszLiczby('-', ','), '-0,');
  });

  it('cofnij i zmiana znaku nie kasują całej liczby', () => {
    assert.equal(klawiszLiczby('2,50', '⌫'), '2,5');
    assert.equal(klawiszLiczby('0', '7'), '07');
    assert.equal(klawiszLiczby('2,5', 'C'), '');
    assert.equal(klawiszLiczby('2,5', '±'), '-2,5');
    assert.equal(klawiszLiczby('-2,5', '±'), '2,5');
  });
});
