// 案内役の猫が、ひとつずつたずねる（F-42・小さく）。文は config/talkLines.ts の一覧だけ（EX-3）。
// 質問の順番は決まっていて、記録の中身・有無では変えない（EX-1・EX-2）。答えのあと、猫は何も言わない。
// 「あとで」でいつでも次へ、「きょうはここまで」で閉じる。閉じたかどうかは、この画面を開いている間だけ覚える。
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Art } from '../art/Art';
import { TALK_CLOSE, TALK_LATER, TALK_QUESTIONS } from '../config/talkLines';
import { APPETITE, ENERGY, WATER } from '../config/labels';
import { useColors, useQuiet } from '../config/useTheme';
import { upsertCondition } from '../data/conditionUpsert';
import { toDateStr, useStore } from '../data/store';
import { CountQuestion, ScaleQuestion } from './QuizInputs';
import { PIC_APPETITE, PIC_WATER, picEnergy, SHORT_APPETITE, SHORT_ENERGY, short } from './answerPictures';
import { Button, T } from './ui';

export function TalkCard({ catId, onSaved }: { catId: string; onSaved: () => void }) {
  const c = useColors();
  const { data, update } = useStore();
  const [i, setI] = useState(0);
  const [closed, setClosed] = useState(false);
  const quiet = useQuiet();
  // 質問が変わるたびに、ゆっくり（0.7 秒）浮かび上がる
  const fade = useRef(new Animated.Value(0)).current;
  // 次の質問までの待ち（0.9 秒）。続けて押したときは1回だけ進む。画面を離れたら取り消す
  const nextTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(nextTimer.current), []);
  useEffect(() => {
    fade.setValue(quiet ? 1 : 0);
    if (!quiet) Animated.timing(fade, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [i, quiet, fade]);
  if (closed || i >= TALK_QUESTIONS.length) return null;
  const q = TALK_QUESTIONS[i];
  const date = toDateStr(new Date());
  const rec = data.conditions.find((r) => r.catId === catId && r.date === date);
  const fur = data.settings.guideFur;
  const answer = (patch: object, next: boolean) => {
    update((x) => upsertCondition(x, catId, date, patch));
    onSaved();
    // 選んだ答えを少し見せてから、次の質問へ（ゆっくり）
    if (next) {
      clearTimeout(nextTimer.current);
      nextTimer.current = setTimeout(() => setI((n) => n + 1), 900);
    }
  };

  return (
    <Animated.View style={{ marginBottom: 16, opacity: fade }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ width: 96 }}>
          <Art name="guide_peek" width={96} fur={fur} />
        </View>
        <View accessibilityLiveRegion="polite" style={{ flex: 1, backgroundColor: c.surface, borderWidth: 2, borderColor: c.border, borderRadius: 18, borderBottomLeftRadius: 6, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 8 }}>
          <T>{q.text}</T>
        </View>
      </View>
      <View style={{ marginTop: 10 }}>
        {q.key === 'appetite' ? <ScaleQuestion question="" pictures={PIC_APPETITE} options={short(APPETITE, SHORT_APPETITE)} value={rec?.appetite} onChange={(v) => answer({ appetite: v }, v !== undefined)} /> : null}
        {q.key === 'water' ? <ScaleQuestion question="" pictures={PIC_WATER} options={WATER} value={rec?.water} onChange={(v) => answer({ water: v }, v !== undefined)} /> : null}
        {q.key === 'energy' ? <ScaleQuestion question="" pictures={picEnergy(fur)} options={short(ENERGY, SHORT_ENERGY)} value={rec?.energy} onChange={(v) => answer({ energy: v }, v !== undefined)} /> : null}
        {q.key === 'urineCount' ? <CountQuestion question="" value={rec?.urineCount} onChange={(v) => answer({ urineCount: v }, v !== undefined)} /> : null}
        {q.key === 'stoolCount' ? <CountQuestion question="" value={rec?.stoolCount} onChange={(v) => answer({ stoolCount: v }, v !== undefined)} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: -8 }}>
        <Button kind="secondary" label={TALK_LATER} onPress={() => setI(i + 1)} style={{ flex: 1 }} />
        <Button kind="quiet" label={TALK_CLOSE} onPress={() => setClosed(true)} style={{ flex: 1 }} />
      </View>
    </Animated.View>
  );
}
