// Tyczenie po rzędnych: szybki jeden punkt albo lista z kilometrażem, spadkiem i arkuszem.

import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as MailComposer from 'expo-mail-composer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppHeader, Etykieta, Pole, Przycisk, RamkaWyniku, Sekcja, WycinekPola, WycinekWiersz, WycinekWyniku,
  Wybor, Zakladki, ZasadaDzialania, useMotyw,
} from '../../../src/components/ui';
import {
  KlawiaturaLiczb, PoleLiczby, StrefaKlawiatury, useAktywnaStrefa, usePrzewijanieDoStref, zamknijKlawiature,
} from '../../../src/components/geodezja/KlawiaturaLiczb';
import { udostepnijHtmlJakoPdf } from '../../../src/eksport/udostepnijPdf';
import { fm } from '../../../src/geodezja/geometria';
import { TYPOGRAFIA } from '../../../src/constants/styl';
import {
  NAZWY_SZYBKIE, dopiszZeroOdczytu, formatujKilometraz, hiZPol, htmlTyczenia, kilometrazDoEdycji,
  odczytajSesje, odczytajZapiski, ostatniKilometraz, poWpisieOdczytu, poWpisieRzednej, przeliczPoHi,
  punktZeSpadku, pustaSesja, pustyPunkt, pustyWierszArkusza, tekstTyczenia, widokRoznicy,
  type ParaPol, type PunktTyczenia, type SesjaTyczenia, type WierszArkusza, type ZapisekTyczenia,
} from '../../../src/utils/tyczenieRzednych';

const ZASADA = 'geodezja/tyczenie-rzednych';
const KLUCZ_SESJI = '@mma:tyczenie-sesja';
const KLUCZ_ZAPISKI = '@mma:tyczenie-zapiski';

function nastepnyLicznik(sesja: SesjaTyczenia, zapiski: ZapisekTyczenia[]): number {
  const ids = [
    ...sesja.punkty.map((p) => p.id),
    ...sesja.arkusz.map((w) => w.id),
    ...zapiski.map((z) => z.id),
  ];
  const numery = ids.map((id) => Number(id.replace(/\D/g, '')) || 0);
  return Math.max(1, ...numery) + 1;
}

function zHi(sesja: SesjaTyczenia): SesjaTyczenia {
  const hi = hiZPol(sesja.rzednaRepera, sesja.odczytRepera);
  return {
    ...sesja,
    punkt: przeliczPoHi(hi, sesja.punkt),
    punkty: sesja.punkty.map((p) => ({ ...p, ...przeliczPoHi(hi, p) })),
    arkusz: sesja.arkusz.map((w) => ({
      ...w,
      os: przeliczPoHi(hi, w.os),
      lewa: przeliczPoHi(hi, w.lewa),
      prawa: przeliczPoHi(hi, w.prawa),
    })),
  };
}

function zakonczStrefa(sesja: SesjaTyczenia, strefa: string): SesjaTyczenia {
  if (strefa === 'reper-odczyt') return { ...sesja, odczytRepera: dopiszZeroOdczytu(sesja.odczytRepera) };
  if (strefa === 'podstawowy-odczyt') {
    return { ...sesja, punkt: { ...sesja.punkt, odczyt: dopiszZeroOdczytu(sesja.punkt.odczyt) } };
  }
  const punkt = /^punkt-(.+)-(odczyt|km)$/.exec(strefa);
  if (punkt) {
    const [, id, pole] = punkt;
    return {
      ...sesja,
      punkty: sesja.punkty.map((p) => {
        if (p.id !== id) return p;
        if (pole === 'odczyt') return { ...p, odczyt: dopiszZeroOdczytu(p.odczyt) };
        return { ...p, kilometraz: formatujKilometraz(p.kilometraz) };
      }),
    };
  }
  const ark = /^arkusz-(.+)-(km|odczyt-os|odczyt-l|odczyt-p)$/.exec(strefa);
  if (!ark) return sesja;
  const [, id, pole] = ark;
  return {
    ...sesja,
    arkusz: sesja.arkusz.map((w) => {
      if (w.id !== id) return w;
      if (pole === 'km') return { ...w, kilometraz: formatujKilometraz(w.kilometraz) };
      const klucz = pole === 'odczyt-os' ? 'os' : pole === 'odczyt-l' ? 'lewa' : 'prawa';
      return { ...w, [klucz]: { ...w[klucz], odczyt: dopiszZeroOdczytu(w[klucz].odczyt) } };
    }),
  };
}

