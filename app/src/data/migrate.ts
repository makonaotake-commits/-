// 保存データの「形の版」と移し替え（アプリを更新して保存の形が変わっても、前の記録をそのまま読めるように）。
// 端末の保存データとバックアップのファイルの両方で使う。React Native に頼らない（単体テストできるように）。
import type { Data } from './store';

/** 今の保存データの形の版。形を変えたら 1 つ上げ、下の MIGRATIONS に移し替えを足す */
export const DATA_VERSION = 1;

type Raw = Record<string, unknown>;

/** 版 n の形から n+1 の形へ。MIGRATIONS[n] が n → n+1 */
const MIGRATIONS: Record<number, (d: Raw) => Raw> = {
  // 0 → 1：版の番号がなかったころの形。中身は同じなので、番号を付けるだけ（足りない項目は下で初期値を補う）
  0: (d) => d,
};

const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);
const obj = <T extends object>(x: unknown, fallback: T): T => (x && typeof x === 'object' && !Array.isArray(x) ? (x as T) : fallback);

/**
 * 保存されていたもの（古い形・足りない項目があるものを含む）を、今の形の Data にする。
 * 新しい版のアプリで作られたもの（version が今より大きい）は、足りない項目だけ補って、そのまま読む。
 */
export function migrateData(saved: unknown, empty: Data): Data {
  let d: Raw = obj<Raw>(saved, {});
  let v = typeof d.version === 'number' ? d.version : 0;
  while (v < DATA_VERSION && MIGRATIONS[v]) {
    d = MIGRATIONS[v](d);
    v += 1;
  }
  return {
    ...empty,
    ...(d as Partial<Data>),
    cats: arr(d.cats),
    conditions: arr(d.conditions),
    fluids: arr(d.fluids),
    meds: arr(d.meds),
    medRecords: arr(d.medRecords),
    fluidReminders: obj(d.fluidReminders, {}),
    customFluidNames: arr(d.customFluidNames),
    customMedNames: arr(d.customMedNames),
    settings: { ...empty.settings, ...obj(d.settings, {}) },
    usage: { ...empty.usage, ...obj(d.usage, {}) },
    notices: (d.notices as Data['notices']) ?? empty.notices,
    version: Math.max(v, DATA_VERSION),
  };
}
