// 絵日記（F-41）。記録した日が、1日1枚のコマになり、日めくりで並ぶ。
// 守ること（docs/requirements/08_experience_draft.md F-41・D-1〜D-6）：
// - 絵に出すのは「何を記録したか」のアイコンと、日付で選んだ場面だけ。記録の中身（量・様子）で場面や表情を変えない（D-1・D-2・EX-1）
// - 自動で文を付けない。出すのは飼い主さんのメモだけ（D-3）
// - 記録しなかった日はページを作らない（空白・灰色にしない）。連続日数・ページ数の達成は出さない（D-4）
// - 保存した記録だけから作る（下書きは使わない。D-5）
// - お休み中の猫は、お休みを始めた日からあとのページを作らない。一覧から外した猫は、今までのページだけ（D-6・EX-5）
// - レポート・CSV には載せない（EX-7）
import React, { useState } from 'react';
import { PanResponder, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { artXml } from '../art/Art';
import { Screen } from '../components/Screen';
import { CatBadge, T, useCurrentCat } from '../components/ui';
import { useColors, useScheme, useSizes } from '../config/useTheme';
import { isPaused, useStore } from '../data/store';
import { Pressable, Text } from 'react-native';
import { fonts } from '../config/theme';

// 場面は、記録の項目と結びつかないものだけ（器の絵は「ごはんを記録した日」と読まれうるため。ロシアン EX10-3）
const SCENES = ['diary_rest', 'diary_window', 'diary_groom', 'diary_shelf', 'diary_sun'];
const WD = ['日', '月', '火', '水', '木', '金', '土'];

function dayNum(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function DiaryScreen({ back }: { back: () => void }) {
  const c = useColors();
  const z = useSizes();
  const dark = useScheme() === 'dark';
  const { data } = useStore();
  const cat = useCurrentCat();
  const [idx, setIdx] = useState(0);
  const [w, setW] = useState(0);
  if (!cat) return <Screen title="絵日記" onBack={back}><T>猫さんを登録すると、ここに絵日記ができていきますよ。</T></Screen>;

  const fur = data.settings.guideFur;
  const stopFrom = isPaused(cat) ? cat.paused?.since : undefined;
  const byDate = new Map<string, { kinds: Set<string>; memos: string[] }>();
  const add = (date: string, kind: string, memo?: string) => {
    if (stopFrom && date >= stopFrom) return;
    const e = byDate.get(date) ?? { kinds: new Set<string>(), memos: [] };
    e.kinds.add(kind);
    if (memo?.trim()) e.memos.push(memo.trim());
    byDate.set(date, e);
  };
  data.conditions.filter((r) => r.catId === cat.id).forEach((r) => {
    if (r.appetite !== undefined) add(r.date, 'item_food');
    if (r.water !== undefined || r.waterMl !== undefined) add(r.date, 'item_water');
    if (r.urineCount !== undefined || r.stoolCount !== undefined || r.vomitCount !== undefined) add(r.date, 'item_toilet');
    if (r.energy !== undefined) add(r.date, 'item_energy');
    if (r.memo) add(r.date, 'memo', r.memo);
  });
  data.fluids.filter((r) => r.catId === cat.id).forEach((r) => add(r.date, 'item_fluid', r.memo));
  data.medRecords.filter((r) => r.catId === cat.id).forEach((r) => add(r.date, 'item_med', r.memo));
  const pages = [...byDate.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));

  if (pages.length === 0) {
    return (
      <Screen title="絵日記" onBack={back}>
        <CatBadge cat={cat} />
        <T style={{ marginTop: 12 }}>記録を残した日が、ここに1枚ずつ増えていきますよ。</T>
      </Screen>
    );
  }
  const i = Math.min(idx, pages.length - 1);
  const [date, page] = pages[i];
  const [y, m, d] = date.split('-').map(Number);
  const wd = WD[new Date(y, m - 1, d).getDay()];
  const scene = SCENES[(dayNum(date) * 7 + 3) % SCENES.length];
  const body = (name: string, opts: { fur?: typeof fur } = {}) => artXml(name, { dark, ...opts }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -4 200 144">${body('paper_dots')}${body(scene, { fur })}</svg>`;
  const kinds = ['item_food', 'item_water', 'item_toilet', 'item_energy', 'item_fluid', 'item_med'].filter((k) => page.kinds.has(k));
  const go = (n: number) => setIdx(Math.max(0, Math.min(pages.length - 1, i + n)));
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (_e, g) => {
      if (g.dx < -50) go(1);
      else if (g.dx > 50) go(-1);
    },
  });

  return (
    <Screen title="絵日記" onBack={back}>
      <CatBadge cat={cat} />
      <View {...pan.panHandlers} style={{ backgroundColor: c.surface, borderWidth: 2, borderColor: c.border, borderTopLeftRadius: 8, borderBottomLeftRadius: 8, borderTopRightRadius: 24, borderBottomRightRadius: 24, padding: 18, marginTop: 12 }}>
        <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: z.title, color: c.text }}>
          {m}月{d}日<Text style={{ fontFamily: fonts.body, fontSize: z.body, color: c.textSub }}>　{wd}曜日</Text>
        </Text>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginTop: 10 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {w > 0 ? (
            <View>
              <SvgXml xml={xml} width={w} height={(w * 144) / 200} />
              <View style={{ position: 'absolute', left: w * 0.07, bottom: w * 0.08, flexDirection: 'row', gap: 4 }}>
                {kinds.map((k) => (
                  <SvgXml key={k} xml={artXml(k, { dark })} width={22} height={22} />
                ))}
              </View>
            </View>
          ) : null}
        </View>
        {/* 読み上げ用：何を記録したか（事実だけ） */}
        <T small sub style={{ marginTop: 8 }}>{kinds.map((k) => KIND_LABEL[k]).join('・')}</T>
        {page.memos.map((mm, j) => (
          <T key={j} style={{ marginTop: 8 }}>{mm}</T>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
        <PageButton label="‹" a11y="前のページ（前の日）" disabled={i >= pages.length - 1} onPress={() => go(1)} />
        <PageButton label="›" a11y="次のページ（あとの日）" disabled={i <= 0} onPress={() => go(-1)} />
      </View>
    </Screen>
  );
}

const KIND_LABEL: Record<string, string> = { item_food: '食べた量', item_water: 'お水', item_toilet: 'トイレ', item_energy: '元気さ', item_fluid: '補液', item_med: 'お薬' };

function PageButton({ label, a11y, onPress, disabled }: { label: string; a11y: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} disabled={disabled} onPress={onPress} style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: c.borderStrong, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }}>
      <Text style={{ fontSize: 24, color: c.text }}>{label}</Text>
    </Pressable>
  );
}
