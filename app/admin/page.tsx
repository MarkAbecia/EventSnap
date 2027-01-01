'use client';
import { useState } from 'react';
import QRCode from 'qrcode';
import { useLang } from '@/lib/i18n';

type Ev = { id: string; code: string; name: string; is_open: boolean; cover: string | null; url: string; qr: string };
type Up = { id: string; guest_name: string | null; is_hidden: boolean };

async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * s; c.height = img.height * s;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise<Blob>(ok => c.toBlob(b => ok(b!), 'image/jpeg', 0.82));
}

export default function Admin() {
  const { t, lang, toggle } = useLang();
  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [events, setEvents] = useState<Ev[]>([]);
  const [uploads, setUploads] = useState<Up[]>([]);

  async function call(body?: object | FormData) {
    setError('');
    const headers = { 'x-admin-key': key };
    try {
      if (body) {
        const form = body instanceof FormData;
        const r = await fetch(form ? '/api/admin/cover' : '/api/admin', { method: 'POST', headers, body: form ? body : JSON.stringify(body) });
        if (!r.ok) throw new Error((await r.json()).error);
      }
      const r = await fetch('/api/admin', { headers });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setEvents(await Promise.all(d.events.map(async (e: Ev) => {
        const url = `${location.origin}/e/${e.code}`;
        return { ...e, url, qr: await QRCode.toDataURL(url, { width: 600 }) };
      })));
      setUploads(d.uploads);
    } catch (e) { setError((e as Error).message); }
  }
  async function cover(id: string, file?: File) {
    if (!file) return;
    try {
      const form = new FormData();
      form.set('id', id); form.set('cover', await shrink(file), 'cover.jpg');
      await call(form);
    } catch { setError('This image could not be read. Use a JPG or PNG.'); }
  }

  return <>
    <header className="bar"><span className="brand"><img src="/logo.png" alt="" width={32} height={32} />{t('Manage events')}</span><button onClick={toggle}>{lang === 'en' ? 'Tagalog' : 'English'}</button></header>
    <div className="pad">
      <input type="password" aria-label={t('Admin key')} placeholder={t('Admin key')} value={key} onChange={e => setKey(e.target.value)} />
      <button className="btn" onClick={() => call()}>{t('Sign in')}</button>
      <input type="text" aria-label={t('New event name')} placeholder={t('New event name')} value={name} onChange={e => setName(e.target.value)} />
      <button className="btn quiet" onClick={() => call({ action: 'create', name })}>{t('Create event')}</button>
      <span role="alert">{error}</span>
    </div>
    {events.map(e => <section key={e.id} className="card">
      {e.cover && <div className="hero"><img className="cover" src={e.cover} alt="" /><h2 className="title">{e.name}</h2></div>}
      <div className="pad">
        {!e.cover && <h2 className="title">{e.name}</h2>}
        <label className="btn">{t(e.cover ? 'Change cover photo' : 'Add cover photo')}<input type="file" accept="image/*" onChange={x => cover(e.id, x.target.files?.[0])} /></label>
        <img className="qr" src={e.qr} alt={`QR: ${e.name}`} />
        <a href={e.url}>{e.url}</a>
        <a href={e.qr} download="event-qr.png">{t('Download QR code')}</a>
        <button className="btn quiet" onClick={() => call({ action: 'open', id: e.id, value: !e.is_open })}>{t(e.is_open ? 'Close uploads' : 'Open uploads')}</button>
      </div>
    </section>)}
    <div className="pad">
      <h2>{t('Latest uploads')}</h2>
      {uploads.map(u => <div key={u.id} className="who">
        {u.is_hidden ? <span className="muted">{t('Hidden')}</span> : <a href={`/api/media/${u.id}`} target="_blank">{t('View')}</a>}
        <span>{u.guest_name ?? t('Guest')}</span>
        <button className="btn quiet" onClick={() => call({ action: 'hide', id: u.id, value: !u.is_hidden })}>{t(u.is_hidden ? 'Unhide' : 'Hide')}</button>
      </div>)}
    </div>
  </>;
}
