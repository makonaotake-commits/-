# ねこと、ゆっくり（アプリ・試作）— マンチカン担当

iPhone で開く手順：[EXPO_GO.md](EXPO_GO.md)／アカウントができたあとの手順：[EAS_SETUP.md](EAS_SETUP.md)

React Native ＋ Expo（TypeScript）。今は「タップできる試作」の段階です。

- 試作（ブラウザ版）：https://claude.ai/artifact/V7JqhUfoTPy25hUZmrA2k4 （非公開。共有はページの共有メニューから）
- 記録はブラウザの中（端末内）だけに保存します。外部には何も送りません。フォントもページに埋め込んでいて、外部からは読み込みません。

## 入っている画面
| 画面 | 要件 |
|---|---|
| ホーム（猫の切り替え・今日のケア予定・今日つけた記録） | S-03、F-02 |
| 体調を記録する | S-04、F-03 |
| 補液を記録する（量・部位・輸液の名前・様子・リマインダー設定） | S-05、F-04、F-06 |
| お薬を記録する（自宅で与えたお薬／病院での処置） | S-06、F-05 |
| お薬リスト・時刻の設定（候補は2文字以上で表示） | S-07、F-05、F-06、F-26 |
| 獣医師に見せるレポート（一覧・体重グラフ） | S-09、F-07、F-12 |
| はじめに（3画面・同意） | S-01、F-01 |
| 振り返り（カレンダーと葉っぱ・その日の記録を直す・消す・体重の推移 1か月／3か月／全期間） | S-08、F-08、F-12、F-29 |
| 猫のプロフィール（名前・生まれた年・メモ・次の通院日・お休み・一覧から外す） | S-10、F-02、F-10、F-13 |
| 一覧から外した猫（記録を見る・一覧に戻す） | S-11、F-10 |
| 記録の書き出し（CSV） | F-09 |
| 設定（文字の大きさ・明るさ・演出を控えめにする・毛色・夜間の通知・通知の内容を隠す・すべて消す・集計のオンオフ・利用のまとめ・ライセンス） | S-12、F-11、F-24、F-28、F-30 |

## 差し替えやすくしてある場所
| ファイル | 中身 |
|---|---|
| `src/config/theme.ts` | 配色（明るい・暗い）・フォント・文字の大きさ。`docs/brand/ui_style_guide.md` v1.0 の値 |
| `src/components/Marks.tsx` | 線画の部品（しおりの目印・葉っぱ・案内役の猫）。いまはラフ |
| `src/components/HomeScene.tsx` | ホームの上の演出の仮の入れ物 |
| `src/config/vetValues.ts` | 獣医師が決める値（補液量の確認を出す境目・体重グラフの縦軸の最小幅・部位の選択肢・輸液名の候補） |
| `src/config/labels.ts` | 画面の言葉（ロシアンのレビュー前の仮） |
| `src/data/drugs.ts` | 薬の候補リスト（`drug_list_draft.md` v0.3。動物用の確認済み11件は `verified: true`。人体用・レンジアレンは試作用の仮データ） |

## 使っているライブラリ（SDK 一覧のたたき台。NFR-PRV-05）
| 名前 | 目的 | 外部に送る情報 |
|---|---|---|
| expo / react-native / react-native-web | アプリの土台 | なし |
| @react-native-async-storage/async-storage | 端末内への保存 | なし |
| expo-dev-client | 開発用ビルド（実機の確認用。製品版の動きには関わらない） | なし |
| expo-notifications | リマインダーのローカル通知（端末の中だけで予約。プッシュ配信サービスは使わない） | なし |
| react-native-svg | 体重グラフ・線画 | なし |
| expo-haptics | 猫をなでたときの弱い振動（設定でオン・初期値オフ） | なし |
| expo-audio | 記録したときの鈴の音（自作の音。設定でオン・初期値オフ。マイクは使わない） | なし |
| expo-file-system | バックアップファイルを端末の中に一時的に作る（F-09） | なし |
| expo-document-picker | バックアップから戻すときに、飼い主さんがファイルを選ぶ（OS のファイル選択。写真・保存領域の権限は使わない） | なし |
| react-native-safe-area-context / expo-status-bar | 画面の端の調整 | なし |
| expo-font ＋ @expo-google-fonts/zen-maru-gothic・biz-udpgothic | フォントをアプリに同梱（OFL 1.1）。Web 版は `scripts/web-fonts.py` で文字を絞ってページに埋め込む | なし（外部から読み込まない） |

分析・クラッシュ報告の SDK はまだ入れていません。

