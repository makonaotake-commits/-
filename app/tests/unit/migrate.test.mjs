// 保存データの移し替えの単体テスト（node --test で動かす。型だけの import なので、そのまま読める）
import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA_VERSION, migrateData } from '../../src/data/migrate.ts';

const EMPTY = {
  cats: [], conditions: [], fluids: [], meds: [], medRecords: [], fluidReminders: {}, customFluidNames: [], customMedNames: [],
  settings: { appearance: 'system', calmMotion: false, soundHaptics: false, talk: true, onboarded: false },
  usage: { reportOpens: [] }, notices: { enabled: false, conditions: [] }, version: DATA_VERSION,
};

test('版の番号がない古いデータを、今の版にする', () => {
  const old = { cats: [{ id: 'c1', name: 'むぎ' }], conditions: [{ id: 'r1', catId: 'c1', date: '2026-12-01', time: '08:00', appetite: 'usual' }], fluids: [], meds: [], medRecords: [] };
  const d = migrateData(old, EMPTY);
  assert.equal(d.version, DATA_VERSION);
  assert.equal(d.cats[0].name, 'むぎ');
  assert.equal(d.conditions[0].appetite, 'usual');
});

test('足りない項目は初期値で補い、あとから増えた設定も入る', () => {
  const d = migrateData({ cats: [], settings: { calmMotion: true } }, EMPTY);
  assert.deepEqual(d.fluids, []);
  assert.deepEqual(d.customMedNames, []);
  assert.equal(d.settings.calmMotion, true);
  assert.equal(d.settings.soundHaptics, false);
  assert.equal(d.settings.talk, true);
  assert.deepEqual(d.notices, EMPTY.notices);
});

test('配列のはずの項目がこわれていても、空の配列として読む', () => {
  const d = migrateData({ cats: 'x', conditions: null, settings: 3 }, EMPTY);
  assert.deepEqual(d.cats, []);
  assert.deepEqual(d.conditions, []);
  assert.equal(d.settings.appearance, 'system');
});

test('新しい版で作られたデータは、版をそのまま残して読む', () => {
  const d = migrateData({ version: DATA_VERSION + 3, cats: [{ id: 'c1', name: 'こはく' }] }, EMPTY);
  assert.equal(d.version, DATA_VERSION + 3);
  assert.equal(d.cats.length, 1);
});

test('オブジェクトでないものは、空のデータになる', () => {
  for (const x of [null, undefined, 1, 'a', []]) {
    const d = migrateData(x, EMPTY);
    assert.deepEqual(d.cats, []);
    assert.equal(d.version, DATA_VERSION);
  }
});
