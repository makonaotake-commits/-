// はじめに（F-01・S-01）：短い3画面。文言は仮（ロシアンのレビュー対象）。
import React, { useState } from 'react';
import { View } from 'react-native';
import { Art } from '../art/Art';
import { Icon, IconName } from '../components/Icons';
import { useColors } from '../config/useTheme';
import { Screen } from '../components/Screen';
import { Button, Card, Note, T } from '../components/ui';
import { TEXT } from '../config/labels';
import { useStore } from '../data/store';

// はじめに（1枚目）で見せる「できること」。機能の事実だけを書く（効果・判定はうたわない）
const CAN_DO: { icon: IconName; title: string; sub: string }[] = [
  { icon: 'condition', title: '体調を、絵をえらぶだけで残せます', sub: 'ごはん・お水・トイレ・元気さ' },
  { icon: 'fluid', title: '補液とお薬を、決めた時間にお知らせします', sub: 'あげたら、ひとつ押すだけで残せます' },
  { icon: 'review', title: 'これまでの記録を、見返せます', sub: 'カレンダーと絵日記で' },
  { icon: 'report', title: '先生に見せるレポートを作れます', sub: '体重のグラフもいっしょに' },
];

const PAGES = [
  {
    title: 'ねこと、ゆっくり',
    body: [],
  },
  {
    title: 'このアプリがしないこと',
    body: [
      '診断や判定、治療の提案はしません。',
      '残してくれた記録を、良い・悪いで評価することもしません。',
      // 「先生」がかかりつけの獣医師のことだと、一度だけはっきり書く（ロシアン T2-3）
      'このアプリでは、かかりつけの獣医師のことを「先生」と書いています。',
      TEXT.vetFirst,
    ],
  },
  {
    title: '記録の扱い',
    body: [
      '記録は、この端末の中だけにしまっておきます。アカウントの登録はいりません。',
      '記録の内容を、広告に使うことはありません。',
      'アプリを開いた回数、記録を保存した件数、レポートを作った回数などの集計だけを送ります。記録の中身（値・お薬の名前・メモ・猫さんの名前）や記録の種類は送りません。設定で、いつでもオフにできます。',
    ],
  },
];

export function OnboardingScreen() {
  const { update, data } = useStore();
  const c = useColors();
  const [page, setPage] = useState(0);
  const p = PAGES[page];
  const last = page === PAGES.length - 1;
  const finish = () => update((x) => ({ ...x, settings: { ...x.settings, onboarded: true } }));

  return (
    <Screen title={p.title} onBack={page > 0 ? () => setPage(page - 1) : undefined}>
      <View style={{ alignItems: 'center', marginBottom: 12 }}>
        <Art name="guide_peek" width={112} fur={data.settings.guideFur} />
      </View>
      <T small sub style={{ textAlign: 'center', marginBottom: 12 }}>
        {page + 1} / {PAGES.length}
      </T>
      {page === 0 ? (
        <>
          <T style={{ textAlign: 'center', marginBottom: 20 }}>腎臓病などの猫さんとの毎日を、いっしょにゆっくり残していきましょう。</T>
          {/* 最初に「こんなことができるようになります」を見せる（ユーザー 2026-12-05）。機能の事実だけで、効果はうたわない */}
          <T bold style={{ marginBottom: 12 }}>こんなことができるようになります</T>
          {CAN_DO.map((f) => (
            <View key={f.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.border, borderRadius: 16, padding: 14, marginBottom: 10 }}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={f.icon} size={30} />
              </View>
              <View style={{ flex: 1 }}>
                <T bold>{f.title}</T>
                <T small sub>{f.sub}</T>
              </View>
            </View>
          ))}
          <View style={{ height: 12 }} />
        </>
      ) : (
        <Card>
          {p.body.map((b, i) => (
            <T key={i} style={{ marginBottom: 8 }}>
              {b}
            </T>
          ))}
        </Card>
      )}
      {last ? (
        <>
          <Note>{TEXT.emergency}</Note>
          <T small sub style={{ marginBottom: 8 }}>利用規約とプライバシーポリシーは準備中です（試作）。</T>
          <Button label="同意して始める" onPress={finish} />
        </>
      ) : (
        <Button label="次へ" onPress={() => setPage(page + 1)} />
      )}
    </Screen>
  );
}
