let cachedApp = null;

export default async function handler(req, res) {
  try {
    if (!cachedApp) {
      const mod = await import('../server/app.js');
      cachedApp = mod.default;
    }

    await new Promise((resolve, reject) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      res.once('finish', done);
      res.once('close', done);

      cachedApp(req, res, (err) => {
        if (err) {
          if (!settled) {
            settled = true;
            reject(err);
          }
        } else {
          done();
        }
      });
    });
  } catch (err) {
    console.error('[Vercel API Error]', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          ok: false,
          error: {
            code: 'FUNCTION_BOOT_ERROR',
            nodeVersion: process.version,
            message:
              err instanceof Error
                ? err.message
                : 'Serverless API failed to initialize.',
          },
        })
      );
    }
  }
}
