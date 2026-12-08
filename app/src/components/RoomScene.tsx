// 猫の部屋（F-39・F-44・F-45）。ペルシャの部品（viewBox 0 0 360 240）を重ねて組み立てる。
// 器・水飲み・トイレ・猫をさわると、その項目の答えが下から出る。補液・お薬・体重は今のボタンのまま（Q-42）。
// 守ること（docs/requirements/08_experience_draft.md）：
// - 部屋・猫の姿や居場所は、時間帯・季節・日付・ランダム・飼い主さんの操作だけで決める。記録の中身・有無では変えない（EX-1・EX-2）
// - なでたときの反応はいつも同じ（目を細める・しっぽを1回ゆらす・弱い振動）。なでた回数で強くしない（A-3）
// - 天気は季節に合わせたランダム。端末の天気・位置情報は使わない（E-2）
// - 器では食べる・飲む姿にせず、器の後ろにすわる（E-3）
// - 演出を控えめにする・OS の動きを減らす設定・お休み中／一覧から外した猫では、この部屋を出さない（ホームが静かな絵と3枚カードになる。EX-4・EX-5）
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { artViewBox, artXml } from '../art/Art';
import { useColors, useScheme } from '../config/useTheme';
import { purr } from '../feel/feedback';
import type { FurColor } from '../data/store';
import { AnswerSheet, SheetKind } from './AnswerSheet';
import { T } from './ui';
import { TEXT } from '../config/labels';

type SpotKey = 'bed' | 'window' | 'groom' | 'stretch' | 'shelf' | 'lookup' | 'appetite' | 'water' | 'toilet';
// 場所の点。しぐさの中身の座標で、地面の中央（60,80）をこの点に合わせ、倍率 s をかける
// （毎日ちがう姿の6つは docs/brand/assets/room_daily_spots.json、器・トイレは docs/brand/experience_assets.md）
const SPOTS: Record<SpotKey, { x: number; y: number; pose: string; s: number }> = {
  bed: { x: 72, y: 196, pose: 'cat_bed', s: 1 },
  window: { x: 72, y: 192, pose: 'pose_window', s: 1 },
  groom: { x: 72, y: 194, pose: 'cat_groom', s: 1 },
  stretch: { x: 72, y: 196, pose: 'pose_stretch', s: 0.85 },
  shelf: { x: 292, y: 96, pose: 'pose_loaf', s: 0.6 },
  lookup: { x: 223, y: 200, pose: 'cat_lookup', s: 0.75 },
  appetite: { x: 153, y: 196, pose: 'pose_sit', s: 1 },
  water: { x: 199, y: 196, pose: 'pose_sit', s: 1 },
  toilet: { x: 292, y: 194, pose: 'pose_sit', s: 1 },
};
// 毎日ちがう姿（F-45）：日付で選ぶ。具合が悪そうな姿は入れない（A-2）
const DAILY: SpotKey[] = ['bed', 'window', 'groom', 'stretch', 'shelf', 'lookup'];
const WALK = ['cat_walk', 'cat_walk2', 'cat_walk3', 'cat_walk2'];

