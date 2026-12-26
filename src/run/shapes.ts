import type { Point } from '../systems/MovementSystem';

/**
 * The shapes a warning is drawn as and lands in. One definition for both, so
 * what is red on the ground is exactly what hurts.
 */
export type Shape =
  | { kind: 'ring'; x: number; y: number; r: number }
  | { kind: 'hollow'; x: number; y: number; inner: number; r: number }
  | { kind: 'lane'; x: number; y: number; angle: number; length: number; width: number }
  | { kind: 'cone'; x: number; y: number; angle: number; spread: number; r: number };

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The turn from one angle to another, the short way round. */
export function turn(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Whether a point is in a shape, `by` units in from its edges. */
export function inside(shape: Shape, at: Point, by = 0): boolean {
  if (shape.kind === 'lane') {
    const dx = at.x - shape.x;
    const dy = at.y - shape.y;
    const along = dx * Math.cos(shape.angle) + dy * Math.sin(shape.angle);
    const across = Math.abs(-dx * Math.sin(shape.angle) + dy * Math.cos(shape.angle));
    return along > -20 && along < shape.length - by && across < shape.width / 2 + 18 - by;
  }
  const gap = dist(shape, at);
  if (shape.kind === 'hollow') return gap > shape.inner + by && gap < shape.r;
  if (gap >= shape.r - by) return false;
  if (shape.kind === 'ring' || gap < 26) return true;
  // A cone's straight edges are a distance too, not an angle: the same step
  // clears it beside the hand that swings and out at the rim.
  const off = Math.abs(turn(shape.angle, Math.atan2(at.y - shape.y, at.x - shape.x)));
  return off < shape.spread / 2 - Math.asin(Math.min(1, by / gap));
}
