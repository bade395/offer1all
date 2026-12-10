// Proxy the original Postimages background through the app's own domain.
// Keep a warm in-memory copy so temporary upstream failures do not blank documents.
const SOURCE_URL = 'https://offer1all.bade3.com/public/images/quotation-background.jpg';
const CACHE_KEY = '__offer1allQuotationBackgroundCache';
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

function getCache() { return globalThis[CACHE_KEY] || null; }
function setCache(value) { globalThis[CACHE_KEY] = value; }
function isImage(buffer, contentType) {
  if (!buffer || !buffer.length || buffer.length > MAX_IMAGE_BYTES) return false;
  if (contentType && contentType.startsWith('image/')) return true;
  return (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
    (buffer.length >= 8 && buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') ||
    buffer.subarray(0, 3).toString('ascii') === 'GIF' ||
    (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP');
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end('Method not allowed');
  }

  const cached = getCache();
  if (cached && Date.now() - cached.savedAt < MAX_AGE_MS) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Content-Length', String(cached.image.length));
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Background-Source', 'memory-cache');
    return req.method === 'HEAD' ? res.status(200).end() : res.status(200).send(cached.image);
  }

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const upstream = await fetch(SOURCE_URL, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
          'User-Agent': 'Mozilla/5.0 (compatible; Offer1AllBackground/1.0; +https://offer1all.bade3.com)',
          'Referer': 'https://postimages.org/',
          'Origin': 'https://postimages.org'
        },
        signal: AbortSignal.timeout(15000)
      });
      if (!upstream.ok) throw new Error('Image host returned HTTP ' + upstream.status);
      const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const image = Buffer.from(await upstream.arrayBuffer());
      if (!isImage(image, contentType)) throw new Error('Image host did not return a valid image');

      const type = contentType.startsWith('image/') ? contentType : (image[0] === 0xff ? 'image/jpeg' : 'application/octet-stream');
      setCache({ image, contentType: type, savedAt: Date.now() });
      res.setHeader('Content-Type', type);
      res.setHeader('Content-Length', String(image.length));
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Background-Source', 'postimages');
      return req.method === 'HEAD' ? res.status(200).end() : res.status(200).send(image);
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 500));
    }
  }

  if (cached && cached.image && cached.image.length) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Content-Length', String(cached.image.length));
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-if-error=604800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Background-Source', 'stale-cache');
    return req.method === 'HEAD' ? res.status(200).end() : res.status(200).send(cached.image);
  }

  console.error('Quotation background proxy failed after retries:', lastError);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).json({ error: 'Quotation background image could not be loaded from its source.' });
}
