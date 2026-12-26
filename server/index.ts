import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { seedDatabaseIfEmpty } from './db/seed.ts';
import { resolveSessionUser } from './middleware/auth.ts';
import { registerWsClient, emitToConversation } from './realtime.ts';
import { authRouter } from './routes/auth.ts';
import { profilesRouter } from './routes/profiles.ts';
import { postsRouter } from './routes/posts.ts';
import { storiesRouter } from './routes/stories.ts';
import { projectsRouter } from './routes/projects.ts';
import { opportunitiesRouter } from './routes/opportunities.ts';
import { messagesRouter } from './routes/messages.ts';
import { communitiesRouter } from './routes/communities.ts';
import { notificationsRouter } from './routes/notifications.ts';
import { searchRouter } from './routes/search.ts';
import { safetyRouter } from './routes/safety.ts';
import { adminRouter } from './routes/admin.ts';
import { uploadsDir, uploadsRouter } from './routes/uploads.ts';

seedDatabaseIfEmpty();

export const app = express();
const port = Number(process.env.PORT) || 3001;

app.use(
  cors({
    origin: process.env.BUILDNEST_CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '22mb' }));
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'local_sqlite', service: 'buildnest-api' });
});

app.use('/api/auth', authRouter);
app.use('/api/profiles', profilesRouter);
app.use('/api/posts', postsRouter);
app.use('/api/stories', storiesRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/opportunities', opportunitiesRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/communities', communitiesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/search', searchRouter);
app.use('/api/safety', safetyRouter);
app.use('/api/admin', adminRouter);
app.use('/api/uploads', uploadsRouter);

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
  const token = url.searchParams.get('token');
  const user = resolveSessionUser(token);
  if (!user) {
    ws.close(4001, 'Unauthorized');
    return;
  }

  const client = registerWsClient(ws, user.id);
  ws.send(JSON.stringify({ event: 'ws:connected', payload: { user_id: user.id } }));

  ws.on('message', (raw) => {
    try {
      const parsed = JSON.parse(String(raw)) as { action?: string; conversation_id?: string };
      if (parsed.action === 'join' && parsed.conversation_id) {
        client.rooms.add(parsed.conversation_id);
      } else if (parsed.action === 'leave' && parsed.conversation_id) {
        client.rooms.delete(parsed.conversation_id);
      } else if (parsed.action === 'typing' && parsed.conversation_id) {
        emitToConversation(parsed.conversation_id, 'chat:typing', {
          conversation_id: parsed.conversation_id,
          user_id: user.id,
          full_name: user.full_name,
        });
      }
    } catch {
      // ignore malformed frames
    }
  });
});

if (process.env.NODE_ENV !== 'test') {
  server.listen(port, () => {
    console.log(`[BUILDNEST API] Local server listening on http://localhost:${port}`);
  });
}

export { server };
