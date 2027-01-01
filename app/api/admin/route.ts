import { NextRequest } from 'next/server';
import { randomBytes } from 'crypto';
import { db, drive, fail, isAdmin } from '@/lib/server';

const FOLDER = 'application/vnd.google-apps.folder';

async function createFolder(body: object) {
  const res = await drive('https://www.googleapis.com/drive/v3/files', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, mimeType: FOLDER })
  });
  return (await res.json()).id as string | undefined;
}

// Finds the app's EventSnap folder, or creates it the first time.
async function rootFolder() {
  const q = `mimeType='${FOLDER}' and trashed=false and appProperties has { key='eventsnap' and value='root' }`;
  const res = await drive(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`);
  if (!res.ok) return;
  const { files } = await res.json();
  return files[0]?.id ?? createFolder({ name: 'EventSnap', appProperties: { eventsnap: 'root' } });
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return fail('Wrong admin key', 401);
  const s = db();
  const { data: events, error: e1 } = await s.from('events').select('id, code, name, is_open, cover_path');
  const { data: uploads, error: e2 } = await s.from('uploads').select('id, guest_name, is_hidden').order('created_at', { ascending: false }).limit(100);
  const error = e1 ?? e2;
  if (error) return fail(`Database: ${error.message}`, 500);
  return Response.json({ uploads, events: events!.map(e => ({ ...e, cover: e.cover_path && s.storage.from('eventsnap-thumbs').getPublicUrl(e.cover_path).data.publicUrl })) });
}
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return fail('Wrong admin key', 401);
  const b = await req.json();
  const s = db();
  if (b.action === 'create') {
    const name = String(b.name).trim().slice(0, 80);
    if (!name) return fail('Enter an event name');
    const root = await rootFolder();
    const folderId = root && await createFolder({ name, parents: [root] });
    if (!folderId) return fail('Could not create the Drive folder', 502);
    const { error } = await s.from('events').insert({ name, code: randomBytes(9).toString('base64url'), drive_folder_id: folderId });
    if (error) return fail(`Database: ${error.message}`, 500);
  } else if (b.action === 'hide') await s.from('uploads').update({ is_hidden: !!b.value }).eq('id', b.id);
  else if (b.action === 'open') await s.from('events').update({ is_open: !!b.value }).eq('id', b.id);
  return Response.json({ ok: true });
}
