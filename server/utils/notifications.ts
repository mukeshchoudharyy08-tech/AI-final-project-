import { db } from '../db/database.ts';
import { newId } from './crypto.ts';
import { emitToUser } from '../realtime.ts';

export function createNotification(input: {
  userId: string;
  actorId?: string | null;
  type: string;
  title: string;
  body: string;
  link: string;
}) {
  if (input.actorId && input.actorId === input.userId) return;

  const pref = db
    .prepare('SELECT in_app_notifications, message_notifications FROM profiles WHERE id = ?')
    .get(input.userId) as { in_app_notifications: number; message_notifications: number } | undefined;

  if (!pref) return;
  if (!pref.in_app_notifications) return;
  if (input.type === 'message' && !pref.message_notifications) return;

  const id = newId();
  db.prepare(
    `INSERT INTO notifications (id, user_id, actor_id, type, title, body, link)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, input.userId, input.actorId ?? null, input.type, input.title, input.body, input.link);

  const created = db
    .prepare(
      `SELECT n.*, a.username as actor_username, a.full_name as actor_full_name, a.avatar_url as actor_avatar_url
       FROM notifications n
       LEFT JOIN profiles a ON a.id = n.actor_id
       WHERE n.id = ?`
    )
    .get(id) as Record<string, unknown>;

  emitToUser(input.userId, 'notification:new', {
    id: created.id,
    user_id: created.user_id,
    actor_id: created.actor_id,
    actor: created.actor_id
      ? {
          id: created.actor_id,
          username: created.actor_username,
          full_name: created.actor_full_name,
          avatar_url: created.actor_avatar_url,
        }
      : null,
    type: created.type,
    title: created.title,
    body: created.body,
    link: created.link,
    is_read: false,
    created_at: created.created_at,
  });
}
