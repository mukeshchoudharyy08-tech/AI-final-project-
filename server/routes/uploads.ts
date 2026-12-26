import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth } from '../middleware/auth.ts';
import { newId } from '../utils/crypto.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export const uploadsRouter = Router();

const MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'application/pdf': '.pdf',
};

uploadsRouter.post('/', requireAuth, (req, res) => {
  const { filename = 'upload', mime_type, data_base64 } = req.body ?? {};
  if (typeof mime_type !== 'string' || !MIME_TO_EXT[mime_type]) {
    res.status(400).json({ error: 'Unsupported file format. Supported: PNG, JPG, WebP, GIF, MP4, WebM, PDF.' });
    return;
  }
  if (typeof data_base64 !== 'string' || !data_base64) {
    res.status(400).json({ error: 'Missing file payload.' });
    return;
  }

  const base64Clean = data_base64.includes(',') ? data_base64.split(',')[1] : data_base64;
  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.byteLength > 15 * 1024 * 1024) {
    res.status(413).json({ error: 'File exceeds the 15MB local upload limit.' });
    return;
  }

  const safeBase = String(filename).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'asset';
  const storedName = `${safeBase}-${newId().slice(0, 8)}${MIME_TO_EXT[mime_type]}`;
  fs.writeFileSync(path.join(uploadsDir, storedName), buffer);

  res.status(201).json({
    url: `/uploads/${storedName}`,
    mime_type,
    size: buffer.byteLength,
  });
});
