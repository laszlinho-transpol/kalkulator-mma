// Ustawienia stołu: tamper i wibracja dla podbudowy, wiążącej, ścieralnej i SMA.

import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppHeader, Etykieta, Przycisk, RamkaWyniku, Sekcja, SiatkaDanych, Wiersz, Zakladki, ZasadaDzialania,
  WycinekPola, WycinekWiersz, WycinekWyniku, useMotyw,
} from '../../../src/components/ui';
import { SafeModal } from '../../../src/components/common/SafeModal';
import { KlawiaturaLiczb, PoleLiczby, StrefaKlawiatury } from '../../../src/components/geodezja/KlawiaturaLiczb';
import { fm, liczbaZTekstu } from '../../../src/geodezja/geometria';
import { useUstawieniaStoluStore } from '../../../src/stores/ustawieniaStoluStore';
import {
  GRUBOSC_KROK, GRUBOSC_MAX, GRUBOSC_MIN,
  PREDKOSC_KROK, PREDKOSC_MAX, PREDKOSC_MIN,
  WARSTWY_STOLU,
  obliczUstawieniaStolu,
  przesunSuwak,
  wartoscStartowaSuwaka,
  type BazaWarstwyStolu,
  type IdWarstwyStolu,
} from '../../../src/utils/ustawieniaStolu';

const ZASADA = 'masa/ustawienia-stolu';

type Suwaki = Record<IdWarstwyStolu, { predkosc: number; grubosc: number }>;

function suwakiZBaz(bazy: Record<IdWarstwyStolu, BazaWarstwyStolu>): Suwaki {
  const wynik = {} as Suwaki;
  for (const { id } of WARSTWY_STOLU) {
    wynik[id] = {
      predkosc: wartoscStartowaSuwaka(bazy[id].predkosc, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK),
      grubosc: wartoscStartowaSuwaka(bazy[id].grubosc, GRUBOSC_MIN, GRUBOSC_MAX, GRUBOSC_KROK),
    };
  }
  return wynik;
}

