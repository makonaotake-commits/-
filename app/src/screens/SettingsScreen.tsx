import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { fonts } from '../config/theme';
import { useColors, useSizes } from '../config/useTheme';
import { Art } from '../art/Art';
import { CalendarLeaf, FUR_OPTIONS, NoticeMark } from '../components/Marks';
import { ConfirmBox, Screen } from '../components/Screen';
import { Button, Card, Choice, Field, H, Input, Note, T } from '../components/ui';
import { TEXT } from '../config/labels';
import { DRUG_LIST_VERSION } from '../data/drugs';
import { ABOUT_TEXT, CONTACT_EMAIL, CORRECTIONS } from '../config/about';
import { LICENSES } from '../data/licenses';
import { dailyNoticeStopped } from '../notifications/plan';
import { Data, emptyData, nowParts, sampleData, Settings, toDateStr, useStore } from '../data/store';
import type { Route } from '../../App';
import { backupFileName, makeBackup, parseBackup } from '../backup/format';
import { pickBackupFile, saveBackupFile } from '../backup/io';

function validTime(t: string) {
  const m = /^(\d{1,2})[:：](\d{2})$/.exec(t.trim().normalize('NFKC'));
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return undefined;
  return `${Number(m[1]) < 10 ? '0' + Number(m[1]) : m[1]}:${m[2]}`;
}

