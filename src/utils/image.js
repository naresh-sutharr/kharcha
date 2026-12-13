// Shrinks a photo in the browser to a small JPEG data URL (default ≤ 960px, ~60–150 KB) for chat.
export async function compressImage(file, { max = 960, quality = 0.62 } = {}) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    let { width: w, height: h } = img;
    const s = Math.min(1, max / Math.max(w, h));
    w = Math.round(w * s); h = Math.round(h * s);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    let out = c.toDataURL('image/jpeg', quality);
    if (out.length > 220_000) out = c.toDataURL('image/jpeg', 0.45);
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
