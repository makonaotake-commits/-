// 体調の答えの絵と短い言葉（体調の記録の3枚カードと、猫の部屋の答えのシートで共通に使う）
import React from 'react';
import Svg, { Circle } from 'react-native-svg';
import { AnswerArt, Art } from '../art/Art';
import { useColors } from '../config/useTheme';
import type { FurColor } from '../data/store';

// 選択肢の絵（量・しぐさを形で見せる。良し悪しの色は付けない）
// 答えの絵はペルシャの清書（ロシアン OK 4d7b192）。お水はしずくの「数」（大きさだと「大きいほどよい」と読まれやすい）。絵の下の言葉と「いつもとくらべて」は必ず残す。
// 食欲は「食べた量」＝ひと口の山の数。器の残りの絵にはしない（空の器が「全部食べた」と読まれるため。ロシアン T-3）
export const PIC_APPETITE = {
  none: <AnswerArt kind="food" level={0} />,
  less: <AnswerArt kind="food" level={1} />,
  usual: <AnswerArt kind="food" level={2} />,
  more: <AnswerArt kind="food" level={3} />,
};
export const PIC_WATER = {
  less: <AnswerArt kind="water" level={1} />,
  usual: <AnswerArt kind="water" level={2} />,
  more: <AnswerArt kind="water" level={3} />,
};
export const picEnergy = (fur: FurColor) => ({
  less: <Art name="pose_loaf" width={84} fur={fur} />,
  usual: <Art name="pose_sit" width={84} fur={fur} />,
  more: <Art name="pose_stretch" width={84} fur={fur} />,
});
export const PIC_CLUMP = {
  small: <ClumpDot r={4} />,
  usual: <ClumpDot r={7} />,
  large: <ClumpDot r={10} />,
};
function ClumpDot({ r }: { r: number }) {
  const c = useColors();
  return (
    <Svg width={40} height={40} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={r} fill={c.primaryTint} stroke={c.text} strokeWidth={1.8} />
    </Svg>
  );
}

// 丸の下に出す短い言葉（質問に「いつもとくらべて」を入れたので短くできる。記録とレポートの言葉は変えない）
export const SHORT_APPETITE: Record<string, string> = { none: '食べなかった', less: '少ない', usual: 'いつもくらい', more: '多い' };
export const SHORT_ENERGY: Record<string, string> = { less: '静か', usual: 'いつもくらい', more: '活発' };
export function short<V extends string>(opts: readonly { v: V; label: string }[], map: Record<string, string>) {
  return opts.map((o) => ({ v: o.v, label: map[o.v] ?? o.label }));
}

