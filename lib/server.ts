import { createClient } from '@supabase/supabase-js';
import { createHmac, timingSafeEqual } from 'crypto';
import type { NextRequest } from 'next/server';

export const MAX_BYTES = 200 * 1024 * 1024;
export const MAX_PER_GUEST = 50;
export const TYPES = ['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','video/mp4','video/quicktime','video/webm'];
export const EMOJIS = ['❤️','😂','😮','👏'];

export const db = () => createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false }, db: { schema: 'eventsnap' } });
export const fail = (error: string, status = 400) => Response.json({ error }, { status });

const sign = (v: string) => createHmac('sha256', process.env.COOKIE_SECRET!).update(v).digest('hex');
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const guestCookie = (id: string) => `${id}.${sign(id)}`;
export function guestId(req: NextRequest) {
  const [id, mac] = req.cookies.get('guest')?.value.split('.') ?? [];
  return id && mac && same(mac, sign(id)) ? id : null;
}
export function isAdmin(req: NextRequest) {
  const key = process.env.ADMIN_KEY;
  return !!key && same(sign(req.headers.get('x-admin-key') ?? ''), sign(key));
}

let cached = { token: '', expires: 0 };

async function driveToken(fresh = false) {
  if (!fresh && Date.now() < cached.expires) return cached.token;
  const res = await fetch(process.env.APPS_SCRIPT_URL!, { method: 'POST', body: process.env.APPS_SCRIPT_SECRET!, cache: 'no-store' });
  const token = (await res.text()).trim();
  if (!res.ok || !token || token.startsWith('<')) throw new Error('Google authorization failed');
  cached = { token, expires: Date.now() + 5 * 60 * 1000 };
  return token;
}

export async function drive(url: string, init: RequestInit = {}) {
  const call = async (fresh: boolean) => {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${await driveToken(fresh)}`);
    return fetch(url, { ...init, headers, cache: 'no-store' });
  };
  const res = await call(false);
  return res.status === 401 ? call(true) : res;
}
