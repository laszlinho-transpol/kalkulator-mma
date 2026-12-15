// Tyczenie po rzędnych: odczyt łaty w drugim punkcie, żeby trzymać rzędne projektowe.

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppHeader, Etykieta, RamkaWyniku, Sekcja, Wiersz, WycinekPola, WycinekWiersz, WycinekWyniku, ZasadaDzialania, useMotyw,
} from '../../../src/components/ui';
import { KlawiaturaLiczb, PoleLiczby, StrefaKlawiatury, usePrzewijanieDoStref } from '../../../src/components/geodezja/KlawiaturaLiczb';
import { tyczeniePoRzednych, type OdchylkaPunktu } from '../../../src/utils/tyczenieRzednych';

const ZASADA = 'geodezja/tyczenie-rzednych';

export default function TyczenieRzednychScreen() {
  const theme = useMotyw();
  const insets = useSafeAreaInsets();
  const { przewijanie, widokStrefy } = usePrzewijanieDoStref();
  const [rzednaRepera, setRzednaRepera] = useState('');
  const [odczytRepera, setOdczytRepera] = useState('');
  const [hi, setHi] = useState('');
  const [rzednaA, setRzednaA] = useState('');
  const [rzednaB, setRzednaB] = useState('');
  const [odczytA, setOdczytA] = useState('');
  const [odczytB, setOdczytB] = useState('');
  const widok = tyczeniePoRzednych({ rzednaA, rzednaB, odczytA, odczytB, rzednaRepera, odczytRepera, hi });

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
              tytul: 'Dwa punkty z projektu',
              rysunek: (
                <WycinekWiersz>
                  <WycinekPola etykieta="Rzędna A" wartosc="100,00" jednostka="m" aktywne />
                  <WycinekPola etykieta="Odczyt A" wartosc="" jednostka="mm" />
                </WycinekWiersz>
              ),
              opis: 'Wpisz **rzędną projektową** punktu A i punktu B w metrach. Obok każdej jest puste okienko **odczytu z łaty** w milimetrach, tak jak na zakładce Łata.',
            },
            {
              tytul: 'Jeden odczyt wystarczy',
              rysunek: <WycinekWyniku etykieta="Odczyt B" wartosc="1650 mm" />,
              opis: 'Gdy uzupełnisz **jedno** okienko odczytu i obie rzędne, w drugim pojawi się odczyt, jaki trzeba uzyskać. Wyższy punkt ma **mniejszy** odczyt. Liczby, którą sam wpiszesz, kalkulator nie nadpisuje.',
            },
            {
              tytul: 'Dwa własne odczyty',
              rysunek: (
                <WycinekWiersz>
                  <WycinekPola etykieta="Odczyt A" wartosc="1500" jednostka="mm" />
                  <WycinekPola etykieta="Odczyt B" wartosc="1700" jednostka="mm" aktywne />
                </WycinekWiersz>
              ),
              opis: 'Gdy oba odczyty są wpisane ręcznie, wyliczenie **ustępuje**. Puste okienko zostaje puste, dopóki nie da się liczyć. Klawisz **C** czyści pole.',
            },
            {
              tytul: 'Od repera',
              rysunek: <WycinekWyniku etykieta="Wysokość instrumentu" wartosc="101,500 m" />,
              opis: 'Wpisz **rzędną repera** i **odczyt na reperze**. Wysokość instrumentu to rzędna plus odczyt: 100 m i 1500 mm dają **101,500 m**. Możesz też wpisać HI od razu, gdy już ją znasz.',
            },
            {
              tytul: 'Odczyt i odchyłka',
              rysunek: <WycinekWyniku etykieta="Odchyłka B" wartosc="-15 mm, za nisko" />,
              opis: 'Puste okienko punktu pokazuje odczyt **HI minus rzędna**. Gdy wpiszesz rzeczywisty odczyt, zobaczysz, czy punkt jest **za wysoko**, **za nisko**, czy **na rzędnej**. Plus znaczy za wysoko.',
            },
          ]}
        />

        <View ref={widokStrefy('reper')}>
          <StrefaKlawiatury nazwa="reper">
            <Sekcja
              tytul="Reper"
              info="Rzędna repera w metrach, odczyt łaty w milimetrach. HI = rzędna + odczyt. Wpisane HI zostaje i nie jest nadpisywane z repera."
            >
              <Wiersz>
                <PoleLiczby
                  etykieta="Rzędna repera"
                  value={rzednaRepera}
                  onChangeText={setRzednaRepera}
                  jednostka="m"
                  accessibilityLabel="Rzędna repera [m]"
                />
                <PoleLiczby
                  etykieta="Odczyt na reperze"
                  value={odczytRepera}
                  onChangeText={setOdczytRepera}
                  jednostka="mm"
                  accessibilityLabel="Odczyt łaty na reperze [mm]"
                />
              </Wiersz>
              <PoleLiczby
                etykieta="Wysokość instrumentu"
                value={hi}
                onChangeText={setHi}
                jednostka="m"
                placeholder={widok.hi.zrodlo === 'reper' ? widok.hi.tekst : undefined}
                info="Wpisz, gdy znasz HI. Puste pole bierze ją z repera."
                accessibilityLabel={widok.hi.zrodlo === 'reper' ? `Wysokość instrumentu z repera ${widok.hi.tekst} m` : 'Wysokość instrumentu [m]'}
              />
              {widok.hi.zrodlo !== 'brak' ? (
                <RamkaWyniku
                  etykieta={widok.hi.zrodlo === 'reper' ? 'Wysokość instrumentu z repera' : 'Wysokość instrumentu'}
                  wartosc={`${widok.hi.tekst} m`}
                  accessibilityLabel={`Wysokość instrumentu ${widok.hi.tekst} m`}
                />
              ) : null}
              <KlawiaturaLiczb />
            </Sekcja>
          </StrefaKlawiatury>
        </View>

        <View ref={widokStrefy('punkty')}>
          <StrefaKlawiatury nazwa="punkty">
            <Sekcja
              tytul="Punkty"
              info="Rzędne w metrach, odczyt łaty w milimetrach. Puste okienko liczy się z HI albo z drugiego punktu. Własny wpis zostaje. Odchyłka mówi, czy punkt jest za wysoko, czy za nisko."
            >
              <Etykieta tekst="Punkt A" />
              <Wiersz>
                <PoleLiczby
                  etykieta="Rzędna"
                  value={rzednaA}
                  onChangeText={setRzednaA}
                  jednostka="m"
                  accessibilityLabel="Rzędna punktu A [m]"
                />
                <PoleLiczby
                  etykieta="Odczyt z łaty"
                  value={odczytA}
                  onChangeText={setOdczytA}
                  jednostka="mm"
                  placeholder={widok.a.zrodlo === 'cel' ? widok.a.tekst : undefined}
                  accessibilityLabel={widok.a.zrodlo === 'cel' ? `Odczyt łaty w punkcie A, do uzyskania ${widok.a.tekst} mm` : 'Odczyt łaty w punkcie A [mm]'}
                />
              </Wiersz>
              {widok.a.zrodlo === 'cel' ? <Cel tekst={widok.a.tekst} punkt="A" /> : null}
              {widok.odchylkaA ? <OdchylkaLinia odchylka={widok.odchylkaA} punkt="A" /> : null}

              <Etykieta tekst="Punkt B" />
              <Wiersz>
                <PoleLiczby
                  etykieta="Rzędna"
                  value={rzednaB}
                  onChangeText={setRzednaB}
                  jednostka="m"
                  accessibilityLabel="Rzędna punktu B [m]"
                />
                <PoleLiczby
                  etykieta="Odczyt z łaty"
                  value={odczytB}
                  onChangeText={setOdczytB}
                  jednostka="mm"
                  placeholder={widok.b.zrodlo === 'cel' ? widok.b.tekst : undefined}
                  accessibilityLabel={widok.b.zrodlo === 'cel' ? `Odczyt łaty w punkcie B, do uzyskania ${widok.b.tekst} mm` : 'Odczyt łaty w punkcie B [mm]'}
                />
              </Wiersz>
              {widok.b.zrodlo === 'cel' ? <Cel tekst={widok.b.tekst} punkt="B" /> : null}
              {widok.odchylkaB ? <OdchylkaLinia odchylka={widok.odchylkaB} punkt="B" /> : null}
              <KlawiaturaLiczb />
            </Sekcja>
          </StrefaKlawiatury>
        </View>
      </ScrollView>
    </View>
  );
}

function Cel({ tekst, punkt }: { tekst: string; punkt: 'A' | 'B' }) {
  const theme = useMotyw();
  return (
    <Text accessibilityLabel={`Do uzyskania w ${punkt}: ${tekst} mm`} style={{ color: theme.colors.success, fontWeight: '800' }}>
      Do uzyskania w {punkt}: {tekst} mm
    </Text>
  );
}

function OdchylkaLinia({ odchylka, punkt }: { odchylka: OdchylkaPunktu; punkt: 'A' | 'B' }) {
  const theme = useMotyw();
  const kolor = odchylka.mm === 0 ? theme.colors.success : theme.colors.danger;
  return (
    <Text accessibilityLabel={`Odchyłka ${punkt}: ${odchylka.tekst}`} style={{ color: kolor, fontWeight: '800' }}>
      Odchyłka {punkt}: {odchylka.tekst}
    </Text>
  );
}

const styles = StyleSheet.create({
  ekran: { flex: 1 },
  tresc: { padding: 14, gap: 12 },
});
