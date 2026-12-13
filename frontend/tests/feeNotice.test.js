import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupFeeNotices } from '../src/features/fees/components/groupFeeNotices.js';

const period = '2026-11';
const charge = (apartmentId, apartmentNumber, feePeriod = period, requirement = 'MANDATORY') =>
  ({ apartmentId, apartmentNumber, feePeriod, requirement });
const rows = [charge(2, 'A102'), charge(1, 'A101'), charge('1', 'A101'), charge(3, 'A103'),
  charge(4, 'A104', '2026-10'), charge(5, 'A105', period, 'VOLUNTARY')];

test('all apartments: one notice per apartment with all mandatory rows in period', () => {
  const result = groupFeeNotices(rows, period);
  assert.deepEqual(result.map(notice => notice.apartmentNumber), ['A101', 'A102', 'A103']);
  assert.deepEqual(result.map(notice => notice.rows.length), [2, 1, 1]);
});

test('single apartment and empty result', () => {
  assert.deepEqual(groupFeeNotices(rows, period, '2').map(notice => notice.apartmentNumber), ['A102']);
  assert.deepEqual(groupFeeNotices(rows, period, '99'), []);
});
