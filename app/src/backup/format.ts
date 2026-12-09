// バックアップファイルの形（F-09。機種変更・故障に備える）。全記録と設定を1つの JSON にまとめる。
// 運営者のサーバーには送らない。保存先は飼い主さんが OS の共有・保存の画面で選ぶ（NFR-PRV-20）。
// 第1弾はパスワード（暗号化）を付けない（Q-43 決定 2026-12-09）。
import { Data, emptyData } from '../data/store';

export const BACKUP_APP = 'nekotoyukkuri';
export const BACKUP_FORMAT = 1;

export type BackupFile = { app: string; format: number; exportedAt: string; data: Data };

export function makeBackup(data: Data): string {
  const file: BackupFile = { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: new Date().toISOString(), data };
  return JSON.stringify(file);
}

export function backupFileName(d = new Date()) {
  const p = (n: number) => (n < 10 ? '0' + n : String(n));
  return `nekotoyukkuri-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
}

export type ParseResult = { ok: true; data: Data; exportedAt: string; cats: number; records: number } | { ok: false; reason: string };

/** 読み込むファイルを確かめる。このアプリのバックアップでないもの・新しすぎる形式は受け付けない */
export function parseBackup(text: string): ParseResult {
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'このアプリのバックアップファイルではないようです。' };
  }
  const f = j as Partial<BackupFile>;
  if (!f || f.app !== BACKUP_APP || typeof f.format !== 'number' || !f.data) return { ok: false, reason: 'このアプリのバックアップファイルではないようです。' };
  if (f.format > BACKUP_FORMAT) return { ok: false, reason: 'このファイルは、新しい版のアプリで作られています。アプリを新しくしてから読み込んでくださいね。' };
  const d = f.data as Partial<Data>;
  const arr = (x: unknown) => Array.isArray(x);
  if (!arr(d.cats) || !arr(d.conditions) || !arr(d.fluids) || !arr(d.medRecords) || !arr(d.meds)) {
    return { ok: false, reason: 'ファイルの中身が足りないため、読み込めませんでした。' };
  }
  // 足りない項目は、今の形の初期値で補う（古い形式のファイルでも読めるように）
  const data: Data = {
    ...emptyData,
    ...(d as Data),
    settings: { ...emptyData.settings, ...(d.settings ?? {}) },
    usage: { ...emptyData.usage, ...(d.usage ?? {}) },
    notices: d.notices ?? emptyData.notices,
  };
  const records = data.conditions.length + data.fluids.length + data.medRecords.length;
  return { ok: true, data, exportedAt: f.exportedAt ?? '', cats: data.cats.length, records };
}
