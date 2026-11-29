// 猫の部屋の物をさわったときに、下から出る答えのシート（F-39）。
// 答えの部品と絵は、体調の記録の3枚カードと同じものを使う。選ぶとすぐ、その日の記録に入る（1匹1日1件）。
import React from 'react';
import { Modal, Pressable, View } from 'react-native';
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

  const set = (patch: Partial<ConditionRecord>, close: boolean) => {
    update((x) => upsertCondition(x, catId, date, patch));
    if (Object.values(patch).some((v) => v !== undefined)) onSaved();
    if (close) setTimeout(onClose, quiet ? 0 : 250);
  };

  return (
    <Modal visible={!!kind} transparent animationType={quiet ? 'none' : 'slide'} onRequestClose={onClose}>
      <Pressable accessibilityLabel="とじる" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(40,30,20,0.28)' }} />
      <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 2, borderColor: c.border, padding: z.cardPadding, paddingBottom: 32, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: c.border, alignSelf: 'center', marginBottom: 12 }} />
        {kind === 'appetite' ? (
          <>
            <T small sub style={{ marginBottom: 8 }}>いつもとくらべて</T>
            <ScaleQuestion icon="bowl" question="食べた量" pictures={PIC_APPETITE} options={short(APPETITE, SHORT_APPETITE)} value={rec?.appetite} onChange={(v) => set({ appetite: v }, v !== undefined)} />
          </>
        ) : null}
        {kind === 'water' ? (
          <>
            <T small sub style={{ marginBottom: 8 }}>いつもとくらべて</T>
            <ScaleQuestion icon="drop" question="お水" pictures={PIC_WATER} options={WATER} value={rec?.water} onChange={(v) => set({ water: v }, v !== undefined)} />
          </>
        ) : null}
        {kind === 'energy' ? (
          <>
            <T small sub style={{ marginBottom: 8 }}>いつもとくらべて</T>
            <ScaleQuestion icon="energy" question="元気さ" pictures={picEnergy(fur)} options={short(ENERGY, SHORT_ENERGY)} value={rec?.energy} onChange={(v) => set({ energy: v }, v !== undefined)} />
          </>
        ) : null}
        {kind === 'toilet' ? (
          <>
            <CountQuestion icon="pee" question="おしっこ（回）" value={rec?.urineCount} onChange={(v) => set({ urineCount: v }, false)} />
            <CountQuestion icon="poop" question="うんち（回）" value={rec?.stoolCount} onChange={(v) => set({ stoolCount: v }, false)} />
          </>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <Button kind="secondary" label="とじる" onPress={onClose} style={{ flex: 1 }} />
          <Button kind="quiet" label="ほかの項目 ›" onPress={onOpenCards} style={{ flex: 1 }} />
        </View>
      </View>
    </Modal>
  );
}
