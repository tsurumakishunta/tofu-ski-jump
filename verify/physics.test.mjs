import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Jumper, JUMP } from '../src/sim.js';
const DT = 1 / 120;
function jump(time = JUMP, wind = 1, balance = true) {
  const j = new Jumper(wind);
  for (let i = 0; i < 2000 && !j.land; i++) {
    if (time && j.t >= time) j.kick();
    j.step(DT, balance ? Math.max(-1, Math.min(1, -j.av * 0.9 - j.angle * 4)) : 0);
  }
  return j.land;
}
test('both wind directions permit all eight corners and 900 points', () => {
  for (const dir of [-1, 1]) {
    let l = jump(JUMP, dir);
    assert.equal(l.corners, 8);
    assert.equal(l.score, 900);
    assert.equal(l.grade, 'S');
  }
});
test('late takeoff reaches soup, very early or missing takeoff hits rim', () => {
  assert.ok(jump(4.51).hit);
  assert.ok(jump(3.7).score < jump(JUMP).score);
  for (const t of [null, 2]) {
    const l = jump(t);
    assert.equal(l.score, 0);
    assert.equal(l.corners, 0);
    assert.equal(l.hit, false);
  }
});
test('airborne controls protect corners', () => {
  for (const dir of [-1, 1]) assert.ok(jump(JUMP, dir, false).corners < jump(JUMP, dir, true).corners);
});
