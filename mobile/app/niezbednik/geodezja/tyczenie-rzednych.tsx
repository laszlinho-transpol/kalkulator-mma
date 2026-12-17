// Tyczenie po rzędnych: szybki jeden punkt albo lista z kilometrażem, spadkiem i arkuszem.

import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as MailComposer from 'expo-mail-composer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppHeader, Etykieta, Pole, Przycisk, PrzyciskIkony, RamkaWyniku, Sekcja, WycinekPola, WycinekWiersz, WycinekWyniku,
  Zakladki, ZasadaDzialania, useMotyw,
} from '../../../src/components/ui';
import {
  PoleLiczby, StrefaKlawiatury, useAktywnaStrefa, usePrzewijanieDoStref, zamknijKlawiature,
} from '../../../src/components/geodezja/KlawiaturaLiczb';
import { doMenuGlownego } from '../../../src/budzet/nawigacja';
import { udostepnijHtmlJakoPdf } from '../../../src/eksport/udostepnijPdf';
import { wybierzPdfTyczenia } from '../../../src/utils/tyczeniePdf';
import { TYPOGRAFIA } from '../../../src/constants/styl';
import {
  domknijRzedna, dopiszZeroOdczytu, formatujKilometraz, hiZPol, htmlTyczenia, kilometrazDoEdycji,
  nazwyDoZapisu, nowySzkicOsi, odczytajNazwy, odczytajSesje, odczytajZapiski, poWpisieOdczytu, poWpisieRzednej, poWpisieSwiatla, polaczNazwy,
  przeliczPoHi, pustaPara, pustaSesja, pustySpadek, rozdzielGrupe, sesjaDoZapisu, sesjaMaDane, sesjaPoUruchomieniu, tekstRzednej, tekstRzednejWKomorce,
  tekstRzednejZMm, tekstTyczenia, ukladTabeli, uzupelnijOdbicie, wartoscKolumny, widokRoznicy, wzorWarstwy, zatwierdzGrupe,
  type NazwaTyczenia, type ParaPol, type PunktTyczenia, type SesjaTyczenia, type SpadekSzkic, type TrybTyczenia, type ZapisekTyczenia,
} from '../../../src/utils/tyczenieRzednych';

const ZASADA = 'geodezja/tyczenie-rzednych';
const KLUCZ_SESJI = '@mma:tyczenie-sesja';
const KLUCZ_ZAPISKI = '@mma:tyczenie-zapiski';
const KLUCZ_NAZW = '@mma:tyczenie-nazwy';

function nastepnyLicznik(sesja: SesjaTyczenia, zapiski: ZapisekTyczenia[]): number {
  const ids = [
    ...sesja.punkty.map((p) => p.id),
    ...sesja.arkuszPunkty.map((p) => p.id),
    ...(sesja.szkic ? [sesja.szkic.id] : []),
    ...(sesja.szkicArkusz ? [sesja.szkicArkusz.id] : []),
    ...sesja.spadki.map((s) => s.id),
    ...sesja.spadkiArkusz.map((s) => s.id),
    ...sesja.arkusz.map((w) => w.id),
    ...zapiski.map((z) => z.id),
  ];
  const numery = ids.map((id) => Number(id.replace(/\D/g, '')) || 0);
  return Math.max(1, ...numery) + 1;
}

function zHi(sesja: SesjaTyczenia): SesjaTyczenia {
  const hi = hiZPol(sesja.rzednaRepera, sesja.odczytRepera);
  const punktZ = (p: PunktTyczenia) => ({ ...p, ...przeliczPoHi(hi, p) });
  return {
    ...sesja,
    punkt: przeliczPoHi(hi, sesja.punkt),
    punkty: sesja.punkty.map(punktZ),
    szkic: sesja.szkic ? punktZ(sesja.szkic) : null,
    arkuszPunkty: sesja.arkuszPunkty.map(punktZ),
    szkicArkusz: sesja.szkicArkusz ? punktZ(sesja.szkicArkusz) : null,
    arkusz: sesja.arkusz.map((w) => ({
      ...w,
      os: przeliczPoHi(hi, w.os),
      lewa: przeliczPoHi(hi, w.lewa),
      prawa: przeliczPoHi(hi, w.prawa),
    })),
  };
}

function domknijSzkic(punkt: PunktTyczenia, pole: string): PunktTyczenia {
  if (pole === 'odczyt') return { ...punkt, odczyt: dopiszZeroOdczytu(punkt.odczyt) };
  if (pole === 'rzedna') return { ...punkt, ...domknijRzedna(punkt) };
  if (pole === 'km') return { ...punkt, kilometraz: formatujKilometraz(punkt.kilometraz) };
  return punkt;
}