### 分析 SDK（決定：入れる・初期値オン・記録の種類は送らない）の選び方（案・未確定）
| 条件 | 内容 |
|---|---|
| 結び付けない | 広告 ID・端末 ID・ほかのアプリのデータと結び付けないもの（結び付ける機能があれば無効にできるもの） |
| 送るもの | 画面を開いた・記録を保存した、などの件数だけ。記録の種類・値・お薬の名前・メモ・猫の名前は送らない |
| クラッシュ報告 | 記録の内容（値・お薬の名前・メモ・猫の名前など）を入れない設定にできること |
| 記録のお知らせ（F-27） | お知らせが出たかどうかは、分析のイベントとして送らない |
| オフにできる | 設定画面のスイッチでオフにすると、何も送らない（NFR-PRV-08・12） |
| 一覧に書くこと | 名前・目的・提供者・送る情報・送信先（国）（NFR-PRV-05） |

候補（**推測。仕様・送信先・規約は未確認**）：Aptabase（端末 ID を使わない設計とされる）、自前の集計（送信先を自分たちで決められる）。候補を絞ったら、ロシアンの確認を通してから入れます。

ロシアンのレビュー（`docs/compliance/review_2026-11-12_app_prototype.md`）を受けた製品版の方針：
- フォントはアプリに同梱し、Google Fonts からは読み込まない（対応済み。Web 版もページに埋め込み）。
- リマインダーなどの通知は、端末内のローカル通知で出す。外部のプッシュ配信サービスは使わない。
- 分析 SDK・クラッシュ報告・Expo の更新配信を使う場合は、この一覧に追加して、ロシアンの確認を通す。

## 権限の確認（NFR-PRV-19。2026-11-29、`expo prebuild` の結果で確認）
- 2026-12-07：expo-file-system・expo-document-picker を入れたあとも、権限は増えていない（prebuild で確認。iCloud の設定も入らない）。
- Android（AndroidManifest.xml に残る権限）：INTERNET・POST_NOTIFICATIONS・RECEIVE_BOOT_COMPLETED・VIBRATE（なでたときの振動）・MODIFY_AUDIO_SETTINGS（鈴の音。expo-audio）だけ。
- 止めている権限（`app.json` の blockedPermissions）：カメラ・マイク（RECORD_AUDIO）・位置情報・写真と動画（READ_MEDIA_IMAGES・READ_MEDIA_VIDEO・READ_MEDIA_VISUAL_USER_SELECTED）・端末の保存領域（READ/WRITE_EXTERNAL_STORAGE）・ほかのアプリの上に重ねる表示（SYSTEM_ALERT_WINDOW）。
- iOS（Info.plist の使用目的の説明）：カメラ・写真・マイクはなし。NSLocalNetworkUsageDescription は開発用ビルド（expo-dev-client）が入れるもの。製品版のビルドで消えるかは、EAS で作ったときに確かめる（**未確認**）。
- expo-audio は、マイク・バックグラウンド再生を使わない設定（app.json の plugins）。
- 第2弾で写真（F-46）・声（F-43）を入れるときに、ロシアンの確認を通してから外す。

## 製品版の前に外すもの
- 「サンプルの記録を入れる」ボタン（実在の製品名を使っているため）。ストア画像・Instagram・LP に使う画面では「お薬A」のような架空の名前にする。
- 薬の候補リストの「要確認」の行（`verified: false`）。製品版の第1弾に入れるのは、動物用の確認済み11件だけ（v0.4）。
- 「このアプリについて」の「運営者・収益源の開示、利用規約、プライバシーポリシーは準備中です。」の行：開示文・利用規約・プライバシーポリシーをそろえて差し替える（ロシアン 2026-12-01）。
- 「（メールアドレスは準備中です）」：運営用メールが決まったら `src/config/about.ts` の CONTACT_EMAIL に入れ、押すとメールを開くボタンにする（ロシアン 2026-12-01）。
- 輸液名の候補（`vetValues.ts` の `FLUID_NAME_CANDIDATES`）は **全部外す**。第1弾の輸液名は自由入力＋前に入力した名前の補完だけ（ロシアン T-2）。外したら、輸液の欄の候補リストの説明文（candidateListNote）も外す。

## 作り方（開発者向け）
```
npm install
npm run web        # 手元で開く
npm run build:web  # dist/prototype.html（1ファイル）を作る。pip install fonttools brotli が必要
node scripts/wrap-artifact.js  # 公開用の1つの HTML 文書 dist/index.html にする
npm run typecheck
npm run test:unit   # 単体テスト（保存データの移し替えなど）
npm run test:e2e    # 画面テスト（build:web のあと。Playwright と Chromium が必要。画面写真は tests/e2e/shots/）
```
