import { describe, expect, it } from 'vitest';
import rows from './road-mask.json';
import clearingRows from './clearing-mask.json';
import { isOnRoad, moveOnRoad } from './road';
import { createPlayer, stepPlayer } from './player';
import { MINER_HOME, MINER_TRIGGER_RADIUS } from './miner';
import { KEEPER_HOME, KEEPER_TRIGGER_RADIUS } from './keeper';

describe('map dirt-road boundaries', () => {
  it('allows entering and leaving the fenced clearing through the road-side gap', () => {
    const entered = moveOnRoad({ x: 500, y: 1125 }, -250, 0);
    expect(entered.x).toBeCloseTo(250, 2);
    expect(entered.y).toBeCloseTo(1125, 2);
    const left = moveOnRoad(entered, 250, 0);
    expect(left.x).toBeCloseTo(500, 2);
  });
  it('keeps walking inside the clearing below its upper fence', () => {
    const stopped = moveOnRoad({ x: 250, y: 1100 }, 0, -200);
    expect(stopped.y).toBeGreaterThan(962);
    expect(stopped.y).toBeLessThan(967);
    expect(isOnRoad(stopped.x, stopped.y)).toBe(true);
  });
  it('reaches the inside fence edge beside the lantern without crossing it', () => {
    const stopped = moveOnRoad({ x: 370, y: 1180 }, 0, 160);
    expect(stopped.y).toBeGreaterThan(1269);
    expect(stopped.y).toBeLessThan(1272);
    expect(isOnRoad(370, 1278)).toBe(false);
  });
  it('reaches the lower rail along its full diagonal instead of stopping early', () => {
    for (const [x, edge] of [[100, 1150], [220, 1204], [300, 1240]]) {
      if (x === undefined || edge === undefined) throw new Error('Missing fence sample');
      const stopped = moveOnRoad({ x, y: 1100 }, 0, 220);
      expect(stopped.y).toBeGreaterThan(edge - 2);
      expect(stopped.y).toBeLessThan(edge + 2);
      expect(isOnRoad(x, edge + 8)).toBe(false);
    }
  });
  it('reaches both entrance-side fence ends without passing through the rails', () => {
    for (const y of [1080, 1180]) {
      const stopped = moveOnRoad({ x: 350, y }, 200, 0);
      const edge = 434;
      expect(stopped.x).toBeGreaterThan(edge - 2);
      expect(stopped.x).toBeLessThan(edge + 2);
    }
  });
  it('keeps the full traced road width accessible, not just its centre', () => {
    let checked = 0;
    rows.forEach((spans, y) => {
      spans.forEach(([left, right]) => {
        if (left === undefined || right === undefined) return;
        for (const x of [left, (left + right) / 2, right]) {
          const fenceEdge = clearingRows[y]?.[0]?.[1];
          if (((y >= 1045 && y <= 1107) || (y >= 1149 && y <= 1217)) && fenceEdge !== undefined && x < fenceEdge + 8) continue;
          expect(isOnRoad(x, y)).toBe(true);
          expect(moveOnRoad({ x, y }, 0, 0)).toEqual({ x, y });
          checked++;
        }
      });
    });
    expect(checked).toBeGreaterThan(3000);
  });
  it('excludes green ground and the pond', () => {
    for (const [x, y] of [[350, 560], [100, 800], [430, 780], [620, 1100], [350, 1500]]) {
      expect(isOnRoad(x ?? 0, y ?? 0)).toBe(false);
    }
  });
  it('stops the mining branch at the miner, not beyond him toward the mine', () => {
    const player = { ...createPlayer(), x: 260, y: 560 };
    for (let i = 0; i < 300; i++) stepPlayer(player, { x: 0, y: -1 }, .05);
    expect(player.y).toBeCloseTo(540.501, 3);
    expect(isOnRoad(260, 540)).toBe(false);
    expect(Math.hypot(player.x - MINER_HOME.x, player.y - MINER_HOME.y)).toBeLessThan(MINER_TRIGGER_RADIUS);
  });
  it('stops the water branch at the keeper, not behind him toward the pump', () => {
    const player = { ...createPlayer(), x: 664, y: 670 };
    for (let i = 0; i < 300; i++) stepPlayer(player, { x: 0, y: -1 }, .05);
    expect(player.y).toBeCloseTo(647.501, 3);
    expect(isOnRoad(664, 647)).toBe(false);
    expect(Math.hypot(player.x - KEEPER_HOME.x, player.y - KEEPER_HOME.y)).toBeLessThan(KEEPER_TRIGGER_RADIUS);
  });
  it('stops the east branch at the Entry sign, not past it', () => {
    const player = { ...createPlayer(), x: 700, y: 1380 };
    for (let i = 0; i < 300; i++) stepPlayer(player, { x: 1, y: 0 }, .05);
    expect(player.x).toBeLessThanOrEqual(828.5);
    expect(player.x).toBeGreaterThan(820);
    expect(isOnRoad(900, 1380)).toBe(false);
  });
  it('does not cross grass even after repeated diagonal movement or a large frame delta', () => {
    for (const [x, y] of [[260, 560], [180, 800], [700, 800], [500, 1100], [800, 1380]]) {
      const player = { ...createPlayer(), x: x ?? 260, y: y ?? 560 };
      for (const input of [{ x: 1, y: 1 }, { x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: -1 }]) {
        for (let i = 0; i < 100; i++) {
          stepPlayer(player, input, 10);
          expect(isOnRoad(player.x, player.y)).toBe(true);
        }
      }
    }
  });
  it('slides along the road edge instead of blocking movement down the road', () => {
    const next = moveOnRoad({ x: 553, y: 1100 }, 4, 4);
    expect(isOnRoad(next.x, next.y)).toBe(true);
    expect(next.y).toBeGreaterThan(1102);
    expect(next.x).toBeLessThan(557);
  });
  it('starts the controllable character on dirt', () => {
    const player = createPlayer();
    expect(isOnRoad(player.x, player.y)).toBe(true);
  });
});