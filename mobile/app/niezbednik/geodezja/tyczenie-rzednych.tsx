// Tyczenie po rzędnych: stanowisko z HI, lista punktów, a w trybie zaawansowanym spadek, zamknięcie i raport.

import React, { useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppHeader, Etykieta, Pole, Przycisk, RamkaWyniku, Sekcja, Wiersz, WycinekPola, WycinekWiersz, WycinekWyniku,
  Zakladki, ZasadaDzialania, useMotyw,
} from '../../../src/components/ui';
import { KlawiaturaLiczb, PoleLiczby, StrefaKlawiatury, usePrzewijanieDoStref, zamknijKlawiature } from '../../../src/components/geodezja/KlawiaturaLiczb';
import { fm, liczbaZTekstu } from '../../../src/geodezja/geometria';
import { TYPOGRAFIA } from '../../../src/constants/styl';
import {
  csvTyczenia, hiStanowiska, odchylkaZamkniecia, tekstRaportu, widokPunktu, wierszeRaportu,
  wysokoscWiazacaZOdczytu, type DaneStanowiska,
} from '../../../src/utils/tyczenieRzednych';

const ZASADA = 'geodezja/tyczenie-rzednych';
const TAGI = ['Oś', 'Krawędź L', 'Wpust', 'Koryto'] as const;

type TrybWidoku = 'podstawowy' | 'zaawansowany';
type TrybPunktu = 'tyczenie' | 'pomiar';

interface Stanowisko extends DaneStanowiska {
  id: string;
  opis: string;
}

interface PunktTyczenia {
  id: string;
  nazwa: string;
  tag: string;
  notatka: string;
  tryb: TrybPunktu;
  stanowiskoId: string;
  hProj: string;
  odczyt: string;
  spadBaza: string;
  spad: string;
  spadJednostka: '%' | '‰';
  spadL: string;
}

function pustyPunkt(id: string, numer: number, stanowiskoId: string): PunktTyczenia {
  return {
    id,
    nazwa: `Punkt ${numer}`,
    tag: '',
    notatka: '',
    tryb: 'tyczenie',
    stanowiskoId,
    hProj: '',
    odczyt: '',
    spadBaza: '',
    spad: '',
    spadJednostka: '%',
    spadL: '',
  };
}

function nazwaPoTagu(punkt: PunktTyczenia, tag: string): string {
  if (/^Punkt \d+$/.test(punkt.nazwa) || (TAGI as readonly string[]).includes(punkt.nazwa)) return tag;
  return punkt.nazwa;
}

