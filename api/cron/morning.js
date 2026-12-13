import handler from './notify.js';

// Morning cron (02:00 UTC ≈ 7:30 AM IST): same handler, "morning" slot.
export default function morning(req, res) {
  req.query = { ...(req.query || {}), slot: 'morning' };
  return handler(req, res);
}