export default function UstawieniaStoluScreen() {
  const theme = useMotyw();
  const insets = useSafeAreaInsets();
  const bazy = useUstawieniaStoluStore((s) => s.bazy);
  const wczytane = useUstawieniaStoluStore((s) => s.wczytane);
  const zaladuj = useUstawieniaStoluStore((s) => s.zaladuj);
  const zapisz = useUstawieniaStoluStore((s) => s.zapisz);
  const przywrocFabryczne = useUstawieniaStoluStore((s) => s.przywrocFabryczne);

  const [warstwa, setWarstwa] = useState<IdWarstwyStolu>('podbudowa');
  const [suwaki, setSuwaki] = useState<Suwaki>(() => suwakiZBaz(bazy));
  const [edycja, setEdycja] = useState(false);
  const [formularz, setFormularz] = useState({ tamper: '', wibracja: '', predkosc: '', grubosc: '', maxWibracja: '' });
  const [blad, setBlad] = useState<string | null>(null);

  useEffect(() => {
    if (!wczytane) void zaladuj();
  }, [wczytane, zaladuj]);

  useEffect(() => {
    if (wczytane) setSuwaki(suwakiZBaz(bazy));
  }, [wczytane]); // eslint-disable-line react-hooks/exhaustive-deps

  const baza = bazy[warstwa];
  const biezace = suwaki[warstwa];
  const wynik = obliczUstawieniaStolu(baza, biezace.predkosc, biezace.grubosc);
  const nazwa = WARSTWY_STOLU.find((w) => w.id === warstwa)?.nazwa ?? '';

  const zmien = (pole: 'predkosc' | 'grubosc', kierunek: -1 | 1) => {
    setSuwaki((s) => {
      const teraz = s[warstwa];
      const nastepna = pole === 'predkosc'
        ? przesunSuwak(teraz.predkosc, kierunek, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK)
        : przesunSuwak(teraz.grubosc, kierunek, GRUBOSC_MIN, GRUBOSC_MAX, GRUBOSC_KROK);
      return { ...s, [warstwa]: { ...teraz, [pole]: nastepna } };
    });
  };

  const otworzEdycje = () => {
    setFormularz({
      tamper: fm(baza.tamper, 0),
      wibracja: fm(baza.wibracja, 0),
      predkosc: fm(baza.predkosc, 1),
      grubosc: fm(baza.grubosc, 1),
      maxWibracja: fm(baza.maxWibracja, 0),
    });
    setBlad(null);
    setEdycja(true);
  };

  const odczytajFormularz = (): BazaWarstwyStolu | string => {
    const tamper = liczbaZTekstu(formularz.tamper);
    const wibracja = liczbaZTekstu(formularz.wibracja);
    const predkosc = liczbaZTekstu(formularz.predkosc);
    const grubosc = liczbaZTekstu(formularz.grubosc);
    const maxWibracja = liczbaZTekstu(formularz.maxWibracja);
    if (tamper == null || tamper < 0) return 'Podaj tamper, zero albo więcej.';
    if (wibracja == null || wibracja < 0) return 'Podaj wibrację. Zero wyłącza ją na tej warstwie.';
    if (predkosc == null || predkosc <= 0) return 'Prędkość bazowa musi być większa od zera.';
    if (grubosc == null || grubosc <= 0) return 'Grubość bazowa musi być większa od zera.';
    if (maxWibracja == null || maxWibracja < 0) return 'Podaj maksymalną wibrację warstwy.';
    return { tamper, wibracja, predkosc, grubosc, maxWibracja };
  };

  const zapiszBaze = async () => {
    const odczyt = odczytajFormularz();
    if (typeof odczyt === 'string') {
      setBlad(odczyt);
      return;
    }
    await zapisz(warstwa, odczyt);
    setSuwaki((s) => ({
      ...s,
      [warstwa]: {
        predkosc: wartoscStartowaSuwaka(odczyt.predkosc, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK),
        grubosc: wartoscStartowaSuwaka(odczyt.grubosc, GRUBOSC_MIN, GRUBOSC_MAX, GRUBOSC_KROK),
      },
    }));
    setEdycja(false);
  };

  const przywroc = async () => {
    await przywrocFabryczne(warstwa);
    const fabryka = useUstawieniaStoluStore.getState().bazy[warstwa];
    setSuwaki((s) => ({
      ...s,
      [warstwa]: {
        predkosc: wartoscStartowaSuwaka(fabryka.predkosc, PREDKOSC_MIN, PREDKOSC_MAX, PREDKOSC_KROK),
        grubosc: wartoscStartowaSuwaka(fabryka.grubosc, GRUBOSC_MIN, GRUBOSC_MAX, GRUBOSC_KROK),
      },
    }));
    setEdycja(false);
  };

  return (
    <View style={[styles.ekran, { backgroundColor: theme.colors.background }]}>
      <AppHeader tytul="Ustawienia stołu" podtytul="Tamper i wibracja" lewy={{ tekst: '‹ Wstecz', onPress: () => router.back() }} zasada={ZASADA} />
      <ScrollView contentContainerStyle={[styles.tresc, { paddingBottom: insets.bottom + 16 }]} keyboardShouldPersistTaps="handled">
        <ZasadaDzialania
          klucz={ZASADA}
          slajdy={[
            {
              tytul: 'Nastawa warstwy',
              rysunek: <WycinekWyniku etykieta="Tamper" wartosc="1250 obr./min" />,
              opis: 'Każda zakładka ma własną bazę: **podbudowa, wiążąca, ścieralna i SMA**. Z bazy liczy się tamper, wibracja i liczba uderzeń na metr. Wynik zmienia się z prędkością układania i grubością warstwy.',
            },
            {
              tytul: 'Prędkość i grubość',
              rysunek: (
                <WycinekWiersz>
                  <WycinekPola etykieta="Prędkość" wartosc="3,5" jednostka="m/min" aktywne />
                  <WycinekPola etykieta="Grubość" wartosc="10" jednostka="cm" />
                </WycinekWiersz>
              ),
              opis: 'Suwaki ustawiają **bieżącą pracę**. Prędkość co 0,1 m/min od 1 do 7. Grubość po zagęszczeniu co 0,5 cm od 2 do 16. Startują od wartości zapisanych w bazie tej warstwy.',
            },
            {
              tytul: 'Baza warstwy',
              rysunek: <WycinekWyniku etykieta="Wibracja" wartosc="1400 obr./min" />,
              opis: '**Edytuj bazę** zmienia tamper, wibrację, prędkość bazową, grubość bazową i maksymalną wibrację tej warstwy. Zapis zostaje w telefonie. **Przywróć fabryczne** wraca do nastaw z projektu.',
            },
          ]}
        />

        <Sekcja
          tytul="Warstwa"
          info="Tamper i wibracja liczą się z bazy tej zakładki. Grubsza warstwa podnosi nastawę, cieńsza obniża. Tamper nie przekracza 1800 obr./min."
        >
          <Zakladki
            theme={theme}
            aktywna={warstwa}
            onZmien={setWarstwa}
            zakladki={WARSTWY_STOLU.map((w): [IdWarstwyStolu, string] => [w.id, w.nazwa])}
          />
          <RamkaWyniku etykieta="Tamper" wartosc={`${fm(wynik.tamper, 0)} obr./min`} accessibilityLabel="Tamper" />
          {wynik.ostrzezenieMaksTamper ? (
            <Text style={{ color: theme.colors.danger, fontWeight: '700' }}>Maksimum maszyny: 1800 obr./min.</Text>
          ) : null}
          <RamkaWyniku
            etykieta="Wibracja"
            wartosc={wynik.wibracjaWylaczona ? 'WYŁ.' : `${fm(wynik.wibracja, 0)} obr./min`}
            accessibilityLabel="Wibracja"
          />
          <SiatkaDanych
            pozycje={[{ etykieta: 'Uderzenia', wartosc: `${fm(wynik.uderzeniaNaMetr, 1)} ud./m` }]}
          />
        </Sekcja>

        <Sekcja
          tytul="Bieżąca praca"
          info="Suwaki nie zmieniają bazy. Plus i minus przesuwają prędkość co 0,1 m/min, a grubość co 0,5 cm."
        >
          <Suwak
            etykieta="Prędkość układania"
            wartosc={`${fm(biezace.predkosc, 1)} m/min`}
            wypelnienie={(biezace.predkosc - PREDKOSC_MIN) / (PREDKOSC_MAX - PREDKOSC_MIN)}
            naMinus={() => zmien('predkosc', -1)}
            naPlus={() => zmien('predkosc', 1)}
            minusWylaczony={biezace.predkosc <= PREDKOSC_MIN}
            plusWylaczony={biezace.predkosc >= PREDKOSC_MAX}
          />
          <Suwak
            etykieta="Grubość po zagęszczeniu"
            wartosc={`${fm(biezace.grubosc, 1)} cm`}
            wypelnienie={(biezace.grubosc - GRUBOSC_MIN) / (GRUBOSC_MAX - GRUBOSC_MIN)}
            naMinus={() => zmien('grubosc', -1)}
            naPlus={() => zmien('grubosc', 1)}
            minusWylaczony={biezace.grubosc <= GRUBOSC_MIN}
            plusWylaczony={biezace.grubosc >= GRUBOSC_MAX}
          />
          <Przycisk wariant="drugi" tekst="Edytuj bazę" onPress={otworzEdycje} accessibilityLabel={`Edytuj bazę ${nazwa}`} />
        </Sekcja>
      </ScrollView>

      <SafeModal visible={edycja} tytul={`Baza: ${nazwa}`} theme={theme} onClose={() => setEdycja(false)}>
        <ScrollView contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
          <StrefaKlawiatury>
            <Sekcja tytul="Wartości bazowe" info="Od tych liczb liczą się stałe tampera i wibracji. Zero przy wibracji wyłącza ją na tej warstwie.">
              <Wiersz>
                <PoleLiczby etykieta="Tamper" value={formularz.tamper} onChangeText={(tamper) => setFormularz((f) => ({ ...f, tamper }))} jednostka="obr./min" accessibilityLabel="Tamper bazowy" />
                <PoleLiczby etykieta="Wibracja" value={formularz.wibracja} onChangeText={(wibracja) => setFormularz((f) => ({ ...f, wibracja }))} jednostka="obr./min" accessibilityLabel="Wibracja bazowa" />
              </Wiersz>
              <Wiersz>
                <PoleLiczby etykieta="Prędkość bazowa" value={formularz.predkosc} onChangeText={(predkosc) => setFormularz((f) => ({ ...f, predkosc }))} jednostka="m/min" accessibilityLabel="Prędkość bazowa" />
                <PoleLiczby etykieta="Grubość bazowa" value={formularz.grubosc} onChangeText={(grubosc) => setFormularz((f) => ({ ...f, grubosc }))} jednostka="cm" accessibilityLabel="Grubość bazowa" />
              </Wiersz>
              <PoleLiczby etykieta="Max wibracja warstwy" value={formularz.maxWibracja} onChangeText={(maxWibracja) => setFormularz((f) => ({ ...f, maxWibracja }))} jednostka="obr./min" accessibilityLabel="Maksymalna wibracja warstwy" />
              {blad ? <Text style={{ color: theme.colors.danger, fontWeight: '700' }}>{blad}</Text> : null}
              <KlawiaturaLiczb />
            </Sekcja>
          </StrefaKlawiatury>
          <Przycisk tekst="Zapisz" onPress={() => { void zapiszBaze(); }} accessibilityLabel="Zapisz bazę warstwy" />
          <Przycisk wariant="niebezpieczny" tekst="Przywróć fabryczne" onPress={() => { void przywroc(); }} accessibilityLabel="Przywróć fabryczne ustawienia warstwy" />
        </ScrollView>
      </SafeModal>
    </View>
  );
}

