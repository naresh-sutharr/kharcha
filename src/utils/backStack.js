import { useEffect, useRef } from 'react';

/*
 * Phone / browser "Back" handling, like a native app:
 * every open layer (a section other than the dashboard, an open chat, a popup…)
 * owns one browser-history entry. Back closes the top-most layer only; the app is
 * left only when nothing is open (i.e. from the main dashboard).
 */
const stack = [];       // open layers, oldest first
let depth = 0;          // history entries we currently own
let ignorePops = 0;     // popstate events caused by our own history.go()
let scheduled = false;

function sync() {
  scheduled = false;
  const target = stack.length;
  if (depth < target) {
    for (; depth < target; depth++) window.history.pushState({ hk: depth + 1 }, '');
  } else if (depth > target) {
    ignorePops++;
    window.history.go(target - depth);
    depth = target;
  }
}
function schedule() {
  if (!scheduled) { scheduled = true; queueMicrotask(sync); }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorePops > 0) { ignorePops--; return; }
    if (depth > 0) depth--;
    const top = stack.pop();
    if (top) { top.popped = true; top.cb(); }
    schedule();
  });
}

/** While `active` is true, the phone's Back button calls `onBack` instead of leaving. */
export function useBackHandler(active, onBack) {
  const ref = useRef(onBack);
  useEffect(() => { ref.current = onBack; });
  useEffect(() => {
    if (!active) return undefined;
    const entry = { popped: false, cb: () => ref.current?.() };
    stack.push(entry);
    schedule();
    return () => {
      if (entry.popped) return;
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      schedule();
    };
  }, [active]);
}
