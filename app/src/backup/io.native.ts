// iPhone・Android：バックアップファイルを書き出して共有シートを開く／ファイルを選んで読む。
// 写真・保存領域の権限は使わない（OS のファイル選択と共有シートだけ）。
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveBackupFile(name: string, text: string) {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'バックアップの保存先を選ぶ' });
}

export async function pickBackupFile(): Promise<string | undefined> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (r.canceled || !r.assets?.[0]) return undefined;
  return new File(r.assets[0].uri).text();
}
