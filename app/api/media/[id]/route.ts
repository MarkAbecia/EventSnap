import { NextRequest } from 'next/server';
import { db, drive, fail } from '@/lib/server';
export const maxDuration = 60;

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { data } = await db().from('uploads').select('drive_file_id, mime_type').eq('id', (await params).id).eq('is_hidden', false).single();
  if (!data) return fail('Not found', 404);
  const range = req.headers.get('range');
  const res = await drive(`https://www.googleapis.com/drive/v3/files/${data.drive_file_id}?alt=media`, range ? { headers: { range } } : {});
  const headers = new Headers({ 'content-type': data.mime_type, 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=300' });
  for (const h of ['content-length', 'content-range']) if (res.headers.has(h)) headers.set(h, res.headers.get(h)!);
  return new Response(res.body, { status: res.status, headers });
}