function zakonczStrefa(sesja: SesjaTyczenia, strefa: string): SesjaTyczenia {
  if (strefa === 'reper-odczyt') return { ...sesja, odczytRepera: dopiszZeroOdczytu(sesja.odczytRepera) };
  if (strefa === 'reper-rzedna') return { ...sesja, rzednaRepera: tekstRzednej(sesja.rzednaRepera) };
  if (strefa === 'podstawowy-odczyt') {
    return { ...sesja, punkt: { ...sesja.punkt, odczyt: dopiszZeroOdczytu(sesja.punkt.odczyt) } };
  }
  if (strefa === 'podstawowy-rzedna') return { ...sesja, punkt: domknijRzedna(sesja.punkt) };
  const szkic = /^(szkic|szkic-arkusz)-(odczyt|km|rzedna)$/.exec(strefa);
  if (!szkic) return sesja;
  const arkusz = szkic[1] === 'szkic-arkusz';
  const pole = szkic[2];
  if (arkusz) return { ...sesja, szkicArkusz: sesja.szkicArkusz ? domknijSzkic(sesja.szkicArkusz, pole) : null };
  return { ...sesja, szkic: sesja.szkic ? domknijSzkic(sesja.szkic, pole) : null };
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
  const [otwartyZapis, setOtwartyZapis] = useState('');
  const [komunikat, setKomunikat] = useState('');
  const [bladGrupy, setBladGrupy] = useState('');
  const [rozwiniete, setRozwiniete] = useState<string[]>([]);
  const [rozwinieteArkusz, setRozwinieteArkusz] = useState<string[]>([]);
  const [pytanie, setPytanie] = useState<'' | TrybTyczenia>('');
  const [pytanieWyjscia, setPytanieWyjscia] = useState<'' | 'wstecz' | 'menu'>('');
  const [wyborKolumn, setWyborKolumn] = useState<Record<string, boolean>>({});
  const blokujZapis = useRef(false);
  const zapiskiWczytane = useRef(false);

  useEffect(() => {
    let zyje = true;
    Promise.all([AsyncStorage.getItem(KLUCZ_SESJI), AsyncStorage.getItem(KLUCZ_ZAPISKI), AsyncStorage.getItem(KLUCZ_NAZW)]).then(([a, b, c]) => {
      if (!zyje) return;
      const wczytana = sesjaPoUruchomieniu(odczytajSesje(a));
      wczytana.nazwy = polaczNazwy(wczytana.nazwy, odczytajNazwy(c));
      const lista = odczytajZapiski(b);
      licznik.current = nastepnyLicznik(wczytana, lista);
      setSesja(wczytana);
      zapiskiWczytane.current = true;
      setZapiski(lista);
      const otwarty = lista.find((z) => z.id === wczytana.arkuszZapisId);
      if (otwarty) setNazwaZapisu(otwarty.nazwa);
      setGotowe(true);
    }).catch(() => { if (zyje) setGotowe(true); });
    return () => { zyje = false; };
  }, []);

  useEffect(() => {
    if (gotowe && !blokujZapis.current) void AsyncStorage.setItem(KLUCZ_SESJI, JSON.stringify(sesja));
  }, [sesja, gotowe]);

  useEffect(() => {
    if (gotowe && zapiskiWczytane.current) void AsyncStorage.setItem(KLUCZ_ZAPISKI, JSON.stringify(zapiski));
  }, [zapiski, gotowe]);

  useEffect(() => {
    if (gotowe) void AsyncStorage.setItem(KLUCZ_NAZW, JSON.stringify(nazwyDoZapisu(sesja.nazwy)));
  }, [sesja.nazwy, gotowe]);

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

  const punktyDoWydruku = () => (sesja.tryb === 'arkusz' ? sesja.arkuszPunkty : sesja.punkty);

  const akceptuj = (arkusz: boolean) => {
    setSesja((s) => {
      const szkic = arkusz ? s.szkicArkusz : s.szkic;
      if (!szkic) return s;
      const wynik = zatwierdzGrupe(
        arkusz ? s.arkuszPunkty : s.punkty,
        szkic,
        arkusz ? s.spadkiArkusz : s.spadki,
        hiZPol(s.rzednaRepera, s.odczytRepera),
      );
      if (wynik.blad) {
        setBladGrupy(wynik.blad);
        return s;
      }
      setBladGrupy('');
      const km = formatujKilometraz(szkic.kilometraz);
      if (arkusz) setRozwinieteArkusz((lista) => lista.filter((k) => k !== km));
      else setRozwiniete((lista) => lista.filter((k) => k !== km));
      return arkusz
        ? { ...s, arkuszPunkty: wynik.punkty, szkicArkusz: null, spadkiArkusz: [] }
        : { ...s, punkty: wynik.punkty, szkic: null, spadki: [] };
    });
  };

  const edytujGrupe = (punktyGrupy: PunktTyczenia[], arkusz: boolean) => {
    const { os, spadki } = rozdzielGrupe(punktyGrupy);
    const szkic = { ...os, kilometraz: kilometrazDoEdycji(os.kilometraz) };
    setBladGrupy('');
    setSesja((s) => (arkusz
      ? { ...s, szkicArkusz: szkic, spadkiArkusz: spadki }
      : { ...s, szkic, spadki }));
  };

  const wyczyscZakladke = () => {
    if (pytanie === 'podstawowy') {
      setSesja((s) => ({ ...s, punkt: pustaPara(), rzednaRepera: '', odczytRepera: '' }));
    } else if (pytanie === 'zaawansowany') {
      setSesja((s) => ({ ...s, punkty: [], szkic: null, spadki: [] }));
      setOtwartyZapis('');
      setBladGrupy('');
    } else if (pytanie === 'arkusz') {
      setSesja((s) => ({ ...s, arkuszPunkty: [], szkicArkusz: null, spadkiArkusz: [], arkuszZapisId: '' }));
      setBladGrupy('');
    }
    setPytanie('');
  };

  const wczytajPdf = async () => {
    const wynik = await wybierzPdfTyczenia();
    if ('blad' in wynik) {
      if (wynik.blad !== 'Anulowano wybór pliku.') setKomunikat(wynik.blad);
      return;
    }
    const hiTeraz = hiZPol(sesja.rzednaRepera, sesja.odczytRepera);
    setSesja((s) => ({
      ...s,
      tryb: 'arkusz',
      arkuszPunkty: wynik.punkty.map((p) => ({ ...p, ...przeliczPoHi(hiTeraz, p) })),
      arkuszZapisId: '',
      szkicArkusz: null,
      spadkiArkusz: [],
    }));
    setNazwaZapisu(wynik.nazwa);
    setKomunikat(`Wczytano PDF: ${wynik.nazwa}.`);
  };

  const zamknijSzkic = (arkusz: boolean) => {
    setBladGrupy('');
    setSesja((s) => (arkusz
      ? { ...s, szkicArkusz: null, spadkiArkusz: [] }
      : { ...s, szkic: null, spadki: [] }));
  };

  const usunKilometraz = (kilometraz: string, arkusz: boolean) => {
    const km = formatujKilometraz(kilometraz);
    setBladGrupy('');
    setSesja((s) => {
      const zostaw = (p: PunktTyczenia) => formatujKilometraz(p.kilometraz) !== km;
      return arkusz
        ? { ...s, arkuszPunkty: s.arkuszPunkty.filter(zostaw), szkicArkusz: null, spadkiArkusz: [] }
        : { ...s, punkty: s.punkty.filter(zostaw), szkic: null, spadki: [] };
    });
  };

  const sesjaPoAkceptacji = (zrodlo: SesjaTyczenia, arkusz: boolean): { sesja: SesjaTyczenia; blad: string } => {
    const szkic = arkusz ? zrodlo.szkicArkusz : zrodlo.szkic;
    if (!szkic) return { sesja: zrodlo, blad: '' };
    const wynik = zatwierdzGrupe(
      arkusz ? zrodlo.arkuszPunkty : zrodlo.punkty,
      szkic,
      arkusz ? zrodlo.spadkiArkusz : zrodlo.spadki,
      hiZPol(zrodlo.rzednaRepera, zrodlo.odczytRepera),
    );
    if (wynik.blad) return { sesja: zrodlo, blad: wynik.blad };
    return {
      blad: '',
      sesja: arkusz
        ? { ...zrodlo, arkuszPunkty: wynik.punkty, szkicArkusz: null, spadkiArkusz: [] }
        : { ...zrodlo, punkty: wynik.punkty, szkic: null, spadki: [] },
    };
  };

  const zapiszPodNazwa = async () => {
    const nazwa = nazwaZapisu.trim();
    if (!nazwa) {
      setKomunikat('Wpisz nazwę zapisku.');
      return;
    }
    const gotowa = sesjaPoAkceptacji(sesja, false);
    if (gotowa.blad) {
      setBladGrupy(gotowa.blad);
      return;
    }
    setBladGrupy('');
    const sesjaPliku = sesjaDoZapisu(gotowa.sesja);
    setSesja(sesjaPliku);
    const istniejacy = zapiski.find((z) => z.nazwa.toLowerCase() === nazwa.toLowerCase());
    const id = istniejacy?.id ?? nowyId('z');
    const wpis: ZapisekTyczenia = { id, nazwa, sesja: sesjaPliku };
    const lista = istniejacy ? zapiski.map((z) => (z.id === id ? wpis : z)) : [wpis, ...zapiski];
    zapiskiWczytane.current = true;
    setZapiski(lista);
    setOtwartyZapis(id);
    await AsyncStorage.setItem(KLUCZ_ZAPISKI, JSON.stringify(lista));
    setKomunikat(`Zapisane: ${nazwa}.`);
  };

  const wczytajDoZaawansowanego = (z: ZapisekTyczenia) => {
    setBladGrupy('');
    setSesja((s) => ({
      ...s,
      tryb: 'zaawansowany',
      punkty: z.sesja.punkty.map((p) => ({ ...p })),
      szkic: null,
      spadki: [],
    }));
    licznik.current = Math.max(licznik.current, nastepnyLicznik(z.sesja, zapiski));
    setOtwartyZapis(z.id);
    setNazwaZapisu(z.nazwa);
    setKomunikat(`Wczytano: ${z.nazwa}.`);
  };

  const wczytajArkusz = (z: ZapisekTyczenia) => {
    const hiTeraz = hiZPol(sesja.rzednaRepera, sesja.odczytRepera);
    setSesja((s) => ({
      ...s,
      tryb: 'arkusz',
      arkuszPunkty: z.sesja.punkty.map((p) => ({ ...p, ...przeliczPoHi(hiTeraz, p) })),
      arkuszZapisId: z.id,
      szkicArkusz: null,
      spadkiArkusz: [],
    }));
    licznik.current = Math.max(licznik.current, nastepnyLicznik(z.sesja, zapiski));
    setNazwaZapisu(z.nazwa);
    setKomunikat(`Wczytano: ${z.nazwa}.`);
  };

  const zapiszArkusz = async () => {
    const z = zapiski.find((x) => x.id === sesja.arkuszZapisId);
    if (!z) {
      setKomunikat('Najpierw wczytaj zapisany arkusz.');
      return;
    }
    const gotowa = sesjaPoAkceptacji(sesja, true);
    if (gotowa.blad) {
      setBladGrupy(gotowa.blad);
      return;
    }
    setBladGrupy('');
    const sesjaPliku = sesjaDoZapisu(gotowa.sesja);
    setSesja(sesjaPliku);
    const sesjaZapisu: SesjaTyczenia = sesjaDoZapisu({
      ...z.sesja,
      punkty: sesjaPliku.arkuszPunkty,
      rzednaRepera: sesjaPliku.rzednaRepera,
      odczytRepera: sesjaPliku.odczytRepera,
    });
    const lista = zapiski.map((x) => (x.id === z.id ? { ...x, sesja: sesjaZapisu } : x));
    zapiskiWczytane.current = true;
    setZapiski(lista);
    await AsyncStorage.setItem(KLUCZ_ZAPISKI, JSON.stringify(lista));
    setKomunikat(`Zapisane: ${z.nazwa}.`);
  };

  const opcjeTabeli = () => (sesja.tryb === 'arkusz' ? { arkusz: true, wybor: wyborKolumn } : {});

  const html = () => htmlTyczenia(nazwaZapisu, punktyDoWydruku(), [], hi, opcjeTabeli());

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
    const tresc = tekstTyczenia(nazwaZapisu.trim(), punktyDoWydruku(), hi, opcjeTabeli());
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

  const opusc = async (zapis: boolean) => {
    const dokad = pytanieWyjscia;
    setPytanieWyjscia('');
    if (!zapis) {
      blokujZapis.current = true;
      await AsyncStorage.setItem(KLUCZ_SESJI, JSON.stringify(pustaSesja()));
    } else {
      await AsyncStorage.setItem(KLUCZ_SESJI, JSON.stringify(sesja));
    }
    if (dokad === 'menu') doMenuGlownego();
    else router.back();
  };

  const wyjdz = (dokad: 'wstecz' | 'menu') => {
    if (!sesjaMaDane(sesja)) {
      if (dokad === 'menu') doMenuGlownego();
      else router.back();
      return;
    }
    setPytanieWyjscia(dokad);
  };

  return (
    <View style={[styles.ekran, { backgroundColor: theme.colors.background }]}>
      <AppHeader
        tytul="Tyczenie po rzędnych"
        podtytul="Odczyt łaty z projektu"
        lewy={{ tekst: '‹ Wstecz', onPress: () => wyjdz('wstecz') }}
        menuPress={() => wyjdz('menu')}
        zasada={ZASADA}
      />
      <ScrollView ref={przewijanie} contentContainerStyle={[styles.tresc, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        {pytanieWyjscia ? (
          <Sekcja tytul="Wyjście" info="Zapis zostawia ten arkusz na później. Bez zapisu następne wejście jest puste. Pliki z listy zostają.">
            <Text style={{ color: theme.colors.text, fontWeight: '800' }}>Zapisać ten arkusz przed wyjściem?</Text>
            <Przycisk tekst="Zapisz" onPress={() => { void opusc(true); }} accessibilityLabel="Zapisz przed wyjściem" />
            <Przycisk tekst="Bez zapisu" wariant="niebezpieczny" onPress={() => { void opusc(false); }} accessibilityLabel="Wyjdź bez zapisu" />
            <Przycisk tekst="Anuluj" wariant="drugi" onPress={() => setPytanieWyjscia('')} accessibilityLabel="Anuluj wyjście" />
          </Sekcja>
        ) : null}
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
              opis: '**Zaawansowany** buduje arkusz bez repera i bez odczytu. Okienka na start są puste. Nazwy to **oś**, **str L** i **str P**. Resztę dodajesz sam.',
            },
            {
              tytul: 'Spadek i arkusz tyczenia',
              rysunek: <WycinekWyniku etykieta="Odczyt" wartosc="1854 mm" />,
              opis: 'Spadek ujemny jest niżej od osi, dodatni wyżej. Tabela ma kilometraż raz, a nazwy są nagłówkami: str L, oś, str P. Nowa nazwa dalej od osi dokłada kolumny z lewej albo z prawej. Wyjście pyta, czy zapisać.',
            },
          ]}
        />

        <Zakladki
          theme={theme}
          aktywna={sesja.tryb}
          onZmien={(tryb) => setSesja((s) => ({ ...s, tryb }))}
          zakladki={[['podstawowy', 'Podstawowy'], ['zaawansowany', 'Zaawansowany'], ['arkusz', 'Arkusz tyczenia']]}
        />

        {sesja.tryb === 'zaawansowany' ? null : (
        <Sekcja tytul="Reper" info="HI = rzędna repera + odczyt wstecz. W arkuszu tyczenia odczyty łaty pojawiają się obok rzędnych. Klawiatura siedzi pod polem.">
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
              wartosc={`${tekstRzednejZMm(hi)} m`}
              accessibilityLabel={`Wysokość instrumentu ${tekstRzednejZMm(hi)} m`}
            />
          ) : (
            <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>
              Rzędna repera i odczyt są opcjonalne. Wpisz oba, żeby policzyć HI i odczyty.
            </Text>
          )}
        </Sekcja>
        )}

        {sesja.tryb === 'podstawowy' ? (
          <Sekcja tytul="Punkt" info="Jedno z okienek uzupełnia drugie. Dwa własne wpisy pokazują różnicę w centymetrach. C czyści tylko aktywne pole.">
            <BlokLiczb strefa="podstawowy-rzedna" widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Rzędna"
                value={sesja.punkt.rzedna}
                wyliczone={sesja.punkt.zrodloRzednej === 'wyliczenie'}
                onChangeText={(rzedna) => ustawPunktPodstawowy(poWpisieRzednej(hi, sesja.punkt, rzedna))}
                jednostka="m"
                accessibilityLabel="Rzędna punktu [m]"
              />
            </BlokLiczb>
            <BlokLiczb strefa="podstawowy-swiatlo" widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Światło"
                value={sesja.punkt.swiatlo}
                wyliczone={sesja.punkt.zrodloSwiatla === 'wyliczenie'}
                onChangeText={(swiatlo) => ustawPunktPodstawowy(poWpisieSwiatla(hi, sesja.punkt, swiatlo))}
                jednostka="cm"
                info="Plus podnosi punkt i zmniejsza odczyt. 1,5 cm to 15 mm."
                accessibilityLabel="Światło [cm]"
              />
            </BlokLiczb>
            <BlokLiczb strefa="podstawowy-odczyt" widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Odczyt"
                value={sesja.punkt.odczyt}
                wyliczone={sesja.punkt.zrodloOdczytu === 'wyliczenie'}
                onChangeText={(odczyt) => ustawPunktPodstawowy(poWpisieOdczytu(hi, sesja.punkt, odczyt))}
                jednostka="mm"
                accessibilityLabel="Odczyt punktu [mm]"
              />
            </BlokLiczb>
            <WynikPary hi={hi} para={sesja.punkt} />
            <PytanieCzyszczenia
              widoczne={pytanie === 'podstawowy'}
              onTak={wyczyscZakladke}
              onNie={() => setPytanie('')}
            />
            <Przycisk tekst="Wyczyść" wariant="drugi" onPress={() => setPytanie('podstawowy')} accessibilityLabel="Wyczyść podstawowy" />
          </Sekcja>
        ) : sesja.tryb === 'arkusz' ? (
          <WidokArkusza
            sesja={sesja}
            hi={hi}
            zapiski={zapiski}
            nazwaZapisu={nazwaZapisu}
            komunikat={komunikat}
            bladGrupy={bladGrupy}
            widokStrefy={widokStrefy}
            onNazwa={setNazwaZapisu}
            onWczytaj={wczytajArkusz}
            onUsunZapisek={(id) => setZapiski((lista) => lista.filter((x) => x.id !== id))}
            onEdytuj={(punkty) => edytujGrupe(punkty, true)}
            onZmienSzkic={(szkicArkusz) => setSesja((s) => ({ ...s, szkicArkusz }))}
            onSpadki={(spadkiArkusz) => setSesja((s) => ({ ...s, spadkiArkusz }))}
            onDodajNazwe={() => setMenedzer(true)}
            onGotowe={() => akceptuj(true)}
            onZamknij={() => zamknijSzkic(true)}
            onUsun={(km) => usunKilometraz(km, true)}
            onNowy={() => setSesja((s) => ({ ...s, szkicArkusz: nowySzkicOsi(nowyId('p')), spadkiArkusz: [] }))}
            nowySpadekId={() => nowyId('s')}
            onZapisz={zapiszArkusz}
            onPdf={drukuj}
            onMail={wyslij}
            onPdfZDysku={wczytajPdf}
            wyborKolumn={wyborKolumn}
            onWyborKolumn={setWyborKolumn}
            pytanie={pytanie === 'arkusz'}
            onPytanie={() => setPytanie('arkusz')}
            onTak={wyczyscZakladke}
            onNie={() => setPytanie('')}
          />
        ) : (
          <>
            <Sekcja tytul="Nazwy" info="Oko zaznacza nazwy widoczne w szybkim wyborze przy punkcie. Przyciski nazw są w jednym rzędzie.">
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
                      <PrzyciskIkony
                        ikona={nazwa.widoczna ? 'oko' : 'oko-ukryte'}
                        accessibilityLabel={nazwa.widoczna ? `Schowaj ${nazwa.tekst} z szybkiego wyboru` : `Pokaż ${nazwa.tekst} w szybkim wyborze`}
                        onPress={() => setSesja((s) => ({
                          ...s,
                          nazwy: s.nazwy.map((n, i) => (i === indeks ? { ...n, widoczna: !n.widoczna } : n)),
                        }))}
                      />
                      <View style={styles.polowa}>
                        <Pole
                          value={nazwa.tekst}
                          onChangeText={(tekst) => setSesja((s) => {
                            const stare = s.nazwy[indeks]?.tekst;
                            return {
                              ...s,
                              nazwy: s.nazwy.map((n, i) => (i === indeks ? { ...n, tekst } : n)),
                              punkty: s.punkty.map((p) => (p.opis === stare ? { ...p, opis: tekst } : p)),
                              arkuszPunkty: s.arkuszPunkty.map((p) => (p.opis === stare ? { ...p, opis: tekst } : p)),
                              szkic: s.szkic && s.szkic.opis === stare ? { ...s.szkic, opis: tekst } : s.szkic,
                              szkicArkusz: s.szkicArkusz && s.szkicArkusz.opis === stare ? { ...s.szkicArkusz, opis: tekst } : s.szkicArkusz,
                              spadki: s.spadki.map((sp) => (sp.opis === stare ? { ...sp, opis: tekst } : sp)),
                              spadkiArkusz: s.spadkiArkusz.map((sp) => (sp.opis === stare ? { ...sp, opis: tekst } : sp)),
                            };
                          })}
                          onFocus={zamknijKlawiature}
                          accessibilityLabel={`Nazwa na liście ${nazwa.tekst}`}
                        />
                      </View>
                      <Przycisk
                        tekst="Usuń"
                        wariant="niebezpieczny"
                        onPress={() => setSesja((s) => ({ ...s, nazwy: s.nazwy.filter((_, i) => i !== indeks) }))}
                        accessibilityLabel={`Usuń nazwę ${nazwa.tekst}`}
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
                      setSesja((s) => ({
                        ...s,
                        nazwy: s.nazwy.some((n) => n.tekst === nazwa) ? s.nazwy : [...s.nazwy, { tekst: nazwa, widoczna: true }],
                      }));
                      setNowaNazwa('');
                    }}
                  />
                </View>
              ) : null}
            </Sekcja>

            <TabelaGeodety
              punkty={sesja.punkty}
              ukrytyKm={sesja.szkic ? formatujKilometraz(sesja.szkic.kilometraz) : ''}
              zOdczytem={false}
              onEdytuj={(punkty) => edytujGrupe(punkty, false)}
            />
            <PytanieCzyszczenia
              widoczne={pytanie === 'zaawansowany'}
              onTak={wyczyscZakladke}
              onNie={() => setPytanie('')}
            />
            <Przycisk tekst="Wyczyść" wariant="drugi" onPress={() => setPytanie('zaawansowany')} accessibilityLabel="Wyczyść zaawansowany" />

            {sesja.szkic ? (
              <EdytorGrupy
                punkt={sesja.szkic}
                spadki={sesja.spadki}
                hi={hi}
                nazwy={sesja.nazwy}
                przedrostek="szkic"
                widokStrefy={widokStrefy}
                blad={bladGrupy}
                moznaUsunac={sesja.punkty.some((p) => formatujKilometraz(p.kilometraz) === formatujKilometraz(sesja.szkic?.kilometraz ?? ''))}
                pokazOdczyt={false}
                onZmien={(szkic) => setSesja((s) => ({ ...s, szkic }))}
                onSpadki={(spadki) => setSesja((s) => ({ ...s, spadki }))}
                onDodajNazwe={() => setMenedzer(true)}
                punktyZrodla={sesja.punkty}
                podpowiedzWarstwy
                onGotowe={() => akceptuj(false)}
                onZamknij={() => zamknijSzkic(false)}
                onUsun={() => usunKilometraz(sesja.szkic?.kilometraz ?? '', false)}
                nowySpadekId={() => nowyId('s')}
              />
            ) : (
              <Przycisk
                tekst="Dodaj punkt"
                ikona="plus"
                onPress={() => {
                  setBladGrupy('');
                  setSesja((s) => ({ ...s, szkic: nowySzkicOsi(nowyId('p')), spadki: [] }));
                }}
                accessibilityLabel="Dodaj punkt"
              />
            )}

            <Sekcja tytul="Zapis" info="Jak save w grze. Nadajesz nazwę, na przykład Trląg. Po kolejnym uruchomieniu zakładka jest pusta. Plik zostaje na liście i da się go wczytać, żeby pracować dalej.">
              <Pole
                etykieta="Nazwa zapisku"
                value={nazwaZapisu}
                onChangeText={setNazwaZapisu}
                onFocus={zamknijKlawiature}
                accessibilityLabel="Nazwa zapisku"
              />
              <Przycisk tekst="Zapisz" onPress={zapiszPodNazwa} accessibilityLabel="Zapisz zapisek" />
              {zapiski.length === 0 ? (
                <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>Brak zapisów.</Text>
              ) : zapiski.map((z) => (
                <Przycisk
                  key={z.id}
                  tekst={z.nazwa}
                  wariant={otwartyZapis === z.id ? 'glowny' : 'drugi'}
                  onPress={() => wczytajDoZaawansowanego(z)}
                  accessibilityLabel={`Wczytaj ${z.nazwa}`}
                />
              ))}
              {otwartyZapis ? (
                <Text style={{ color: theme.colors.text, fontWeight: '800' }}>
                  {`Otwarty: ${zapiski.find((z) => z.id === otwartyZapis)?.nazwa || nazwaZapisu}`}
                </Text>
              ) : null}
              <Przycisk tekst="PDF" wariant="drugi" onPress={drukuj} accessibilityLabel="Przygotuj PDF" />
              <Przycisk tekst="Wyślij mailem" wariant="drugi" ikona="udostepnij" onPress={wyslij} accessibilityLabel="Wyślij mailem" />
              {komunikat ? <Text style={{ color: theme.colors.success, fontWeight: '800' }}>{komunikat}</Text> : null}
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

