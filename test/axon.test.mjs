import assert from 'node:assert/strict';
import { test } from 'node:test';
import { axon, rad } from '../src/axon.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);

test('vertical lines stay vertical', () => {
  const camera = axon({ yaw: rad(37), pitch: rad(30), scale: 0.7 });
  const [x0, y0] = camera.project(12, 0, -5);
  const [x1, y1] = camera.project(12, 40, -5);
  close(x0, x1);
  assert.ok(y1 < y0, 'up in the world is up on screen');
});

test('a plane matrix agrees with projecting its points one by one', () => {
  const camera = axon({ yaw: rad(52), pitch: rad(30), scale: 0.72 });
  const [a, b, c, d, e, f] = camera.planeMatrix(650, 190, 150);
  for (const [u, v] of [[0, 0], [120, -120], [-72, 77]]) {
    const [x, y] = camera.project(u, 150, v);
    close(a * u + c * v + e, 650 + x);
    close(b * u + d * v + f, 190 + y);
  }
});

test('points nearer the viewer sit lower on screen and sort later', () => {
  const camera = axon({ yaw: rad(18), pitch: rad(30) });
  const back = { depth: camera.depth(0, 0), y: camera.project(0, 0, 0)[1] };
  const front = { depth: camera.depth(3, 6), y: camera.project(3, 0, 6)[1] };
  assert.ok(front.depth > back.depth);
  assert.ok(front.y > back.y);
});
