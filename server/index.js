import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(
    `[GrievanceIQ API] Server running at http://localhost:${env.port} (${env.nodeEnv})`
  );
});
