// Run: TZ=Asia/Kolkata node --experimental-strip-types __tests__/date.check.mts
import assert from 'node:assert';
import * as d from '../src/utils/date.ts';

// 2 am in India is still the previous day in UTC.
assert.equal(d.toYmd(new Date(2026, 11, 31, 2, 0)), '2026-12-31');

assert.equal(d.parseYmd('2026-02-30'), null);
assert.equal(d.parseYmd('hello'), null);
assert.equal(d.toYmd(d.parseYmd('2024-02-29T00:00:00.000Z')!), '2024-02-29');

assert.deepEqual(d.parseHm('00:07'), { h: 0, m: 7 });
assert.equal(d.parseHm('24:00'), null);
assert.equal(d.formatHm('00:05'), '12:05 AM');
assert.equal(d.formatHm('12:00'), '12:00 PM');
assert.equal(d.formatHm('17:30'), '5:30 PM');

const dec = d.monthWeeks(2026, 11); // 1 Dec 2026 is a Tuesday
assert.ok(dec.every(w => w.length === 7));
assert.equal(dec[0].indexOf(1), 2);
assert.equal(dec.at(-1).indexOf(31), 4); // Thursday
assert.equal(Math.max(...d.monthWeeks(2024, 1).flat()), 29);

assert.equal(d.inclusiveDays('2026-12-30', '2027-01-02'), 4);
assert.equal(d.inclusiveDays('2026-12-30', '2026-12-30'), 1);
assert.equal(d.inclusiveDays('2026-12-30', '2026-12-29'), null);

console.log('date checks passed');