function Suwak({ etykieta, wartosc, wypelnienie, naMinus, naPlus, minusWylaczony, plusWylaczony }: {
  etykieta: string;
  wartosc: string;
  wypelnienie: number;
  naMinus: () => void;
  naPlus: () => void;
  minusWylaczony: boolean;
  plusWylaczony: boolean;
}) {
  const theme = useMotyw();
  const szerokosc = `${Math.round(Math.min(1, Math.max(0, wypelnienie)) * 100)}%` as `${number}%`;
  return (
    <View style={styles.suwak} accessibilityLabel={`${etykieta} ${wartosc}`}>
      <View style={styles.suwakNaglowek}>
        <Etykieta tekst={etykieta} />
        <Text style={{ color: theme.colors.text, fontWeight: '800' }}>{wartosc}</Text>
      </View>
      <View style={styles.suwakRzad}>
        <Przycisk maly wariant="drugi" tekst="−" disabled={minusWylaczony} onPress={naMinus} accessibilityLabel={`Zmniejsz ${etykieta}`} />
        <View style={[styles.tor, { backgroundColor: theme.colors.border }]}>
          <View style={[styles.wypelnienie, { width: szerokosc, backgroundColor: theme.colors.primary }]} />
        </View>
        <Przycisk maly wariant="drugi" tekst="+" disabled={plusWylaczony} onPress={naPlus} accessibilityLabel={`Zwiększ ${etykieta}`} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ekran: { flex: 1 },
  tresc: { padding: 14, gap: 12 },
  modal: { padding: 14, gap: 12 },
  suwak: { gap: 6 },
  suwakNaglowek: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  suwakRzad: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tor: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  wypelnienie: { height: 10, borderRadius: 5 },
});
