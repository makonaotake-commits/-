// dist/prototype.html（ページの中身だけ）を、公開用の1つの HTML 文書 dist/index.html にする
const fs = require('fs');
const path = require('path');
const dist = path.join(__dirname, '..', 'dist');
let body = fs.readFileSync(path.join(dist, 'prototype.html'), 'utf8');
body = body.replace(/<title>[^<]*<\/title>\s*/, '');
const head = [
  '<!DOCTYPE html>',
  '<html lang="ja">',
  '<head>',
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>ねこと、ゆっくり 試作</title>',
  '<meta name="claude:search" content="猫さんの体調・補液・お薬を毎日記録するスマホアプリのタップできる試作。猫さんの部屋の器やトイレをさわって記録し、振り返りや絵日記、獣医師に見せるレポートを作れる。やわらかい線画とクリーム色の画面。記録アプリ、ペットの健康手帳、介護日記。">',
  '</head>',
  '<body>',
].join('\n');
fs.writeFileSync(path.join(dist, 'index.html'), head + '\n' + body + '\n</body>\n</html>\n');
console.log('dist/index.html', Math.round(fs.statSync(path.join(dist, 'index.html')).size / 1024), 'KB');
