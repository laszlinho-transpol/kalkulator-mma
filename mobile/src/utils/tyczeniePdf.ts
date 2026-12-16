import * as DocumentPicker from 'expo-document-picker';
import { tekstPdf } from './pdfjsWeb';
import { punktyZTekstuTabeli, type PunktTyczenia } from './tyczenieRzednych';

async function bajtyPliku(plik: DocumentPicker.DocumentPickerAsset): Promise<Uint8Array> {
  if (plik.file) return new Uint8Array(await plik.file.arrayBuffer());
  const res = await fetch(plik.uri);
  return new Uint8Array(await res.arrayBuffer());
}

/** PDF z dysku: nasz plik albo tabela w układzie DK25. */
export async function wybierzPdfTyczenia(): Promise<
  | { punkty: PunktTyczenia[]; nazwa: string }
  | { blad: string }
> {
  let picker: DocumentPicker.DocumentPickerResult;
  try {
    picker = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', '*/*'],
      copyToCacheDirectory: true,
    });
  } catch {
    return { blad: 'Nie udało się otworzyć plików.' };
  }
  if (picker.canceled || !picker.assets?.[0]) return { blad: 'Anulowano wybór pliku.' };
  const plik = picker.assets[0];
  const nazwa = (plik.name || 'PDF').replace(/\.pdf$/i, '');
  try {
    const bajty = await bajtyPliku(plik);
    const surowy = new TextDecoder('utf-8', { fatal: false }).decode(bajty);
    let punkty = punktyZTekstuTabeli(surowy);
    if (punkty.length === 0 && typeof window !== 'undefined') {
      punkty = punktyZTekstuTabeli(await tekstPdf(bajty));
    }
    if (punkty.length === 0) return { blad: 'Nie udało się odczytać tabeli z tego PDF.' };
    return { punkty, nazwa };
  } catch (e) {
    return { blad: e instanceof Error ? e.message : 'Nie udało się odczytać PDF.' };
  }
}