export default function TyczenieRzednychScreen() {
  const theme = useMotyw();
  const insets = useSafeAreaInsets();
  const { przewijanie, widokStrefy } = usePrzewijanieDoStref();
  const strefa = useAktywnaStrefa();
  const licznik = useRef(3);
  const poprzedniaStrefa = useRef<string | null>(null);
  const [sesja, setSesja] = useState<SesjaTyczenia>(pustaSesja);
  const [zapiski, setZapiski] = useState<ZapisekTyczenia[]>([]);
  const [gotowe, setGotowe] = useState(false);
  const [menedzer, setMenedzer] = useState(false);
  const [nowaNazwa, setNowaNazwa] = useState('');
  const [nazwaZapisu, setNazwaZapisu] = useState('');
  const [komunikat, setKomunikat] = useState('');
  const [bladSpadku, setBladSpadku] = useState('');

  useEffect(() => {
    let zyje = true;
    Promise.all([AsyncStorage.getItem(KLUCZ_SESJI), AsyncStorage.getItem(KLUCZ_ZAPISKI)]).then(([a, b]) => {
      if (!zyje) return;
      const wczytana = odczytajSesje(a);
      const lista = odczytajZapiski(b);
      licznik.current = nastepnyLicznik(wczytana, lista);
      setSesja(wczytana);
      setZapiski(lista);
      setGotowe(true);
    }).catch(() => { if (zyje) setGotowe(true); });
    return () => { zyje = false; };
  }, []);

  useEffect(() => {
    if (gotowe) void AsyncStorage.setItem(KLUCZ_SESJI, JSON.stringify(sesja));
  }, [sesja, gotowe]);

  useEffect(() => {
    if (gotowe) void AsyncStorage.setItem(KLUCZ_ZAPISKI, JSON.stringify(zapiski));
  }, [zapiski, gotowe]);

  useEffect(() => {
    const byla = poprzedniaStrefa.current;
    poprzedniaStrefa.current = strefa;
    if (!byla || byla === strefa) return;
    setSesja((s) => zakonczStrefa(s, byla));
  }, [strefa]);

  const hi = hiZPol(sesja.rzednaRepera, sesja.odczytRepera);
  const nowyId = (prefix: string) => {
    const id = `${prefix}${licznik.current}`;
    licznik.current += 1;
    return id;
  };

  const ustawReper = (czesc: Partial<Pick<SesjaTyczenia, 'rzednaRepera' | 'odczytRepera'>>) => {
    setSesja((s) => zHi({ ...s, ...czesc }));
  };

  const ustawPunktPodstawowy = (para: ParaPol) => setSesja((s) => ({ ...s, punkt: para }));

  const ustawPunkt = (id: string, para: PunktTyczenia) => {
    setSesja((s) => ({ ...s, punkty: s.punkty.map((p) => (p.id === id ? para : p)) }));
  };

  const dodajPunkt = () => {
    setSesja((s) => ({
      ...s,
      punkty: [...s.punkty, pustyPunkt(nowyId('p'), s.pokazKilometraz ? ostatniKilometraz(s.punkty) : '')],
    }));
  };

  const dodajZeSpadku = () => {
    const id = nowyId('p');
    setSesja((s) => {
      const punkt = punktZeSpadku({
        id,
        baza: s.spadBaza,
        procent: s.spadProcent,
        szerokosc: s.spadSzerokosc,
        kierunek: s.spadKierunek,
        hiM: hiZPol(s.rzednaRepera, s.odczytRepera),
        kilometraz: s.pokazKilometraz ? ostatniKilometraz(s.punkty) : '',
      });
      if (!punkt) return s;
      return { ...s, punkty: [...s.punkty, punkt] };
    });
    setBladSpadku(punktZeSpadku({
      id, baza: sesja.spadBaza, procent: sesja.spadProcent, szerokosc: sesja.spadSzerokosc,
      kierunek: sesja.spadKierunek, hiM: hi, kilometraz: '',
    }) ? '' : 'Wpisz rzędną bazową, spadek w procentach i szerokość.');
  };

  const zapiszPodNazwa = () => {
    const nazwa = nazwaZapisu.trim();
    if (!nazwa) {
      setKomunikat('Wpisz nazwę zapisku.');
      return;
    }
    const istniejacy = zapiski.find((z) => z.nazwa.toLowerCase() === nazwa.toLowerCase());
    const id = istniejacy?.id ?? nowyId('z');
    const wpis: ZapisekTyczenia = { id, nazwa, sesja };
    setZapiski((lista) => (istniejacy ? lista.map((z) => (z.id === id ? wpis : z)) : [wpis, ...lista]));
    setKomunikat(`Zapisane: ${nazwa}.`);
  };

  const otworz = (z: ZapisekTyczenia) => {
    setSesja(z.sesja);
    licznik.current = Math.max(licznik.current, nastepnyLicznik(z.sesja, zapiski));
    setNazwaZapisu(z.nazwa);
    setKomunikat(`Otwarte: ${z.nazwa}.`);
  };

  const html = () => htmlTyczenia(nazwaZapisu, sesja.punkty, sesja.arkusz, hi);

  const drukuj = async () => {
    try {
      await udostepnijHtmlJakoPdf(html(), 'Tyczenie po rzędnych');
      setKomunikat('Tabela gotowa do druku.');
    } catch (e) {
      setKomunikat(e instanceof Error ? e.message : 'Nie udało się przygotować PDF.');
    }
  };

  const wyslij = async () => {
    const temat = nazwaZapisu.trim() ? `Tyczenie ${nazwaZapisu.trim()}` : 'Tyczenie po rzędnych';
    const tresc = tekstTyczenia(nazwaZapisu.trim(), sesja.punkty, hi);
    try {
      if (Platform.OS === 'web') {
        if (typeof document !== 'undefined') {
          const a = document.createElement('a');
          a.href = `mailto:?subject=${encodeURIComponent(temat)}&body=${encodeURIComponent(tresc)}`;
          a.click();
        }
        setKomunikat('Otwarta wiadomość z tabelą.');
        return;
      }
      const { uri } = await Print.printToFileAsync({ html: html() });
      if (await MailComposer.isAvailableAsync()) {
        await MailComposer.composeAsync({ subject: temat, body: tresc, attachments: [uri] });
      } else {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Tyczenie po rzędnych' });
      }
      setKomunikat('Wiadomość przygotowana.');
    } catch (e) {
      setKomunikat(e instanceof Error ? e.message : 'Nie udało się otworzyć wiadomości.');
    }
  };

  return (
    <View style={[styles.ekran, { backgroundColor: theme.colors.background }]}>
      <AppHeader
        tytul="Tyczenie po rzędnych"
        podtytul="Odczyt łaty z projektu"
        lewy={{ tekst: '‹ Wstecz', onPress: () => router.back() }}
        zasada={ZASADA}
      />
      <ScrollView ref={przewijanie} contentContainerStyle={[styles.tresc, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <ZasadaDzialania
          klucz={ZASADA}
          slajdy={[
            {
              tytul: 'Reper i jeden punkt',
              rysunek: <WycinekWyniku etykieta="Wysokość instrumentu" wartosc="96,510 m" />,
              opis: 'Wersja **podstawowa** liczy jeden punkt. Rzędna repera i odczyt wstecz dają HI. Wpisz rzędną albo odczyt — drugie okienko uzupełnia się samo.',
            },
            {
              tytul: 'Różnica w centymetrach',
              rysunek: <WycinekWyniku etykieta="Różnica" wartosc="Wykop 2,0 cm" />,
              opis: 'Gdy sam wpiszesz rzędną i odczyt, widać różnicę w centymetrach: **Wykop** albo **Nasyp**. Trzy cyfry łaty dostają zero z przodu: 923 to **0923**.',
            },
            {
              tytul: 'Nazwy i kilometraż',
              rysunek: (
                <WycinekWiersz>
                  <WycinekPola etykieta="Kilometraż" wartosc="0+010" />
                  <WycinekPola etykieta="Opis" wartosc="Oś" aktywne />
                </WycinekWiersz>
              ),
              opis: '**Zaawansowany** ma wiele punktów. Szybko: Oś, Strona L, Strona P. Dalej lista nazw i **+ Dodaj**. Kilometraż włączasz ptaszkiem. Wpis 10 daje **0+010**. Kolejny punkt bierze ten sam kilometraż.',
            },
            {
              tytul: 'Spadek i arkusz',
              rysunek: <WycinekWyniku etykieta="Odsadzka" wartosc="rzędna niższa" />,
              opis: 'Spadek włączasz ptaszkiem. Kierunek jest jawny: **rzędna wyższa** albo **niższa**. Arkusz zapisujesz z góry. Po wpisaniu repera odczyty docelowe wypełniają się same. Zapisek zostaje po cofnięciu.',
            },
          ]}
        />

        <Zakladki
          theme={theme}
          aktywna={sesja.tryb}
          onZmien={(tryb) => setSesja((s) => ({ ...s, tryb }))}
          zakladki={[['podstawowy', 'Podstawowy'], ['zaawansowany', 'Zaawansowany']]}
        />

        <Sekcja tytul="Reper" info="HI = rzędna repera + odczyt wstecz w mm / 1000. Klawiatura siedzi pod polem, które właśnie uzupełniasz.">
          <BlokLiczb strefa="reper-rzedna" widokStrefy={widokStrefy}>
            <PoleLiczby
              etykieta="Rzędna repera"
              value={sesja.rzednaRepera}
              onChangeText={(rzednaRepera) => ustawReper({ rzednaRepera })}
              jednostka="m"
              accessibilityLabel="Rzędna repera [m]"
            />
          </BlokLiczb>
          <BlokLiczb strefa="reper-odczyt" widokStrefy={widokStrefy}>
            <PoleLiczby
              etykieta="Odczyt wstecz"
              value={sesja.odczytRepera}
              onChangeText={(odczytRepera) => ustawReper({ odczytRepera })}
              jednostka="mm"
              accessibilityLabel="Odczyt wstecz [mm]"
            />
          </BlokLiczb>
          {hi != null ? (
            <RamkaWyniku
              etykieta="Wysokość instrumentu"
              wartosc={`${fm(hi, 3)} m`}
              accessibilityLabel={`Wysokość instrumentu ${fm(hi, 3)} m`}
            />
          ) : (
            <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>
              Wpisz rzędną i odczyt wstecz, żeby policzyć HI.
            </Text>
          )}
        </Sekcja>

        {sesja.tryb === 'podstawowy' ? (
          <Sekcja tytul="Punkt" info="Jedno z okienek uzupełnia drugie. Dwa własne wpisy pokazują różnicę w centymetrach. C czyści tylko aktywne pole.">
            <BlokLiczb strefa="podstawowy-rzedna" widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Rzędna"
                value={sesja.punkt.rzedna}
                onChangeText={(rzedna) => ustawPunktPodstawowy(poWpisieRzednej(hi, sesja.punkt, rzedna))}
                jednostka="m"
                accessibilityLabel="Rzędna punktu [m]"
              />
            </BlokLiczb>
            <BlokLiczb strefa="podstawowy-odczyt" widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Odczyt"
                value={sesja.punkt.odczyt}
                onChangeText={(odczyt) => ustawPunktPodstawowy(poWpisieOdczytu(hi, sesja.punkt, odczyt))}
                jednostka="mm"
                accessibilityLabel="Odczyt punktu [mm]"
              />
            </BlokLiczb>
            <WynikPary hi={hi} para={sesja.punkt} />
          </Sekcja>
        ) : (
          <>
            <Sekcja tytul="Nazwy" info="Szybki wybór jest przy punkcie. Tu edytujesz listę: krawężnik, obrzeże, wpust i własne nazwy.">
              <Przycisk
                tekst={menedzer ? 'Schowaj listę nazw' : '+ Dodaj'}
                wariant="drugi"
                onPress={() => setMenedzer((v) => !v)}
                accessibilityLabel="Dodaj nazwę"
              />
              {menedzer ? (
                <View style={[styles.panel, { borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}>
                  {sesja.nazwy.map((nazwa, indeks) => (
                    <View key={indeks} style={styles.rzad}>
                      <View style={styles.polowa}>
                        <Pole
                          value={nazwa}
                          onChangeText={(tekst) => setSesja((s) => {
                            const stare = s.nazwy[indeks];
                            return {
                              ...s,
                              nazwy: s.nazwy.map((n, i) => (i === indeks ? tekst : n)),
                              punkty: s.punkty.map((p) => (p.opis === stare ? { ...p, opis: tekst } : p)),
                            };
                          })}
                          onFocus={zamknijKlawiature}
                          accessibilityLabel={`Nazwa na liście ${nazwa}`}
                        />
                      </View>
                      <Przycisk
                        tekst="Usuń"
                        wariant="niebezpieczny"
                        onPress={() => setSesja((s) => ({ ...s, nazwy: s.nazwy.filter((_, i) => i !== indeks) }))}
                        accessibilityLabel={`Usuń nazwę ${nazwa}`}
                      />
                    </View>
                  ))}
                  <Pole
                    etykieta="Nowa nazwa"
                    value={nowaNazwa}
                    onChangeText={setNowaNazwa}
                    onFocus={zamknijKlawiature}
                    accessibilityLabel="Nowa nazwa"
                  />
                  <Przycisk
                    tekst="Dodaj nazwę"
                    onPress={() => {
                      const nazwa = nowaNazwa.trim();
                      if (!nazwa) return;
                      setSesja((s) => ({ ...s, nazwy: s.nazwy.includes(nazwa) ? s.nazwy : [...s.nazwy, nazwa] }));
                      setNowaNazwa('');
                    }}
                  />
                </View>
              ) : null}
            </Sekcja>

            <Wybor
              zaznaczony={sesja.pokazKilometraz}
              etykieta={sesja.pokazKilometraz ? '☑ Kilometraż' : '☐ Kilometraż'}
              accessibilityLabel="Kilometraż"
              onPress={() => setSesja((s) => ({ ...s, pokazKilometraz: !s.pokazKilometraz }))}
            />

            {sesja.punkty.map((punkt) => (
              <KartaPunktu
                key={punkt.id}
                punkt={punkt}
                hi={hi}
                pokazKilometraz={sesja.pokazKilometraz}
                nazwy={sesja.nazwy}
                moznaUsunac={sesja.punkty.length > 1}
                widokStrefy={widokStrefy}
                onZmien={(para) => ustawPunkt(punkt.id, para)}
                onUsun={() => setSesja((s) => ({ ...s, punkty: s.punkty.filter((p) => p.id !== punkt.id) }))}
                onDodajNazwe={() => setMenedzer(true)}
              />
            ))}
            <Przycisk tekst="Dodaj punkt" ikona="plus" onPress={dodajPunkt} accessibilityLabel="Dodaj punkt" />

            <Wybor
              zaznaczony={sesja.spadekWlaczony}
              etykieta={sesja.spadekWlaczony ? '☑ Spadek' : '☐ Spadek'}
              accessibilityLabel="Spadek"
              onPress={() => setSesja((s) => ({ ...s, spadekWlaczony: !s.spadekWlaczony }))}
            />
            {sesja.spadekWlaczony ? (
              <Sekcja tytul="Spadek" info="Procent i szerokość odsadzki. Kierunek wybierasz przyciskiem: rzędna wyższa albo niższa. Nowy punkt dostaje rzędną i odczyt.">
                <BlokLiczb strefa="spad-baza" widokStrefy={widokStrefy}>
                  <PoleLiczby etykieta="Rzędna bazowa" value={sesja.spadBaza} onChangeText={(spadBaza) => setSesja((s) => ({ ...s, spadBaza }))} jednostka="m" accessibilityLabel="Rzędna bazowa [m]" />
                </BlokLiczb>
                <BlokLiczb strefa="spad-procent" widokStrefy={widokStrefy}>
                  <PoleLiczby etykieta="Spadek" value={sesja.spadProcent} onChangeText={(spadProcent) => setSesja((s) => ({ ...s, spadProcent }))} jednostka="%" accessibilityLabel="Spadek procent" />
                </BlokLiczb>
                <BlokLiczb strefa="spad-szerokosc" widokStrefy={widokStrefy}>
                  <PoleLiczby etykieta="Szerokość odsadzki" value={sesja.spadSzerokosc} onChangeText={(spadSzerokosc) => setSesja((s) => ({ ...s, spadSzerokosc }))} jednostka="m" accessibilityLabel="Szerokość odsadzki [m]" />
                </BlokLiczb>
                <View style={styles.rzad}>
                  <Przycisk tekst="Rzędna wyższa" wariant={sesja.spadKierunek === 'wyzsza' ? 'glowny' : 'drugi'} onPress={() => setSesja((s) => ({ ...s, spadKierunek: 'wyzsza' }))} style={styles.polowa} accessibilityLabel="Rzędna wyższa" />
                  <Przycisk tekst="Rzędna niższa" wariant={sesja.spadKierunek === 'nizsza' ? 'glowny' : 'drugi'} onPress={() => setSesja((s) => ({ ...s, spadKierunek: 'nizsza' }))} style={styles.polowa} accessibilityLabel="Rzędna niższa" />
                </View>
                {bladSpadku ? <Text style={{ color: theme.colors.danger, fontWeight: '800' }}>{bladSpadku}</Text> : null}
                <Przycisk tekst="Dodaj punkt ze spadku" onPress={dodajZeSpadku} accessibilityLabel="Dodaj punkt ze spadku" />
              </Sekcja>
            ) : null}

            <Sekcja tytul="Arkusz tyczenia" info="Kilometraże i rzędne osi oraz krawędzi zapisane z góry. Po wpisaniu repera odczyty docelowe wypełniają się same.">
              {sesja.arkusz.map((wiersz) => (
                <ArkuszWiersz
                  key={wiersz.id}
                  wiersz={wiersz}
                  hi={hi}
                  moznaUsunac={sesja.arkusz.length > 1}
                  widokStrefy={widokStrefy}
                  onZmien={(w) => setSesja((s) => ({ ...s, arkusz: s.arkusz.map((x) => (x.id === w.id ? w : x)) }))}
                  onUsun={() => setSesja((s) => ({ ...s, arkusz: s.arkusz.filter((x) => x.id !== wiersz.id) }))}
                />
              ))}
              <Przycisk
                tekst="Dodaj kilometraż"
                wariant="drugi"
                ikona="plus"
                onPress={() => setSesja((s) => {
                  const km = ostatniKilometraz(s.arkusz);
                  return { ...s, arkusz: [...s.arkusz, { ...pustyWierszArkusza(nowyId('a')), kilometraz: km }] };
                })}
                accessibilityLabel="Dodaj kilometraż arkusza"
              />
            </Sekcja>

            <Sekcja tytul="Zapiski" info="Zapis pod nazwą zostaje w telefonie. PDF to tabela do druku, mail zabiera tę samą tabelę.">
              <Pole
                etykieta="Nazwa zapisku"
                value={nazwaZapisu}
                onChangeText={setNazwaZapisu}
                onFocus={zamknijKlawiature}
                accessibilityLabel="Nazwa zapisku"
              />
              <Przycisk tekst="Zapisz" onPress={zapiszPodNazwa} accessibilityLabel="Zapisz zapisek" />
              <Przycisk tekst="PDF" wariant="drugi" onPress={drukuj} accessibilityLabel="Przygotuj PDF" />
              <Przycisk tekst="Wyślij mailem" wariant="drugi" ikona="udostepnij" onPress={wyslij} accessibilityLabel="Wyślij mailem" />
              {komunikat ? <Text style={{ color: theme.colors.success, fontWeight: '800' }}>{komunikat}</Text> : null}
              {zapiski.map((z) => (
                <View key={z.id} style={styles.rzad}>
                  <Przycisk tekst={z.nazwa} wariant="drugi" onPress={() => otworz(z)} style={styles.polowa} accessibilityLabel={`Otwórz ${z.nazwa}`} />
                  <Przycisk tekst="Usuń" wariant="niebezpieczny" onPress={() => setZapiski((lista) => lista.filter((x) => x.id !== z.id))} accessibilityLabel={`Usuń zapisek ${z.nazwa}`} />
                </View>
              ))}
            </Sekcja>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function BlokLiczb({ strefa, widokStrefy, children }: {
  strefa: string;
  widokStrefy: (nazwa: string) => (v: View | null) => void;
  children: React.ReactNode;
}) {
  return (
    <View ref={widokStrefy(strefa)}>
      <StrefaKlawiatury nazwa={strefa}>
        {children}
        <KlawiaturaLiczb />
      </StrefaKlawiatury>
    </View>
  );
}

function WynikPary({ hi, para }: { hi: number | null; para: ParaPol }) {
  const theme = useMotyw();
  const widok = widokRoznicy(hi, para);
  const kolor = widok.tekst === 'W poziomie' ? theme.colors.success : theme.colors.danger;
  return (
    <View style={{ gap: 4 }}>
      {widok.powyzejMm != null && para.zrodloOdczytu !== 'wpis' ? (
        <Text accessibilityLabel={`Rzędna powyżej linii celowania instrumentu o ${widok.powyzejMm} mm`} style={{ color: theme.colors.danger, fontWeight: '800', fontSize: 16 }}>
          Rzędna powyżej linii celowania instrumentu o {widok.powyzejMm} mm – przestaw niwelator wyżej lub użyj łaty odwróconej
        </Text>
      ) : null}
      {widok.tekst ? (
        <Text accessibilityLabel={widok.tekst} style={{ color: kolor, fontWeight: '800', fontSize: 22 }}>{widok.tekst}</Text>
      ) : null}
      {widok.hZOdczytu && para.zrodloRzednej === 'wpis' && para.zrodloOdczytu === 'wpis' ? (
        <Text style={{ color: theme.colors.text, fontWeight: '700' }}>Z odczytu {widok.hZOdczytu} m</Text>
      ) : null}
    </View>
  );
}

function KartaPunktu({
  punkt, hi, pokazKilometraz, nazwy, moznaUsunac, widokStrefy, onZmien, onUsun, onDodajNazwe,
}: {
  punkt: PunktTyczenia;
  hi: number | null;
  pokazKilometraz: boolean;
  nazwy: string[];
  moznaUsunac: boolean;
  widokStrefy: (nazwa: string) => (v: View | null) => void;
  onZmien: (punkt: PunktTyczenia) => void;
  onUsun: () => void;
  onDodajNazwe: () => void;
}) {
  const theme = useMotyw();
  const ustawOpis = (opis: string) => onZmien({ ...punkt, opis });
  return (
    <Sekcja tytul={punkt.opis || 'Punkt'} info="Opis bierzesz z przycisku albo z listy. Odczyt i rzędna uzupełniają się nawzajem, dopóki sam nie wpiszesz obu.">
      <View style={styles.tagi}>
        {NAZWY_SZYBKIE.map((nazwa) => (
          <Przycisk key={nazwa} maly tekst={nazwa} wariant={punkt.opis === nazwa ? 'glowny' : 'drugi'} onPress={() => ustawOpis(nazwa)} accessibilityLabel={`Opis ${nazwa}`} />
        ))}
      </View>
      <View style={styles.tagi}>
        {nazwy.map((nazwa) => (
          <Przycisk key={nazwa} maly tekst={nazwa} wariant={punkt.opis === nazwa ? 'glowny' : 'drugi'} onPress={() => ustawOpis(nazwa)} accessibilityLabel={`Opis ${nazwa}`} />
        ))}
        <Przycisk maly tekst="+ Dodaj" wariant="drugi" onPress={onDodajNazwe} accessibilityLabel="Dodaj nazwę z listy" />
      </View>
      {pokazKilometraz ? (
        <BlokLiczb strefa={`punkt-${punkt.id}-km`} widokStrefy={widokStrefy}>
          <PoleLiczby
            etykieta="Kilometraż"
            value={punkt.kilometraz}
            onChangeText={(kilometraz) => onZmien({ ...punkt, kilometraz })}
            onAktywacja={() => onZmien({ ...punkt, kilometraz: kilometrazDoEdycji(punkt.kilometraz) })}
            info="Wpis metrów. 10 staje się 0+010."
            accessibilityLabel={`Kilometraż ${punkt.opis || punkt.id}`}
          />
          {formatujKilometraz(punkt.kilometraz) && formatujKilometraz(punkt.kilometraz) !== punkt.kilometraz ? (
            <Text style={[TYPOGRAFIA.duza, { color: theme.colors.text }]}>{formatujKilometraz(punkt.kilometraz)}</Text>
          ) : null}
        </BlokLiczb>
      ) : null}
      <BlokLiczb strefa={`punkt-${punkt.id}-rzedna`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Rzędna"
          value={punkt.rzedna}
          onChangeText={(rzedna) => onZmien({ ...punkt, ...poWpisieRzednej(hi, punkt, rzedna) })}
          jednostka="m"
          accessibilityLabel={`Rzędna ${punkt.opis || punkt.id}`}
        />
      </BlokLiczb>
      <BlokLiczb strefa={`punkt-${punkt.id}-odczyt`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Odczyt"
          value={punkt.odczyt}
          onChangeText={(odczyt) => onZmien({ ...punkt, ...poWpisieOdczytu(hi, punkt, odczyt) })}
          jednostka="mm"
          accessibilityLabel={`Odczyt ${punkt.opis || punkt.id}`}
        />
      </BlokLiczb>
      <WynikPary hi={hi} para={punkt} />
      {moznaUsunac ? (
        <Przycisk tekst="Usuń" wariant="niebezpieczny" onPress={onUsun} accessibilityLabel={`Usuń ${punkt.opis || 'punkt'}`} />
      ) : null}
    </Sekcja>
  );
}

function ArkuszWiersz({
  wiersz, hi, moznaUsunac, widokStrefy, onZmien, onUsun,
}: {
  wiersz: WierszArkusza;
  hi: number | null;
  moznaUsunac: boolean;
  widokStrefy: (nazwa: string) => (v: View | null) => void;
  onZmien: (wiersz: WierszArkusza) => void;
  onUsun: () => void;
}) {
  const theme = useMotyw();
  const para = (klucz: 'os' | 'lewa' | 'prawa', rzedna: boolean, tekst: string) => {
    const aktualna = wiersz[klucz];
    const nastepna = rzedna ? poWpisieRzednej(hi, aktualna, tekst) : poWpisieOdczytu(hi, aktualna, tekst);
    onZmien({ ...wiersz, [klucz]: nastepna });
  };
  const polePary = (klucz: 'os' | 'lewa' | 'prawa', etykieta: string) => (
    <View style={{ gap: 8 }}>
      <Etykieta tekst={etykieta} />
      <BlokLiczb strefa={`arkusz-${wiersz.id}-h-${klucz}`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Rzędna"
          value={wiersz[klucz].rzedna}
          onChangeText={(t) => para(klucz, true, t)}
          jednostka="m"
          accessibilityLabel={`${etykieta} rzędna ${wiersz.kilometraz || wiersz.id}`}
        />
      </BlokLiczb>
      <BlokLiczb strefa={`arkusz-${wiersz.id}-odczyt-${klucz === 'os' ? 'os' : klucz === 'lewa' ? 'l' : 'p'}`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Odczyt"
          value={wiersz[klucz].odczyt}
          onChangeText={(t) => para(klucz, false, t)}
          jednostka="mm"
          accessibilityLabel={`${etykieta} odczyt ${wiersz.kilometraz || wiersz.id}`}
        />
      </BlokLiczb>
    </View>
  );
  return (
    <View style={[styles.panel, { borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}>
      <BlokLiczb strefa={`arkusz-${wiersz.id}-km`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Kilometraż"
          value={wiersz.kilometraz}
          onChangeText={(kilometraz) => onZmien({ ...wiersz, kilometraz })}
          onAktywacja={() => onZmien({ ...wiersz, kilometraz: kilometrazDoEdycji(wiersz.kilometraz) })}
          accessibilityLabel={`Kilometraż arkusza ${wiersz.id}`}
        />
        {formatujKilometraz(wiersz.kilometraz) && formatujKilometraz(wiersz.kilometraz) !== wiersz.kilometraz ? (
          <Text style={[TYPOGRAFIA.duza, { color: theme.colors.text }]}>{formatujKilometraz(wiersz.kilometraz)}</Text>
        ) : null}
      </BlokLiczb>
      {polePary('os', 'Oś')}
      {polePary('lewa', 'Strona L')}
      {polePary('prawa', 'Strona P')}
      {moznaUsunac ? <Przycisk tekst="Usuń wiersz" wariant="niebezpieczny" onPress={onUsun} accessibilityLabel="Usuń wiersz arkusza" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ekran: { flex: 1 },
  tresc: { padding: 14, gap: 12 },
  panel: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  tagi: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rzad: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  polowa: { flex: 1 },
});
