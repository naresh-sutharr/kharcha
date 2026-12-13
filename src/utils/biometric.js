/*
 * Fingerprint / Face unlock (WebAuthn platform authenticator).
 *
 * - Turned on separately for each role ON THIS PHONE ONLY (kept in this phone's localStorage,
 *   never synced, never written to Firebase).
 * - A role's fingerprint/face can only be turned on right after that role's own PIN was entered
 *   (or, for Papa, by the Admin from Settings). So Papa's phone can open Papa only;
 *   the Admin can turn it on for both on their own phone.
 * - The PIN always keeps working; this is only a shortcut.
 */
const KEY = (role) => `hk_bio_${role}`;
const SKIP = (role) => `hk_bio_skip_${role}`;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));

export async function bioSupported() {
  try {
    return !!(window.isSecureContext && window.PublicKeyCredential
      && await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch { return false; }
}

function read(role) {
  try { return JSON.parse(localStorage.getItem(KEY(role)) || 'null'); } catch { return null; }
}
export const bioEnabled = (role) => !!read(role);

/** Registers this phone's fingerprint/face for one role. Must be called from a tap. */
export async function bioEnable(role) {
  const label = role === 'admin' ? 'Admin' : 'Papa';
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: rand(32),
      rp: { name: 'Hisab-Kitab', id: location.hostname },
      user: { id: rand(16), name: `${label} · Hisab-Kitab`, displayName: `${label} · Hisab-Kitab` },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      attestation: 'none',
      timeout: 60000,
    },
  });
  if (!cred) return false;
  localStorage.setItem(KEY(role), JSON.stringify({ id: b64(cred.rawId), at: Date.now() }));
  localStorage.removeItem(SKIP(role));
  return true;
}

export function bioDisable(role) { localStorage.removeItem(KEY(role)); }

/** Asks for fingerprint/face. true only if the phone confirmed the user (user-verified). */
export async function bioVerify(role) {
  const saved = read(role);
  if (!saved) return false;
  const a = await navigator.credentials.get({
    publicKey: {
      challenge: rand(32),
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: unb64(saved.id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60000,
    },
  });
  if (!a || b64(a.rawId) !== saved.id) return false;
  const flags = new Uint8Array(a.response.authenticatorData)[32];
  return (flags & 0x05) === 0x05; // user present + user verified
}

/** Should we offer to turn it on after a PIN login? */
export async function shouldOfferBio(role) {
  if (bioEnabled(role) || localStorage.getItem(SKIP(role))) return false;
  return bioSupported();
}
export function skipBioOffer(role) { localStorage.setItem(SKIP(role), String(Date.now())); }
