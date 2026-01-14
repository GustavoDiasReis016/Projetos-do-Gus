require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');

const { env } = require('./env');
const { connectDb } = require('./db');
const { attachSocketHandlers } = require('./socket');

async function main() {
  const app = express();
  app.set('trust proxy', true);

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN,
      credentials: true
    })
  );
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, ts: Date.now() });
  });

  try {
    await connectDb(env.MONGODB_URI);
  } catch (e) {
    console.warn('[db] not connected:', e?.message || e);
  }

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.FRONTEND_ORIGIN,
      credentials: true
    },
    transports: ['websocket', 'polling']
  });

  attachSocketHandlers({ io, env });

  server.listen(env.PORT, () => {
    console.log(`[server] listening on :${env.PORT}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
