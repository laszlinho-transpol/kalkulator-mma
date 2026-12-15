// Edycja liczby klawiaturą w aplikacji: cyfry, przecinek, cofnij, wyczyść, zmiana znaku.
// Wcześniej wpisana wartość zostaje. Tylko klawisz C czyści pole.

/** Nowa wartość pola po naciśnięciu klawisza `k`. */
export function klawiszLiczby(wartosc: string, k: string): string {
  if (k === 'C') return '';
  if (k === '±') return wartosc.startsWith('-') ? wartosc.slice(1) : `-${wartosc}`;
  if (/^\d$/.test(k)) return wartosc + k;
  if (k === ',') {
    if (/[.,]/.test(wartosc)) return wartosc;
    return wartosc === '' || wartosc === '-' ? `${wartosc}0,` : `${wartosc},`;
  }
  if (k === '⌫') return wartosc.slice(0, -1);
  return wartosc;
}