export default function TyczenieRzednychScreen() {
  const theme = useMotyw();
  const insets = useSafeAreaInsets();
  const { przewijanie, widokStrefy } = usePrzewijanieDoStref();
  const licznik = useRef(2);
  const numerPunktu = useRef(2);
  const [trybWidoku, setTrybWidoku] = useState<TrybWidoku>('podstawowy');
  const [stanowiska, setStanowiska] = useState<Stanowisko[]>([
    { id: 's1', numer: 1, sposob: 'reper', opis: 'Reper', rzedna: '', odczytWstecz: '' },
  ]);
  const [aktualneId, setAktualneId] = useState('s1');
  const [punkty, setPunkty] = useState<PunktTyczenia[]>([pustyPunkt('p1', 1, 's1')]);
  const [zmiana, setZmiana] = useState(false);
  const [sposobZmiany, setSposobZmiany] = useState<'wiazacy' | 'nowy-reper'>('wiazacy');
  const [wybranyPunktId, setWybranyPunktId] = useState<string | null>(null);
  const [odczytWPrzod, setOdczytWPrzod] = useState('');
  const [nowyOdczytWstecz, setNowyOdczytWstecz] = useState('');
  const [nowaRzedna, setNowaRzedna] = useState('');
  const [bladZmiany, setBladZmiany] = useState('');
  const [historiaOtwarta, setHistoriaOtwarta] = useState(false);
  const [reperKonca, setReperKonca] = useState('');
  const [odczytKonca, setOdczytKonca] = useState('');
  const [komunikat, setKomunikat] = useState('');

  const aktualne = stanowiska.find((s) => s.id === aktualneId) ?? stanowiska[0];
  const hiAktualne = hiStanowiska(aktualne);
  const zaawansowany = trybWidoku === 'zaawansowany';

  const hiPoId = useMemo(() => new Map(stanowiska.map((s) => [s.id, hiStanowiska(s)])), [stanowiska]);

  const punktyZWysokoscia = punkty.flatMap((p) => {
    const widok = widokPunktu({ tryb: p.tryb, hiM: hiPoId.get(p.stanowiskoId) ?? null, hProj: p.hProj, odczyt: p.odczyt });
    return widok.hRzeczywistaM == null ? [] : [{ punkt: p, h: widok.hRzeczywistaM }];
  });

  const hZOdczytu = hiAktualne == null ? null : wysokoscWiazacaZOdczytu(hiAktualne, odczytWPrzod);
  const wybrany = punktyZWysokoscia.find((p) => p.punkt.id === wybranyPunktId) ?? null;
  const hWiazace = odczytWPrzod.trim() ? hZOdczytu : (wybrany?.h ?? null);

  const zamkniecie = (() => {
    if (hiAktualne == null || !reperKonca.trim() || !odczytKonca.trim()) return null;
    const h = liczbaZTekstu(reperKonca);
    const o = liczbaZTekstu(odczytKonca);
    if (h == null || o == null) return null;
    return odchylkaZamkniecia(hiAktualne, o, h);
  })();

  const zmienStanowisko = (czesc: Partial<Stanowisko>) => {
    setStanowiska((lista) => lista.map((s) => (s.id === aktualne.id ? { ...s, ...czesc } : s)));
  };

  const zmienPunkt = (id: string, czesc: Partial<PunktTyczenia>) => {
    setPunkty((lista) => lista.map((p) => (p.id === id ? { ...p, ...czesc } : p)));
  };

  const dodajPunkt = (wzor?: PunktTyczenia) => {
    const numer = numerPunktu.current;
    numerPunktu.current += 1;
    const id = `p${licznik.current}`;
    licznik.current += 1;
    const swiezy = pustyPunkt(id, numer, aktualne.id);
    if (!wzor) {
      setPunkty((lista) => [...lista, swiezy]);
      return;
    }
    setPunkty((lista) => [...lista, {
      ...swiezy,
      tag: wzor.tag,
      notatka: wzor.notatka,
      tryb: wzor.tryb,
      hProj: wzor.hProj,
      spadBaza: wzor.spadBaza,
      spad: wzor.spad,
      spadJednostka: wzor.spadJednostka,
      spadL: wzor.spadL,
    }]);
  };

  const ustawNoweStanowisko = () => {
    const numer = aktualne.numer + 1;
    const id = `s${licznik.current}`;
    if (sposobZmiany === 'nowy-reper') {
      const hi = hiStanowiska({ numer, sposob: 'nowy-reper', rzedna: nowaRzedna, odczytWstecz: nowyOdczytWstecz });
      if (hi == null) {
        setBladZmiany('Wpisz rzędną nowego repera w metrach i odczyt wstecz w milimetrach.');
        return;
      }
      const nowe: Stanowisko = {
        id, numer, sposob: 'nowy-reper', opis: 'Nowy reper', rzedna: nowaRzedna, odczytWstecz: nowyOdczytWstecz,
      };
      setStanowiska((lista) => [...lista, nowe]);
    } else {
      if (hWiazace == null || !nowyOdczytWstecz.trim()) {
        setBladZmiany('Wybierz pomierzony punkt albo wpisz odczyt w przód, a potem nowy odczyt wstecz.');
        return;
      }
      const rzedna = fm(hWiazace, 3);
      if (hiStanowiska({ numer, sposob: 'wiazacy', rzedna, odczytWstecz: nowyOdczytWstecz }) == null) {
        setBladZmiany('Nowy odczyt wstecz musi być liczbą w milimetrach.');
        return;
      }
      const opis = odczytWPrzod.trim() ? 'Z odczytu w przód' : `Z punktu ${wybrany?.punkt.nazwa ?? ''}`.trim();
      const nowe: Stanowisko = {
        id, numer, sposob: 'wiazacy', opis, rzedna, odczytWstecz: nowyOdczytWstecz,
      };
      setStanowiska((lista) => [...lista, nowe]);
    }
    licznik.current += 1;
    setAktualneId(id);
    setZmiana(false);
    setBladZmiany('');
    setWybranyPunktId(null);
    setOdczytWPrzod('');
    setNowyOdczytWstecz('');
    setNowaRzedna('');
    setHistoriaOtwarta(true);
  };

  const raport = () => {
    const wiersze = wierszeRaportu({
      stanowiska,
      punkty: punkty.map((p) => ({
        nazwa: p.nazwa, notatka: p.notatka, tryb: p.tryb, stanowiskoId: p.stanowiskoId, hProj: p.hProj, odczyt: p.odczyt,
      })),
    });
    const liniaZamkniecia = zamkniecie ? `${zamkniecie.tekst}` : null;
    return { wiersze, tekst: tekstRaportu(wiersze, liniaZamkniecia), csv: csvTyczenia(wiersze, liniaZamkniecia) };
  };

  const kopiujRaport = async () => {
    await Clipboard.setStringAsync(raport().tekst);
    setKomunikat('Raport skopiowany.');
  };

  const eksportujCsv = async () => {
    const csv = `\uFEFF${raport().csv}`;
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tyczenie-rzednych.csv';
        a.click();
        URL.revokeObjectURL(url);
        setKomunikat('Plik CSV zapisany.');
        return;
      }
      const doc = new File(Paths.document, 'tyczenie-rzednych.csv');
      doc.write(csv);
      await Sharing.shareAsync(doc.uri, { mimeType: 'text/csv', dialogTitle: 'Eksport tyczenia' });
      setKomunikat('Plik CSV gotowy.');
    } catch (e) {
      setKomunikat(e instanceof Error ? e.message : 'Nie udało się zapisać CSV.');
    }
  };

  const etykietaRzednej = aktualne.sposob === 'wiazacy' ? 'Rzędna punktu wiążącego' : 'Rzędna repera';

  return (
    <View style={[styles.ekran, { backgroundColor: theme.colors.background }]}>
      <AppHeader
        tytul="Tyczenie po rzędnych"
        podtytul="Odczyt łaty z projektu"
        lewy={{ tekst: '‹ Wstecz', onPress: () => router.back() }}
        zasada={ZASADA}
      />
      <ScrollView ref={przewijanie} contentContainerStyle={[styles.tresc, { paddingBottom: insets.bottom + 16 }]} keyboardShouldPersistTaps="handled">
        <ZasadaDzialania
          klucz={ZASADA}
          slajdy={[
            {
              tytul: 'Stanowisko i HI',
              rysunek: <WycinekWyniku etykieta="Wysokość instrumentu" wartosc="96,510 m" />,
              opis: 'Rzędna repera w metrach i odczyt wstecz w milimetrach dają wysokość instrumentu. **HI = rzędna + odczyt / 1000**. Przykład: 95,260 m i 1250 mm to **96,510 m**.',
            },
            {
              tytul: 'Punkty',
              rysunek: (
                <WycinekWiersz>
                  <WycinekPola etykieta="H projektowana" wartosc="95,260" jednostka="m" aktywne />
                  <WycinekPola etykieta="Odczyt" wartosc="" jednostka="mm" />
                </WycinekWiersz>
              ),
              opis: 'Zaczynasz od **Punkt 1**. **Dodaj punkt** dokłada kolejny, **Duplikuj** kopiuje rzędną i ustawienia, bez odczytu. Puste okienko odczytu pokazuje cel. Wpisanej liczby kalkulator nie nadpisuje.',
            },
            {
              tytul: 'Wykop albo nasyp',
              rysunek: <WycinekWyniku etykieta="Polecenie" wartosc="WYKOP / OBNIŻYĆ" />,
              opis: 'Po rzeczywistym odczycie: za wysoko **WYKOP / OBNIŻYĆ**, za nisko **NASYP / PODNIEŚĆ**, w tolerancji ±2 mm **W POZIOMIE**. Gdy projekt jest nad instrumentem, nie pokazujemy ujemnej łaty — jest ostrzeżenie, żeby przestawić niwelator.',
            },
            {
              tytul: 'Nowe stanowisko',
              rysunek: <WycinekWyniku etykieta="Stanowiska" wartosc="#1 → #2" />,
              opis: '**Zmiana stanowiska** bierze punkt wiążący albo nowy reper i nowy odczyt wstecz. Stare punkty zostają przy HI swojego stanowiska. **Zaawansowany** dodaje spadek, zamknięcie ciągu, notatkę oraz **Kopiuj raport** i **Eksportuj CSV**.',
            },
          ]}
        />

        <Zakladki
          theme={theme}
          aktywna={trybWidoku}
          onZmien={setTrybWidoku}
          zakladki={[['podstawowy', 'Podstawowy'], ['zaawansowany', 'Zaawansowany']]}
        />

        <View ref={widokStrefy('stanowisko')}>
          <StrefaKlawiatury nazwa="stanowisko">
            <Sekcja
              tytul="Reper / stanowisko"
              info="HI = rzędna repera + odczyt wstecz w mm / 1000. Nowe punkty biorą HI tego stanowiska. Stare zostają przy swoim."
            >
              <Text style={[TYPOGRAFIA.duza, { color: theme.colors.text }]}>Stanowisko #{aktualne.numer}</Text>
              <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>{aktualne.opis}</Text>
              <Wiersz>
                <PoleLiczby
                  etykieta={etykietaRzednej}
                  value={aktualne.rzedna}
                  onChangeText={(rzedna) => zmienStanowisko({ rzedna })}
                  jednostka="m"
                  accessibilityLabel={`${etykietaRzednej} [m]`}
                />
                <PoleLiczby
                  etykieta="Odczyt wstecz"
                  value={aktualne.odczytWstecz}
                  onChangeText={(odczytWstecz) => zmienStanowisko({ odczytWstecz })}
                  jednostka="mm"
                  accessibilityLabel="Odczyt wstecz [mm]"
                />
              </Wiersz>
              {hiAktualne != null ? (
                <RamkaWyniku
                  etykieta="Wysokość instrumentu"
                  wartosc={`${fm(hiAktualne, 3)} m`}
                  accessibilityLabel={`Wysokość instrumentu stanowiska ${fm(hiAktualne, 3)} m`}
                />
              ) : (
                <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>
                  Wpisz rzędną i odczyt wstecz, żeby policzyć HI.
                </Text>
              )}
              <Przycisk
                tekst="Zmiana stanowiska"
                wariant={zmiana ? 'drugi' : 'glowny'}
                onPress={() => { setZmiana((v) => !v); setBladZmiany(''); }}
                accessibilityLabel="Zmiana stanowiska"
              />
              {zmiana ? (
                <View style={[styles.panel, { borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}>
                  <Text style={[TYPOGRAFIA.duza, { color: theme.colors.text }]}>Stanowisko #{aktualne.numer + 1}</Text>
                  <Przycisk
                    tekst="Z punktu wiążącego"
                    wariant={sposobZmiany === 'wiazacy' ? 'glowny' : 'drugi'}
                    onPress={() => setSposobZmiany('wiazacy')}
                  />
                  <Przycisk
                    tekst="Z nowego repera"
                    wariant={sposobZmiany === 'nowy-reper' ? 'glowny' : 'drugi'}
                    onPress={() => setSposobZmiany('nowy-reper')}
                  />
                  {sposobZmiany === 'wiazacy' ? (
                    <>
                      <Etykieta tekst="Wcześniej pomierzony punkt" />
                      {punktyZWysokoscia.length === 0 ? (
                        <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>
                          Nie ma jeszcze punktu z odczytem. Wpisz ostatni odczyt w przód.
                        </Text>
                      ) : (
                        <View style={styles.tagi}>
                          {punktyZWysokoscia.map(({ punkt, h }) => (
                            <Przycisk
                              key={punkt.id}
                              maly
                              tekst={`${punkt.nazwa} ${fm(h, 3)}`}
                              wariant={wybranyPunktId === punkt.id && !odczytWPrzod.trim() ? 'glowny' : 'drugi'}
                              onPress={() => { setWybranyPunktId(punkt.id); setOdczytWPrzod(''); }}
                              accessibilityLabel={`Punkt wiążący ${punkt.nazwa}`}
                            />
                          ))}
                        </View>
                      )}
                      <PoleLiczby
                        etykieta="Ostatni odczyt w przód"
                        value={odczytWPrzod}
                        onChangeText={setOdczytWPrzod}
                        jednostka="mm"
                        info="Gdy pole jest wypełnione, wysokość punktu wiążącego liczy się z bieżącego HI, a nie z wybranej karty."
                        accessibilityLabel="Ostatni odczyt w przód [mm]"
                      />
                      {hWiazace != null ? (
                        <Text style={{ color: theme.colors.text, fontWeight: '800' }}>
                          Punkt wiążący: {fm(hWiazace, 3)} m
                        </Text>
                      ) : null}
                    </>
                  ) : (
                    <PoleLiczby
                      etykieta="Nowa rzędna repera"
                      value={nowaRzedna}
                      onChangeText={setNowaRzedna}
                      jednostka="m"
                      accessibilityLabel="Nowa rzędna repera [m]"
                    />
                  )}
                  <PoleLiczby
                    etykieta="Nowy odczyt wstecz"
                    value={nowyOdczytWstecz}
                    onChangeText={setNowyOdczytWstecz}
                    jednostka="mm"
                    accessibilityLabel="Nowy odczyt wstecz [mm]"
                  />
                  {bladZmiany ? (
                    <Text style={{ color: theme.colors.danger, fontWeight: '800' }}>{bladZmiany}</Text>
                  ) : null}
                  <Przycisk tekst={`Ustaw stanowisko #${aktualne.numer + 1}`} onPress={ustawNoweStanowisko} />
                  <Przycisk tekst="Anuluj" wariant="tekst" onPress={() => { setZmiana(false); setBladZmiany(''); }} />
                </View>
              ) : null}
              {stanowiska.length > 1 ? (
                <Przycisk
                  tekst={historiaOtwarta ? 'Schowaj historię stanowisk' : 'Historia stanowisk'}
                  wariant="drugi"
                  onPress={() => setHistoriaOtwarta((v) => !v)}
                />
              ) : null}
              {historiaOtwarta ? (
                <Text accessibilityLabel="Historia stanowisk" style={{ color: theme.colors.text, fontWeight: '800' }}>
                  {stanowiska.map((s, i) => {
                    const hi = hiPoId.get(s.id);
                    const hiTekst = hi == null ? 'bez HI' : `${fm(hi, 3)} m`;
                    return `${i ? ' → ' : ''}#${s.numer} ${hiTekst}`;
                  }).join('')}
                </Text>
              ) : null}
              <KlawiaturaLiczb />
            </Sekcja>
          </StrefaKlawiatury>
        </View>

        {punkty.map((punkt) => (
          <View key={punkt.id} ref={widokStrefy(punkt.id)}>
            <KartaPunktu
              punkt={punkt}
              hiM={hiPoId.get(punkt.stanowiskoId) ?? null}
              numerStanowiska={stanowiska.find((s) => s.id === punkt.stanowiskoId)?.numer ?? aktualne.numer}
              zaawansowany={zaawansowany}
              moznaUsunac={punkty.length > 1}
              onZmien={(czesc) => zmienPunkt(punkt.id, czesc)}
              onDuplikuj={() => dodajPunkt(punkt)}
              onUsun={() => setPunkty((lista) => lista.filter((p) => p.id !== punkt.id))}
            />
          </View>
        ))}

        <Przycisk tekst="Dodaj punkt" ikona="plus" onPress={() => dodajPunkt()} accessibilityLabel="Dodaj punkt" />

        {zaawansowany ? (
          <View ref={widokStrefy('zamkniecie')}>
            <StrefaKlawiatury nazwa="zamkniecie">
              <Sekcja
                tytul="Zamknięcie ciągu"
                info="Odchyłka to różnica rzędnej z ostatniego odczytu i repera końcowego. Do ±2 mm status to OK."
              >
                <Wiersz>
                  <PoleLiczby
                    etykieta="Reper końcowy"
                    value={reperKonca}
                    onChangeText={setReperKonca}
                    jednostka="m"
                    accessibilityLabel="Reper końcowy [m]"
                  />
                  <PoleLiczby
                    etykieta="Odczyt końcowy"
                    value={odczytKonca}
                    onChangeText={setOdczytKonca}
                    jednostka="mm"
                    accessibilityLabel="Odczyt końcowy [mm]"
                  />
                </Wiersz>
                {zamkniecie ? (
                  <RamkaWyniku
                    etykieta="Odchyłka zamknięcia"
                    wartosc={zamkniecie.tekst}
                    kolor={zamkniecie.status === 'OK' ? theme.colors.success : theme.colors.danger}
                    accessibilityLabel={`Odchyłka zamknięcia ${zamkniecie.tekst}`}
                  />
                ) : (
                  <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>
                    Opcjonalnie. Wpisz reper końcowy i odczyt końcowy.
                  </Text>
                )}
                <KlawiaturaLiczb />
              </Sekcja>
            </StrefaKlawiatury>
          </View>
        ) : null}

        {zaawansowany ? (
          <Sekcja tytul="Raport" info="Stanowiska, punkty i odchyłki. Kopiowanie nie zamyka ekranu.">
            <Przycisk tekst="Kopiuj raport" ikona="kopiuj" onPress={kopiujRaport} accessibilityLabel="Kopiuj raport" />
            <Przycisk tekst="Eksportuj CSV" ikona="udostepnij" wariant="drugi" onPress={eksportujCsv} accessibilityLabel="Eksportuj CSV" />
            {komunikat ? <Text style={{ color: theme.colors.success, fontWeight: '800' }}>{komunikat}</Text> : null}
          </Sekcja>
        ) : null}
      </ScrollView>
    </View>
  );
}

function KartaPunktu({
  punkt, hiM, numerStanowiska, zaawansowany, moznaUsunac, onZmien, onDuplikuj, onUsun,
}: {
  punkt: PunktTyczenia;
  hiM: number | null;
  numerStanowiska: number;
  zaawansowany: boolean;
  moznaUsunac: boolean;
  onZmien: (czesc: Partial<PunktTyczenia>) => void;
  onDuplikuj: () => void;
  onUsun: () => void;
}) {
  const theme = useMotyw();
  const widok = widokPunktu({
    tryb: punkt.tryb,
    hiM,
    hProj: punkt.hProj,
    odczyt: punkt.odczyt,
    spadBaza: punkt.spadBaza,
    spad: punkt.spad,
    spadJednostka: punkt.spadJednostka,
    spadL: punkt.spadL,
  });
  const polecenie = widok.polecenie;
  const kolorPolecenia = polecenie?.rodzaj === 'poziom' ? theme.colors.success : theme.colors.danger;

  return (
    <StrefaKlawiatury nazwa={punkt.id}>
      <Sekcja tytul={punkt.nazwa} info={`Stanowisko #${numerStanowiska}. ${hiM == null ? 'To stanowisko nie ma jeszcze HI.' : `HI ${fm(hiM, 3)} m.`}`}>
        <Text style={{ color: theme.colors.textSecondary, fontWeight: '800' }}>
          Stanowisko #{numerStanowiska}{hiM == null ? '' : ` · HI ${fm(hiM, 3)} m`}
        </Text>
        <Pole
          etykieta="Nazwa"
          value={punkt.nazwa}
          onChangeText={(nazwa) => onZmien({ nazwa })}
          onFocus={zamknijKlawiature}
          accessibilityLabel={`Nazwa ${punkt.nazwa}`}
        />
        <View style={styles.tagi}>
          {TAGI.map((tag) => (
            <Przycisk
              key={tag}
              maly
              tekst={tag}
              wariant={punkt.tag === tag ? 'glowny' : 'drugi'}
              onPress={() => onZmien({ tag, nazwa: nazwaPoTagu(punkt, tag) })}
              accessibilityLabel={`Tag ${tag}`}
            />
          ))}
        </View>
        <View style={styles.rzad}>
          <Przycisk
            tekst="Tyczenie"
            wariant={punkt.tryb === 'tyczenie' ? 'glowny' : 'drugi'}
            onPress={() => onZmien({ tryb: 'tyczenie' })}
            style={styles.polowa}
            accessibilityLabel={`Tyczenie ${punkt.nazwa}`}
          />
          <Przycisk
            tekst="Pomiar"
            wariant={punkt.tryb === 'pomiar' ? 'glowny' : 'drugi'}
            onPress={() => onZmien({ tryb: 'pomiar' })}
            style={styles.polowa}
            accessibilityLabel={`Pomiar ${punkt.nazwa}`}
          />
        </View>

        {punkt.tryb === 'tyczenie' ? (
          <PoleLiczby
            etykieta="Rzędna projektowana"
            value={punkt.hProj}
            onChangeText={(hProj) => onZmien({ hProj })}
            jednostka="m"
            accessibilityLabel={`Rzędna projektowana ${punkt.nazwa} [m]`}
          />
        ) : null}

        {zaawansowany && punkt.tryb === 'tyczenie' ? (
          <View style={[styles.panel, { borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}>
            <Etykieta tekst="Spadek podłużny albo poprzeczny" info="Plus podnosi punkt. Procent dzieli się przez 100, promil przez 1000. Wynik wstawia się dopiero po stuknięciu." />
            <Wiersz>
              <PoleLiczby
                etykieta="Rzędna bazowa"
                value={punkt.spadBaza}
                onChangeText={(spadBaza) => onZmien({ spadBaza })}
                jednostka="m"
                accessibilityLabel={`Rzędna bazowa ${punkt.nazwa}`}
              />
              <PoleLiczby
                etykieta="Spadek"
                value={punkt.spad}
                onChangeText={(spad) => onZmien({ spad })}
                jednostka={punkt.spadJednostka}
                accessibilityLabel={`Spadek ${punkt.nazwa}`}
              />
            </Wiersz>
            <View style={styles.rzad}>
              <Przycisk tekst="%" wariant={punkt.spadJednostka === '%' ? 'glowny' : 'drugi'} onPress={() => onZmien({ spadJednostka: '%' })} style={styles.polowa} accessibilityLabel={`Spadek w procentach ${punkt.nazwa}`} />
              <Przycisk tekst="‰" wariant={punkt.spadJednostka === '‰' ? 'glowny' : 'drugi'} onPress={() => onZmien({ spadJednostka: '‰' })} style={styles.polowa} accessibilityLabel={`Spadek w promilach ${punkt.nazwa}`} />
            </View>
            <PoleLiczby
              etykieta="Odległość albo szerokość"
              value={punkt.spadL}
              onChangeText={(spadL) => onZmien({ spadL })}
              jednostka="m"
              accessibilityLabel={`Odległość albo szerokość ${punkt.nazwa}`}
            />
            {widok.rzednaZeSpadkuM != null ? (
              <>
                <Text style={{ color: theme.colors.text, fontWeight: '800' }}>
                  Ze spadku: {fm(widok.rzednaZeSpadkuM, 3)} m
                </Text>
                <Przycisk
                  tekst="Ustaw rzędną projektową"
                  wariant="drugi"
                  onPress={() => onZmien({ hProj: fm(widok.rzednaZeSpadkuM as number, 3) })}
                  accessibilityLabel={`Ustaw rzędną projektową ${punkt.nazwa}`}
                />
              </>
            ) : null}
          </View>
        ) : null}

        <PoleLiczby
          etykieta={punkt.tryb === 'tyczenie' ? 'Odczyt rzeczywisty' : 'Odczyt'}
          value={punkt.odczyt}
          onChangeText={(odczyt) => onZmien({ odczyt })}
          jednostka="mm"
          placeholder={widok.celMm == null ? undefined : String(widok.celMm)}
          accessibilityLabel={punkt.tryb === 'tyczenie' ? `Odczyt rzeczywisty ${punkt.nazwa} [mm]` : `Odczyt ${punkt.nazwa} [mm]`}
        />

        {widok.celMm != null ? (
          <Text accessibilityLabel={`Do uzyskania ${punkt.nazwa}: ${widok.celMm} mm`} style={{ color: theme.colors.success, fontWeight: '800', fontSize: 18 }}>
            Do uzyskania: {widok.celMm} mm
          </Text>
        ) : null}
        {widok.powyzejMm != null ? (
          <Text accessibilityLabel={`Rzędna powyżej linii celowania instrumentu o ${widok.powyzejMm} mm`} style={{ color: theme.colors.danger, fontWeight: '800', fontSize: 16 }}>
            Rzędna powyżej linii celowania instrumentu o {widok.powyzejMm} mm – przestaw niwelator wyżej lub użyj łaty odwróconej
          </Text>
        ) : null}
        {punkt.tryb === 'pomiar' && widok.hRzeczywistaM != null ? (
          <RamkaWyniku
            etykieta="Rzędna punktu"
            wartosc={`${fm(widok.hRzeczywistaM, 3)} m`}
            accessibilityLabel={`Rzędna punktu ${punkt.nazwa} ${fm(widok.hRzeczywistaM, 3)} m`}
          />
        ) : null}
        {polecenie ? (
          <>
            <Text accessibilityLabel={polecenie.tekst} style={{ color: kolorPolecenia, fontWeight: '800', fontSize: 20 }}>
              {polecenie.tekst}
            </Text>
            <Text style={{ color: theme.colors.text, fontWeight: '700' }}>
              H rzeczywista {fm(polecenie.hRzeczywistaM, 3)} m
            </Text>
          </>
        ) : null}

        {zaawansowany ? (
          <Pole
            etykieta="Notatka"
            value={punkt.notatka}
            onChangeText={(notatka) => onZmien({ notatka })}
            onFocus={zamknijKlawiature}
            placeholder="oś, krawędź L, woda"
            accessibilityLabel={`Notatka ${punkt.nazwa}`}
          />
        ) : null}

        <View style={styles.rzad}>
          <Przycisk tekst="Duplikuj" wariant="drugi" onPress={onDuplikuj} style={styles.polowa} accessibilityLabel={`Duplikuj ${punkt.nazwa}`} />
          {moznaUsunac ? (
            <Przycisk tekst="Usuń" wariant="niebezpieczny" onPress={onUsun} style={styles.polowa} accessibilityLabel={`Usuń ${punkt.nazwa}`} />
          ) : null}
        </View>
        <KlawiaturaLiczb />
      </Sekcja>
    </StrefaKlawiatury>
  );
}

const styles = StyleSheet.create({
  ekran: { flex: 1 },
  tresc: { padding: 14, gap: 12 },
  panel: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  tagi: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rzad: { flexDirection: 'row', gap: 8 },
  polowa: { flex: 1 },
});
