// Mała klawiatura liczbowa w aplikacji: pod polem, które jest właśnie edytowane. OK ją chowa.
// Stara pozycja na dole sekcji (`<KlawiaturaLiczb />`) nic już nie rysuje, żeby nie było dwóch klawiatur.

import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { useMotyw } from '../../hooks/useMotyw';
import { PROMIEN } from '../../constants/styl';
import { Pole } from '../common/Formularz';
import { Naciskany } from '../ui/Naciskany';
import { klawiszLiczby } from '../../utils/klawiszLiczby';
import {
  aktywnePole, ustawAktywnePole, ustawWidokAktywnegoPola, useAktywnaStrefa, useIdAktywnegoPola,
  useKlawiaturaOtwarta, usePrzewijanieDoDanych, usePrzewijanieDoStref, zamknijKlawiature,
} from '../../utils/stanKlawiatury';

export {
  useAktywnaStrefa, useKlawiaturaOtwarta, usePrzewijanieDoDanych, usePrzewijanieDoStref, zamknijKlawiature,
};

type GeometriaStrefy = { szerokosc: number; wezel: View | null };

const StrefaKontekst = createContext('');
const GeometriaKontekst = createContext<GeometriaStrefy>({ szerokosc: 0, wezel: null });

/** Obszar z własną klawiaturą. Klawiatura rysuje się pod aktywnym polem, na szerokość tego obszaru. */
export function StrefaKlawiatury({ children, nazwa }: { children: React.ReactNode; nazwa?: string }) {
  const id = useId();
  const ref = useRef<View>(null);
  const [geo, setGeo] = useState<GeometriaStrefy>({ szerokosc: 0, wezel: null });
  return (
    <StrefaKontekst.Provider value={nazwa ?? id}>
      <GeometriaKontekst.Provider value={geo}>
        <View
          ref={ref}
          collapsable={false}
          onLayout={(e) => {
            const szerokosc = e.nativeEvent.layout.width;
            setGeo((teraz) => (
              teraz.szerokosc === szerokosc && teraz.wezel === ref.current
                ? teraz
                : { szerokosc, wezel: ref.current }
            ));
          }}
        >
          {children}
        </View>
      </GeometriaKontekst.Provider>
    </StrefaKontekst.Provider>
  );
}

export function PoleLiczby({
  etykieta, value, onChangeText, placeholder, accessibilityLabel, info, jednostka, onGotowe, onAktywacja, autoAktywne, wyliczone,
}: {
  etykieta?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  info?: string;
  jednostka?: string;
  /** Wywoływane klawiszem OK (np. „Ustaw cel”). */
  onGotowe?: () => void;
  /** Tuż przed otwarciem klawiatury, np. żeby rozwinąć kilometraż do edycji. */
  onAktywacja?: () => void;
  /** Klawiatura otwarta od razu (np. odczyt nowego punktu). */
  autoAktywne?: boolean;
  /** Liczba wpisana przez program. Po własnej zmianie kolor wraca do zwykłego. */
  wyliczone?: boolean;
}) {
  const theme = useMotyw();
  const id = useId();
  const strefa = useContext(StrefaKontekst);
  const geo = useContext(GeometriaKontekst);
  const pole = useRef({ wartosc: value, zmien: onChangeText, onGotowe, onAktywacja });
  pole.current = { wartosc: value, zmien: onChangeText, onGotowe, onAktywacja };
  const aktId = useIdAktywnegoPola();
  const aktywneTo = aktId === id;
  const ramka = useRef<View>(null);
  const [wciecie, setWciecie] = useState(0);
  const [wysokoscPola, setWysokoscPola] = useState(0);
  const aktywuj = () => {
    pole.current.onAktywacja?.();
    Keyboard.dismiss();
    ustawAktywnePole({ id, strefa, pole });
  };
  useEffect(() => {
    if (autoAktywne && strefa) aktywuj();
    return () => {
      if (aktywnePole()?.id === id) zamknijKlawiature();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    if (!aktywneTo) return;
    ustawWidokAktywnegoPola(ramka.current);
    const wezel = geo.wezel;
    const widok = ramka.current;
    if (!wezel || !widok) return;
    widok.measureLayout(
      wezel as unknown as number,
      (x) => setWciecie(x),
      () => setWciecie(0),
    );
  }, [aktywneTo, geo.wezel, geo.szerokosc]);
  return (
    <View ref={ramka} collapsable={false}>
      <View onLayout={(e) => setWysokoscPola(e.nativeEvent.layout.height)}>
        <Pole
          etykieta={etykieta}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          accessibilityLabel={accessibilityLabel}
          info={info}
          jednostka={jednostka}
          liczba
          bezKlawiatury={!!strefa}
          aktywne={aktywneTo}
          kolorTekstu={wyliczone ? theme.colors.info : undefined}
          onFocus={strefa ? aktywuj : undefined}
        />
      </View>
      {aktywneTo && strefa ? (
        <>
          <View style={{ height: WYSOKOSC_KLAW + 8 }} />
          <View
            style={{
              position: 'absolute',
              top: wysokoscPola + 8,
              left: geo.szerokosc > 0 ? -wciecie : 0,
              width: geo.szerokosc > 0 ? geo.szerokosc : '100%',
              zIndex: 4,
            }}
          >
            <Klawisze />
          </View>
        </>
      ) : null}
    </View>
  );
}

const KLAWISZE = [
  ['7', '8', '9', '⌫'],
  ['4', '5', '6', '±'],
  ['1', '2', '3', 'C'],
  [',', '0', 'OK'],
];

const WYSOKOSC_KLAW = 40 * 4 + 5 * 3;

function Klawisze() {
  const theme = useMotyw();
  const nacisnij = (k: string) => {
    const a = aktywnePole();
    if (!a) return;
    if (k === 'OK') {
      const gotowe = a.pole.current.onGotowe;
      zamknijKlawiature();
      gotowe?.();
      return;
    }
    a.pole.current.zmien(klawiszLiczby(a.pole.current.wartosc, k));
  };
  return (
    <View accessibilityLabel="Klawiatura liczbowa" style={styles.klawiatura}>
      {KLAWISZE.map((rzad, i) => (
        <View key={i} style={styles.rzad}>
          {rzad.map((k) => {
            const ok = k === 'OK';
            const funkcja = !/^[\d,]$/.test(k);
            return (
              <Naciskany
                key={k}
                accessibilityRole="button"
                accessibilityLabel={k === '⌫' ? 'Usuń znak' : k === 'C' ? 'Wyczyść' : k === '±' ? 'Zmień znak' : ok ? 'Gotowe' : `Klawisz ${k}`}
                onPress={() => nacisnij(k)}
                style={[styles.klawisz, {
                  flex: ok ? 2.08 : 1,
                  backgroundColor: ok ? theme.colors.primary : funkcja ? theme.colors.border : theme.colors.inputBackground,
                  borderColor: theme.colors.border,
                }]}
              >
                <Text style={{ color: ok ? '#1A1A1A' : theme.colors.text, fontSize: 18, fontWeight: ok ? '800' : '700' }}>{k}</Text>
              </Naciskany>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Zostawione dla starych ekranów. Klawiatura jest już pod polem, więc tu nic nie rysujemy. */
export function KlawiaturaLiczb() {
  return null;
}

const styles = StyleSheet.create({
  klawiatura: { gap: 5 },
  rzad: { flexDirection: 'row', gap: 5 },
  klawisz: { height: 40, borderRadius: PROMIEN.m, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
