import webpush from 'web-push';

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || 'BNC1YDmTGe5iizK2wu3yFPbunos2VV2ztmNjAT5r4GhfC0NLrGs8BsIrUy4W7JpG6lEO1DJmuAjwoUZzgHi4nQc';
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'NQqvDekNubRE9OIHrXGSB2GKgFNenvrFVVTkviOM01I';
const PROJECT_ID = 'project-2f69f'; // From your firebase config

webpush.setVapidDetails(
  'mailto:your-email@example.com',
  PUBLIC_KEY,
  PRIVATE_KEY
);

// Helper to parse Firestore REST format to normal JSON
function parseFirestoreValue(value) {
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.mapValue) {
    const obj = {};
    for (const [k, v] of Object.entries(value.mapValue.fields)) {
      obj[k] = parseFirestoreValue(v);
    }
    return obj;
  }
  return value;
}

export default async function handler(req, res) {
  try {
    // Fetch Papa's subscription directly from Firestore REST API
    const response = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/papa`);
    const data = await response.json();
    
    if (!data.fields || !data.fields.pushSubscription) {
      return res.status(404).json({ message: 'No subscription found in Firestore for papa' });
    }

    const subscription = parseFirestoreValue(data.fields.pushSubscription);

    // One-time "new version" announcement:
    //   ?slot=morning → only on 14 Dec 2026 (runs ~7:30–8:30 AM IST)
    //   day slot      → on 15 Dec 2026 (~3:30 PM IST); other days keep the usual daily message.
    const istDate = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    const slot = (req.query && req.query.slot) || 'day';
    const UPDATE = {
      title: '✨ New version of Hisab-Kitab is here!',
      message: 'Fresh new look, month-wise hisab, photos & reactions in chat, and it now works offline. Tap to open and have a look.',
    };
    if (slot === 'morning') {
      if (istDate !== '2026-12-14') return res.status(200).json({ skipped: true, reason: 'morning announcement only on 2026-12-14' });
      await webpush.sendNotification(subscription, JSON.stringify(UPDATE));
      return res.status(200).json({ success: true, sent: 'update-morning' });
    }
    if (istDate === '2026-12-15') {
      await webpush.sendNotification(subscription, JSON.stringify(UPDATE));
      return res.status(200).json({ success: true, sent: 'update-day' });
    }

    // Professional, enterprise-grade messages for the CRON job
    const messages = [
      "Welcome to Naresh's Secure Ledger. Your dashboard is synced.",
      "Your daily financial summary is now available to view.",
      "All recent transactions have been successfully synced & recorded.",
      "Financial records updated. Tap to review the latest ledger entries."
    ];
    const randomMsg = messages[Math.floor(Math.random() * messages.length)];

    const payload = {
      title: "Kharcha Financial Portal",
      message: randomMsg
    };

    await webpush.sendNotification(subscription, JSON.stringify(payload));
    res.status(200).json({ success: true, message: 'Cron notification sent successfully!' });
  } catch (error) {
    console.error('Error in cron notify:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}