export function SettingsScreen({ go, openSection }: { go: (r: Route) => void; openSection?: string }) {
  const { data, update, replaceAll, restoreAll } = useStore();
  const colors = useColors();
  const sizes = useSizes();
  // バックアップ（F-09）：読み込む前に、置き換えてよいかを確かめる
  const [restoring, setRestoring] = useState<{ data: Data; cats: number; records: number }>();
  const [backupMsg, setBackupMsg] = useState<string>();
  const exportBackup = async () => {
    setBackupMsg(undefined);
    try {
      await saveBackupFile(backupFileName(), makeBackup(data));
    } catch {
      setBackupMsg('書き出せませんでした。もう一度ためしてみてくださいね。');
    }
  };
  const importBackup = async () => {
    setBackupMsg(undefined);
    try {
      const text = await pickBackupFile();
      if (text === undefined) return;
      const r = parseBackup(text);
      if (!r.ok) setBackupMsg(r.reason);
      else setRestoring({ data: r.data, cats: r.cats, records: r.records });
    } catch {
      setBackupMsg('ファイルを読めませんでした。');
    }
  };
  const st = data.settings;
  const [openLicense, setOpenLicense] = useState<string>();
  // 開いている項目（1つだけ開く。画面は切りかえない）
  const [open, setOpen] = useState<string | undefined>(openSection);
  const [confirmClear, setConfirmClear] = useState(false);
  const [qStart, setQStart] = useState(st.quietHours.start);
  const [qEnd, setQEnd] = useState(st.quietHours.end);
  const set = (patch: Partial<Settings>) => update((x) => ({ ...x, settings: { ...x.settings, ...patch } }));

  // 利用のまとめ（F-28）：この1か月の件数を事実として出すだけ。目標・連続日数・比較・色は出さない
  const since = (() => {
    const d = new Date(nowParts().date + 'T00:00:00');
    d.setDate(d.getDate() - 29);
    return toDateStr(d);
  })();
  const activeIds = new Set(data.cats.filter((c) => !c.archived).map((c) => c.id));
  const inMonth = <X extends { catId: string; date: string }>(xs: X[]) => xs.filter((x) => activeIds.has(x.catId) && x.date >= since);
  const recordDays = new Set([...inMonth(data.conditions), ...inMonth(data.fluids), ...inMonth(data.medRecords)].map((x) => x.date)).size;
  const fluidCount = inMonth(data.fluids).length;
  const medCount = inMonth(data.medRecords).filter((m) => m.kind !== 'hospital').length;
  const reportCount = data.usage.reportOpens.filter((t) => t.slice(0, 10) >= since).length;
  const archivedCount = data.cats.filter((c) => c.archived).length;

  return (
    <Screen title="設定">
      <Section id="見やすさ" title="見やすさ" summary={`文字：${{ normal: '標準', large: '大', xlarge: '特大' }[st.textSize]}・${{ system: '端末に合わせる', light: '明るい表示', dark: '暗い表示' }[st.appearance]}`} open={open} setOpen={setOpen}>
        <Field label="文字の大きさ">
          <Choice
            options={[
              { v: 'normal', label: '標準' },
              { v: 'large', label: '大' },
              { v: 'xlarge', label: '特大' },
            ]}
            value={st.textSize}
            onChange={(v) => v && set({ textSize: v })}
          />
        </Field>
        <Field label="表示の明るさ">
          <Choice
            options={[
              { v: 'system', label: '端末に合わせる' },
              { v: 'light', label: '明るい表示' },
              { v: 'dark', label: '暗い表示' },
            ]}
            value={st.appearance}
            onChange={(v) => v && set({ appearance: v })}
          />
        </Field>
        <Field label="演出を控えめにする" more="オンにすると、季節・時間帯の日だまり・しぐさの切りかえと、記録したときの動きをすべて止めて、静かな絵1枚だけにします。端末の「視差効果を減らす」がオンのときも、同じ表示になります。">
          <Choice
            options={[
              { v: 'off', label: 'オフ' },
              { v: 'on', label: 'オン（控えめにする）' },
            ]}
            value={st.calmMotion ? 'on' : 'off'}
            onChange={(v) => v && set({ calmMotion: v === 'on' })}
          />
        </Field>
        <Field label="体調の記録の入り口" more="「猫さんの部屋」は、ホームの部屋の器・水飲み・トイレ・猫さんをさわって記録します。「カード」は、今までの3枚のカードで記録します。演出を控えめにするがオンのときは、いつもカードになります。">
          <Choice
            options={[
              { v: 'room', label: '猫さんの部屋' },
              { v: 'cards', label: 'カード' },
            ]}
            value={st.homeEntry}
            onChange={(v) => v && set({ homeEntry: v })}
          />
        </Field>
        <Field label="案内役の猫さんの質問" more="猫さんの部屋の下で、案内役の猫さんが体調の項目をひとつずつたずねます。「とばす」で次の質問へ、「きょうはここまで」で閉じられます。">
          <Choice
            options={[
              { v: 'on', label: 'オン' },
              { v: 'off', label: 'オフ' },
            ]}
            value={st.talk ? 'on' : 'off'}
            onChange={(v) => v && set({ talk: v === 'on' })}
          />
        </Field>
        <Field label="鈴の音と振動" more="記録したときに小さな鈴の音、猫さんをなでたときに弱い振動。端末の消音・マナーモードに従い、夜（22時〜7時）は鳴らしません。演出を控えめにするがオンのときも、鳴らしません。">
          <Choice
            options={[
              { v: 'off', label: 'オフ' },
              { v: 'on', label: 'オン' },
            ]}
            value={st.soundHaptics ? 'on' : 'off'}
            onChange={(v) => v && set({ soundHaptics: v === 'on' })}
          />
        </Field>
        <Field label="案内役の猫さんの毛色" more="いつでも変えられます。初期値は「しろ」です。">
          <View style={{ flexDirection: 'row', marginBottom: 8 }}>
            <Art name="guide_peek" width={96} fur={st.guideFur} />
          </View>
          <Choice options={FUR_OPTIONS} value={st.guideFur} onChange={(v) => v && set({ guideFur: v })} />
          {st.guideFur !== 'white' ? <Button kind="quiet" label="初期値（しろ）に戻す" onPress={() => set({ guideFur: 'white' })} style={{ alignSelf: 'flex-start' }} /> : null}
        </Field>
      </Section>

      <Section id="記録" title="記録" summary={st.draftFromPrevious ? '前回の内容から始める：オン' : '前回の内容から始める：オフ'} open={open} setOpen={setOpen}>
        <Field label="体調の記録を、前回の内容から始める" more="体調の記録を開いたときに、前回の内容（体重を除く）を下書きとして入れます。点線の項目が前回の内容で、保存するまで記録されません。直さずに保存した項目は、レポートで ※ が付きます。">
          <Choice
            options={[
              { v: 'on', label: 'オン' },
              { v: 'off', label: 'オフ' },
            ]}
            value={st.draftFromPrevious ? 'on' : 'off'}
            onChange={(v) => v && set({ draftFromPrevious: v === 'on' })}
          />
        </Field>
      </Section>

      <Section id="通知" title="通知" summary={`今日の記録のお知らせ：${st.dailyNotice.enabled ? 'オン' : 'オフ'}・通院日の前日：${st.visitNotice.enabled ? 'オン' : 'オフ'}`} open={open} setOpen={setOpen}>
        <Note>ブラウザの試作では、通知は鳴りません。ここで決めた内容は、iPhone 版の通知で使います。</Note>
        <Field label="今日の記録のお知らせ" more="その日の体調の記録がない猫さんについて、決めた時刻に1回だけお知らせします。同じ子に3日続けて記録がなかったときは、記録されるまでお知らせを止めます。">
          <Choice
            options={[
              { v: 'off', label: '使わない' },
              { v: 'on', label: '使う' },
            ]}
            value={st.dailyNotice.enabled ? 'on' : 'off'}
            onChange={(v) => v && set({ dailyNotice: { ...st.dailyNotice, enabled: v === 'on' } })}
          />
          {st.dailyNotice.enabled ? (
            <View style={{ marginTop: 8 }}>
              <TimeField value={st.dailyNotice.time} onChange={(t) => set({ dailyNotice: { ...st.dailyNotice, time: t } })} />
              {data.cats
                .filter((c) => !c.archived && !c.paused && dailyNoticeStopped(data, c.id, nowParts().date))
                .map((c) => (
                  <T key={c.id} small sub>
                    {c.name}ちゃんへのお知らせは、記録されるまでお休みしています。
                  </T>
                ))}
            </View>
          ) : null}
        </Field>
        <Field label="予定のお知らせ（通院日の前日）" more="猫さんのプロフィールで登録した通院日の前日にお知らせします。">
          <Choice
            options={[
              { v: 'on', label: '使う' },
              { v: 'off', label: '使わない' },
            ]}
            value={st.visitNotice.enabled ? 'on' : 'off'}
            onChange={(v) => v && set({ visitNotice: { ...st.visitNotice, enabled: v === 'on' } })}
          />
          {st.visitNotice.enabled ? (
            <View style={{ marginTop: 8 }}>
              <TimeField value={st.visitNotice.time} onChange={(t) => set({ visitNotice: { ...st.visitNotice, time: t } })} />
            </View>
          ) : null}
        </Field>
        <Field label="夜間に通知を鳴らさない">
          <Choice
            options={[
              { v: 'off', label: '使わない' },
              { v: 'on', label: '使う' },
            ]}
            value={st.quietHours.enabled ? 'on' : 'off'}
            onChange={(v) => v && set({ quietHours: { ...st.quietHours, enabled: v === 'on' } })}
          />
          {st.quietHours.enabled ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <Input
                value={qStart}
                onChangeText={setQStart}
                onBlur={() => {
                  const t = validTime(qStart);
                  if (t) set({ quietHours: { ...st.quietHours, start: t } });
                  setQStart(t ?? st.quietHours.start);
                }}
                style={{ width: 110 }}
              />
              <T>から</T>
              <Input
                value={qEnd}
                onChangeText={setQEnd}
                onBlur={() => {
                  const t = validTime(qEnd);
                  if (t) set({ quietHours: { ...st.quietHours, end: t } });
                  setQEnd(t ?? st.quietHours.end);
                }}
                style={{ width: 110 }}
              />
              <T>まで</T>
            </View>
          ) : null}
        </Field>
        <Field label="通知の内容を隠す" more="オンにすると、ロック画面には「ケアの時間です」だけを出し、猫さんの名前やお薬・補液の内容を出しません。">
          <Choice
            options={[
              { v: 'off', label: 'オフ' },
              { v: 'on', label: 'オン（隠す）' },
            ]}
            value={st.hideNotificationContent ? 'on' : 'off'}
            onChange={(v) => v && set({ hideNotificationContent: v === 'on' })}
          />
        </Field>
      </Section>

      <Section id="記録のお知らせ" title="記録のお知らせ" summary={data.notices.enabled ? `使っています（条件 ${data.notices.conditions.length}件）` : '使っていません'} open={open} setOpen={setOpen}>
        <T small sub>いまは{data.notices.enabled ? `使っています（条件 ${data.notices.conditions.length}件）` : '使っていません'}。</T>
        <Button kind="secondary" label="記録のお知らせの設定" onPress={() => go({ name: 'notices' })} />
      </Section>

      <Section id="猫さん" title="猫さん" summary={archivedCount ? `一覧から外した猫さん：${archivedCount}匹` : '一覧から外した猫さんはいません'} open={open} setOpen={setOpen}>
        <Button kind="secondary" label={`一覧から外した猫さん${archivedCount ? `（${archivedCount}匹）` : ''}`} onPress={() => go({ name: 'archivedCats' })} />
      </Section>

      <Section id="記録のデータ" title="記録のデータ" summary={'バックアップ・書き出し・すべて消す・集計の送信'} open={open} setOpen={setOpen}>
        <T bold style={{ marginTop: 4 }}>バックアップ</T>
        <T small>{TEXT.backupWhy}</T>
        <T small sub style={{ marginTop: 4 }}>{TEXT.backupExportNote}</T>
        <Button kind="secondary" label="バックアップを書き出す" onPress={exportBackup} />
        <Button kind="secondary" label="バックアップから戻す" onPress={importBackup} />
        {backupMsg ? <T small>{backupMsg}</T> : null}
        {restoring ? (
          <>
          <ConfirmBox
            message={TEXT.backupImportConfirm(restoring.cats, restoring.records)}
            yes="置き換える"
            no="やめる"
            onYes={() => {
              restoreAll(restoring.data);
              setRestoring(undefined);
              setBackupMsg(TEXT.backupRestored);
            }}
            onNo={() => setRestoring(undefined)}
          />
          {/* 置き換えの確認の下に、先に書き出すボタン（取り戻せない記録を失わないため。ロシアン B-3） */}
          <T small>{TEXT.backupBeforeRestore}</T>
          <Button kind="secondary" label="今の記録を先に書き出す" onPress={exportBackup} />
          </>
        ) : null}
        <T bold style={{ marginTop: 12 }}>そのほか</T>
        <Button kind="secondary" label="記録を書き出す（CSV）" onPress={() => go({ name: 'export' })} />
        <Button kind="secondary" label="すべての記録を消す" onPress={() => setConfirmClear(true)} />
        {confirmClear ? (
          <ConfirmBox
            message="この端末に保存した、すべての猫さんと記録を消しますか？消した記録は元に戻せません。"
            yes="すべて消す"
            no="消さない"
            onYes={() => {
              replaceAll(emptyData);
              setConfirmClear(false);
            }}
            onNo={() => setConfirmClear(false)}
          />
        ) : null}
        <Field label="使われ方の集計を送る（仮）" hint="記録の中身は送りません。いつでもオフにできます。" more="アプリを開いた回数、記録を保存した件数、レポートを作った回数などの集計だけを送ります。記録の中身（値・お薬の名前・メモ・猫さんの名前）や記録の種類は送りません。いつでもオフにできます。※ 試作では、送る仕組みはまだ入っていません。">
          <Choice
            options={[
              { v: 'on', label: 'オン' },
              { v: 'off', label: 'オフ' },
            ]}
            value={st.analytics ? 'on' : 'off'}
            onChange={(v) => v && set({ analytics: v === 'on' })}
          />
        </Field>
      </Section>

      <Section id="利用のまとめ" title="利用のまとめ" summary={`この1か月に記録した日：${recordDays}日`} open={open} setOpen={setOpen}>
        <T small sub>この1か月（この端末の中で数えた件数）</T>
        <T>記録した日：{recordDays}日</T>
        <T>補液の記録：{fluidCount}回</T>
        <T>お薬の記録（自宅）：{medCount}回</T>
        <T>レポートを作った回数：{reportCount}回</T>
      </Section>



      <Section id="このアプリについて" title="このアプリについて" summary={'監修・窓口・訂正の履歴など'} open={open} setOpen={setOpen}>
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <Art name="logo_mark" width={120} />
          <T bold style={{ marginTop: 8 }}>ねこと、ゆっくり</T>
        </View>
        <T small>{ABOUT_TEXT.supervisor}</T>
        <T small sub>{ABOUT_TEXT.pending}</T>
        <T bold style={{ marginTop: 12 }}>{ABOUT_TEXT.contactTitle}</T>
        <T small>{ABOUT_TEXT.contact}</T>
        {CONTACT_EMAIL ? (
          <>
            {/* アドレスは文字でも見せる（長押しでコピーできる）。メールのアプリが開けないときにも困らないように */}
            {/* mailto にはアドレスだけを渡す。件名・本文に記録や猫さんの名前を自動で入れない（ロシアン 2027-01-01） */}
            <Text selectable style={{ fontFamily: fonts.bodyBold, fontSize: sizes.body, color: colors.text, marginTop: 4 }}>{CONTACT_EMAIL}</Text>
            <Button kind="quiet" label={ABOUT_TEXT.contactWrite} onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})} style={{ alignSelf: 'flex-start' }} />
          </>
        ) : (
          <T small sub>{ABOUT_TEXT.contactPending}</T>
        )}
        <T small bold>{ABOUT_TEXT.urgent}</T>
        <T bold style={{ marginTop: 12 }}>{ABOUT_TEXT.historyTitle}</T>
        {CORRECTIONS.length === 0 ? (
          <T small sub>{ABOUT_TEXT.historyEmpty}</T>
        ) : (
          CORRECTIONS.map((c, i) => (
            <T small key={i}>
              {c.date}　{c.text}
            </T>
          ))
        )}
        <T small sub style={{ marginTop: 8 }}>お薬の名前の候補について：{TEXT.candidateAbout}（候補リスト：{DRUG_LIST_VERSION}）</T>
        <T small>{TEXT.vetFirst}</T>
      </Section>

      <Section id="ライセンス" title="ライセンス" summary={'フォントのライセンス'} open={open} setOpen={setOpen}>
        <T small sub>このアプリは、次のフォントを SIL Open Font License 1.1 のもとで使っています。</T>
        {LICENSES.map((l) => (
          <View key={l.name}>
            <Button kind="secondary" label={openLicense === l.name ? `${l.name}（閉じる）` : l.name} onPress={() => setOpenLicense(openLicense === l.name ? undefined : l.name)} />
            {openLicense === l.name ? <T small>{l.text}</T> : null}
          </View>
        ))}
      </Section>

      <Section id="試作用" title="試作用" summary={'サンプルの記録・はじめに'} open={open} setOpen={setOpen}>
        <T small sub>{TEXT.prototypeNote}</T>
        <Button kind="secondary" label="サンプルの記録に入れ替える" onPress={() => replaceAll(sampleData())} />
        <Button kind="secondary" label="「はじめに」をもう一度見る" onPress={() => set({ onboarded: false })} />
      </Section>
      <T small sub style={{ marginTop: 16 }}>{TEXT.emergency}</T>
    </Screen>
  );
}

/** 時刻の入力（「8:00」のように入れる） */
function TimeField({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <T>時刻</T>
      <Input
        value={text}
        onChangeText={setText}
        onBlur={() => {
          const t = validTime(text);
          if (t) onChange(t);
          setText(t ?? value);
        }}
        style={{ width: 110 }}
      />
    </View>
  );
}

/** 設定の1項目：ふだんは1行（題と今の状態）。押すと、その場で中身が開く */
function Section({ id, title, summary, open, setOpen, children }: { id: string; title: string; summary: React.ReactNode; open?: string; setOpen: (v?: string) => void; children: React.ReactNode }) {
  const c = useColors();
  const z = useSizes();
  const on = open === id;
  return (
    <View style={{ borderBottomWidth: 1, borderColor: c.border }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setOpen(on ? undefined : id)} style={{ minHeight: 64, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: z.heading, lineHeight: z.heading * 1.4, color: c.text }}>
            {title}
          </Text>
          <T small sub>{summary}</T>
        </View>
        <T sub>{on ? '▴' : '▾'}</T>
      </Pressable>
      {on ? <Card>{children}</Card> : null}
    </View>
  );
}