function dayNumber(d: Date) {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}
function seasonKey(m: number) {
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
function windowArt(h: number) {
  return h >= 5 && h < 10 ? 'window_morning' : h >= 10 && h < 16 ? 'window_noon' : h >= 16 && h < 19 ? 'window_evening' : 'window_night';
}
const WEATHER: Record<string, (string | null)[]> = {
  spring: [null, null, 'weather_cloudy', 'weather_rain'],
  summer: [null, null, null, 'weather_cloudy', 'weather_rain'],
  autumn: [null, null, 'weather_cloudy', 'weather_rain'],
  winter: [null, 'weather_cloudy', 'weather_snow'],
};
function pick<T>(list: T[], seed: number) {
  return list[((seed * 9301 + 49297) % 233280) % list.length];
}

/** しっぽ（#tail）を、付け根を軸に回した SVG にする */
function rotateTail(xml: string, deg: number) {
  if (!deg) return xml;
  const m = /<g id="tail"><path d="M\s*([\d.]+)[ ,]([\d.]+)/.exec(xml);
  if (!m) return xml;
  return xml.replace('<g id="tail">', `<g id="tail" transform="rotate(${deg} ${m[1]} ${m[2]})">`);
}

export function RoomScene({ catId, catName, fur, onOpenCards, onSaved, feel }: { catId: string; catName: string; fur: FurColor; onOpenCards: () => void; onSaved: () => void; feel: boolean }) {
  const c = useColors();
  const dark = useScheme() === 'dark';
  const [w, setW] = useState(0);
  const k = w / 360;
  // 幅 360 未満の画面（iPhone SE など）では、部屋を画面の端近くまで広げて、物を小さくしすぎない
  const narrow = useWindowDimensions().width < 360;
  const now = new Date();
  const day = dayNumber(now);
  const season = seasonKey(now.getMonth() + 1);
  const weather = pick(WEATHER[season], day + 1);
  const idle: SpotKey = pick<SpotKey>(DAILY, day + 2);

  const [spot, setSpot] = useState<SpotKey>(idle);
  const [pose, setPose] = useState(SPOTS[idle].pose);
  const [flip, setFlip] = useState(false);
  const [scale, setScale] = useState(SPOTS[idle].s);
  const [squint, setSquint] = useState(false);
  const [tail, setTail] = useState(0);
  const [sheet, setSheet] = useState<SheetKind>();
  const [done, setDone] = useState(false);
  // 小さなお知らせは 0.4 秒で薄く出て、0.4 秒で薄く消える（§9-5 C）
  const doneFade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(doneFade, { toValue: done ? 1 : 0, duration: 400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
  }, [done, doneFade]);
  const pos = useRef(new Animated.ValueXY({ x: SPOTS[idle].x, y: SPOTS[idle].y })).current;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // 歩くあいだの足の運び（setInterval）と、いま実際に着いている場所
  const walkIv = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const arrived = useRef<SpotKey | undefined>(idle);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (walkIv.current) clearInterval(walkIv.current);
      pos.stopAnimation();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const later = (f: () => void, ms: number) => timers.current.push(setTimeout(f, ms));

  /** 歩き始めて、着くまでの時間（ミリ秒）を返す。歩かないときは 0 */
  const walkTo = (key: SpotKey): number => {
    if (key === spot) return 0;
    const t = SPOTS[key];
    // 歩いている途中で別の物を押したときは、今いる場所から向きを変えて歩き直す
    let cur = SPOTS[spot].x;
    let curY = SPOTS[spot].y;
    pos.stopAnimation((v) => {
      cur = v.x;
      curY = v.y;
    });
    if (walkIv.current) clearInterval(walkIv.current);
    setSpot(key);
    setFlip(t.x < cur);
    setScale(1);
    // 棚の上に着いているときだけ、まず棚の下の床に降りてから歩く
    const from = arrived.current ? SPOTS[arrived.current] : undefined;
    if (from && from.y < 150) pos.setValue({ x: from.x, y: 200 });
    arrived.current = undefined;
    let i = 0;
    setPose(WALK[0]);
    const iv = setInterval(() => {
      i = (i + 1) % WALK.length;
      setPose(WALK[i]);
    }, 400);
    walkIv.current = iv;
    // 歩く時間は距離に合わせる：部屋の端から端で 3.0 秒、近くても 1.6 秒より速くしない（ui_style_guide §9-5 A）
    const dist = Math.hypot(t.x - cur, t.y - curY);
    const duration = Math.round(Math.min(3000, Math.max(1600, (dist / 360) * 3000)));
    Animated.timing(pos, { toValue: { x: t.x, y: t.y }, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: false }).start(({ finished }) => {
      // 途中で止めたとき（別の場所へ歩き直したとき）は、着いたときの姿にしない
      if (!finished) return;
      clearInterval(iv);
      arrived.current = key;
      setFlip(false);
      setPose(t.pose);
      setScale(t.s);
    });
    return duration;
  };

  // なでる：指でこすると、いつも同じ穏やかな反応
  const petting = useRef(false);
  const petStart = () => {
    if (petting.current) return;
    petting.current = true;
    setSquint(true);
    setTail(-9);
    // しっぽは1回、1.6 秒以内（brand_guide §5-4）
    later(() => setTail(4), 800);
    later(() => setTail(0), 1600);
    purr({ enabled: feel, quiet: false });
  };
  const petEnd = () => {
    if (!petting.current) return;
    petting.current = false;
    later(() => setSquint(false), 1600);
  };
  const dist = useRef(0);
  const last = useRef({ x: 0, y: 0 });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          dist.current = 0;
          last.current = { x: 0, y: 0 };
        },
        onPanResponderMove: (_e, g) => {
          // なでた道のりを足していく（行ったり来たりの短い動きでも、なでたと分かるように）
          dist.current += Math.abs(g.dx - last.current.x) + Math.abs(g.dy - last.current.y);
          last.current = { x: g.dx, y: g.dy };
          if (dist.current > 24) petStart();
        },
        onPanResponderRelease: () => {
          if (petting.current) petEnd();
          else setSheet('energy');
        },
        onPanResponderTerminate: () => petEnd(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [feel],
  );

  const open = (kind: SheetKind, where?: SpotKey) => {
    // 猫が着いてからシートを上げる。ただし押してから 1.6 秒たったら、着いていなくても上げる（§9-5 B）
    const d = where ? walkTo(where) : 0;
    if (d > 0) later(() => setSheet(kind), Math.min(d, 1600));
    else setSheet(kind);
  };
  const saved = () => {
    onSaved();
    setDone(true);
    setSquint(true);
    later(() => setSquint(false), 1600);
    later(() => setDone(false), 4000);
  };

  const layer = (name: string) => <SvgXml key={name} xml={artXml(name, { dark })} width={w} height={240 * k} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none" />;
  const [vx, vy, vw, vh] = artViewBox(pose);
  const catXml = rotateTail(artXml(pose, { dark, fur, squint }), tail);
  const seasonVb = artViewBox('season_' + season);
  // 押せる範囲（部屋の座標）
  const hit = (x: number, y: number, ww: number, hh: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: ww * k, height: hh * k, borderRadius: 12 });
  // 猫の押せる範囲。小さく描く場所（棚の上）でも、指で押せる大きさを保つ
  // 幅・高さとも 56 以上（画面の幅が狭いときも、なでる・押すが小さくならない）。中心は猫のまま
  const hs = Math.max(scale, 0.85);
  const MIN = 56;
  const catW = Math.max(80 * hs * k, MIN);
  const catH = Math.max(64 * hs * k, MIN);
  const catLeft = Animated.add(Animated.multiply(pos.x, k), -catW / 2);
  const catTop = Animated.add(Animated.multiply(Animated.add(pos.y, -30 * hs), k), -catH / 2);

  return (
    <View style={{ marginBottom: 12, marginHorizontal: narrow ? -14 : 0 }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{ width: '100%', aspectRatio: 3 / 2, borderRadius: 24, backgroundColor: dark ? '#262019' : '#F6EEDF', borderWidth: 2, borderColor: c.border, overflow: 'hidden' }}
      >
        {w > 0 ? (
          <>
            {layer(windowArt(now.getHours()))}
            {layer('view_' + season)}
            {weather ? layer(weather) : null}
            {layer('shelf')}
            {layer('wall_picture')}
            <SvgXml xml={artXml('season_' + season, { dark })} width={30 * k} height={(30 * k * seasonVb[3]) / seasonVb[2]} style={{ position: 'absolute', left: 138 * k, top: 108 * k }} pointerEvents="none" />
            {layer('floor')}
            {layer('bed')}
            {layer('toilet_back')}
            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: Animated.multiply(Animated.add(pos.x, (vx - 60) * scale), k), top: Animated.multiply(Animated.add(pos.y, (vy - 80) * scale), k), width: vw * scale * k, height: vh * scale * k, transform: [{ scaleX: flip ? -1 : 1 }] }}>
              <SvgXml xml={catXml} width={vw * scale * k} height={vh * scale * k} />
            </Animated.View>
            {layer('bowl_food')}
            {layer('bowl_water')}
            {layer('toilet_front')}
            {/* 押せる範囲。読み上げでは、この順に「部屋の物」として読む。
                隣どうしが重ならない範囲で、幅・高さとも 60 以上（画面幅 375 で約 56pt。sizes.touch） */}
            <Pressable accessibilityRole="button" accessibilityLabel="ごはんの器（食べた量）" onPress={() => open('appetite', 'appetite')} style={hit(118, 150, 60, 62)} />
            <Pressable accessibilityRole="button" accessibilityLabel="水飲み（お水）" onPress={() => open('water', 'water')} style={hit(178, 150, 62, 62)} />
            <Pressable accessibilityRole="button" accessibilityLabel="トイレ（おしっこ・うんち）" onPress={() => open('toilet', 'toilet')} style={hit(240, 150, 106, 62)} />
            <Pressable accessibilityRole="button" accessibilityLabel="窓" onPress={() => walkTo('window')} style={hit(40, 24, 98, 100)} />
            <Pressable accessibilityRole="button" accessibilityLabel="寝床" onPress={() => walkTo('bed')} style={hit(18, 158, 100, 62)} />
            <Pressable accessibilityRole="button" accessibilityLabel="棚" onPress={() => walkTo('shelf')} style={hit(250, 56, 90, 62)} />
            <Animated.View
              {...pan.panHandlers}
              accessible
              accessibilityRole="button"
              accessibilityLabel={`${catName}（元気さ）。なでることもできます`}
              onAccessibilityTap={() => setSheet('energy')}
              style={{ position: 'absolute', left: catLeft, top: catTop, width: catW, height: catH }}
            />
          </>
        ) : null}
      </View>
      <Animated.View style={{ opacity: doneFade }}>
        <T small sub style={{ textAlign: 'center', marginTop: 6, minHeight: 22 }}>{done ? TEXT.saved : ' '}</T>
      </Animated.View>
      <AnswerSheet
        kind={sheet}
        catId={catId}
        onClose={() => setSheet(undefined)}
        onSaved={saved}
        onOpenCards={() => {
          setSheet(undefined);
          onOpenCards();
        }}
      />
    </View>
  );
}
