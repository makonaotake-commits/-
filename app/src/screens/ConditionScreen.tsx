import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { CountQuestion, ScaleQuestion } from '../components/QuizInputs';
import { AmountPicture, Icon, IconName } from '../components/Icons';
import { AnswerArt, Art } from '../art/Art';
import Svg, { Circle } from 'react-native-svg';
import { ConfirmBox, DateStepper, Screen } from '../components/Screen';
import { WEIGHT_CONFIRM_DIFF_KG } from '../config/vetValues';
import { useColors } from '../config/useTheme';
import { Button, Card, CatBadge, Choice, Counter, Field, Input, Note, Phrases, T, useCurrentCat } from '../components/ui';
import { APPETITE, ENERGY, STOOL_STATE, TEXT, URINE_CLUMP, WATER } from '../config/labels';
import { evaluateNotices } from '../data/notices';
import { FurColor } from '../data/store';
import { ConditionRecord, newId, nowParts, shortDate, useStore } from '../data/store';

const CARDS = ['ごはん・元気', 'トイレ', '体重・メモ'];
const CARD_ICONS: IconName[] = ['bowl', 'pee', 'scale'];

import { PIC_APPETITE, PIC_CLUMP, PIC_WATER, picEnergy, SHORT_APPETITE, SHORT_ENERGY, short } from '../components/answerPictures';

const COPY_FIELDS = ['appetite', 'water', 'waterMl', 'urineCount', 'urineClump', 'vomitCount', 'stoolCount', 'stoolState', 'energy', 'weightKg'] as const;
type CopyField = (typeof COPY_FIELDS)[number];

// 「4,2」「4、2」は小数点として読む（以前は「42」になっていた）。「kg」などの単位は外す。
// 数字として読めないとき（「4.2.1」など）は undefined にして、保存の前に知らせる
function parseWeight(t: string): number | undefined {
  const s = t.normalize('NFKC').trim().replace(/[,、]/g, '.').replace(/\s*(kg|ｋｇ|キロ)$/i, '');
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return undefined;
  const n = Number(s);
  if (!isFinite(n) || n <= 0) return undefined;
  return Math.round(n * 100) / 100;
}

