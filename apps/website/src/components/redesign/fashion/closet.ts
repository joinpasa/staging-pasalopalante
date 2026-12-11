import { useSyncExternalStore } from "react";

/*
 * "My closet": which of the four pillars of kindness someone has hung up, so their care label can list them.
 * It lives for this visit only and is never sent anywhere.
 */
let chosen: readonly number[] = [];
const listeners = new Set<() => void>();

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function togglePillar(i: number) {
  chosen = chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i].sort();
  listeners.forEach((fn) => fn());
}

/** The pillars hung up so far, as places in copy.ts's list. */
export const useCloset = () => useSyncExternalStore(subscribe, () => chosen, () => chosen);
