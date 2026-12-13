import React from 'react';
import ChatThread from '../shared/ChatThread';

// Papa asks about one entry — opens the same chat thread screen.
export default function QueryDesk({ tx, onClose }) {
  if (!tx) return null;
  return <ChatThread tx={tx} role="viewer" onClose={onClose} />;
}
