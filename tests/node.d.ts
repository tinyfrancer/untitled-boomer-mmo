/**
 * The few things a test asks of Node: whether the pictures on disk are the ones the numbers were
 * written for, and what the worker that opens the game with no signal says. All of Node's types
 * would reach `src/` as well, which never runs there.
 */
declare module 'node:fs' {
  export function readdirSync(path: string): string[];
  export function readFileSync(path: string): Uint8Array;
}
declare module 'node:crypto' {
  export function createHash(kind: string): {
    update(data: Uint8Array): { digest(as: 'hex'): string };
  };
}
