// ブラウザ版（dist/prototype.html）を Playwright で動かす画面テスト。
// 使い方：npm run build:web のあと npm run test:e2e（Chromium と Playwright が入っている環境で）
// 画面写真は tests/e2e/shots/ に出す（リポジトリには入れない）。
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const HTML = path.join(__dirname, '..', '..', 'dist', 'prototype.html');
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const page = fs.readFileSync(HTML, 'utf8');

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'ok  ' : 'NG  '} ${name}${detail ? '  ' + detail : ''}`);
}

async function open(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.width ?? 390, height: 844 }, colorScheme: opts.scheme ?? 'light', acceptDownloads: true });
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>' + page + '</body></html>');
  await p.waitForTimeout(900);
  return p;
}
const text = (p) => p.evaluate(() => document.body.innerText);
async function onboard(p) {
  for (const t of ['次へ', '次へ', '同意して始める']) await p.getByText(t, { exact: true }).click();
}
async function withSample(p) {
  await onboard(p);
  await p.getByText('サンプルの記録を入れる').click();
  await p.waitForTimeout(600);
}
async function tab(p, name) {
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(400);
}

(async () => {
  const browser = await chromium.launch();

  // はじめに
  {
    const p = await open(browser);
    check('はじめに：できることの一覧', (await p.getByText('こんなことができるようになります').count()) === 1);
    await onboard(p);
    check('はじめに：同意のあと猫さんの登録', (await p.getByText('まずは、猫さんのお名前を教えてください').count()) === 1);
    check('はじめに：エラーなし', p.errors.length === 0, p.errors.join(' / '));
    await p.context().close();
  }

  // 猫さんの部屋
  {
    const p = await open(browser);
    await withSample(p);
    check('部屋：器が出る', (await p.getByLabel('ごはんの器（食べた量）').count()) === 1);
    await p.screenshot({ path: path.join(SHOTS, 'room.png') });
    await p.getByLabel('ごはんの器（食べた量）').click();
    await p.getByText('食べた量', { exact: true }).last().waitFor({ state: 'visible', timeout: 5000 });
    await p.getByRole('radio', { name: '少ない' }).last().click();
    await p.waitForTimeout(1500);
    check('部屋：保存のお知らせ', (await p.getByText('きょうの分、残しておきました').count()) >= 1);
    // なでる（短い行き来）で答えのシートが開かない
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(200);
    const cat = await p.getByLabel(/元気さ）。なでる/).boundingBox();
    await p.mouse.move(cat.x + cat.width / 2, cat.y + cat.height / 2);
    await p.mouse.down();
    for (let i = 0; i < 6; i++) await p.mouse.move(cat.x + cat.width / 2 + (i % 2 ? 20 : -20), cat.y + cat.height / 2, { steps: 3 });
    await p.mouse.up();
    await p.waitForTimeout(400);
    check('部屋：なでても答えが開かない', !(await p.getByText('いつもとくらべて', { exact: true }).first().isVisible().catch(() => false)));
    // 会話
    await p.getByRole('radio', { name: 'いつもくらい' }).first().click();
    await p.waitForTimeout(1500);
    check('会話：次の質問へ', (await p.getByText('お水は、いつもとくらべて、どうだった？').count()) === 1);
    await p.getByText('とばす', { exact: true }).click();
    await p.waitForTimeout(300);
    check('会話：とばす', (await p.getByText('おしっこは、何回だった？').count()) === 1);
    // 振り返りに入っている・絵日記
    await tab(p, '振り返り');
    check('振り返り：部屋で入れた記録', /食べた量：/.test(await text(p)));
    await p.getByText('絵日記をひらく ›').click();
    await p.waitForTimeout(500);
    check('絵日記：開く', (await p.getByText('絵日記', { exact: true }).count()) >= 1);
    check('部屋：エラーなし', p.errors.length === 0, p.errors.join(' / '));
    await p.context().close();
  }

  // 体調の3枚カード・体重の確認
  {
    const p = await open(browser);
    await withSample(p);
    await p.getByText('体調', { exact: true }).first().click();
    await p.waitForTimeout(500);
    await p.getByText('体重・メモ').first().click();
    await p.getByLabel('体重（kg）').fill('5.80');
    await p.getByText('保存する', { exact: true }).click();
    await p.waitForTimeout(400);
    check('体重：前回から大きく違うと確認', (await p.getByText(/kg で保存しますか/).count()) === 1);
    await p.getByText('この値で保存する', { exact: true }).click();
    await p.waitForTimeout(600);
    check('体重：確認のあと保存', (await p.getByText('きょうの分、残しておきました').count()) >= 1);
    check('カード：エラーなし', p.errors.length === 0, p.errors.join(' / '));
    await p.context().close();
  }

  // 新しい猫さん：過去の日は時刻なし・通知の案内・体重の入れ方
  {
    const p = await open(browser);
    await onboard(p);
    await p.locator('input').first().fill('たま');
    await p.getByText('登録する', { exact: true }).click();
    await p.waitForTimeout(400);
    await tab(p, '振り返り');
    check('振り返り：体重の入れ方の案内', (await p.getByText('体重は、体調の記録の「体重・メモ」から入れられます。').count()) === 1);
    await tab(p, 'ホーム');
    const hint = p.getByText('記録がない日に、決めた時刻にお知らせすることもできます（設定）。');
    await hint.scrollIntoViewIfNeeded();
    await hint.click();
    await p.waitForTimeout(500);
    check('ホーム：案内から設定の通知を開く', (await p.getByText('今日の記録のお知らせ', { exact: true }).count()) === 1);
    await tab(p, 'ホーム');
    await p.getByText('体調', { exact: true }).first().click();
    await p.waitForTimeout(400);
    await p.getByLabel('前の日').click();
    await p.getByRole('radio', { name: 'いつもくらい' }).first().click();
    await p.getByText('保存する', { exact: true }).click();
    await p.waitForTimeout(600);
    await tab(p, '設定');
    await p.getByText('記録のデータ', { exact: true }).click();
    await p.getByText('記録を書き出す（CSV）', { exact: true }).click();
    await p.waitForTimeout(500);
    const line = (await text(p)).split('\n').find((l) => l.startsWith('たま,'));
    check('過去の日の体調は時刻なし', !!line && /^たま,\d{4}-\d{2}-\d{2},,/.test(line), line);
    check('新しい猫さん：エラーなし', p.errors.length === 0, p.errors.join(' / '));
    await p.context().close();
  }

  // バックアップ
  {
    const p = await open(browser);
    await withSample(p);
    await tab(p, '設定');
    await p.getByText('記録のデータ', { exact: true }).click();
    const [dl] = await Promise.all([p.waitForEvent('download'), p.getByText('バックアップを書き出す', { exact: true }).click()]);
    const file = path.join(SHOTS, dl.suggestedFilename());
    await dl.saveAs(file);
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    check('バックアップ：書き出し', j.app === 'nekotoyukkuri' && j.data.cats.length === 2 && j.data.version >= 1);
    await p.getByText('すべての記録を消す', { exact: true }).click();
    await p.getByText('すべて消す', { exact: true }).click();
    await p.waitForTimeout(300);
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('バックアップから戻す', { exact: true }).click()]);
    await fc.setFiles(file);
    await p.waitForTimeout(500);
    check('バックアップ：置き換えの確認', (await p.getByText(/今の記録をすべて置き換えます/).count()) === 1);
    await p.getByText('置き換える', { exact: true }).click();
    await p.waitForTimeout(500);
    await tab(p, 'ホーム');
    check('バックアップ：戻る', (await p.getByText('むぎ', { exact: true }).count()) >= 1);
    const bad = path.join(SHOTS, 'bad.json');
    fs.writeFileSync(bad, '{"x":1}');
    await tab(p, '設定');
    await p.getByText('記録のデータ', { exact: true }).click().catch(() => {});
    await p.waitForTimeout(300);
    const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('バックアップから戻す', { exact: true }).click()]);
    await fc2.setFiles(bad);
    await p.waitForTimeout(400);
    check('バックアップ：ほかのファイルは読まない', (await p.getByText('このアプリのバックアップファイルではないようです。').count()) === 1);
    check('バックアップ：エラーなし', p.errors.length === 0, p.errors.join(' / '));
    await p.context().close();
  }

  // このアプリについて：窓口のメールを文字でも見せる・近くに緊急時の案内
  {
    const p = await open(browser);
    await withSample(p);
    await tab(p, '設定');
    await p.getByText('このアプリについて', { exact: true }).click();
    await p.waitForTimeout(300);
    check('窓口：メールアドレスを文字で見せる', (await p.getByText('nekoto.yukkuri.app@gmail.com', { exact: true }).count()) === 1);
    check('窓口：メールを書くボタン', (await p.getByText('メールを書く', { exact: true }).count()) === 1);
    check('窓口：緊急時の案内', (await p.getByText('急ぐときは、かかりつけの動物病院へ。', { exact: true }).count()) === 1);
    await p.getByText('内容の誤りのご指摘', { exact: true }).scrollIntoViewIfNeeded();
    await p.screenshot({ path: path.join(SHOTS, 'about.png') });
    await p.context().close();
  }

  // 演出を控えめにする → 部屋を出さない（EX-4）
  {
    const p = await open(browser);
    await withSample(p);
    await tab(p, '設定');
    await p.getByText('見やすさ', { exact: true }).click().catch(() => {});
    await p.getByText('オン（控えめにする）', { exact: true }).click();
    await tab(p, 'ホーム');
    check('控えめにする：部屋も会話も出ない', (await p.getByLabel('ごはんの器（食べた量）').count()) === 0 && (await p.getByText('きょうのごはん、いつもとくらべて、どれくらい食べた？').count()) === 0);
    check('控えめにする：エラーなし', p.errors.length === 0, p.errors.join(' / '));
    await p.context().close();
  }

  // 暗い表示・狭い画面
  for (const opts of [{ scheme: 'dark' }, { width: 320 }]) {
    const p = await open(browser, opts);
    await withSample(p);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    await p.screenshot({ path: path.join(SHOTS, `home-${opts.scheme ?? opts.width}.png`) });
    check(`表示（${opts.scheme ?? opts.width + 'px'}）：横にはみ出さない・エラーなし`, w <= (opts.width ?? 390) && p.errors.length === 0, `scrollWidth ${w} ${p.errors.join(' / ')}`);
    await p.context().close();
  }

  await browser.close();
  const ng = results.filter((r) => !r.ok);
  console.log(`\n${results.length - ng.length}/${results.length} ok`);
  process.exit(ng.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
