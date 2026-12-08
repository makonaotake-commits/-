// 猫の部屋の物をさわったときに、下から出る答えのシート（F-39）。
// 答えの部品と絵は、体調の記録の3枚カードと同じものを使う。選ぶとすぐ、その日の記録に入る（1匹1日1件）。
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';
import { CountQuestion, ScaleQuestion } from './QuizInputs';
import { PIC_APPETITE, PIC_WATER, picEnergy, SHORT_APPETITE, SHORT_ENERGY, short } from './answerPictures';
import { Button, T } from './ui';
import { APPETITE, ENERGY, WATER } from '../config/labels';
import { useColors, useQuiet, useSizes } from '../config/useTheme';
import { upsertCondition } from '../data/conditionUpsert';
import { ConditionRecord, toDateStr, useStore } from '../data/store';

export type SheetKind = 'appetite' | 'water' | 'toilet' | 'energy';

export function AnswerSheet({ kind, catId, onClose, onSaved, onOpenCards }: { kind?: SheetKind; catId: string; onClose: () => void; onSaved: () => void; onOpenCards: () => void }) {
  const c = useColors();
  const z = useSizes();
  const quiet = useQuiet();
  const { data, update } = useStore();
  const date = toDateStr(new Date());
  const rec = data.conditions.find((r) => r.catId === catId && r.date === date);
  const fur = data.settings.guideFur;

  // 出し入れは、ゆっくり（下から 0.6 秒で上がり、0.45 秒で下がる）。控えめにする設定では動かさない
  const [shown, setShown] = useState<SheetKind>();
  const anim = useRef(new Animated.Value(0)).current;
  // 「選んだ答えを見せてから閉じる」の待ち。先に閉じたとき・画面を離れたときは取り消す
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => {
    if (kind) {
      setShown(kind);
      if (quiet) anim.setValue(1);
      else Animated.timing(anim, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }
  }, [kind, quiet, anim]);
  const close = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = undefined;
    if (quiet) {
      anim.setValue(0);
      setShown(undefined);
      onClose();
      return;
    }
    Animated.timing(anim, { toValue: 0, duration: 450, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      setShown(undefined);
      onClose();
    });
  };
  const set = (patch: Partial<ConditionRecord>, closeAfter: boolean) => {
    update((x) => upsertCondition(x, catId, date, patch));
    if (Object.values(patch).some((v) => v !== undefined)) onSaved();
    // 選んだ答えを少し見せてから閉じる
    if (closeAfter) {
      clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(close, quiet ? 0 : 700);
    }
  };
  const k2 = shown;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [420, 0] });

  return (
    <Modal visible={!!shown} transparent animationType="none" onRequestClose={close}>
      <Animated.View style={{ flex: 1, opacity: anim }}>
        <Pressable accessibilityLabel="とじる" onPress={close} style={{ flex: 1, backgroundColor: 'rgba(40,30,20,0.28)' }} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateY }], backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 2, borderColor: c.border, padding: z.cardPadding, paddingBottom: 32, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: c.border, alignSelf: 'center', marginBottom: 12 }} />
        {k2 === 'appetite' ? (
          <>
            <T small sub style={{ marginBottom: 8 }}>いつもとくらべて</T>
            <ScaleQuestion icon="bowl" question="食べた量" pictures={PIC_APPETITE} options={short(APPETITE, SHORT_APPETITE)} value={rec?.appetite} onChange={(v) => set({ appetite: v }, v !== undefined)} />
          </>
        ) : null}
        {k2 === 'water' ? (
          <>
            <T small sub style={{ marginBottom: 8 }}>いつもとくらべて</T>
            <ScaleQuestion icon="drop" question="お水" pictures={PIC_WATER} options={WATER} value={rec?.water} onChange={(v) => set({ water: v }, v !== undefined)} />
          </>
        ) : null}
        {k2 === 'energy' ? (
          <>
            <T small sub style={{ marginBottom: 8 }}>いつもとくらべて</T>
            <ScaleQuestion icon="energy" question="元気さ" pictures={picEnergy(fur)} options={short(ENERGY, SHORT_ENERGY)} value={rec?.energy} onChange={(v) => set({ energy: v }, v !== undefined)} />
          </>
        ) : null}
        {k2 === 'toilet' ? (
          <>
            <CountQuestion icon="pee" question="おしっこ（回）" value={rec?.urineCount} onChange={(v) => set({ urineCount: v }, false)} />
            <CountQuestion icon="poop" question="うんち（回）" value={rec?.stoolCount} onChange={(v) => set({ stoolCount: v }, false)} />
          </>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <Button kind="secondary" label="とじる" onPress={close} style={{ flex: 1 }} />
          <Button kind="quiet" label="ほかの項目 ›" onPress={onOpenCards} style={{ flex: 1 }} />
        </View>
      </Animated.View>
    </Modal>
  );
}
