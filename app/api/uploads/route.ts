import { NextRequest } from 'next/server';
import { db, drive, fail, guestId, MAX_BYTES, MAX_PER_GUEST, TYPES } from '@/lib/server';

export async function POST(req: NextRequest) {
  const guest = guestId(req);
  if (!guest) return fail('Reload the page and try again', 401);
  const { code, name, type, size, guestName } = await req.json();
  if (!String(guestName ?? '').trim()) return fail('Enter your name to share.');
  if (!TYPES.includes(type) || !(size > 0 && size <= MAX_BYTES)) return fail('Use a photo or video under 200 MB');
  const s = db();
  const { data: event } = await s.from('events').select('*').eq('code', code).eq('is_open', true).single();
  if (!event) return fail('Uploads are closed', 403);
  const { count } = await s.from('uploads').select('id', { count: 'exact', head: true }).eq('guest_id', guest).eq('event_id', event.id);
  if ((count ?? 0) >= MAX_PER_GUEST) return fail('You reached the upload limit', 429);
  const res = await drive('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: process.env.APP_URL!, 'x-upload-content-type': type, 'x-upload-content-length': String(size) },
    body: JSON.stringify({ name: String(name).slice(0, 120), parents: [event.drive_folder_id] })
  });
  const url = res.headers.get('location');
  return url ? Response.json({ url }) : fail('Google Drive refused the upload', 502);
}
