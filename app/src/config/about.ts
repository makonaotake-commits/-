// 「このアプリについて」（設定 S-12）の窓口と訂正の履歴（NFR-REG-08）。文言はロシアンの確認対象。
// 運営用メール（ユーザー作成 2027-01-01）。メールを開けない画面もあるので、アドレスは文字でも見せる
export const CONTACT_EMAIL: string | undefined = 'nekoto.yukkuri.app@gmail.com';

export const ABOUT_TEXT = {
  // NFR-REG-03：「獣医師監修」と単独で書かない。監修者と運営者が同じ人だと分かる形にする。外部の獣医師の確認は第1弾では書かない
  supervisor: '監修：獣医師（運営者本人）',
  pending: '運営者・収益源の開示、利用規約、プライバシーポリシーは準備中です。',
  contactTitle: '内容の誤りのご指摘',
  contact: '内容の誤りのご指摘はこちらへ（個別の猫さんのご相談にはお答えしていません）',
  contactPending: '（メールアドレスは準備中です）',
  contactWrite: 'メールを書く',
  // 窓口の近くに必ず置く（NFR-REG-08 追加。ベンガル e70ab67・ロシアン OK）
  urgent: '急ぐときは、かかりつけの動物病院へ。',
  historyTitle: '訂正の履歴',
  historyEmpty: 'まだありません。',
};

/** 内容の誤りを直したときに、日付と訂正したことを残す（新しいものを上に） */
export const CORRECTIONS: { date: string; text: string }[] = [];
