import { NextRequest } from 'next/server';
import { db, fail, isAdmin } from '@/lib/server';

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return fail('Wrong admin key', 401);
  const form = await req.formData();
  const id = String(form.get('id'));
  const file = form.get('cover');
  if (!/^[0-9a-f-]{36}$/.test(id) || !(file instanceof File) || file.size > 2_000_000) return fail('Invalid cover photo');
  const s = db();
  const path = `covers/${id}/${crypto.randomUUID()}.jpg`;
  const up = await s.storage.from('eventsnap-thumbs').upload(path, file, { contentType: 'image/jpeg' });
  if (up.error) return fail(`Storage: ${up.error.message}`, 500);
  const { error } = await s.from('events').update({ cover_path: path }).eq('id', id);
  return error ? fail(`Database: ${error.message}`, 500) : Response.json({ ok: true });
}
