import React, { useEffect, useState } from 'react';
import { Check, X, MessageCircle, Info } from 'lucide-react';

// Tiny global toast system (no dependency).
const listeners = new Set();
let seq = 0;
export function toast(title, opts = {}) {
  const item = { id: ++seq, title, sub: opts.sub, type: opts.type || 'success', onClick: opts.onClick };
  listeners.forEach((l) => l(item));
}

const ICONS = { success: Check, error: X, message: MessageCircle, info: Info };

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const add = (item) => {
      setItems((s) => [...s.slice(-2), item]);
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== item.id)), item.type === 'message' ? 5000 : 2600);
    };
    listeners.add(add);
    return () => listeners.delete(add);
  }, []);
  return (
    <div className="toaster" aria-live="polite">
      {items.map((it) => {
        const Icon = ICONS[it.type] || Info;
        return (
          <div key={it.id} className={`toast ${it.type}`} role="status"
            onClick={() => { it.onClick?.(); setItems((s) => s.filter((x) => x.id !== it.id)); }}>
            <span className="tico"><Icon size={15} /></span>
            <div>{it.title}{it.sub && <small>{it.sub}</small>}</div>
          </div>
        );
      })}
    </div>
  );
}
