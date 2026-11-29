// 鈴の音と振動（F-44・F-47）。設定がオンのときだけ。演出を控えめにする（F-30）・OS の動きを減らす設定・夜間（22時〜7時）では鳴らさない。
// 音は端末の消音・マナーモードに従う（iOS：playsInSilentMode を false のまま）。音の素材は自作の合成音（assets/sounds/bell.wav）。
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let player: AudioPlayer | null = null;
let modeSet = false;

function quietTime(d = new Date()) {
  const h = d.getHours();
  return h >= 22 || h < 7;
}

export type FeelOptions = { enabled: boolean; quiet: boolean };

/** 記録したときの鈴（短く小さく1回） */
export async function bell({ enabled, quiet }: FeelOptions) {
  if (!enabled || quiet || quietTime()) return;
  try {
    if (!modeSet) {
      await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' } as never);
      modeSet = true;
    }
    if (!player) {
      player = createAudioPlayer(require('../../assets/sounds/bell.wav'));
      player.volume = 0.5;
    }
    player.seekTo(0);
    player.play();
  } catch {
    // 鳴らせなくても記録には関係しない
  }
}

/** なでたときの、ごろごろの振動（いつも同じ弱さ） */
export function purr({ enabled, quiet }: FeelOptions) {
  if (!enabled || quiet || Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}
