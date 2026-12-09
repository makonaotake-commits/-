// 画面の言葉（仮）。ロシアンのレビュー前の試作用の文言です。
// 選択肢の言葉は F-03 の案（Q-06 で「案でOK」）に合わせています。評価語（良い・悪い）は使いません。

export const APPETITE = [
  { v: 'none', label: '食べなかった' },
  { v: 'less', label: 'いつもより少ない' },
  { v: 'usual', label: 'いつもくらい' },
  { v: 'more', label: 'いつもより多い' },
] as const;

export const WATER = [
  { v: 'less', label: '少ない' },
  { v: 'usual', label: 'いつもくらい' },
  { v: 'more', label: '多い' },
] as const;

export const ENERGY = [
  { v: 'less', label: 'いつもより静か' },
  { v: 'usual', label: 'いつもくらい' },
  { v: 'more', label: 'いつもより活発' },
] as const;

export const URINE_CLUMP = [
  { v: 'small', label: '小さめ' },
  { v: 'usual', label: 'いつもくらい' },
  { v: 'large', label: '大きめ' },
] as const;

export const STOOL_STATE = [
  { v: 'hard', label: 'かたい' },
  { v: 'normal', label: 'ふつう' },
  { v: 'soft', label: 'やわらかい' },
] as const;

export const FLUID_STATE = [
  { v: 'smooth', label: 'スムーズ' },
  { v: 'bitReluctant', label: '少し嫌がった' },
  { v: 'stopped', label: '途中でやめた' },
] as const;

export const MED_RESULT = [
  { v: 'ok', label: '飲めた' },
  { v: 'partial', label: '一部飲めた' },
  { v: 'no', label: '飲めなかった' },
  { v: 'spit', label: '吐き出した' },
] as const;

export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function labelOf(list: readonly { v: string; label: string }[], v?: string) {
  return list.find((x) => x.v === v)?.label;
}

export const TEXT = {
  vetFirst: '治療・補液・お薬のことは、かかりつけの先生に言われたことを、いちばんにしてくださいね。',
  // 「大丈夫」「ね」は使わない（急ぐ感じを弱め、読み違えるおそれ。ロシアン T2-1）
  emergency: '急に様子が変わったときは、記録はあとまわしでかまいません。すぐに、かかりつけの動物病院に相談してください。',
  fluidAmountHint: '先生に言われた量を入れてくださいね。',
  fluidUpdateHint: '量が変わったら、新しい量を入れてくださいね。',
  medListNote: '先生から出してもらったお薬だけを記録してくださいね。人のお薬は、自己判断であげないでください。',
  // 獣医師が g・kcal と読まないように（ロシアン T-7）
  reportRelativeNote: '食べた量・飲水・元気さの言葉（いつもくらい など）は、飼い主さんが、いつもとくらべて選んだものです。飲水の mL と体重は、飼い主さんが量って入力した値です。',
  candidateNote: 'かかりつけの先生に言われたものを記録してくださいね。',
  // 候補リストの説明（ロシアン R-13。必ず表示する）
  candidateListNote: '猫への使用が承認されたお薬の一覧ではありません。お薬の使い方は、獣医師の指示に従ってください。',
  // 「このアプリについて」用の全文（04 F-26・ロシアン R-13）。画面用の短い candidateListNote とは別
  candidateAbout:
    'お薬の候補は、かかりつけの獣医師に処方されたお薬の名前を入力しやすくするためのものです。猫への使用が承認されたお薬の一覧ではありません。お薬の使い方は、獣医師の指示に従ってください。候補は名前・剤形・メーカー名だけを、五十音順に並べています。リストにないお薬は、自由に入力して記録できます。',
  reportCover:
    'このレポートは飼い主さんの記録をまとめたものです。アプリは内容の評価や判定をしていません。記録のない日・項目は「—」で示しています。',
  noRecord: '—',
  // 記録を保存したときのお知らせ（どの記録でも同じ言葉）
  saved: 'きょうの分、残しておきました',
  savedProfile: '変えておきました',
  webReminderNote:
    'ブラウザの試作では、通知は鳴りません。設定した時刻は、ホームの「今日のケア予定」に表示されます。',
  prototypeNote: 'これは試作です。記録はこのブラウザの中だけに保存され、外部には送られません。',
  // 入力の形を伝えるだけの文（2026-12-06 追加。ロシアンのレビュー待ち）
  timeFormat: '時刻は「8:30」のように入れてくださいね。',
  // 体重が前回から大きくちがうときの確認（B。打ちまちがいの確認だけ。良し悪しは言わない）。ロシアンの確認対象
  // 事実だけを書く（「ずいぶん」などの評価に響く言葉は使わない。ロシアン W-1）
  weightConfirm: (prevKg: string, prevDate: string, kg: string) => `前回（${prevDate}）は ${prevKg} kg でした。${kg} kg で保存しますか？`,
  weightConfirmYes: 'この値で保存する',
  weightConfirmNo: '入れ直す',
  // 振り返りで体重の記録がないとき（E）
  weightHowTo: '体重は、体調の記録の「体重・メモ」から入れられます。',
  // バックアップ（F-09・NFR-PRV-20）。ロシアンの確認対象
  // 事実に合わせて書く（ロシアン B-1・B-2・B-4）。第1弾はパスワードなしで確定（Q-43、2026-12-09）
  backupExportNote: 'この猫さんたちの記録と設定を、すべて1つのファイルにまとめます。ファイルにはパスワードがかかっておらず、記録やメモがそのまま読める形で入っています。ほかの人と共有している場所には置かないでくださいね。',
  backupWhy: '機種を変えるときや、スマホが壊れたときのために、ときどき書き出しておけます。保存先は、ご自分で選べます。運営者には届きません。Google ドライブやメールなどに保存したときは、そのサービスに置かれます。',
  backupImportConfirm: (cats: number, records: number) => `このファイルの記録（猫さん ${cats}匹・記録 ${records}件）で、今の記録をすべて置き換えます。今の記録は元に戻せません。`,
  backupBeforeRestore: '戻す前に、今の記録を書き出しておけます。',
  backupRestored: 'バックアップから戻しておきました',
  weightFormat: '体重は「3.45」のように、数字で入れてくださいね。',
};
