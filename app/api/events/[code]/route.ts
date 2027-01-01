import { NextRequest, NextResponse } from 'next/server';
import { db, fail, guestId, guestCookie } from '@/lib/server';

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const s = db();
  const { data: event } = await s.from('events').select('*').eq('code', (await params).code).single();
  if (!event) return fail('Event not found', 404);
  const guest = guestId(req) ?? crypto.randomUUID();
  const page = Math.max(1, Number(req.nextUrl.searchParams.get('pages')) || 1);
  const { data, count } = await s.from('uploads')
    .select('id, created_at, mime_type, thumb_path, guest_name, caption, reactions(emoji, guest_id)', { count: 'exact' })
    .eq('event_id', event.id).eq('is_hidden', false)
    .order('created_at', { ascending: false }).range(0, Math.min(page, 20) * 30 - 1);
  const items = (data ?? []).map(u => ({
    id: u.id, date: u.created_at, video: u.mime_type.startsWith('video/'), name: u.guest_name, caption: u.caption,
    thumb: u.thumb_path && s.storage.from('eventsnap-thumbs').getPublicUrl(u.thumb_path).data.publicUrl,
    mine: u.reactions.find(r => r.guest_id === guest)?.emoji ?? null,
    counts: u.reactions.reduce<Record<string, number>>((c, r) => ({ ...c, [r.emoji]: (c[r.emoji] ?? 0) + 1 }), {})
  }));
  const res = NextResponse.json({ name: event.name, cover: event.cover_path && s.storage.from('eventsnap-thumbs').getPublicUrl(event.cover_path).data.publicUrl, open: event.is_open, total: count ?? 0, items });
  res.cookies.set('guest', guestCookie(guest), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30 });
  return res;
}