export function ConditionScreen({ back, initialDate }: { back: (msg?: string) => void; initialDate?: string }) {
  const { data, update } = useStore();
  const cat = useCurrentCat();
  const today = nowParts().date;
  const [date, setDate] = useState(initialDate ?? today);

  const existing = data.conditions.find((c) => c.catId === cat?.id && c.date === date);
  const useDraft = data.settings.draftFromPrevious;
  // 前回のパターンを下書きにする（F-33）：その日の記録がないときだけ、前回の内容（体重・メモを除く）を入れて始める。
  // 自動では保存しない。直さずに保存した項目には、コピーの印（レポートの ※）が付く。
  const draftFor = (d: string): Partial<ConditionRecord> => {
    if (!useDraft) return {};
    const p = data.conditions.filter((c) => c.catId === cat?.id && c.date < d).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!p) return {};
    const next: Partial<ConditionRecord> = {};
    const cf: string[] = [];
    COPY_FIELDS.forEach((f) => {
      if (f !== 'weightKg' && p[f] !== undefined) {
        (next as Record<string, unknown>)[f] = p[f];
        cf.push(f);
      }
    });
    next.copiedFields = cf;
    return next;
  };
  const [rec, setRec] = useState<Partial<ConditionRecord>>(() => existing ?? draftFor(date));
  const [weightText, setWeightText] = useState(existing?.weightKg !== undefined ? existing.weightKg.toFixed(2) : '');
  const [loadedFor, setLoadedFor] = useState(date);

  // 日付を変えたら、その日の記録を読み込む
  if (loadedFor !== date) {
    const ex = data.conditions.find((c) => c.catId === cat?.id && c.date === date);
    setRec(ex ?? draftFor(date));
    setWeightText(ex?.weightKg !== undefined ? ex.weightKg.toFixed(2) : '');
    setLoadedFor(date);
  }

  const prev = useMemo(
    () => data.conditions.filter((c) => c.catId === cat?.id && c.date < date).sort((a, b) => (a.date < b.date ? 1 : -1))[0],
    [data.conditions, cat?.id, date],
  );
  const prevWeight = useMemo(
    () => data.conditions.filter((c) => c.catId === cat?.id && c.date < date && c.weightKg !== undefined).sort((a, b) => (a.date < b.date ? 1 : -1))[0],
    [data.conditions, cat?.id, date],
  );

  const copied = new Set(rec.copiedFields ?? []);
  const c = useColors();
  const fur = data.settings.guideFur;
  const [card, setCard] = useState(0);
  const [showWaterMl, setShowWaterMl] = useState(false);
  // どのカードに入力があるか（タブに ● を付けるだけ。数や良し悪しは出さない）
  const cardFilled = [
    rec.appetite !== undefined || rec.water !== undefined || rec.waterMl !== undefined || rec.energy !== undefined,
    rec.urineCount !== undefined || rec.stoolCount !== undefined || rec.vomitCount !== undefined,
    !!weightText.trim() || !!rec.memo?.trim(),
  ];
  const set = <K extends CopyField>(k: K, v: ConditionRecord[K] | undefined) => {
    const cf = (rec.copiedFields ?? []).filter((f) => f !== k);
    setRec({ ...rec, [k]: v, copiedFields: cf });
  };

  const copyPrev = () => {
    if (!prev) return;
    const next: Partial<ConditionRecord> = { ...rec };
    const cf: string[] = [];
    COPY_FIELDS.forEach((f) => {
      if (prev[f] !== undefined) {
        (next as Record<string, unknown>)[f] = prev[f];
        cf.push(f);
      }
    });
    next.copiedFields = cf;
    setRec(next);
    setWeightText(prev.weightKg !== undefined ? prev.weightKg.toFixed(2) : '');
  };

  const weight = parseWeight(weightText);
  const weightBad = !!weightText.trim() && weight === undefined;
  const hasAny = COPY_FIELDS.some((f) => (f === 'weightKg' ? weight !== undefined : rec[f] !== undefined)) || !!rec.memo?.trim();

  // 体重が前回から大きくちがうときは、保存の前に確かめる（打ちまちがいの確認。良し悪しは言わない。F-03）
  const [confirmWeight, setConfirmWeight] = useState(false);
  const weightFar = weight !== undefined && prevWeight?.weightKg !== undefined && Math.abs(weight - prevWeight.weightKg) >= WEIGHT_CONFIRM_DIFF_KG;
  const save = (force = false) => {
    if (!cat || !hasAny || weightBad) return;
    if (weightFar && !force) {
      setConfirmWeight(true);
      return;
    }
    const t = nowParts().time;
    const r: ConditionRecord = {
      ...(rec as ConditionRecord),
      id: existing?.id ?? newId(),
      catId: cat.id,
      date,
      // 過去の日の体調は日付だけ（時刻は正確でないため記録しない。F-03 2026-12-06）
      time: existing?.time ?? (date === today ? t : ''),
      weightKg: weight,
      memo: rec.memo?.trim() || undefined,
      copiedFields: (rec.copiedFields ?? []).filter((f) => (f === 'weightKg' ? weight !== undefined && weight === prev?.weightKg : true)),
    };
    // 記録のお知らせ（F-27）：保存したこの記録だけを、飼い主さんが決めた条件と照らす（端末の中だけ）
    r.noticeHits = evaluateNotices(data.notices, data.cats, r);
    if (r.noticeHits.length === 0) delete r.noticeHits;
    update((x) => ({ ...x, conditions: [...x.conditions.filter((c) => c.id !== r.id), r] }));
    back(TEXT.saved);
  };

  return (
    <Screen title="体調を記録する" onBack={() => back()}>
      <CatBadge cat={cat} />
      <DateStepper date={date} onChange={setDate} max={today} />
      {existing ? (
        <T small sub style={{ marginVertical: 8 }}>この日の記録を直せます。</T>
      ) : null}
      {prev && copied.size === 0 && !existing ? (
        <Button kind="quiet" label={`前回（${shortDate(prev.date)}）と同じ内容を入れる`} onPress={copyPrev} style={{ alignSelf: 'flex-start' }} />
      ) : null}

      {/* 3枚のカード（まとまった数問ずつ）。上のタブでどのカードにも移れる */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 12 }}>
        {CARDS.map((title, i) => {
          const on = card === i;
          return (
            <Pressable
              key={title}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setCard(i)}
              style={{ flex: 1, minHeight: 64, borderRadius: 12, borderWidth: 2, borderColor: on ? c.text : c.borderStrong, backgroundColor: on ? c.primaryTint : c.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 6 }}
            >
              <Icon name={CARD_ICONS[i]} size={24} />
              <Phrases small bold={on} text={title + (cardFilled[i] ? ' ●' : '')} />
            </Pressable>
          );
        })}
      </View>

      <Card>
        {card === 0 ? (
          <>
            <T small sub style={{ marginBottom: 12 }}>いつもとくらべて</T>
            <ScaleQuestion icon="bowl" question="食べた量" pictures={PIC_APPETITE} options={short(APPETITE, SHORT_APPETITE)} value={rec.appetite} onChange={(v) => set('appetite', v)} copied={copied.has('appetite')} />
            <ScaleQuestion icon="drop" question="お水" pictures={PIC_WATER} options={WATER} value={rec.water} onChange={(v) => set('water', v)} copied={copied.has('water')} />
            {showWaterMl || rec.waterMl !== undefined ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -12, marginBottom: 20 }}>
                <Input
                  value={rec.waterMl !== undefined ? String(rec.waterMl) : ''}
                  onChangeText={(t) => {
                    const n = Number(t.normalize('NFKC').replace(/[^\d]/g, ''));
                    set('waterMl', t.trim() && isFinite(n) ? n : undefined);
                  }}
                  keyboardType="number-pad"
                  placeholder="量（任意）"
                  style={{ width: 140 }}
                />
                <T>mL{copied.has('waterMl') ? '（前回の内容）' : ''}</T>
              </View>
            ) : (
              <Button kind="quiet" label="飲んだ量（mL）も入れる" onPress={() => setShowWaterMl(true)} style={{ alignSelf: 'flex-start', marginTop: -16, marginBottom: 12 }} />
            )}
            <ScaleQuestion icon="energy" question="元気さ" pictures={picEnergy(fur)} options={short(ENERGY, SHORT_ENERGY)} value={rec.energy} onChange={(v) => set('energy', v)} copied={copied.has('energy')} />
          </>
        ) : null}

        {card === 1 ? (
          <>
            <CountQuestion icon="pee" question="おしっこ（回）" value={rec.urineCount} onChange={(v) => set('urineCount', v)} copied={copied.has('urineCount')}>
              {(rec.urineCount ?? 0) >= 1 ? (
                <View style={{ marginTop: 12 }}>
                  <ScaleQuestion question="塊の大きさ" pictures={PIC_CLUMP} options={URINE_CLUMP} value={rec.urineClump} onChange={(v) => set('urineClump', v)} copied={copied.has('urineClump')} />
                </View>
              ) : null}
            </CountQuestion>
            <CountQuestion icon="poop" question="うんち（回）" value={rec.stoolCount} onChange={(v) => set('stoolCount', v)} copied={copied.has('stoolCount')}>
              {(rec.stoolCount ?? 0) >= 1 ? (
                <View style={{ marginTop: 12 }}>
                  <ScaleQuestion question="かたさ" options={STOOL_STATE} value={rec.stoolState} onChange={(v) => set('stoolState', v)} copied={copied.has('stoolState')} />
                </View>
              ) : null}
            </CountQuestion>
            <CountQuestion icon="vomit" question="吐いた（回）" value={rec.vomitCount} onChange={(v) => set('vomitCount', v)} copied={copied.has('vomitCount')} />
          </>
        ) : null}

        {card === 2 ? (
          <>
            <Field label={`体重${copied.has('weightKg') ? '（前回の内容）' : ''}`} hint={prevWeight ? `前回 ${prevWeight.weightKg!.toFixed(2)} kg（${shortDate(prevWeight.date)}）` : undefined}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Input
                  value={weightText}
                  onChangeText={(t) => {
                    setWeightText(t);
                    setRec({ ...rec, copiedFields: (rec.copiedFields ?? []).filter((f) => f !== 'weightKg') });
                  }}
                  keyboardType="decimal-pad"
                  placeholder="例：3.45"
                  style={{ width: 160 }}
                  accessibilityLabel="体重（kg）"
                />
                <T>kg</T>
              </View>
              {weightBad ? <T small sub>{TEXT.weightFormat}</T> : null}
              {prevWeight ? (
                <Button
                  kind="quiet"
                  label="前回と同じ体重を入れる"
                  style={{ alignSelf: 'flex-start' }}
                  onPress={() => {
                    setWeightText(prevWeight.weightKg!.toFixed(2));
                    setRec({ ...rec, copiedFields: [...(rec.copiedFields ?? []).filter((f) => f !== 'weightKg'), 'weightKg'] });
                  }}
                />
              ) : null}
            </Field>
            <Field label="メモ">
              <Input value={rec.memo ?? ''} onChangeText={(t) => setRec({ ...rec, memo: t })} multiline placeholder="気づいたこと、先生に聞きたいことなど" />
            </Field>
          </>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {card > 0 ? <Button kind="secondary" label="‹ 前のカード" onPress={() => setCard(card - 1)} style={{ flex: 1 }} /> : null}
        {card < CARDS.length - 1 ? <Button kind="secondary" label="次のカード ›" onPress={() => setCard(card + 1)} style={{ flex: 1 }} /> : null}
      </View>
      {confirmWeight && weight !== undefined && prevWeight?.weightKg !== undefined ? (
        <ConfirmBox
          message={TEXT.weightConfirm(prevWeight.weightKg.toFixed(2), shortDate(prevWeight.date), weight.toFixed(2))}
          yes={TEXT.weightConfirmYes}
          no={TEXT.weightConfirmNo}
          onYes={() => {
            setConfirmWeight(false);
            save(true);
          }}
          onNo={() => {
            setConfirmWeight(false);
            setCard(2);
          }}
        />
      ) : null}
      <Button label="保存する" onPress={() => save()} disabled={!hasAny || weightBad} />
      {!hasAny ? <T small sub>1つ入力すると保存できます。</T> : weightBad ? <T small sub>{TEXT.weightFormat}</T> : null}
    </Screen>
  );
}
