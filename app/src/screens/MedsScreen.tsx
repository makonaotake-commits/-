import React, { useState } from 'react';
import { View } from 'react-native';
import { ConfirmBox, DateStepper, Screen } from '../components/Screen';
import { Button, Card, CatBadge, H, Input, Note, T, useCurrentCat } from '../components/ui';
import { labelOf, MED_RESULT, TEXT } from '../config/labels';
import { applyMedUse, MedRecord, MedResult, Medication, newId, nowParts, parseTime, shortDate, stockLow, useStore } from '../data/store';
import type { Route } from '../../App';

function slotOf(time: string) {
  const h = Number(time.slice(0, 2));
  if (h >= 4 && h < 11) return '朝';
  if (h >= 11 && h < 16) return '昼';
  if (h >= 16 && h < 21) return '夕方';
  return '夜';
}
const slotWord: Record<string, string> = { 朝: '今朝', 昼: '今日の昼', 夕方: '今日の夕方', 夜: '今夜' };
/** 二重投与の確かめの言い方。今日なら「今朝」など、ほかの日は「12/5の朝」 */
const slotLabel = (date: string, time: string, today: string) => (date === today ? slotWord[slotOf(time)] : `${shortDate(date)}の${slotOf(time)}`);

export function MedsScreen({ back, go }: { back: (msg?: string) => void; go: (r: Route) => void }) {
  const { data, update } = useStore();
  const cat = useCurrentCat();
  const homeMeds = data.meds.filter((m) => m.catId === cat?.id && m.kind !== 'hospital');
  const hospitalMeds = data.meds.filter((m) => m.catId === cat?.id && m.kind === 'hospital');
  const [pending, setPending] = useState<{ med: Medication; result: MedResult; existing: MedRecord }>();
  const [memo, setMemo] = useState<Record<string, string>>({});
  const [memoOpen, setMemoOpen] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<string>();
  const today = nowParts().date;
  const [hospDate, setHospDate] = useState<Record<string, string>>({});
  // 自宅で与えたお薬の日付・時刻（初期値は今。あとから記録するときに直せる）
  const [homeDate, setHomeDate] = useState(today);
  const [homeTime, setHomeTime] = useState(nowParts().time);
  const okTime = parseTime(homeTime);

  const record = (med: Medication, result: MedResult) => {
    if (!cat || !okTime) return;
    const date = homeDate;
    const time = okTime;
    const r: MedRecord = { id: newId(), catId: cat.id, medId: med.id, medName: med.name, date, time, kind: 'home', result, memo: memo[med.id]?.trim() || undefined };
    update((x) => applyMedUse({ ...x, medRecords: [...x.medRecords, r] }, med.id, result));
    setMemo({ ...memo, [med.id]: '' });
    setPending(undefined);
    setMsg(`${med.name}：${date === today ? '' : shortDate(date) + ' '}${time} に「${labelOf(MED_RESULT, result)}」と残しておきました`);
  };

  const recordHospital = (med: Medication) => {
    if (!cat) return;
    const date = hospDate[med.id] ?? today;
    const r: MedRecord = { id: newId(), catId: cat.id, medId: med.id, medName: med.name, date, kind: 'hospital', memo: memo[med.id]?.trim() || undefined };
    update((x) => ({ ...x, medRecords: [...x.medRecords, r] }));
    setMemo({ ...memo, [med.id]: '' });
    setMsg(`${med.name}：${shortDate(date)} の病院での処置を残しておきました`);
  };

  const tap = (med: Medication, result: MedResult) => {
    if (!okTime) return;
    const date = homeDate;
    const time = okTime;
    const existing = data.medRecords
      .filter((r) => r.medId === med.id && r.date === date && r.result === 'ok' && r.time && slotOf(r.time) === slotOf(time))
      .sort((a, b) => ((a.time ?? '') < (b.time ?? '') ? 1 : -1))[0];
    if (existing) return setPending({ med, result, existing });
    record(med, result);
  };

  return (
    <Screen title="お薬を記録する" onBack={() => back()}>
      <CatBadge cat={cat} />
      {msg ? <Note>{msg}</Note> : null}
      <H>自宅で与えたお薬</H>
      {homeMeds.length > 0 ? (
        <>
          <DateStepper date={homeDate} onChange={setHomeDate} max={today} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginBottom: 12 }}>
            <T>時刻</T>
            <Input value={homeTime} onChangeText={setHomeTime} style={{ width: 120 }} accessibilityLabel="お薬を与えた時刻" />
          </View>
          {!okTime ? <T small sub style={{ marginBottom: 12 }}>{TEXT.timeFormat}</T> : null}
        </>
      ) : null}
      {homeMeds.length === 0 ? (
        <Card>
          <T>お薬リストに、まだお薬がありません。</T>
          <Button label="お薬を登録する" onPress={() => go({ name: 'medSettings' })} />
        </Card>
      ) : (
        homeMeds.map((m) => {
          const recs = data.medRecords.filter((r) => r.medId === m.id && r.date === homeDate && r.kind !== 'hospital').sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
          return (
            <Card key={m.id}>
              <T bold style={{ fontSize: 20 }}>{m.name}</T>
              <T small sub>{[m.form, m.dose].filter(Boolean).join('／') || '　'}</T>
              {m.stock ? (
                <T small sub>
                  手元の残り（目安）：{m.stock.remaining} {m.stock.unit}
                  {stockLow(m.stock) ? `　${m.name}の残りが少なくなっています。次の受診や受け取りのときにどうぞ。` : ''}
                </T>
              ) : null}
              {recs.length > 0 ? (
                <T small sub style={{ marginTop: 4 }}>
                  {homeDate === today ? '今日の記録' : `${shortDate(homeDate)}の記録`}：{recs.map((r) => `${r.time} ${labelOf(MED_RESULT, r.result)}`).join('、')}
                </T>
              ) : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                {MED_RESULT.map((o) => (
                  <Button key={o.v} kind="secondary" label={o.label} onPress={() => tap(m, o.v)} disabled={!okTime} style={{ flexGrow: 1, flexBasis: '45%' }} />
                ))}
              </View>
              {memoOpen[m.id] || memo[m.id] ? (
                <Input value={memo[m.id] ?? ''} onChangeText={(t) => setMemo({ ...memo, [m.id]: t })} placeholder="メモ" style={{ marginTop: 8 }} />
              ) : (
                <Button kind="quiet" label="＋ メモ" onPress={() => setMemoOpen({ ...memoOpen, [m.id]: true })} style={{ alignSelf: 'flex-start' }} />
              )}
              {pending?.med.id === m.id && pending.existing.time ? (
                <ConfirmBox
                  message={`${slotLabel(pending.existing.date, pending.existing.time, today)} ${pending.existing.time} に「飲めた」と記録済みです。`}
                  yes="それでも記録する"
                  no="やめる"
                  onYes={() => record(pending.med, pending.result)}
                  onNo={() => setPending(undefined)}
                />
              ) : null}
            </Card>
          );
        })
      )}

      {hospitalMeds.length > 0 ? (
        <>
          <H>病院での処置</H>
          {hospitalMeds.map((m) => (
            <Card key={m.id}>
              <T bold style={{ fontSize: 20 }}>{m.name}</T>
              <DateStepper date={hospDate[m.id] ?? today} onChange={(d) => setHospDate({ ...hospDate, [m.id]: d })} max={today} />
              {memoOpen[m.id] || memo[m.id] ? (
                <Input value={memo[m.id] ?? ''} onChangeText={(t) => setMemo({ ...memo, [m.id]: t })} placeholder="メモ" style={{ marginTop: 8 }} />
              ) : (
                <Button kind="quiet" label="＋ メモ" onPress={() => setMemoOpen({ ...memoOpen, [m.id]: true })} style={{ alignSelf: 'flex-start' }} />
              )}
              <Button kind="secondary" label="この日の処置として記録する" onPress={() => recordHospital(m)} />
            </Card>
          ))}
        </>
      ) : null}

      <Button kind="quiet" label="お薬の登録・時刻の設定 ›" onPress={() => go({ name: 'medSettings' })} />
      <T small sub style={{ marginTop: 16 }}>{TEXT.vetFirst}</T>
    </Screen>
  );
}
