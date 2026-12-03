// A stand-in for the app's zustand `create`, for tests that run without
// React: the hook calls its selector on the current state.

import type { StateCreator } from "zustand";
import type { AppStore } from "../src/safelight";

type Listener<T> = (state: T, prev: T) => void;

export function fakeStore<T extends object>(init: StateCreator<T>): AppStore<T> {
  let state: T;
  const listeners = new Set<Listener<T>>();
  const setState = (partial: T | Partial<T> | ((s: T) => T | Partial<T>)) => {
    const prev = state;
    state = { ...state, ...(typeof partial === "function" ? partial(state) : partial) };
    for (const l of listeners) l(state, prev);
  };
  const getState = () => state;
  const hook = Object.assign(<U>(selector?: (s: T) => U) => (selector ? selector(state) : state), {
    getState,
    getInitialState: getState,
    setState,
    subscribe: (l: Listener<T>) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  }) as AppStore<T>;
  state = init(setState, getState, hook);
  return hook;
}
