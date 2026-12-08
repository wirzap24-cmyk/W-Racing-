import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  bestStreak,
  completionRate,
  currentStreak,
  describeFrequency,
  isDueToday,
  monthGrid,
  startOfWeek,
  type Frequency,
} from '../src/lib/logic.ts';

const daily: Frequency = { kind: 'daily' };
const T = '2026-12-09'; // un mercredi
const set = (...k: string[]) => new Set(k);
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

test('semaine commençant le lundi', () => {
  assert.equal(startOfWeek(T), '2026-12-07');
  assert.equal(startOfWeek('2026-12-13'), '2026-12-07'); // dimanche
});

test('série quotidienne : aujourd’hui non coché ne casse pas la série', () => {
  const c = set(...range('2026-12-04', 5)); // 4 → 8
  assert.deepEqual(currentStreak(daily, c, T), { value: 5, unit: 'jour' });
  c.add(T);
  assert.equal(currentStreak(daily, c, T).value, 6);
  assert.equal(currentStreak(daily, set('2026-12-07'), T).value, 0); // trou le 8
});

test('série sur certains jours : les jours non prévus sont ignorés', () => {
  const lmv: Frequency = { kind: 'weekdays', days: [1, 3, 5] };
  // lun 30/11, mer 2/12, ven 4/12, lun 7/12, mer 9/12
  const c = set('2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07', T);
  assert.equal(currentStreak(lmv, c, T).value, 5);
  assert.equal(isDueToday(lmv, set(), '2026-12-08'), false); // mardi
});

test('série hebdomadaire (3 fois par semaine)', () => {
  const f: Frequency = { kind: 'weekly', times: 3 };
  const c = set('2026-11-23', '2026-11-25', '2026-11-27', '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-07');
  assert.deepEqual(currentStreak(f, c, T), { value: 2, unit: 'semaine' });
  assert.equal(isDueToday(f, c, T), true);
  c.add('2026-12-08');
  c.add(T);
  assert.equal(currentStreak(f, c, T).value, 3);
  assert.equal(isDueToday(f, c, '2026-12-10'), false); // objectif atteint
  assert.equal(bestStreak(f, c, T).value, 3);
});

test('meilleure série et taux de réussite', () => {
  const c = set(...range('2026-11-01', 10), ...range('2026-11-20', 3));
  assert.equal(bestStreak(daily, c, T).value, 10);
  // créée le 5/12 : 5, 6, 7, 8 prévus (aujourd'hui non coché ignoré) ; 2 cochés
  assert.equal(completionRate(daily, set('2026-12-05', '2026-12-08'), T, '2026-12-05'), 0.5);
});

test('fréquences lisibles', () => {
  assert.equal(describeFrequency({ kind: 'weekdays', days: [1, 2, 3, 4, 5] }), 'En semaine');
  assert.equal(describeFrequency({ kind: 'weekdays', days: [0, 6] }), 'Le week-end');
  assert.equal(describeFrequency({ kind: 'weekly', times: 4 }), '4 fois par semaine');
});

test('grille du mois', () => {
  const g = monthGrid(2026, 11); // décembre 2026 commence un mardi
  assert.equal(g[0][0], null);
  assert.equal(g[0][1], '2026-12-01');
  assert.ok(g.every((r) => r.length === 7));
});
