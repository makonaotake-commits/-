// 体調の記録の1項目だけを、その日の記録に入れる（猫の部屋の答えのシート用。F-39）。
// 1匹1日1件にまとめる（3枚のカードから入れた記録と同じ件になる）。
// 前回の内容の下書き（F-33）は使わない：部屋では、選んだ項目だけを保存する（D-5）。
import { evaluateNotices } from './notices';
import { ConditionRecord, Data, newId, nowParts } from './store';

export function upsertCondition(x: Data, catId: string, date: string, patch: Partial<ConditionRecord>): Data {
  const existing = x.conditions.find((c) => c.catId === catId && c.date === date);
  const r: ConditionRecord = {
    ...(existing ?? { id: newId(), catId, date, time: nowParts().time }),
    ...patch,
  };
  // 部屋で選び直した項目は、もう「前回のまま」ではない
  if (r.copiedFields) {
    r.copiedFields = r.copiedFields.filter((f) => !(f in patch));
    if (r.copiedFields.length === 0) delete r.copiedFields;
  }
  for (const k of Object.keys(patch) as (keyof ConditionRecord)[]) if (patch[k] === undefined) delete r[k];
  // 記録のお知らせ（F-27）：保存したこの記録だけを照らす（端末の中だけ）
  r.noticeHits = evaluateNotices(x.notices, x.cats, r);
  if (r.noticeHits.length === 0) delete r.noticeHits;
  return { ...x, conditions: [...x.conditions.filter((c) => c.id !== r.id), r] };
}
