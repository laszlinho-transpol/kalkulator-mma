# POSTEPY – KALKULATOR MMA
# Dziennik postępów projektu

---

## ETAP 0 – START PROJEKTU
**Data:** 2026-06-19
**Status:** ✅ UKOŃCZONY

### Co zostało zrobione:

1. **Analiza specyfikacji** – Przeczytano i przeanalizowano plik `cel_projektu.pdf`.
   Zrozumiano cztery główne moduły aplikacji: Mieszanki, Zaplanuj Masę, Wbudowywanie, Archiwum.

2. **Wybór technologii** (zatwierdzony przez właściciela):
   - React Native + Expo SDK 56
   - TypeScript
   - Expo Router (nawigacja plikowa)
   - Zustand (stan globalny)
   - AsyncStorage (dane lokalne, offline-first)
   - expo-print, expo-sharing, expo-mail-composer
   - react-native-svg
   - @react-native-community/datetimepicker

3. **Inicjalizacja projektu** w katalogu `/workspace/mobile/`:
   - Projekt Expo z szablonem `blank-typescript`
   - Zainstalowane wszystkie wymagane paczki
   - Skonfigurowany `app.json` (nazwa "Kalkulator MMA", tryb auto dark/light, scheme)

4. **Struktura katalogów** – utworzono:
   ```
   mobile/
   ├── app/               (ekrany – Expo Router)
   │   ├── _layout.tsx    (root layout, ładowanie store'ów)
   │   ├── index.tsx      (ekran główny – 4 kafelki)
   │   ├── mieszanki/     (CRUD mieszanek)
   │   ├── plan/          (lista planów + tworzenie)
   │   ├── wbudowywanie/  (realizacja live)
   │   └── archiwum/      (zakończone roboty)
   ├── src/
   │   ├── components/common/  (ThemedView, ThemedText, InfoTooltip)
   │   ├── components/shapes/  (formularze figur – do zrobienia)
   │   ├── components/sketch/  (wizualizacja 2D – do zrobienia)
   │   ├── stores/             (mieszankiStore, planyStore, liveStore)
   │   ├── utils/              (calculations.ts, chainage.ts)
   │   ├── types/index.ts      (definicje TypeScript)
   │   └── constants/          (index.ts, theme.ts)
   └── assets/svg/             (SVG: rozkładarka, auto – do zrobienia)
   ```

5. **Pliki konfiguracyjne**:
   - `.clinerules` – zasady projektu i Trzy Żelazne Zasady
   - `POSTEPY.md` – ten plik

6. **Implementacja bazowa**:
   - ✅ `src/types/index.ts` – pełny model danych TypeScript (Mieszanka, Plan, Figura, Live)
   - ✅ `src/constants/index.ts` – stałe (tonaz 25.5t, kolory, format pikietażu)
   - ✅ `src/constants/theme.ts` – lightTheme / darkTheme
   - ✅ `src/utils/calculations.ts` – wzory na powierzchnię wszystkich figur, masa, kontrola
   - ✅ `src/utils/chainage.ts` – pikietaż ciągły (format km+mmm, dziedziczenie)
   - ✅ `src/stores/mieszankiStore.ts` – Zustand + AsyncStorage (CRUD)
   - ✅ `src/stores/planyStore.ts` – Zustand + AsyncStorage (CRUD planów)
   - ✅ `src/stores/liveStore.ts` – Zustand + AsyncStorage (wpisy live)
   - ✅ `src/components/common/ThemedView.tsx`
   - ✅ `src/components/common/ThemedText.tsx`
   - ✅ `src/components/common/InfoTooltip.tsx` – ikonka "i" z modalem
   - ✅ `app/_layout.tsx` – root layout z ładowaniem store'ów
   - ✅ `app/index.tsx` – ekran główny (4 kafelki + 3 statystyki)
   - ✅ `app/mieszanki/index.tsx` – lista mieszanek + formularz Dodaj/Edytuj
   - ✅ `app/plan/index.tsx` – lista aktywnych planów
   - ✅ `app/wbudowywanie/index.tsx` – lista aktywnych planów do realizacji
   - ✅ `app/archiwum/index.tsx` – lista archiwalnych planów

### Na jakim etapie jesteśmy:
Fundament aplikacji jest gotowy. Mamy działającą strukturę nawigacji, system motywów,
modele danych i store'y. Ekran główny i lista mieszanek są funkcjonalne.

---

---

## ETAP 1 – Rdzeń aplikacji (pełna funkcjonalność)
**Data:** 2026-06-19
**Status:** ✅ UKOŃCZONY

### Co zostało zrobione:

1. **Naprawiono i rozszerzono obliczenia** (`src/utils/calculations.ts`):
   - Poprawiono `obliczTabeleAut` – używa metrów liniowych (nie m²) dla kolumny "m"
   - Dodano `obliczLacznaDlugosc`, `parsujRzuty`, `walidujRzuty`, `generujDomyslneRzuty`
   - Poprawiono `obliczKontrolę` – prawidłowe obliczenia pozostałych metrów/masy

2. **Nowe utilities**:
   - ✅ `src/utils/dates.ts` – następny dzień roboczy, formatowanie dat, aktualna godzina
   - ✅ `src/utils/pdfGenerator.ts` – generator raportu HTML→PDF z bilansem końcowym

3. **Nowe komponenty**:
   - ✅ `src/components/common/NumericInput.tsx` – input numeryczny z jednostką i tooltipem
   - ✅ `src/components/common/DatePickerButton.tsx` – cross-platform date picker (iOS/Android)
   - ✅ `src/components/common/MieszankaPicker.tsx` – modal wyboru mieszanki z bazy
   - ✅ `src/components/shapes/ShapeModal.tsx` – picker 5 figur + formularze wymiarów
   - ✅ `src/components/sketch/DzialkaSketch.tsx` – wizualizacja 2D (bloki figur + pikietaże + modal po kliknięciu)

4. **Nowe ekrany**:
   - ✅ `app/plan/nowy.tsx` – pełny formularz: data, tonaż, licznik działek, mieszanka, grubość, pikietaż, kierunek, figury, rzuty, podgląd obliczeń
   - ✅ `app/plan/[id].tsx` – szczegóły planu (3 zakładki: Plan, Tabela aut, Szkic)
   - ✅ `app/wbudowywanie/[id].tsx` – Live Tracker (3 zakładki: Plan, Kontrola, Live)
     - Kontrola: porównanie faktyczne vs plan z kolorowym bilansmem i piktogramami grubości
     - Live: tabela wpisów aut, formularz dodawania, szkic z postępem, "Zakończ i archiwizuj"
   - ✅ `app/archiwum/[id].tsx` – szczegóły archiwum (Podsumowanie, Tabela Live, Szkic, generowanie PDF)

5. **Poprawki typów TypeScript**:
   - `AppTheme = typeof lightTheme | typeof darkTheme` (union type)
   - Wszystkie komponenty pomocnicze używają `AppTheme`

**Weryfikacja**: `npx tsc --noEmit` → **0 błędów** ✅

---

---

## ETAP 2 – Live SVG + Udostępnianie
**Data:** 2026-06-19
**Status:** ✅ UKOŃCZONY

### Co zostało zrobione:

1. **SVG: Rozkładarka** (`assets/svg/Rozkladarka.tsx`):
   - Widok z boku – kabina, skrzynia zasypowa (hopper), stół wyrównujący (screed) z elementami grzewczymi
   - Obsługa kierunku pracy (rosnący/malejący = obrót SVG)
   - Kolor: pomarańczowy (#E8A020)

2. **SVG: Wywrotka** (`assets/svg/Wywrotka.tsx`):
   - Widok z boku – kabina, skrzynia wywrotu z numerem auta na skrzyni
   - Numer widoczny na materiale wywrotu (żądanie z PDF)

3. **DzialkaSketch – tryb Live** (przepisany na SVG):
   - Nakładka 70% czarnego na całą działkę (surowe podłoże)
   - Nakładka 100% czarnego na część wykonaną (świeży asfalt)
   - Żółta linia granicy wykonania
   - Rozkładarka SVG przesuwa się do bieżącego frontu robót
   - Linie przerywane na końcu każdego auta
   - Ikony wywrotek z lewej strony szkicu (klikalne)
   - Pikietaże po prawej stronie

4. **Modal kliknięcia auta** w wbudowywanie/[id].tsx:
   - Otwiera się po kliknięciu ikony wywrotki na szkicu
   - Pokazuje: tonaż, metry, zakrytą powierzchnię, uzyskaną grubość (z ▲▼), bilans masy (zielony/czerwony)
   - Komentarz kierowcy jeśli podany

5. **Udostępnianie** (modale z opcjami):
   - Eksport JSON: `eksportujJSON()` → plik .json przez share sheet
   - Interaktywny HTML: `generujInteraktywnyHTML()` → samodzielny offline kalkulator z zakładkami Plan/Kontrola/Tabela aut
   - Modal udostępniania w planie (JSON + HTML)
   - Modal udostępniania w archiwum (PDF + email + JSON + HTML)
   - Wysyłka e-mail: `expo-mail-composer`

**Weryfikacja**: `npx tsc --noEmit` → 0 błędów ✅ | `npx expo-doctor` → 21/21 ✅

---

---

## ETAP 3 – Animacje, Ikona, Onboarding, Import JSON
**Data:** 2026-06-19
**Status:** ✅ UKOŃCZONY

### Co zostało zrobione:

1. **Ikona aplikacji** (wygenerowana AI):
   - `assets/icon.png` – ikona główna (rozkładarka + droga + "MMA")
   - `assets/android-icon-foreground.png` – warstwa przodowa Android
   - `assets/android-icon-background.png` – ciemne tło Android
   - `app.json` zaktualizowany (name: "Kalkulator MMA", scheme: "kalkulator-mma")

2. **Onboarding** (`app/onboarding.tsx`):
   - 4 slajdy z paginacją (ScrollView pagingEnabled)
   - Animacje fade + spring przy zmianie slajdu
   - Animowany wskaźnik dot (szerokość 24px gdy aktywny, 8px gdy nieaktywny)
   - Przycisk "Pomiń" (prawy górny róg)
   - Przycisk "Dalej →" / "Zacznij pracę →"
   - Zapis do AsyncStorage (`@mma:onboardingComplete`) po zakończeniu
   - `_layout.tsx` sprawdza flagę i przekierowuje do onboardingu jeśli pierwsze uruchomienie

3. **Animacje**:
   - `AnimatedCard` – fade + spring slide-in przy wejściu na ekran (z opóźnieniem kaskadowym)
   - `AnimatedCounter` – licznik odliczający do wartości docelowej (strona główna: mieszanki/aktywne/archiwum)
   - `AnimatedTabBar` – pasek zakładek z animowanym wskaźnikiem (translateX timing 220ms)
   - `PressableScale` – efekt "wciśnięcia" kafelka przy dotknięciu (spring scale 0.96→1.0)
   - Kaskadowe animacje kafelków na ekranie głównym (delay co 80ms)
   - Nagłówek Home: animacja fade + slide-down przy starcie
   - Przejścia ekranów (Expo Router): `slide_from_right`, `slide_from_bottom` (nowy plan), `fade` (Home/Onboarding)
   - AnimatedTabBar we wszystkich 3 ekranach z zakładkami (Plan, Wbudowywanie, Archiwum)
   - AnimatedCard na liście mieszanek (fade kaskadowy)

4. **Import JSON** (`app/plan/import.tsx`):
   - Picker pliku (`expo-document-picker`)
   - Parsowanie i walidacja struktury
   - Podgląd przed importem (data, działki, mieszanki)
   - Auto-import brakujących mieszanek
   - Generacja nowego ID (brak konfliktów)
   - Przycisk "↓ Import" na liście planów
   - `src/utils/jsonImporter.ts` – funkcja `importujJSON()`

**Weryfikacja**: `npx tsc --noEmit` → 0 błędów ✅

---

---

## ETAP 4 – Edycja planu, Loading screen, Ustawienia, Empty states
**Data:** 2026-06-19
**Status:** ✅ UKOŃCZONY

### Co zostało zrobione:

1. **Edycja planu** – refaktoryzacja formularza do reużywalnego komponentu:
   - `src/components/plan/PlanForm.tsx` – główny formularz (nowy + edycja)
   - Funkcje konwersji: `dzialkaDoFormu()`, `formDoDzialki()`
   - `app/plan/nowy.tsx` – uproszczony wrapper (12 linii)
   - `app/plan/edytuj/[id].tsx` – wrapper z istniejącymi danymi
   - Przycisk "✏ Edytuj" w szczegółach aktywnego planu

2. **Loading screen** (`src/components/common/LoadingScreen.tsx`):
   - Animowane logo MMA (spring scale + fade-in)
   - Animowany pasek postępu (timing)
   - Fade-out do zera po załadowaniu danych
   - Integracja z `_layout.tsx` (widoczny podczas ładowania AsyncStorage)

3. **Ekran Ustawień** (`app/ustawienia.tsx`):
   - Dostęp: ikona ⚙ w nagłówku ekranu głównego
   - Statystyki bazy (mieszanki, plany, wpisy)
   - Edytowalny domyślny tonaż auta (zapis do AsyncStorage)
   - Reset onboardingu (pokaże ekran powitalny przy kolejnym starcie)
   - Wyczyszczenie wszystkich danych (z potwierdzeniem)
   - Sekcja "O aplikacji" z wersją i tech stack

4. **EmptyState** (`src/components/common/EmptyState.tsx`):
   - Reużywalny komponent z ikoną, tytułem, opisem, przyciskiem akcji
   - Użyty we wszystkich 4 listach: Mieszanki, Plany, Wbudowywanie, Archiwum
   - AnimatedCard – wlatuje z opóźnieniem

5. **AnimatedCard w listach**:
   - Mieszanki, Plany, Wbudowywanie, Archiwum – każdy wiersz fade + slide z delay

**Weryfikacja**: `npx tsc --noEmit` → 0 błędów ✅

---

---

## ETAP 5 – Konfiguracja EAS Build
**Data:** 2026-06-19
**Status:** ✅ UKOŃCZONY

### Co zostało zrobione:

1. **EAS CLI** – zainstalowane (`npx eas-cli@latest`)

2. **`eas.json`** z 4 profilami budowania:
   - `development` – debug APK z dev clientem (do testów z Expo Go / dev menu)
   - `preview` – release APK (do sideloadowania na Androidzie bez sklepu)
   - `preview-sim` – symulator iOS
   - `production` – AAB dla Play Store, IPA dla App Store z auto-increment

3. **`.npmrc`** – `legacy-peer-deps=true` (rozwiązuje konflikty peerDeps podczas buildu EAS)

4. **`babel.config.js`** – preset babel-preset-expo + react-native-reanimated/plugin

5. **`metro.config.js`** – obsługa plików `.svg` jako komponentów React (react-native-svg-transformer)

6. **Ikona aplikacji** – naprawiona na kwadratowy format 1024×1024 (wszystkie warianty)
   - `icon.png` – 1024×1024 ✅
   - `android-icon-foreground.png` – 1024×1024 ✅
   - `android-icon-background.png` – 1024×1024 ✅
   - `splash-icon.png` – 1284×2778 ✅

7. **`app.json`** zaktualizowany:
   - `android.versionCode: 1`
   - `ios.buildNumber: "1"`
   - `ios.bundleIdentifier: com.kalkulatormma.app`
   - `android.package: com.kalkulatormma.app`
   - Uprawnienia Android (INTERNET, READ/WRITE_EXTERNAL_STORAGE)
   - iOS NSUsageDescription (kamera, foto, lokalizacja)

**Weryfikacja**: `npx expo-doctor` → **21/21 zdanych** ✅ | `npx tsc --noEmit` → 0 błędów ✅

### Jak uruchomić build:

```bash
# 1. Przejdź do katalogu mobile
cd mobile

# 2. Zainstaluj EAS CLI (jednorazowo)
npm install -g eas-cli

# 3. Zaloguj się do Expo (potrzebujesz konta na expo.dev)
eas login

# 4. Połącz projekt z Expo (jednorazowo – tworzy wpis w app.json)
eas init

# 5. Zbuduj APK (Android) – do testów na telefonie bez sklepu
eas build --platform android --profile preview

# 6. (Opcjonalnie) Build produkcyjny AAB do Play Store
eas build --platform android --profile production
```

**WAŻNE:** Do buildu potrzebujesz konta na expo.dev (darmowe).
Link: https://expo.dev/signup

---

## DO ZROBIENIA (potencjalne rozszerzenia):

- [x] Instrukcja publikacji w Google Play (`mobile/PUBLIKACJA_PLAY_STORE.md`)
- [ ] Opublikowanie w Google Play Store (wymaga Twojego `eas login` + upload AAB)
- [ ] Push notifications (expo-notifications)
- [x] Edycja aktywnego wpisu Live po dodaniu
- [ ] Wyszukiwanie w listach mieszanek i archiwum
- [ ] Widżet systemu Android z aktywnym planem
- [ ] Integracja z Google Drive (OAuth + automatyczny upload raportów)
- [ ] Link do pobrania HTML z własnego serwera (zamiast e-maila)

---

## ETAP 7 – Budowy, grupowanie, LIVE w HTML, załączniki PDF
**Data:** 2026-06-20
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-etap7-0a0b`

### Co zostało zrobione:

1. **Globalne style UI** (`src/constants/layout.ts`):
   - Odpowiednik „style.css” – teksty w ramkach, przyciski bez łamania wyrazów
   - Zastosowane w `AppHeader`, listach, modalach

2. **Komponenty wspólne**:
   - `CollapsibleSection.tsx` – sekcje zwijane (domyślnie zwinięte)
   - `SafeModal.tsx` – modal z `AppHeader` i bezpiecznymi marginesami (status bar, przyciski)
   - `BudowaPicker.tsx` – wybór budowy w formularzu planu

3. **Budowy** (`src/stores/budowyStore.ts`):
   - Nowy typ `Budowa` (nazwa inwestycji + kod budowy, np. DK25 Mąkowarsko / B128)
   - Przypisywanie planów do budowy (`Plan.budowaId`)
   - Lista planów zwijana po budowach, sortowanie po dacie wbudowania
   - Plany bez budowy – pojedynczy wiersz na końcu
   - Modal „+ Budowa” na ekranie Zaplanuj Masę

4. **Mieszanki – listy zwijane**:
   - Ekran mieszanek: grupy po wytwórni (zwinięte domyślnie)
   - `MieszankaPicker`: SafeModal + grupy wytwórni (jak figury w planie)

5. **LIVE – edycja auta**:
   - Przycisk ✎ Edytuj przed ✕ Usuń w tabeli aut
   - Formularz przełącza się w tryb edycji z „Zapisz zmiany”

6. **Szkic – kształty geometryczne** (`DzialkaSketch.tsx`):
   - Prostokąt, trapez, trójkąt, pierścień (łuk), wjazd – z zachowaniem skali wysokości
   - Nadal proporcjonalna długość wzdłuż osi drogi

7. **Załączniki PDF/PZT** (`Plan.zalaczniki`):
   - Dodawanie plików PDF/obrazów w formularzu planu
   - `ZalacznikiViewer` – zakładki, pinch-zoom w WebView
   - Podgląd w szczegółach planu

8. **HTML export z trybem LIVE** (`htmlGenerator.ts` v2.0):
   - Zakładka ● Live w pliku HTML (wpisy aut na budowie)
   - Formularz autora raportu przed eksportem z aplikacji
   - Majster podpisuje raport w HTML i pobiera uzupełniony plik
   - Import raportu HTML z powrotem do aplikacji (`htmlImporter.ts`)

9. **ShapeModal** – migracja na `SafeModal` (bezpieczne marginesy)

10. **PlanForm** – `AppHeader`, wybór budowy, załączniki, kopiowanie plików przy nowym planie

### Gdzie są pliki (ważne dla użytkownika):

| Co | Gdzie |
|---|---|
| Kod projektu | `/workspace/mobile/` na serwerze Cursor |
| APK (EAS Build) | **Nie na dysku lokalnym** – na expo.dev po `eas build` |
| Dane na telefonie | **AsyncStorage** – lokalnie, offline |
| Załączniki PDF | Katalog dokumentów aplikacji (`zalaczniki/<planId>/`) |
| Eksport HTML/JSON | Tymczasowo przy udostępnianiu (share sheet) |

### Przechowywanie danych – odpowiedź na pytanie:

- **Obecnie:** wszystko lokalnie na telefonie (offline-first).
- **Google Drive / własny dysk:** wymaga osobnej integracji (OAuth + API) – zaplanowane jako przyszłe rozszerzenie.
- **Link do pobrania zamiast maila:** wymaga serwera lub chmury – nie zaimplementowano w tym etapie.

### Kontynuacja pracy w nowym czacie:

- Wystarczy wskazać AI pliki `.clinerules` i `POSTEPY.md` – zawierają pełny kontekst projektu.
- Kontynuacja w obecnym czacie zachowuje dodatkowy kontekst rozmowy.

**Weryfikacja**: `npx tsc --noEmit` → **0 błędów** ✅

---

## ETAP 8 – Poprawki z PDF (wytwórnie, PZT, LIVE, grubości)
**Data:** 2026-06-20
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-etap8-0a0b`
**Wersja aplikacji:** 1.4.0 (versionCode 6)

### Co zostało zrobione:

1. **Naprawa crashu planu** (`app/plan/nowy.tsx`):
   - Uproszczony zapis planu bez kopiowania załączników przy tworzeniu
   - Stabilne otwieranie i edycja istniejących planów

2. **Empty states** (`EmptyState.tsx`):
   - Ikony zgodne z menu głównym
   - Wyśrodkowanie pionowe na pustych listach

3. **Grubości w planie** (`PlanForm.tsx`, `grubosc.ts`):
   - Grubość projektowa, tolerancja (%), grubość wbudowywania
   - Kompatybilność wsteczna ze starym polem `grubosc`

4. **Wbudowywanie → zakładka Plan** (`TabelaAut.tsx`):
   - Tabela samochodów widoczna podczas realizacji

5. **LIVE – szkic** (`DzialkaSketch.tsx`):
   - Kolorowanie przejechanej części w kształcie figury (ClipPath)
   - Bez ciemnej nakładki na nieprzejechanej części

6. **LIVE – sesje działek** (`liveStore.ts`):
   - Przycisk „Ostatnie auto” (cofnięcie ostatniego wpisu)
   - Zakończenie dniówki na działce i wznowienie pracy

7. **Zakończenie LIVE + raport PDF** (`wbudowywanie/[id].tsx`, `pdfGenerator.ts`):
   - Archiwizacja planu po zakończeniu
   - Generowanie raportu PDF z bilansem

8. **Wytwórnie z Google Maps** (`wytwornieStore.ts`, `mieszanki/index.tsx`):
   - Dodawanie wytwórni z linku Google Maps
   - Podgląd mapy, kopiowanie linku, otwarcie w Maps
   - Wybór wytwórni przy dodawaniu mieszanki

9. **SafeArea** (`plan/import.tsx`, modal auta w `wbudowywanie/[id].tsx`):
   - Poprawione marginesy na ekranie Import i w modalu auta na szkicu

10. **Załączniki PDF pod budową + PZT** (`plan/index.tsx`, `wbudowywanie/[id].tsx`):
    - Załączniki przypisane do budowy (nie do planu)
    - Zakładka PZT w module Wbudowywanie z podglądem PDF

11. **Archiwum po budowach** (`archiwum/index.tsx`):
    - Lista zakończonych robót pogrupowana po budowach

12. **Wersja i changelog w aplikacji** (`src/constants/version.ts`, `ustawienia.tsx`):
    - Sekcja „Co nowego” w Ustawieniach
    - Wersja 1.4.0 w `app.json` i na ekranie O aplikacji

### Nowe pliki:
- `src/stores/wytwornieStore.ts`
- `src/utils/grubosc.ts`
- `src/components/plan/TabelaAut.tsx`
- `src/constants/version.ts`
- `src/utils/calculations.test.ts`
- `src/utils/grubosc.test.ts`

### Weryfikacja (2026-06-20):
- `npm run verify` → `tsc --noEmit` **0 błędów** ✅
- Testy jednostkowe (`calculations`, `grubosc`) → **6/6 zaliczonych** ✅
- `npx expo-doctor` → 19/21 (ostrzeżenia: wersja `expo-clipboard` – nie blokuje buildu)

### Publikacja Play Store:
- Instrukcja: `mobile/PUBLIKACJA_PLAY_STORE.md`
- Skrypt: `mobile/publish-play-store.sh`

---

## ETAP 9 – Porządkowanie repozytorium
**Data:** 2026-06-26
**Status:** ✅ UKOŃCZONY

Usunięto stare, nieużywane pliki z poprzedniego projektu (frontend, backend, testy agenta AI).
W repozytorium zostały tylko pliki potrzebne do aplikacji mobilnej:

```
kalkulator-mma/
├── mobile/       ← aplikacja Expo (TYLKO TO BUDUJESZ)
├── POSTEPY.md
├── INSTALACJA_WINDOWS.md
├── .clinerules
└── README.md
```

Instrukcja instalacji na Windows: `INSTALACJA_WINDOWS.md`

---

## ETAP 10 – Naprawa crashu Play Store + auto-submit
**Data:** 2026-06-26
**Status:** ✅ UKOŃCZONY
**Wersja aplikacji:** 1.4.1 (versionCode 7)

### Diagnoza crashu po aktualizacji z Play Store (1.4.0):

1. **Niezgodne wersje bibliotek natywnych** – `expo-clipboard` 8.x i `react-native-webview` 14.x zamiast wersji dla Expo SDK 56
2. **Nawigacja do onboardingu przed gotowością routera** – `router.replace()` w `_layout.tsx` wywoływane zbyt wcześnie
3. **Możliwy konflikt APK sideload + Play Store** – różne podpisy cyfrowe

### Naprawy:

1. Poprawne wersje bibliotek: `expo-clipboard`, `react-native-webview`, `react-native-gesture-handler`
2. `app/_layout.tsx` – bezpieczny start, `useRootNavigationState`, try/catch
3. `ErrorBoundary.tsx` – ekran błędu zamiast natychmiastowego zamknięcia
4. `publish-play-store.ps1` – skrypt Windows: build + auto-submit
5. `npm run release:play` – jedna komenda: build + wysłanie do Play Store

**Weryfikacja**: `npm run verify` → **0 błędów, 6/6 testów** ✅

---

## ETAP 11 – Poprawki z testów, Niezbędnik masiarza, archiwum
**Data:** 2026-06-26
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-etap11-0a0b`
**Wersja aplikacji:** 1.5.0 (versionCode 8)

### Co zostało zrobione:

1. **Naprawa crashu zapisywania planu** (`PlanForm.tsx`, `plan/nowy.tsx`):
   - `minimumDate` przez `useMemo` (bez nowego `Date()` przy każdym renderze)
   - Nawigacja po zapisie przez `router.push` + `InteractionManager`

2. **Zaplanuj masę** (`plan/index.tsx`):
   - Budowy widoczne na liście nawet bez planów
   - Przyciski Archiwizuj / Usuń budowę / + Plan
   - Udostępnianie planu (JSON/HTML) z listy
   - Sekcja „Budowy w archiwum” z przywracaniem

3. **Wbudowywanie**:
   - Tabela aut: metry wg szerokości każdego pola (`calculations.ts`, `TabelaAut.tsx`)
   - Kontrola: kolorowanie grubości zielony/pomarańczowy/czerwony (`grubosc.ts`)
   - LIVE: szkic scrollowany po lewej, statystyki po prawej
   - Szkic: wjazd/pierścień – kolorowanie z lewej do prawej w trybie Live

4. **Archiwum** (`archiwum/[id].tsx`):
   - Bilans z różnicą do planu w nawiasach
   - Metry z kilometrażem (np. 114+000 – 114+298)
   - Grubość z uzyskaną + piktogram ▲▼
   - Tabela Live w układzie jak tabela planu (`TabelaLive.tsx`)
   - SafeArea (paddingTop/Bottom z insets)

5. **PDF** (`pdfGenerator.ts`):
   - Pierwszy wiersz z informacją o budowie

6. **Menu główne** (`index.tsx`):
   - Ikona aplikacji + „Niezbędnik masiarza”
   - Kafelki: Masa i sprzęt, Geodezja, Notatnik

7. **Niezbędnik masiarza** (`app/niezbednik/`):
   - Wydajność powierzchniowa i grubościowa
   - Wskaźnik rozkładarki (walidacja asymetryczna)
   - Geodezja: spadki, tyczenie łuków, kąt prosty
   - Notatnik z zapisem wyników z kalkulatorów

8. **Mieszanki**: „Lokalizacja wytwórni” zamiast długiego linku

9. **Ustawienia**: SafeArea (insets)

10. **Testy**:
    - `calculations.tabela.test.ts` – różne metry przy różnych szerokościach
    - `grubosc.test.ts` – kolorowanie wg specyfikacji
    - `planSave.test.ts` – serializacja planu JSON

**Weryfikacja**: `npm run verify` → **0 błędów TS, 10/10 testów** ✅

---

## ETAP 12 – Naprawa otwierania planu po zapisie (1.5.1)
**Data:** 2026-06-26
**Status:** ✅ UKOŃCZONY
**Wersja aplikacji:** 1.5.1 (versionCode 9)

### Przyczyna błędu

Ekran `plan/[id].tsx` używał `useLiveStore((s) => s.wpisyDlaPlanu(id))`.
Metoda `filter()` zwracała **nową tablicę** przy każdym renderze → Zustand wykrywał zmianę → nieskończona pętla → „Maximum update depth exceeded”.
Plan zapisywał się do pamięci, ale ekran szczegółów padał przy otwarciu.

### Naprawa

- Hooki: `useWpisyDlaPlanu`, `usePlanPoId`, `useRouteId`
- `plan/nowy.tsx`: `router.replace` zamiast `push` po zapisie
- Test regresji: `useWpisyDlaPlanu.test.ts`

**Weryfikacja**: `npm run verify` → **0 błędów TS, testy OK** ✅

---

## ETAP 13 – Szkic LIVE proporcjonalny + publikacja Play Store (1.5.2)
**Data:** 2026-06-26
**Status:** ✅ UKOŃCZONY
**Wersja aplikacji:** 1.5.2 (versionCode 10)

### Co zostało zrobione

1. **Szkic LIVE** (`sketchLayout.ts`, `DzialkaSketch.tsx`, `wbudowywanie/[id].tsx`):
   - Tryb `live`: wysokość figur wg metrów (~1,15 px/m) zamiast ściskania do 110 px
   - Lewa kolumna: przewijany szkic w oknie ~42% wysokości ekranu
   - Prawa kolumna: statystyki (auta, Mg, m, śr. grubość) na stałe
   - Tryb `standard` bez zmian (plan, archiwum, zakładka Plan w wbudowywaniu)

2. **Publikacja Play Store**:
   - `publish-play-store.cmd`: `--auto-submit` gdy jest prawdziwy `google-service-account.json`
   - Wyjaśnienie: `.example` to szablon, nie działa z EAS Submit
   - `PUBLIKACJA_PLAY_STORE.md` – doprecyzowana CZĘŚĆ E

3. **Testy**: `sketchLayout.test.ts` – proporcje standard vs live

**Weryfikacja**: `npm run verify` → **0 błędów TS, testy OK** ✅

---

## ETAP 14 – Edycja figur, tabela aut całość, LIVE zbiorczy (1.5.3)
**Data:** 2026-06-26
**Status:** ✅ UKOŃCZONY
**Wersja aplikacji:** 1.5.3 (versionCode 11)

### Co zostało zrobione

1. **Planowanie** – edycja figur (`ShapeModal` + ✎), usuwanie (✕)
2. **Tabela aut** (`obliczTabeleAutPlanu`) – zakładka Całość + działki, ciągła numeracja aut, bez pustych wierszy
3. **LIVE zbiorczy** – widok Całość ze scrollem wszystkich działek, ciągła numeracja produkcji
4. **Szkic LIVE** – przejechane odcinki zamalowane na czarno

**Weryfikacja**: `npm run verify` → **testy OK** ✅

---

## ETAP 15 – LIVE automatyczny postęp między działkami (1.5.4)
**Data:** 2026-06-30
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-live-progress-0a0b`
**Wersja aplikacji:** 1.5.4 (versionCode 12)

### Założenie właściciela

Użytkownik wpisuje **auto + metry**, a program:
- sam liczy pozycję na bieżącej działce,
- automatycznie przechodzi między działkami gdy metry przekraczają długość odcinka,
- pokazuje **zbiorczy bilans** całego planu (grubość, powierzchnia, tony).

### Co zostało zrobione

1. **`src/utils/liveProgress.ts`** – rdzeń logiki LIVE:
   - `znajdzAktywnaDzialke` – pierwsza nieukończona działka
   - `rozdzielMetryNaDzialki` – rozbicie metrów (i tonażu proporcjonalnie) na kolejne działki
   - `obliczBilansLivePlanu` – łączna powierzchnia, śr. grubość, pozostała masa
   - `dzialkiDoAutoZamkniecia` – auto-zamknięcie działki po wypełnieniu metrami

2. **`liveStore.ts`** – `dodajAutoZRozbiciem` (wiele wpisów z jednego auta)

3. **`wbudowywanie/[id].tsx`** – przebudowany LIVE:
   - karta **„Bilans całego planu”** na górze widoku Całość
   - formularz bez ręcznego wyboru działki – aktywna wyznaczana z postępu
   - alert po rozbiciu auta na wiele działek lub auto-zamknięciu działki
   - przycisk „Ostatnie auto” nadal dostępny jako ręczne zamknięcie

4. **Testy** – `liveProgress.test.ts` (6 scenariuszy)

**Weryfikacja**: `npm run verify` → **0 błędów TS, 27/27 testów, expo-doctor 21/21** ✅

---

## ETAP 16 – LIVE usuwanie, numeracja, HTML v3 (1.5.5)
**Data:** 2026-06-30
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-live-progress-0a0b`
**Wersja aplikacji:** 1.5.5 (versionCode 13)

### Naprawione błędy

1. **Bilans po usunięciu aut** – liczba aut i tony/metry liczone po unikalnych `numerAuta`, reaktywny hook `useWpisyDlaPlanu`
2. **Usuwanie auta** – `usunAutoPlanu` usuwa wszystkie segmenty jednego auta + `przenumerujAutaPlanu` (kolejne auto od #1 po wyczyszczeniu)
3. **Szkic czarny** – unikalny `idPrefix` na clipPath przy wielu szkicach w widoku Całość
4. **Numeracja ciągła** – zakres aut na działce (#18–22), tabela planu/HTML z `obliczTabeleAutPlanu`
5. **HTML v3.0** – ten sam LIVE co aplikacja: bilans planu, rozdzielanie metrów, widok Całość/działki

**Weryfikacja**: `npm run verify` → **29/29 testów** ✅

---

## ETAP 17 – Kontrola całego dnia, plan zbiorczy, LIVE bez zakładek (1.5.6)
**Data:** 2026-06-30
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-live-progress-0a0b`
**Wersja aplikacji:** 1.5.6 (versionCode 14)

### Co zostało zrobione

1. **`planCiagly.ts`** – plan jako jeden ciągły odcinek:
   - `obliczKontrolePlanu` – kontrola całego dnia od startu
   - `metryOdMasyPlanu` – „Gdzie powinniśmy dojechać”
   - `obliczTabeleAutPlanuCiagla` – przenoszenie reszty tonażu między działkami
   - `obliczPodsumowaniePlanuDnia` – karta podsumowania w zakładce Plan

2. **Kontrola** – bez selektora działek; pola: tony → szare „Gdzie dojechać” → metry od startu

3. **Plan** – karta „Podsumowanie całego dnia” + tabela aut z zakresem aut per działka

4. **LIVE** – usunięte zakładki działek; tylko całość odcinka; po usunięciu aut czyszczone sesje

**Weryfikacja**: `npm run verify` → **32/32 testów** ✅

---

## ETAP 18 – LIVE scalony szkic, HTML v3.1, Wyczyść LIVE (1.5.8)
**Data:** 2026-07-06
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-live-progress-0a0b`
**Wersja aplikacji:** 1.5.8 (versionCode 15)

### Co zostało zrobione

1. **`PlanCalySketch`** – jeden ciągły, przewijalny szkic planu dnia (skala live)
2. **Modal auta** – odcinek 1→N na całym planie (`obliczPodsumowanieOdcinkaPlanu`)
3. **Bilans LIVE** – „Do końca metrów” + pole „Gdzie powinniśmy dojechać” przy dodawaniu auta
4. **Wyczyść LIVE** – przycisk w Zakończeniu dniówki (`wyczyścWpisyPlanu` + reset sesji)
5. **Eksport HTML v3.1** – zsynchronizowany LIVE z aplikacją (szkic, tabela całości, modal, Wyczyść)

**Weryfikacja**: `npm run verify` → **34/34 testów** ✅

---

## ETAP 19 – LIVE metry z auta / od startu, sumy Mg (1.5.9)
**Data:** 2026-07-06
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-live-progress-0a0b`
**Wersja aplikacji:** 1.5.9 (versionCode 16)

### Co zostało zrobione

1. Formularz auta – przełącznik **metry z auta** / **od startu planu** z auto-przeliczaniem drugiego pola
2. „Gdzie dojechać” – **od startu / z auta**
3. Bilans – **do wbudowania (plan/śr.)** z sumą łączną w nawiasie
4. HTML v3.1 – zsynchronizowany formularz i bilans

---

## ETAP 20 – Obmiar PZT: XFDF, kolejność, wiele PDF (1.6.0)
**Data:** 2026-09-04
**Status:** ✅ UKOŃCZONY (fundament)
**Branch:** `cursor/kalkulator-mma-obmiar-xfdf-0a0b`
**Wersja aplikacji:** 1.6.0 (versionCode 17)

### Co zostało zrobione

1. **Import XFDF** z PDF-XChange – automatyczne wyciąganie `<vertices>` (bez Excela)
2. **Skala 1:500** (1 cm = 5 m) → powierzchnia i obwód w m²
3. **Sesja dnia** z kolejnością obszarów (↑↓) – jak działki w LIVE
4. **Wiele PDF** – kolejne importy XFDF do tej samej sesji (obszary z różnych plików)
5. **Podgląd SVG** kształtu obszaru
6. Wejście: ekran główny → Niezbędnik → **Obmiar PZT**

### Następne (Etap B)
- Oznaczenie START/KONIEC/LEWA/PRAWA + kilometraż
- LIVE na wielokącie (tony, metry, rozkładarka, zamalowanie)

---

## ETAP 21 – Obmiar PZT: UX + LIVE na wielokącie (1.7.0)
**Data:** 2026-09-05
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-obmiar-xfdf-0a0b`
**Wersja aplikacji:** 1.7.0 (versionCode 18)

### UX (poprawki po teście APK)
1. Tytuł wyrównany z „Wstecz” – usunięty zbędny podtytuł w nagłówku
2. Usunięta niebieska ramka z wyjaśnieniem
3. Przycisk **Nowy** na liście sesji
4. Podgląd: pinch zoom, pan, obrót; pełne zacieniowanie pola; centrowanie po wyborze obszaru
5. **Ustaw skalę** – presety + własny mianownik, przelicza m²
6. Sesja dnia sumuje powierzchnię ze wszystkich XFDF

### Etap B
1. Role węzłów: START / KONIEC / LEWA / PRAWA (dotknięcie węzła na podglądzie)
2. Kilometraż start/koniec
3. LIVE: metry + tony → postęp %, zakryte m², pozostało m/m²/Mg, zielone zamalowanie od START

---

## ETAP 22 – Wspólny styl aplikacji, karta wytwórni, telefon pracownika (1.8.33)
**Data:** 2026-10-15
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-budzet-sprzet-0a0b`

### Styl (jedno źródło dla wszystkich ekranów)
1. `mobile/STYL.md` – zasady wyglądu i lista kontrolna; reguła `.cursor/rules/styl-aplikacji.mdc`, wpis w `.clinerules`, `AGENTS.md`
2. Tokeny `src/constants/styl.ts`, klocki `src/components/ui` (Karta, Sekcja, PozycjaListy, WierszDanych, SiatkaDanych,
   Przycisk, PrzyciskIkony, Ikona SVG, Naciskany, KafelekMenu, AkcjeTelefonu, WykresLiniowy, Kalendarz)
3. `AppHeader`: strzałka wstecz + domek do menu głównego na każdym ekranie; płynne wejście ekranów (web)
4. Jeden kalendarz: soboty niebieskie, niedziele i święta czerwone, legenda; `DatePickerButton` na wspólnej siatce
5. Kafelki menu głównego i Budżetu z jednego komponentu; listy Niezbędnika jako przyciski; karty z cieniem (`layout.karta`)

### Funkcje
1. Mieszanki: wytwórnie jako przyciski → karta wytwórni z zakładkami Info | Mieszanki
2. Historia ceny recepty z wykresem liniowym (linia ceny z karty przerywana)
3. Pracownik: numer telefonu (wpis lub z kontaktów), na karcie Zadzwoń / Kopiuj / Udostępnij

---

## ETAP 23 – Wnętrza Wbudowywania, Planu, Obmiaru i Budowy ze wspólnych klocków (1.8.34)
**Data:** 2026-10-16
**Status:** ✅ UKOŃCZONY (build Android do uruchomienia przez właściciela)
**Branch:** `cursor/kalkulator-mma-budzet-sprzet-0a0b`
**Wersja aplikacji:** 1.8.34 (versionCode 27)

### Ekrany
1. Listy: Wbudowywanie, Plan (budowy), Obmiar, Budowa, Archiwum – `Karta` z akcjami Edytuj / Usuń / Otwórz
2. `plan/[id]`, `plan/budowa/[id]`, `archiwum/[id]`, `archiwum/obmiar/[id]`, `obmiar/[id]` – `Sekcja`, `WierszDanych`, `SiatkaDanych`, `Przycisk`
3. `budowa/[id]` – przyciski sekcji działają jak zakładki (jedna sekcja na ekranie zamiast długiego przewijania)
4. `PlanForm` i `PlanZBudowyForm` – sekcje z `src/components/ui`, wyniki działki w kafelkach
5. `SiatkaDanych` – opcjonalny `dopisek` z kolorem (odchyłka od planu w bilansie archiwum)

### Poprawki
1. `Alert.alert` z przyciskami → `potwierdzAkcje` / `pokazKomunikat` (działają w przeglądarce)
2. `rodzajDnia` przyjmuje pełny znacznik ISO i liczy dzień lokalny (test `styl.test.ts`)
3. Pole daty pokazuje datę w kolorze soboty / niedzieli / święta
4. Pusty tekst w formularzu planu („Unexpected text node”) przy pustym polu rzutów

### Build
- Nowy build Android jest potrzebny dla modułu kontaktów (`expo-contacts`, od 1.8.32) – wybór numeru dla wytwórni i pracownika

---

## ETAP 24 – Ustawienia stołu i klawiatura (1.8.77)
**Data:** 2026-12-09
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-ustawienia-stolu-0a0b`
**Wersja aplikacji:** 1.8.77

`cel_projektu.pdf` nie ma w repozytorium. Zmiany są według zatwierdzonej specyfikacji.

### Klawiatura
Własna klawiatura liczbowa nie zastępuje już zawartości pola pierwszym klawiszem. Wpisane dane zostają. Klawisz C czyści okienko i od niego zaczyna się nowa liczba. Zasada jest w `.clinerules`.

### Masa i sprzęt
1. Usunięty kafelek i widok „Wydajność grubościowa”.
2. Kafelek „Ustawienia stołu” z zakładkami Podbudowa, Wiążąca, Ścieralna i SMA.
3. Na zakładce widać tamper [obr./min], wibrację [obr./min] i uderzenia na metr [ud./m].
4. Suwaki z przyciskami +/−: prędkość 1,0–7,0 m/min co 0,1 oraz grubość 2–16 cm co 0,5. Startują od bazy warstwy.
5. „Edytuj bazę” zapisuje tamper, wibrację, prędkość bazową, grubość bazową i max wibrację warstwy. „Przywróć fabryczne” wraca do nastaw z specyfikacji. Baza zostaje w telefonie, osobno dla każdej warstwy.
6. Tamper powyżej 1800 obr./min blokuje się na maksimum maszyny i pokazuje ostrzeżenie. Wibracja 0 w bazie daje WYŁ.

---

## ETAP 25 – Tyczenie po rzędnych (1.8.78)
**Data:** 2026-12-14
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.78

W Geodezji i pomiarach jest kafelek „Tyczenie po rzędnych”. Punkt A i punkt B mają rzędną w metrach i odczyt łaty w milimetrach. Jedno uzupełnione okienko odczytu i obie rzędne pokazują w drugim odczyt do uzyskania. Wyższy punkt ma mniejszy odczyt: odczyt B = odczyt A + (rzędna A − rzędna B) w milimetrach. Liczba wpisana ręcznie zostaje. Gdy oba odczyty są wpisane, wyliczenie ustępuje. Puste pole zostaje puste, dopóki da się liczyć.

---

## ETAP 26 – Tyczenie od repera (1.8.79)
**Data:** 2026-12-15
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.79

Na tym samym ekranie „Tyczenie po rzędnych” doszła praca od repera. Rzędna repera i odczyt na reperze dają wysokość instrumentu: HI = rzędna + odczyt (metry i milimetry są przeliczone). HI można też wpisać samemu — własny wpis nie jest nadpisywany. Puste okienko punktu pokazuje odczyt HI − rzędna. Dotychczasowe liczenie między A i B zostaje, gdy nie ma HI. Gdy punkt ma rzędną projektową i rzeczywisty odczyt, widać odchyłkę w milimetrach: plus za wysoko, minus za nisko, zero na rzędnej.

---

## ETAP 27 – Stanowiska i lista punktów (1.8.80)
**Data:** 2026-12-15
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.80

Ten sam widok „Tyczenie po rzędnych” ma na górze przełącznik Podstawowy (domyślny) i Zaawansowany. Karta stanowiska pokazuje numer i HI: rzędna repera plus odczyt wstecz. Zmiana stanowiska otwiera panel na stronie, nie okno: z punktu wiążącego albo z nowego repera. Stare punkty zostają przy HI swojego stanowiska, nowe biorą bieżące.

Zamiast sztywnych punktów A i B jest lista. Start to Punkt 1 i przycisk Dodaj punkt. Duplikuj kopiuje rzędną i ustawienia, bez odczytu. Na karcie jest tyczenie rzędnej projektowanej albo pomiar istniejącej. Za wysoko: WYKOP / OBNIŻYĆ. Za nisko: NASYP / PODNIEŚĆ. W tolerancji ±2 mm: W POZIOMIE. Gdy projekt jest nad instrumentem, nie ma ujemnego odczytu, jest ostrzeżenie. Liczba wpisana ręcznie zostaje.

Zaawansowany dokłada kalkulator spadku (wynik wstawia się dopiero po stuknięciu), kontrolę zamknięcia ciągu ze statusem OK albo Przekroczona, notatkę oraz Kopiuj raport i Eksportuj CSV.

---

## ETAP 28 – Jeden punkt, kilometraż i arkusz (1.8.81)
**Data:** 2026-12-16
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.81

Ten sam widok „Tyczenie po rzędnych”. Klawiatura stoi bezpośrednio pod polem, które jest uzupełniane. Cofnięcie nie kasuje sesji: po powrocie da się jechać dalej.

Wersja podstawowa to jeden punkt. Reper i odczyt dają wysokość instrumentu. Wpisana rzędna uzupełnia odczyt, wpisany odczyt uzupełnia rzędną. Dwa własne wpisy pokazują różnicę w centymetrach: wykop albo nasyp. Własna liczba zostaje.

Wersja zaawansowana ma wiele punktów. Szybko: oś, strona L, strona P. Lista nazw (krawężnik, obrzeże, opornik, wpust, ściek) otwiera się z „+ Dodaj” i da się ją edytować. Kilometraż jest ptaszkiem, postać 0+000, wpis 10 daje 0+010, a kolejny punkt kopiuje ostatni kilometraż. Spadek też jest ptaszkiem i bez promili: kierunek to rzędna wyższa albo niższa, a nowy punkt dostaje rzędną i odczyt. Arkusz zapisany z góry trzyma kilometraże oraz rzędne osi i krawędzi; po wpisaniu repera odczyty docelowe wypełniają się same. Zapisek ma nazwę, PDF i mail. Trzy cyfry łaty dostają zero z przodu: 923 to 0923.

---

## ETAP 29 – Trzy zakładki, światło i milimetry (1.8.82)
**Data:** 2026-12-16
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.82

Tyczenie po rzędnych ma trzy zakładki: Podstawowy, Zaawansowany i Arkusz tyczenia. Arkusz nie siedzi już w zaawansowanym.

W każdym kalkulatorze jest pole światło. To centymetry dodawane albo odejmowane od rzędnej, zanim policzy się odczyt. Plus podnosi punkt, więc odczyt maleje. W zaawansowanym nowy punkt kopiuje światło z poprzedniego.

Nazwy są w jednym rzędzie i przewijają się w bok. Przy liście nazw jest oko: zaznacza, które nazwy widać w tym rzędzie.

Spadek stoi przed przyciskiem Dodaj punkt i na starcie jest zwinięty. Po rozwinięciu widać spadek i odległość. Kilometraż i rzędna bazowa są z bieżącego punktu, a nazwę da się zmienić. Kierunek to wyżej albo niżej. Pod oknem można dodać kolejny spadek z tej samej rzędnej i tego samego kilometrażu. Dodaj punkt zatwierdza punkt bieżący i punkty policzone ze spadków.

Rzędna ma zawsze trzy miejsca: 102,58 pokazuje się jako 102,580 m. Liczenie idzie na pełnych milimetrach. Odczyt 1869 mm i drugi punkt 102,595 m dają odczyt 1854 mm, czyli 15 mm różnicy.

Dwie zasady są na całą aplikację. Klawiatura liczbowa pojawia się bezpośrednio pod edytowanym polem i znika po OK. Liczba, którą wpisał program, ma kolor informacji, a po własnej zmianie wraca zwykły kolor tekstu.

Zostaje to, co już działało: sesja po cofnięciu, jeden punkt w podstawowym, wiele punktów w zaawansowanym, kilometraż 0+000, zapis, mail, PDF i odczyt 923 jako 0923.

---

## ETAP 30 – Kilometraż ze spadkami i arkusz z zapisu (1.8.83)
**Data:** 2026-12-16
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.83

Zaawansowany jest arkuszem pod wyliczenia na budowie. Rzędna repera i odczyt są opcjonalne: bez nich arkusz trzyma rzędne, a odczyty pojawiają się dopiero po wpisaniu obu.

Nowy punkt wymaga kilometrażu. Domyślna nazwa to Oś, da się ją zmienić. Szybkie nazwy to Oś, str P i str L. Zostają też dotychczasowe: Strona L, Strona P, krawężnik, obrzeże, opornik, wpust i ściek.

Do punktu można dodać punkty po spadku, na przykład krawędź str L i str P. Podaje się odległość od osi, spadek poprzeczny i jawny kierunek: wyżej albo niżej. Światło, jeśli jest, wchodzi w pokazywaną rzędną. Odczyt liczy się od tej rzędnej ze światłem, więc światło nie wchodzi drugi raz.

Gotowe składa punkt i spadki w zbiór jednego kilometrażu i zwija listę. Naciśnięcie kilometrażu rozwija osobne wiersze: nazwa, rzędna ze światłem, odczyt, odległość i spadek. Ikona edycji przy kilometrażu wraca na chwilę do formularza. Po kolejnym Gotowe listy znowu są zwinięte.

Zapis tego pliku otwiera się w zakładce Arkusz tyczenia, na górze jako „Wczytaj zapisany arkusz”. Po wyborze są te same dane. Da się je poprawić. Wpisanie rzędnej repera i odczytu łaty przelicza odczyty. Kliknięcie kilometrażu pokazuje wymagany odczyt. Zmiany można zapisać i wrócić do nich później. Sesja i zapis nie giną po cofnięciu.

Zostają trzy zakładki, klawiatura pod polem w całej aplikacji, niebieski kolor liczby wyliczonej, milimetry z zerem z przodu i rzędne z trzema miejscami. Przykład: 102,580 m i odczyt 1869 mm, a punkt 102,595 m daje 1854 mm. Podstawowy zostaje szybkim jednym punktem.

---

## ETAP 31 – Odbicie punktu i tabela jak od geodety (1.8.84)
**Data:** 2026-12-16
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.84

W każdej z trzech zakładek jest przycisk Wyczyść. Przed czyszczeniem program pyta, czy na pewno.

Zaawansowany nie ma już repera ani odczytu. To miejsce do złożenia arkusza tyczenia.

Zamiast spadku jest Odbicie punktu. Odległość ujemna jest na lewo od osi, dodatnia na prawo. Spadek ujemny jest niżej od osi, dodatni wyżej. Można wpisać rzędną, a po szerokości program sam uzupełnia spadek. Można też wpisać spadek, a program liczy rzędną.

Po uzupełnieniu kilometrażu widać tabelę jak w pliku DK25: w jednym wierszu krawędź lewa (numer, dwie rzędne, dwa przesunięcia ujemne, spadek %) i krawędź prawa (to samo z przesunięciami dodatnimi). Oś, jeśli jest, stoi pośrodku. Na telefonie tabelę przewija się w bok. Z zapisu powstaje taki sam PDF, da się go wydrukować i wysłać mailem.

Arkusz tyczenia wczytuje zapis albo PDF z dysku. Reper i odczyt dają wysokość instrumentu, a obok rzędnych pojawia się odczyt na łacie. Kolumny można ukryć i włączyć z powrotem. Klik w komórkę podświetla ją i lekko zmienia kolor reszty wiersza.

Zostaje przykład: 102,580 m i odczyt 1869 mm, a punkt 102,595 m daje 1854 mm. Podstawowy to nadal jeden punkt. Sesja nie ginie po cofnięciu.

---

## ETAP 32 – Nazwy jako kolumny i pytanie przy wyjściu (1.8.85)
**Data:** 2026-12-17
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.85

Zaawansowany nie ma już okna odczytu. Tu powstaje tylko arkusz na później.

Domyślne nazwy to tylko oś, str L i str P. Resztę użytkownik dodaje sam. Okienka na start są puste.

Wyjście wstecz albo na ekran główny pyta, czy zapisać. Bez zapisu ponowne wejście jest puste. Zapisane pliki zostają.

Po dodaniu punktu pierwsza kolumna to Kilometraż, zapis jak 0+000. Kilka punktów tego samego kilometrażu ma ten kilometraż raz, w pierwszej kolumnie całego wiersza.

Nazwy są nagłówkami kolumn. Domyślnie str L, oś, str P. Nie ma napisów „Krawędź lewa” ani „Krawędź prawa”. Nowe odbicie z nową nazwą, na przykład linka, dokłada kolumny z rzędną i spadkiem na lewo albo prawo od osi, według tego, czy jest dalej od osi niż str L albo str P.

W arkuszu tyczenia każdą kolumnę chowa się osobno. Wyłączenie spadku po prawej nie chowa spadku po lewej. Kolumna, w której każdy wiersz jest pusty, chowa się sama, ale da się ją odkryć. PDF bierze tylko kolumny aktualnie widoczne.

Zostaje Wyczyść z pytaniem, odbicie punktu, PDF z dysku, podświetlenie komórki i wiersza. Przykład: 102,580 m i odczyt 1869 mm, a punkt 102,595 m daje 1854 mm.

---

## ETAP 33 – Podpowiedź odbicia i trwałe nazwy (1.8.86)
**Data:** 2026-12-17
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.86

W zaawansowanym, po Odbiciu punktu i wybraniu nazwy, program sam wpisuje ostatnią odległość od osi, spadek i światło z tej warstwy. Da się je zmienić.

Nazwy dodane przez użytkownika zostają na stałe, także po zamknięciu aplikacji i ponownym wejściu. Wyjście bez zapisu czyści arkusz, ale nie kasuje listy nazw. Na liście szybkiego wyboru wracają Odsunięcie L (0,5m) i Odsunięcie P (0,5m). Domyślne oś, str L i str P zostają.

Przykład: warstwa str L miała −3,50 m, spadek −2% i światło 2 cm. Nowe odbicie z nazwą str L przy osi 135,650 m dostaje te same liczby, a rzędna wychodzi 135,580 m. Przykład łaty zostaje: 102,580 m i odczyt 1869 mm, a punkt 102,595 m daje 1854 mm.

---

## ETAP 34 – Zapis jak w grze i odległość w tabeli (1.8.87)
**Data:** 2026-12-17
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.87

Zapis w Zaawansowane działa jak save w grze. Użytkownik nadaje nazwę, na przykład Trląg. Po kolejnym uruchomieniu zakładka jest pusta i gotowa na nowe dane. Lista zapisów zostaje. Wczytanie Trląg otwiera ten plik do dalszej pracy. Zapisane pliki nie giną przy czyszczeniu ani przy wyjściu bez zapisu.

Tabela zaawansowana znowu pokazuje kolumnę odległości od osi. Przy osi 135,650 m i str L −3,50 m widać −3,50. Ukrywanie kolumn jest tylko w zakładce Arkusz tyczenia.

Przykład łaty zostaje: 102,580 m i odczyt 1869 mm, a punkt 102,595 m daje 1854 mm.

---

## ETAP 35 – Zapis spadku, odległości i światła (1.8.88)
**Data:** 2026-12-17
**Status:** ✅ UKOŃCZONY
**Branch:** `cursor/kalkulator-mma-tyczenie-rzednych-0a0b`
**Wersja aplikacji:** 1.8.88

Zapis w Zaawansowane trzyma spadek, odległość od osi ze znakiem i światło. Po zamknięciu aplikacji i wczytaniu pliku, na przykład Trląg, te pola wracają. To samo widać w Arkuszu tyczenia.

Arkusz tyczenia ma kolumnę odległości od osi. Minus to lewo, plus to prawo. Ukrywanie kolumn zostaje tylko w tej zakładce: każda kolumna osobno, pusta chowa się sama i da się ją pokazać.

Gdy punkt ma światło, przy rzędnej jest nawias: 135,580 (+12 cm). Odczyt na łacie liczy się od rzędnej wraz ze światłem. To samo jest w tabeli zaawansowanej, w arkuszu i w PDF z widocznych kolumn.

Reszta zostaje: pusty start, nazwane zapisy, własne nazwy, kilometraż raz jako 0+000, brak odczytu w zaawansowanym. Przykład łaty: 102,580 m i odczyt 1869 mm, a punkt 102,595 m daje 1854 mm.

## ETAP 36 — Arkusz: filtr, ptaszki i osobny zapis (1.8.89)

Tylko Arkusz tyczenia. Przycisk Filtruj ma pola kilometraż od i do. Na start jest cały wpisany zakres, na przykład 0+000 do 0+020. Po OK zostają tylko wiersze z tego zakresu, na przykład od 0+010 do 0+010 zostaje jeden wiersz.

Przed kilometrażem jest ptaszek. Odhaczony wiersz ma całą czcionkę szarą i nie da się go edytować. Odznaczenie przywraca zwykły wygląd i edycję.

Zapis arkusza jest osobnym plikiem. Nie nadpisuje pliku z Zaawansowane, na przykład Trląg zostaje, a arkusz zapisuje się jako Trląg arkusz. Wczytanie wraca z ptaszkami i filtrem. Przy zapisie widać datę i godzinę, na przykład 23.12.2026 10:15. Plik można nadpisać albo zapisać jako kolejną kopię. Foldery mają własne nazwy, żeby lista nie była jednym workiem.

Reszta 1.8.88 bez zmian: zapis wraca ze spadkiem, odległością i światłem, komórka 135,580 (+12 cm), odczyt od rzędnej ze światłem, ukrywanie kolumn tylko w arkuszu, pusty start zaawansowanego.

## ETAP 37 — Arkusz: nagłówek kolumn przy przewijaniu (1.8.90)

Tylko Arkusz tyczenia. Przy przewijaniu w dół górny wiersz z nazwami kolumn zostaje na miejscu. Przesuwają się tylko wiersze kilometrażu, aż do końca tabeli. Na przykład przy 0+000 do 0+200 widać dalej Kilometraż i oś, a wiersz 0+120 jest już pod spodem.

Przy powrocie w górę nagłówek puszcza dopiero na samej górze tabeli. Poziome przewijanie tabeli rusza nagłówek razem z kolumnami.

Reszta 1.8.89 bez zmian: filtr od–do, ptaszki, osobny zapis w folderze, komórka 135,580 (+12 cm), odczyt ze światłem, ukrywanie kolumn tylko w arkuszu, pusty start zaawansowanego.

## ETAP 38 — Filtr arkusza: kilometraż 0+000 (1.8.91)

W filtrze Arkusza tyczenia pola Od i Do mają ten sam format co reszta aplikacji. Kilometraż uzupełnia się od liczby cyfr: 10 daje 0+010, a 106680 daje 106+680. Ta sama zasada jest stała dla każdego pola kilometrażu w aplikacji.

Nagłówek kolumn przy przewijaniu zostaje jak w 1.8.90. Reszta 1.8.89 bez zmian.

## ETAP 39 — Arkusz: kolumna Kilometraż przy przewijaniu w bok (1.8.92)

Tylko Arkusz tyczenia. Przy przesuwaniu tabeli w bok kolumna Kilometraż zostaje na miejscu i jest cały czas widoczna. Na przykład przy 0+000 do 0+200 widać dalej 0+010, a kolumna oś odjeżdża w lewo.

Nagłówek kolumn dalej zostaje przy przewijaniu w dół i puszcza dopiero na górze tabeli. Róg z nazwą Kilometraż zostaje w obu kierunkach.

Reszta 1.8.91 bez zmian: filtr Od i Do w postaci 0+000, ptaszki, osobny zapis w folderze, komórka 135,580 (+12 cm), odczyt ze światłem.

