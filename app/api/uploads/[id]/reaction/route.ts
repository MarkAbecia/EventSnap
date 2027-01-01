import { NextRequest } from 'next/server';
import { db, fail, guestId, EMOJIS } from '@/lib/server';
type Ctx = { params: Promise<{ id: string }> };

async function react(req: NextRequest, { params }: Ctx, emoji: string | null) {
  const guest = guestId(req);
  if (!guest) return fail('Reload the page and try again', 401);
  const { id } = await params;
  const s = db();
  const { data } = await s.from('uploads').select('is_hidden, events(is_open)').eq('id', id).single();
  if (!data || data.is_hidden || !(data.events as unknown as { is_open: boolean }).is_open) return fail('Reactions are closed', 403);
  const { error } = emoji
    ? await s.from('reactions').upsert({ upload_id: id, guest_id: guest, emoji })
    : await s.from('reactions').delete().match({ upload_id: id, guest_id: guest });
  return error ? fail('Could not save your reaction', 500) : Response.json({ ok: true });
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  const { emoji } = await req.json();
  return EMOJIS.includes(emoji) ? react(req, ctx, emoji) : fail('Unknown reaction');
}
export const DELETE = (req: NextRequest, ctx: Ctx) => react(req, ctx, null);
