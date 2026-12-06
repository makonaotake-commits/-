import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Autocomplete } from '../components/Autocomplete';
import { Icon } from '../components/Icons';
import { useColors } from '../config/useTheme';
import { defaultReminder, ReminderEditor } from '../components/ReminderEditor';
import { ConfirmBox, DateStepper, Screen } from '../components/Screen';
import { Button, Card, CatBadge, Choice, Field, H, Input, Note, T, useCurrentCat } from '../components/ui';
import { FLUID_STATE, TEXT } from '../config/labels';
import { FLUID_CONFIRM_ABOVE_ML, FLUID_NAME_CANDIDATES, FLUID_SIDES, FLUID_SITES } from '../config/vetValues';
import { searchCandidates } from '../data/drugs';
import { applyFluidUse, FluidRecord, newId, nowParts, parseTime, shortDate, Stock, stockLow, useStore } from '../data/store';
import { StockEditor } from '../components/StockEditor';

export function FluidScreen({ back, editId }: { back: (msg?: string) => void; editId?: string }) {
  const { data, update } = useStore();
  const c = useColors();
  const editing = editId ? data.fluids.find((f) => f.id === editId) : undefined;
  const current = useCurrentCat();
  const cat = editing ? data.cats.find((c) => c.id === editing.catId) : current;
  const now = nowParts();
  const [date, setDate] = useState(editing?.date ?? now.date);
  const [time, setTime] = useState(editing?.time ?? now.time);
  const [mlText, setMlText] = useState(editing?.ml !== undefined ? String(editing.ml) : '');
  const [site, setSite] = useState<string | undefined>(editing?.site);
  const [side, setSide] = useState<string | undefined>(editing?.side);
  const [fluidName, setFluidName] = useState(editing?.fluidName ?? '');
  const [state, setState] = useState<FluidRecord['state']>(editing?.state);
  const [memo, setMemo] = useState(editing?.memo ?? '');
  const [confirmBig, setConfirmBig] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMore, setShowMore] = useState(!!editing);

  const past = useMemo(
    () => data.fluids.filter((f) => f.catId === cat?.id && f.id !== editId && (!editing || f.date + f.time < editing.date + editing.time)).sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1)),
    [data.fluids, cat?.id],
  );
  const prevMl = past.find((f) => f.ml !== undefined);
  const prevSite = past.find((f) => f.site);
  const prevName = past.find((f) => f.fluidName);

  const ml = (() => {
    const t = mlText.normalize('NFKC').trim();
    if (!t) return undefined;
    const n = Number(t.replace(/[^\d.]/g, ''));
    return isFinite(n) && n > 0 ? n : undefined;
  })();

  const nameOptions = useMemo(
    () => Array.from(new Set([...FLUID_NAME_CANDIDATES, ...data.customFluidNames, ...past.map((f) => f.fluidName).filter((x): x is string => !!x)])),
    [data.customFluidNames, past],
  );
  const suggestions = searchCandidates(fluidName, nameOptions, (x) => [x], (x) => x).filter((x) => x !== fluidName);

  const hasAny = ml !== undefined || !!site || !!state || !!fluidName.trim() || !!memo.trim();
  const okTime = parseTime(time);

  const doSave = () => {
    if (!cat) return;
    const name = fluidName.trim() || undefined;
    if (!okTime) return;
    const r: FluidRecord = { id: editing?.id ?? newId(), catId: cat.id, date, time: okTime, ml, site, side, fluidName: name, state, memo: memo.trim() || undefined };
    update((x) => ({
      ...(editing ? x : applyFluidUse(x, cat.id)),
      fluids: [...x.fluids.filter((f) => f.id !== r.id), r],
      customFluidNames: name && !x.customFluidNames.includes(name) && !FLUID_NAME_CANDIDATES.includes(name) ? [...x.customFluidNames, name] : x.customFluidNames,
    }));
    back(TEXT.saved);
  };

  const save = () => {
    if (!hasAny || !okTime) return;
    if (ml !== undefined && ml > FLUID_CONFIRM_ABOVE_ML) return setConfirmBig(true);
    doSave();
  };

  const reminder = (cat && data.fluidReminders[cat.id]) || defaultReminder();

  return (
    <Screen title={editing ? '補液の記録を直す' : '補液を記録する'} onBack={() => back()}>
      <CatBadge cat={cat} />
      <DateStepper date={date} onChange={setDate} max={now.date} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <T>時刻</T>
        <Input value={time} onChangeText={setTime} style={{ width: 120 }} accessibilityLabel="時刻" />
      </View>
      {!okTime ? <T small sub>{TEXT.timeFormat}</T> : null}

      <Card style={{ marginTop: 16 }}>
        <Field label="量（mL）" hint={prevMl ? `前回 ${prevMl.ml} mL（${shortDate(prevMl.date)}）・量が変わったら、ここで直せます` : TEXT.fluidAmountHint}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Input value={mlText} onChangeText={setMlText} keyboardType="number-pad" placeholder="量" style={{ width: 160 }} />
            <T>mL</T>
          </View>
          {prevMl ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`前回と同じ ${prevMl.ml} mL を入れる`}
              onPress={() => setMlText(String(prevMl.ml))}
              style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: c.borderStrong, backgroundColor: pressed ? c.primaryTint : c.surface })}
            >
              <Icon name="fluid" size={20} />
              <T bold>{prevMl.ml}</T>
            </Pressable>
          ) : null}
        </Field>

        <Field label="部位（任意）" hint={prevSite ? `前回：${prevSite.site}${prevSite.side ? '・' + prevSite.side : ''}（${shortDate(prevSite.date)}）` : undefined}>
          <Choice options={FLUID_SITES.map((x) => ({ v: x, label: x }))} value={site} onChange={setSite} />
          <View style={{ height: 10 }} />
          <Choice options={FLUID_SIDES.map((x) => ({ v: x, label: x }))} value={side} onChange={setSide} />
        </Field>

        {/* よく使う「量」「部位」以外は、たたんでおく */}
        {showMore || fluidName || state || memo ? (
          <>
        <Field label="輸液の名前（任意）" hint={prevName ? `前回：${prevName.fluidName}（${shortDate(prevName.date)}）` : undefined}>
          <Autocomplete value={fluidName} onChangeText={setFluidName} suggestions={suggestions} render={(x) => ({ title: x, sub: FLUID_NAME_CANDIDATES.includes(x) ? '試作用の仮データ' : '前に入力した名前' })} onPick={setFluidName} placeholder="例：乳酸リンゲル液" />
          <T small sub style={{ marginTop: 6 }}>{TEXT.candidateListNote}</T>
          {prevName && !fluidName ? (
            <Button kind="quiet" label="前回と同じ名前を入れる" style={{ alignSelf: 'flex-start' }} onPress={() => setFluidName(prevName.fluidName!)} />
          ) : null}
        </Field>

        <Field label="様子">
          <Choice options={FLUID_STATE} value={state} onChange={setState} />
        </Field>

        <Field label="メモ">
          <Input value={memo} onChangeText={setMemo} multiline />
        </Field>
          </>
        ) : (
          <Button kind="quiet" label="＋ 輸液の名前・様子・メモ" onPress={() => setShowMore(true)} style={{ alignSelf: 'flex-start' }} />
        )}
      </Card>

      {confirmBig ? (
        <ConfirmBox
          message={`入力された量は ${ml} mL です。このまま保存しますか？`}
          yes="このまま保存する"
          no="量を直す"
          onYes={doSave}
          onNo={() => setConfirmBig(false)}
        />
      ) : (
        <>
          <Button label="保存する" onPress={save} disabled={!hasAny || !okTime} />
          {!hasAny ? <T small sub>1つ入力すると保存できます。</T> : !okTime ? <T small sub>{TEXT.timeFormat}</T> : null}
        </>
      )}

      {/* あまり変えない設定（リマインダー・手元の残り）は、たたんでおく */}
      {!editing ? (
        <Button
          kind="quiet"
          label={`${showSettings ? '▴' : '▾'} リマインダー・手元の残り${reminder.enabled && reminder.times.length ? `（${reminder.times.join('・')}）` : ''}`}
          onPress={() => setShowSettings(!showSettings)}
          style={{ alignSelf: 'flex-start', marginTop: 12 }}
        />
      ) : null}
      {showSettings && !editing ? (
        <>
          {/* F-04：指示された量が変わったときの導線（ロシアン T-1） */}
          <T small sub style={{ marginBottom: 8 }}>量が変わったら、記録のときに直せます。リマインダーの時刻もここで変えられます。</T>
      {showReminder ? (
        <Card>
          <ReminderEditor value={reminder} onChange={(r) => cat && update((x) => ({ ...x, fluidReminders: { ...x.fluidReminders, [cat.id]: r } }))} />
          <Button kind="secondary" label="閉じる" onPress={() => setShowReminder(false)} />
        </Card>
      ) : (
        <Button
          kind="secondary"
          label={reminder.enabled && reminder.times.length ? `設定中：${reminder.times.join('・')}（変える）` : '時刻を設定する'}
          onPress={() => setShowReminder(true)}
        />
      )}
      {cat ? (
        <Card>
          <StockEditor
            value={data.fluidStock?.[cat.id]}
            unitPlaceholder="袋・本など"
            onChange={(st?: Stock) =>
              update((x) => {
                const fs = { ...(x.fluidStock ?? {}) };
                if (st) fs[cat.id] = st;
                else delete fs[cat.id];
                return { ...x, fluidStock: fs };
              })
            }
          />
          {data.fluidStock?.[cat.id] ? (
            <T small sub>
              手元の残り（目安）：{data.fluidStock[cat.id].remaining} {data.fluidStock[cat.id].unit}
              {stockLow(data.fluidStock[cat.id]) ? '　輸液の残りが少なくなっています。次の受診や受け取りのときにどうぞ。' : ''}
            </T>
          ) : null}
        </Card>
      ) : null}
        </>
      ) : null}
      {cat && !editing && data.fluidStock?.[cat.id] && !showSettings ? (
        <T small sub>
          手元の残り（目安）：{data.fluidStock[cat.id].remaining} {data.fluidStock[cat.id].unit}
          {stockLow(data.fluidStock[cat.id]) ? '　輸液の残りが少なくなっています。次の受診や受け取りのときにどうぞ。' : ''}
        </T>
      ) : null}
      <T small sub style={{ marginTop: 16 }}>{TEXT.vetFirst}</T>
    </Screen>
  );
}