function NazwyWiersz({ nazwy, wybrana, onWybierz, onDodaj }: {
  nazwy: NazwaTyczenia[];
  wybrana: string;
  onWybierz: (tekst: string) => void;
  onDodaj: () => void;
}) {
  return (
    <View style={styles.nazwyRzad}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.nazwyScroll}
        contentContainerStyle={styles.nazwyTresc}
      >
        {nazwy.filter((n) => n.widoczna).map((n) => (
          <Przycisk
            key={n.tekst}
            maly
            tekst={n.tekst}
            wariant={wybrana === n.tekst ? 'glowny' : 'drugi'}
            onPress={() => onWybierz(n.tekst)}
            accessibilityLabel={`Opis ${n.tekst}`}
          />
        ))}
      </ScrollView>
      <Przycisk maly tekst="+ Dodaj" wariant="drugi" onPress={onDodaj} accessibilityLabel="Dodaj nazwę z listy" />
    </View>
  );
}

function PytanieCzyszczenia({ widoczne, onTak, onNie }: { widoczne: boolean; onTak: () => void; onNie: () => void }) {
  const theme = useMotyw();
  if (!widoczne) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: theme.colors.text, fontWeight: '800' }}>Na pewno wyczyścić dane tej zakładki?</Text>
      <View style={styles.rzad}>
        <Przycisk tekst="Tak, wyczyść" wariant="niebezpieczny" onPress={onTak} style={styles.polowa} accessibilityLabel="Tak, wyczyść" />
        <Przycisk tekst="Anuluj" wariant="drugi" onPress={onNie} style={styles.polowa} accessibilityLabel="Anuluj czyszczenie" />
      </View>
    </View>
  );
}

