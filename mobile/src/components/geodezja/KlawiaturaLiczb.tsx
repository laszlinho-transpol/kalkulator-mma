// Mała klawiatura liczbowa w aplikacji: zamiast systemowej, która zasłania pół ekranu i przesuwa widok.
// Pole liczby rejestruje się jako aktywne, a klawiatura rysuje się w swojej strefie (okienko, panel).

import React, { createContext, useContext, useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { Keyboard, StyleSheet, Text, View, type ScrollView } from 'react-native';
import { useMotyw } from '../../hooks/useMotyw';
import { PROMIEN } from '../../constants/styl';
import { Pole } from '../common/Formularz';
import { Naciskany } from '../ui/Naciskany';
import { klawiszLiczby } from '../../utils/klawiszLiczby';

type Aktywne = {
  id: string;
  strefa: string;
  pole: { current: { wartosc: string; zmien: (t: string) => void; onGotowe?: () => void } };
};

let aktywne: Aktywne | null = null;
const sluchacze = new Set<() => void>();
const powiadom = () => sluchacze.forEach((f) => f());
const subskrybuj = (f: () => void) => {
  sluchacze.add(f);
  return () => {
    sluchacze.delete(f);
  };
};
const stan = () => aktywne;

/** Czy klawiatura liczbowa jest otwarta (np. żeby przewinąć do niej ekran). */
export function useKlawiaturaOtwarta(): boolean {
  return !!useSyncExternalStore(subskrybuj, stan, stan);
}

/** Nazwa strefy, w której jest teraz otwarte pole. Puste, gdy klawiatura jest schowana. */
export function useAktywnaStrefa(): string | null {
  return useSyncExternalStore(subskrybuj, stan, stan)?.strefa ?? null;
}

/** Strona z formularzem: po otwarciu klawiatury przewija ScrollView do widoku `dane` (mierzonego w tej chwili). */
export function usePrzewijanieDoDanych() {
  const przewijanie = useRef<ScrollView>(null);
  const dane = useRef<View>(null);
  const otwarta = useKlawiaturaOtwarta();
  useEffect(() => {
    const sv = przewijanie.current;
    const wnetrze = sv?.getInnerViewNode?.();
    if (!otwarta || !sv || !dane.current || !wnetrze) return;
    dane.current.measureLayout(wnetrze, (_x, y) => sv.scrollTo({ y: Math.max(0, y - 8), animated: true }), () => {});
  }, [otwarta]);
  return { przewijanie, dane };
}

/** Strona z kilkoma strefami klawiatury: po otwarciu przewija do widoku strefy, w której jest aktywne pole. */
export function usePrzewijanieDoStref() {
  const przewijanie = useRef<ScrollView>(null);
  const widoki = useRef<Record<string, View | null>>({});
  const strefa = useSyncExternalStore(subskrybuj, stan, stan)?.strefa;
  useEffect(() => {
    const sv = przewijanie.current;
    const wnetrze = sv?.getInnerViewNode?.();
    const widok = strefa ? widoki.current[strefa] : null;
    if (!sv || !widok || !wnetrze) return;
    widok.measureLayout(wnetrze, (_x, y) => sv.scrollTo({ y: Math.max(0, y - 8), animated: true }), () => {});
  }, [strefa]);
  const widokStrefy = (nazwa: string) => (v: View | null) => { widoki.current[nazwa] = v; };
  return { przewijanie, widokStrefy };
}

export function zamknijKlawiature() {
  if (!aktywne) return;
  aktywne = null;
  powiadom();
}

const StrefaKontekst = createContext('');

/** Obszar z własną klawiaturą – pola liczb w środku pokazują ją w miejscu `<KlawiaturaLiczb />`. */
export function StrefaKlawiatury({ children, nazwa }: { children: React.ReactNode; nazwa?: string }) {
  const id = useId();
  return <StrefaKontekst.Provider value={nazwa ?? id}>{children}</StrefaKontekst.Provider>;
}

export function PoleLiczby({ etykieta, value, onChangeText, placeholder, accessibilityLabel, info, jednostka, onGotowe, onAktywacja, autoAktywne }: {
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
}) {
  const id = useId();
  const strefa = useContext(StrefaKontekst);
  const pole = useRef({ wartosc: value, zmien: onChangeText, onGotowe, onAktywacja });
  pole.current = { wartosc: value, zmien: onChangeText, onGotowe, onAktywacja };
  const akt = useSyncExternalStore(subskrybuj, stan, stan);
  const aktywuj = () => {
    pole.current.onAktywacja?.();
    Keyboard.dismiss();
    aktywne = { id, strefa, pole };
    powiadom();
  };
  useEffect(() => {
    if (autoAktywne && strefa) aktywuj();
    return () => {
      if (aktywne?.id === id) zamknijKlawiature();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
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
      aktywne={akt?.id === id}
      onFocus={strefa ? aktywuj : undefined}
    />
  );
}

const KLAWISZE = [
  ['7', '8', '9', '⌫'],
  ['4', '5', '6', '±'],
  ['1', '2', '3', 'C'],
  [',', '0', 'OK'],
];

export function KlawiaturaLiczb() {
  const theme = useMotyw();
  const strefa = useContext(StrefaKontekst);
  const akt = useSyncExternalStore(subskrybuj, stan, stan);
  if (!akt || akt.strefa !== strefa) return null;

  const nacisnij = (k: string) => {
    const a = aktywne;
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

const styles = StyleSheet.create({
  klawiatura: { gap: 5 },
  rzad: { flexDirection: 'row', gap: 5 },
  klawisz: { height: 40, borderRadius: PROMIEN.m, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
