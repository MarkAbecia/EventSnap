import { NextRequest } from 'next/server';
import { db, drive, fail, guestId, MAX_BYTES, TYPES } from '@/lib/server';

export async function POST(req: NextRequest) {
  const guest = guestId(req);
  if (!guest) return fail('Reload the page and try again', 401);
  const form = await req.formData();
  const fileId = String(form.get('fileId'));
  const guestName = String(form.get('guestName') ?? '').trim().slice(0, 40);
  if (!guestName) return fail('Enter your name to share.');
  const s = db();
  const { data: event } = await s.from('events').select('*').eq('code', String(form.get('code'))).eq('is_open', true).single();
  if (!event || !/^[\w-]+$/.test(fileId)) return fail('Uploads are closed', 403);
  const file = await (await drive(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=mimeType,size,parents`)).json();
  if (!file.parents?.includes(event.drive_folder_id) || !TYPES.includes(file.mimeType) || Number(file.size) > MAX_BYTES) return fail('Invalid file');
  const thumb = form.get('thumb');
  let thumb_path: string | null = null;
  if (thumb instanceof File && thumb.size < 900_000) {
    thumb_path = `${event.id}/${crypto.randomUUID()}.jpg`;
    const { error } = await s.storage.from('eventsnap-thumbs').upload(thumb_path, thumb, { contentType: 'image/jpeg' });
    if (error) thumb_path = null;
  }
  const { error } = await s.from('uploads').insert({
    event_id: event.id, drive_file_id: fileId, mime_type: file.mimeType, thumb_path,
    guest_id: guest, guest_name: guestName, caption: String(form.get('caption') ?? '').trim().slice(0, 300) || null
  });
  return error ? fail('Could not save the upload', 500) : Response.json({ ok: true });
}