function TabelaGeodety({
  punkty, ukrytyKm, zOdczytem, wybor, onWybor, onEdytuj,
}: {
  punkty: PunktTyczenia[];
  ukrytyKm: string;
  zOdczytem: boolean;
  wybor?: Record<string, boolean>;
  onWybor?: (wybor: Record<string, boolean>) => void;
  onEdytuj: (punkty: PunktTyczenia[]) => void;
}) {
  const theme = useMotyw();
  const [zaznaczenie, setZaznaczenie] = useState('');
  const opcje = { arkusz: zOdczytem, wybor };
  const uklad = ukladTabeli(punkty, opcje);
  const wiersze = uklad.wiersze.filter((w) => w.kilometraz !== ukrytyKm);
  if (wiersze.length === 0) return null;
  const widoczne = uklad.widoczne;
  const przelacz = (klucz: string, teraz: boolean) => {
    if (!onWybor) return;
    onWybor({ ...(wybor ?? {}), [klucz]: !teraz });
  };
  const komorka = (klucz: string, tekst: string, wyliczone: boolean, szerokosc: number) => {
    const aktywna = zaznaczenie === klucz;
    const wiersz = zaznaczenie.startsWith(`${klucz.split('|')[0]}|`) && !aktywna;
    return (
      <Pressable
        key={klucz}
        onPress={() => setZaznaczenie(klucz)}
        accessibilityLabel={`${tekst || 'pusta'} ${klucz}`}
        style={{
          width: szerokosc,
          minHeight: 28,
          justifyContent: 'center',
          paddingHorizontal: 3,
          borderRightWidth: 1,
          borderBottomWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: aktywna ? theme.colors.info : wiersz ? `${theme.colors.info}22` : theme.colors.background,
        }}
      >
        <Text style={{
          textAlign: 'center',
          fontSize: 12,
          fontWeight: '800',
          color: aktywna ? '#1A1A1A' : wyliczone && tekst ? theme.colors.info : theme.colors.text,
        }}
        >
          {tekst || ' '}
        </Text>
      </Pressable>
    );
  };
  const naglowek = (klucz: string, tekst: string, szerokosc: number, duzy = false) => (
    <View key={klucz} style={{ width: szerokosc, minHeight: duzy ? 24 : 32, justifyContent: 'center', paddingHorizontal: 2, borderRightWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.border, backgroundColor: duzy ? theme.colors.card : `${theme.colors.primary}33` }}>
      <Text style={{ textAlign: 'center', fontSize: duzy ? 11 : 10, fontWeight: '800', color: theme.colors.text }}>{tekst}</Text>
    </View>
  );
  const szer = (pole: string) => (pole === 'odczyt' ? 56 : pole === 'spadek' || pole === 'odleglosc' ? 72 : 148);
  const grupy: { nazwa: string; kolumny: typeof widoczne }[] = [];
  for (const kol of widoczne) {
    const ostatnia = grupy[grupy.length - 1];
    if (ostatnia && ostatnia.nazwa === kol.nazwa) ostatnia.kolumny.push(kol);
    else grupy.push({ nazwa: kol.nazwa, kolumny: [kol] });
  }
  return (
    <View style={{ gap: 8 }}>
      {zOdczytem && onWybor ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {uklad.definicje.map((kol) => {
            const wlaczona = widoczne.some((w) => w.klucz === kol.klucz);
            const nazwa = `${kol.etykieta} ${kol.nazwa}`;
            return (
              <Przycisk
                key={kol.klucz}
                maly
                tekst={wlaczona ? nazwa : `Pokaż ${nazwa}`}
                wariant={wlaczona ? 'glowny' : 'drugi'}
                onPress={() => przelacz(kol.klucz, wlaczona)}
                accessibilityLabel={wlaczona ? `Ukryj kolumnę ${nazwa}` : `Pokaż kolumnę ${nazwa}`}
              />
            );
          })}
        </ScrollView>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator keyboardShouldPersistTaps="handled">
        <View>
          <View style={styles.pasTabeli}>
            {naglowek('km-g', 'Kilometraż', 78, true)}
            {grupy.map((g) => naglowek(`g-${g.nazwa}`, g.nazwa, g.kolumny.reduce((s, k) => s + szer(k.pole), 0), true))}
            <View style={{ width: 40 }} />
          </View>
          <View style={styles.pasTabeli}>
            {naglowek('km-p', '', 78)}
            {widoczne.map((k) => naglowek(`${k.klucz}-h`, k.etykieta, szer(k.pole)))}
            <View style={{ width: 40 }} />
          </View>
          {wiersze.map((wiersz) => (
            <View key={wiersz.kilometraz} style={styles.pasTabeli}>
              {komorka(`${wiersz.kilometraz}|km`, wiersz.kilometraz, false, 78)}
              {widoczne.map((k) => {
                const kom = wiersz.komorki[k.nazwa];
                const tekst = wartoscKolumny(wiersz, k.nazwa, k.pole);
                const wyliczone = k.pole === 'rzedna' ? !!kom?.rzednaWyliczona : k.pole === 'odczyt' ? !!kom?.odczytWyliczony : false;
                return komorka(`${wiersz.kilometraz}|${k.klucz}`, tekst, wyliczone, szer(k.pole));
              })}
              <PrzyciskIkony ikona="edytuj" accessibilityLabel={`Edytuj ${wiersz.kilometraz}`} onPress={() => onEdytuj(wiersz.punkty)} />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function EdytorGrupy({
  punkt, spadki, hi, nazwy, przedrostek, widokStrefy, blad, moznaUsunac, pokazOdczyt,
  punktyZrodla, podpowiedzWarstwy,
  onZmien, onSpadki, onDodajNazwe, onGotowe, onZamknij, onUsun, nowySpadekId,
}: {
  punkt: PunktTyczenia;
  spadki: SpadekSzkic[];
  hi: number | null;
  nazwy: NazwaTyczenia[];
  przedrostek: string;
  widokStrefy: (nazwa: string) => (v: View | null) => void;
  blad: string;
  moznaUsunac: boolean;
  pokazOdczyt: boolean;
  punktyZrodla?: PunktTyczenia[];
  podpowiedzWarstwy?: boolean;
  onZmien: (punkt: PunktTyczenia) => void;
  onSpadki: (spadki: SpadekSzkic[]) => void;
  onDodajNazwe: () => void;
  onGotowe: () => void;
  onZamknij: () => void;
  onUsun: () => void;
  nowySpadekId: () => string;
}) {
  const theme = useMotyw();
  const km = formatujKilometraz(punkt.kilometraz);
  const dodajSpadek = () => {
    onSpadki([...spadki, pustySpadek(nowySpadekId())]);
  };
  return (
    <Sekcja tytul={punkt.opis || 'Punkt'} info="Kilometraż jest wymagany. Nazwy: oś, str L, str P. Odbicie: minus w odległości to lewo, plus to prawo. Minus w spadku to niżej od osi.">
      <NazwyWiersz nazwy={nazwy} wybrana={punkt.opis} onWybierz={(opis) => onZmien({ ...punkt, opis })} onDodaj={onDodajNazwe} />
      <BlokLiczb strefa={`${przedrostek}-km`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Kilometraż"
          value={punkt.kilometraz}
          onChangeText={(kilometraz) => onZmien({ ...punkt, kilometraz })}
          onAktywacja={() => onZmien({ ...punkt, kilometraz: kilometrazDoEdycji(punkt.kilometraz) })}
          info="Wpis metrów. 10 staje się 0+010."
          accessibilityLabel={`Kilometraż ${punkt.opis || punkt.id}`}
        />
        {km && km !== punkt.kilometraz ? (
          <Text style={[TYPOGRAFIA.duza, { color: theme.colors.text }]}>{km}</Text>
        ) : null}
      </BlokLiczb>
      <BlokLiczb strefa={`${przedrostek}-rzedna`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Rzędna"
          value={punkt.rzedna}
          wyliczone={punkt.zrodloRzednej === 'wyliczenie'}
          onChangeText={(rzedna) => onZmien({ ...punkt, ...poWpisieRzednej(hi, punkt, rzedna) })}
          jednostka="m"
          accessibilityLabel={`Rzędna ${punkt.opis || punkt.id}`}
        />
      </BlokLiczb>
      <BlokLiczb strefa={`${przedrostek}-swiatlo`} widokStrefy={widokStrefy}>
        <PoleLiczby
          etykieta="Światło"
          value={punkt.swiatlo}
          wyliczone={punkt.zrodloSwiatla === 'wyliczenie'}
          onChangeText={(swiatlo) => onZmien({ ...punkt, ...poWpisieSwiatla(hi, punkt, swiatlo) })}
          jednostka="cm"
          info="Wchodzi w pokazywaną rzędną. Plus podnosi punkt i zmniejsza odczyt."
          accessibilityLabel={`Światło ${punkt.opis || punkt.id}`}
        />
      </BlokLiczb>
      {pokazOdczyt ? (
        <BlokLiczb strefa={`${przedrostek}-odczyt`} widokStrefy={widokStrefy}>
          <PoleLiczby
            etykieta="Odczyt"
            value={punkt.odczyt}
            wyliczone={punkt.zrodloOdczytu === 'wyliczenie'}
            onChangeText={(odczyt) => onZmien({ ...punkt, ...poWpisieOdczytu(hi, punkt, odczyt) })}
            jednostka="mm"
            accessibilityLabel={`Odczyt ${punkt.opis || punkt.id}`}
          />
        </BlokLiczb>
      ) : null}
      {tekstRzednejWKomorce(punkt).includes('(') ? (
        <Text style={{ color: theme.colors.info, fontWeight: '800' }} accessibilityLabel={`Rzędna w tabeli ${tekstRzednejWKomorce(punkt)}`}>
          {tekstRzednejWKomorce(punkt)}
        </Text>
      ) : null}
      {spadki.length === 0 ? (
        <Przycisk tekst="Odbicie punktu" wariant="drugi" onPress={dodajSpadek} accessibilityLabel="Odbicie punktu" />
      ) : spadki.map((spadek, indeks) => {
        const zmien = (pole: 'odleglosc' | 'procent' | 'rzedna', wartosc: string) => {
          const baza = { ...spadek, [pole]: wartosc };
          onSpadki(spadki.map((s, i) => (i === indeks ? uzupelnijOdbicie(baza, punkt.rzedna, pole) : s)));
        };
        return (
          <View key={spadek.id} style={[styles.panel, { borderColor: theme.colors.border, backgroundColor: theme.colors.background }]}>
            <Etykieta tekst={`Odbicie ${indeks + 1}`} info="Minus w odległości to lewo od osi, plus to prawo. Minus w spadku to niżej, plus to wyżej. Po nazwie wchodzi ostatnia odległość, spadek i światło tej warstwy." />
            <NazwyWiersz
              nazwy={nazwy}
              wybrana={spadek.opis}
              onWybierz={(opis) => onSpadki(spadki.map((s, i) => {
                if (i !== indeks) return s;
                const wzor = podpowiedzWarstwy ? wzorWarstwy(punktyZrodla ?? [], spadki, opis, s.id) : null;
                if (!wzor) return { ...s, opis };
                return uzupelnijOdbicie({
                  ...s,
                  opis,
                  odleglosc: wzor.odleglosc,
                  procent: wzor.procent,
                  kierunek: wzor.kierunek,
                  swiatlo: wzor.swiatlo,
                  zrodlo: 'spadek',
                }, punkt.rzedna, 'odleglosc');
              }))}
              onDodaj={onDodajNazwe}
            />
            <BlokLiczb strefa={`spadek-${spadek.id}-odleglosc`} widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Odległość od osi"
                value={spadek.odleglosc}
                onChangeText={(odleglosc) => zmien('odleglosc', odleglosc)}
                jednostka="m"
                info="Minus na lewo, plus na prawo."
                accessibilityLabel={`Odległość odbicia ${indeks + 1}`}
              />
            </BlokLiczb>
            <BlokLiczb strefa={`spadek-${spadek.id}-procent`} widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Spadek"
                value={spadek.procent}
                wyliczone={spadek.zrodlo === 'rzedna'}
                onChangeText={(procent) => zmien('procent', procent)}
                jednostka="%"
                info="Minus niżej od osi, plus wyżej."
                accessibilityLabel={`Spadek odbicia ${indeks + 1}`}
              />
            </BlokLiczb>
            <BlokLiczb strefa={`spadek-${spadek.id}-rzedna`} widokStrefy={widokStrefy}>
              <PoleLiczby
                etykieta="Rzędna"
                value={spadek.rzedna}
                wyliczone={spadek.zrodlo === 'spadek'}
                onChangeText={(rzedna) => zmien('rzedna', rzedna)}
                jednostka="m"
                accessibilityLabel={`Rzędna odbicia ${indeks + 1}`}
              />
            </BlokLiczb>
            <BlokLiczb strefa={`spadek-${spadek.id}-swiatlo`} widokStrefy={widokStrefy}>
              <PoleLiczby etykieta="Światło" value={spadek.swiatlo} onChangeText={(swiatlo) => onSpadki(spadki.map((s, i) => (i === indeks ? { ...s, swiatlo } : s)))} jednostka="cm" accessibilityLabel={`Światło odbicia ${indeks + 1}`} />
            </BlokLiczb>
          </View>
        );
      })}
      {spadki.length > 0 ? (
        <Przycisk tekst="Kolejne odbicie" wariant="drugi" onPress={dodajSpadek} accessibilityLabel="Kolejne odbicie" />
      ) : null}
      {blad ? <Text style={{ color: theme.colors.danger, fontWeight: '800' }}>{blad}</Text> : null}
      <Przycisk tekst="Gotowe" onPress={onGotowe} accessibilityLabel="Gotowe" />
      <View style={styles.rzad}>
        <Przycisk tekst="Anuluj" wariant="drugi" onPress={onZamknij} style={styles.polowa} accessibilityLabel="Anuluj edycję" />
        {moznaUsunac ? (
          <Przycisk tekst="Usuń" wariant="niebezpieczny" onPress={onUsun} style={styles.polowa} accessibilityLabel={`Usuń ${km || 'kilometraż'}`} />
        ) : null}
      </View>
    </Sekcja>
  );
}

function WidokArkusza({
  sesja, hi, zapiski, nazwaZapisu, komunikat, bladGrupy, widokStrefy,
  onNazwa, onWczytaj, onUsunZapisek, onEdytuj, onZmienSzkic, onSpadki, onDodajNazwe,
  onGotowe, onZamknij, onUsun, onNowy, nowySpadekId, onZapisz, onPdf, onMail, onPdfZDysku,
  pytanie, onPytanie, onTak, onNie, wyborKolumn, onWyborKolumn,
}: {
  sesja: SesjaTyczenia;
  hi: number | null;
  zapiski: ZapisekTyczenia[];
  nazwaZapisu: string;
  komunikat: string;
  bladGrupy: string;
  widokStrefy: (nazwa: string) => (v: View | null) => void;
  onNazwa: (nazwa: string) => void;
  onWczytaj: (z: ZapisekTyczenia) => void;
  onUsunZapisek: (id: string) => void;
  onEdytuj: (punkty: PunktTyczenia[]) => void;
  onZmienSzkic: (punkt: PunktTyczenia) => void;
  onSpadki: (spadki: SpadekSzkic[]) => void;
  onDodajNazwe: () => void;
  onGotowe: () => void;
  onZamknij: () => void;
  onUsun: (km: string) => void;
  onNowy: () => void;
  nowySpadekId: () => string;
  onZapisz: () => void;
  onPdf: () => void;
  onMail: () => void;
  onPdfZDysku: () => void;
  pytanie: boolean;
  wyborKolumn: Record<string, boolean>;
  onWyborKolumn: (wybor: Record<string, boolean>) => void;
  onPytanie: () => void;
  onTak: () => void;
  onNie: () => void;
}) {
  const theme = useMotyw();
  return (
    <>
      <Sekcja tytul="Wczytaj zapisany arkusz" info="Zapis z Zaawansowane albo PDF z dysku. Po wyborze tabela jest ta sama, a obok rzędnych dochodzi odczyt łaty.">
        <Przycisk tekst="Wczytaj PDF" wariant="drugi" onPress={onPdfZDysku} accessibilityLabel="Wczytaj PDF z dysku" />
        {zapiski.length === 0 ? (
          <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>
            Brak zapisów. Najpierw zapisz arkusz w zakładce Zaawansowany.
          </Text>
        ) : zapiski.map((z) => (
          <View key={z.id} style={styles.rzad}>
            <Przycisk
              tekst={z.nazwa}
              wariant={sesja.arkuszZapisId === z.id ? 'glowny' : 'drugi'}
              onPress={() => onWczytaj(z)}
              style={styles.polowa}
              accessibilityLabel={`Wczytaj ${z.nazwa}`}
            />
            <Przycisk tekst="Usuń" wariant="niebezpieczny" onPress={() => onUsunZapisek(z.id)} accessibilityLabel={`Usuń zapisek ${z.nazwa}`} />
          </View>
        ))}
        {sesja.arkuszZapisId ? (
          <Text style={{ color: theme.colors.text, fontWeight: '800' }}>
            {`Otwarty: ${zapiski.find((z) => z.id === sesja.arkuszZapisId)?.nazwa || nazwaZapisu}`}
          </Text>
        ) : null}
      </Sekcja>
      <TabelaGeodety
        punkty={sesja.arkuszPunkty}
        ukrytyKm={sesja.szkicArkusz ? formatujKilometraz(sesja.szkicArkusz.kilometraz) : ''}
        zOdczytem
        wybor={wyborKolumn}
        onWybor={onWyborKolumn}
        onEdytuj={onEdytuj}
      />
      {sesja.szkicArkusz ? (
        <EdytorGrupy
          punkt={sesja.szkicArkusz}
          spadki={sesja.spadkiArkusz}
          hi={hi}
          nazwy={sesja.nazwy}
          przedrostek="szkic-arkusz"
          widokStrefy={widokStrefy}
          blad={bladGrupy}
          moznaUsunac={sesja.arkuszPunkty.some((p) => formatujKilometraz(p.kilometraz) === formatujKilometraz(sesja.szkicArkusz?.kilometraz ?? ''))}
          pokazOdczyt
          onZmien={onZmienSzkic}
          onSpadki={onSpadki}
          onDodajNazwe={onDodajNazwe}
          onGotowe={onGotowe}
          onZamknij={onZamknij}
          onUsun={() => onUsun(sesja.szkicArkusz?.kilometraz ?? '')}
          nowySpadekId={nowySpadekId}
        />
      ) : (
        <Przycisk tekst="Dodaj punkt" ikona="plus" wariant="drugi" onPress={onNowy} accessibilityLabel="Dodaj punkt arkusza" />
      )}
      <Sekcja tytul="Zapis arkusza" info="Zmiany wracają do tego samego pliku. Zostają po cofnięciu.">
        <Pole
          etykieta="Nazwa zapisku"
          value={nazwaZapisu}
          onChangeText={onNazwa}
          onFocus={zamknijKlawiature}
          accessibilityLabel="Nazwa zapisku arkusza"
        />
        <Przycisk tekst="Zapisz zmiany" onPress={onZapisz} accessibilityLabel="Zapisz zmiany arkusza" />
        <Przycisk tekst="PDF" wariant="drugi" onPress={onPdf} accessibilityLabel="Przygotuj PDF arkusza" />
        <Przycisk tekst="Wyślij mailem" wariant="drugi" ikona="udostepnij" onPress={onMail} accessibilityLabel="Wyślij arkusz mailem" />
        <PytanieCzyszczenia widoczne={pytanie} onTak={onTak} onNie={onNie} />
        <Przycisk tekst="Wyczyść" wariant="drugi" onPress={onPytanie} accessibilityLabel="Wyczyść arkusz" />
        {komunikat ? <Text style={{ color: theme.colors.success, fontWeight: '800' }}>{komunikat}</Text> : null}
      </Sekcja>
    </>
  );
}


const styles = StyleSheet.create({
  ekran: { flex: 1 },
  tresc: { padding: 14, gap: 12 },
  panel: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  nazwyRzad: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nazwyScroll: { flexGrow: 0, flexShrink: 1 },
  nazwyTresc: { gap: 8, alignItems: 'center' },
  rzad: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pasTabeli: { flexDirection: 'row', alignItems: 'stretch' },
  polowa: { flex: 1 },
  kolumny: { flexDirection: 'row', gap: 4, alignItems: 'flex-start' },
  naglowek: { flex: 1, fontSize: 11, fontWeight: '800' },
  komorka: { flex: 1, fontSize: 13, fontWeight: '700' },
});
