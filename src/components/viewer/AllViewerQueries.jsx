import React from 'react';
import ChatHub from '../shared/ChatHub';

// Papa's chat list (same data as Admin: queries collection).
export default function AllViewerQueries() {
  return <ChatHub role="viewer" />;
}
