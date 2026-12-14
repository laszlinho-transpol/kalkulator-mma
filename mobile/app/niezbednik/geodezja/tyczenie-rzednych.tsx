// Tyczenie po rzędnych: odczyt łaty w drugim punkcie, żeby trzymać rzędne projektowe.

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppHeader, Etykieta, Sekcja, Wiersz, WycinekPola, WycinekWiersz, WycinekWyniku, ZasadaDzialania, useMotyw,
} from '../../../src/components/ui';
import { KlawiaturaLiczb, PoleLiczby, StrefaKlawiatury, usePrzewijanieDoDanych } from '../../../src/components/geodezja/KlawiaturaLiczb';
import { tyczeniePoRzednych } from '../../../src/utils/tyczenieRzednych';

const ZASADA = 'geodezja/tyczenie-rzednych';

export default function TyczenieRzednychScreen() {
  const theme = useMotyw();
  const insets = useSafeAreaInsets();
  const { przewijanie, dane } = usePrzewijanieDoDanych();
  const [rzednaA, setRzednaA] = useState('');
  const [rzednaB, setRzednaB] = useState('');
  const [odczytA, setOdczytA] = useState('');
  const [odczytB, setOdczytB] = useState('');
  const widok = tyczeniePoRzednych({ rzednaA, rzednaB, odczytA, odczytB });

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
              opis: 'Gdy oba odczyty są wpisane ręcznie, wyliczenie **ustępuje**. Puste okienko zostaje puste, dopóki nie ma obu rzędnych i jednego odczytu. Klawisz **C** czyści pole.',
            },
          ]}
        />

        <StrefaKlawiatury>
          <View ref={dane}>
            <Sekcja
              tytul="Punkty"
              info="Rzędne w metrach, odczyt łaty w milimetrach. Wyższy punkt ma mniejszy odczyt. Własny wpis zostaje — cel pojawia się tylko w pustym okienku."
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
              <KlawiaturaLiczb />
            </Sekcja>
          </View>
        </StrefaKlawiatury>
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

const styles = StyleSheet.create({
  ekran: { flex: 1 },
  tresc: { padding: 14, gap: 12 },
});
