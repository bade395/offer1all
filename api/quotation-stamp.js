export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end('Method not allowed');
  }

  try {
    const upstream = await fetch('https://i.postimg.cc/HnCsLd96/alkhtm-222.png', {
      headers: { Accept: 'image/png,image/*;q=0.9,*/*;q=0.8' },
      signal: AbortSignal.timeout(12000)
    });

    if (!upstream.ok) {
      throw new Error('Stamp image provider returned HTTP ' + upstream.status);
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      throw new Error('Stamp image provider did not return an image');
    }

    const image = Buffer.from(await upstream.arrayBuffer());
    if (!image.length) throw new Error('Stamp image is empty');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(image.length));
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'HEAD') return res.status(200).end();
    return res.status(200).send(image);
  } catch (error) {
    console.error('Quotation stamp proxy error:', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'Quotation stamp image could not be loaded.' });
  }
}