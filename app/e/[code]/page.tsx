'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLang } from '@/lib/i18n';

type Item = { id: string; video: boolean; date: string; name: string | null; caption: string | null; thumb: string | null; mine: string | null; counts: Record<string, number> };
const EMOJIS = ['❤️','😂','😮','👏'];

async function thumbnail(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const video = file.type.startsWith('video/');
    const el = video ? document.createElement('video') : new Image();
    await new Promise((ok, no) => {
      setTimeout(no, 8000);
      el.onerror = no;
      if (el instanceof HTMLVideoElement) { el.muted = true; el.playsInline = true; el.preload = 'auto'; el.onloadeddata = () => { el.currentTime = 0.1; }; el.onseeked = ok; }
      else el.onload = ok;
      el.src = url;
    });
    const w = el instanceof HTMLVideoElement ? el.videoWidth : el.width;
    const h = el instanceof HTMLVideoElement ? el.videoHeight : el.height;
    const c = document.createElement('canvas');
    const scale = Math.min(1, 1080 / Math.max(w, h));
    c.width = w * scale; c.height = h * scale;
    c.getContext('2d')!.drawImage(el, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

const send = (url: string, file: File, progress: (p: number) => void) => new Promise<string>((ok, no) => {
  const x = new XMLHttpRequest();
  x.open('PUT', url);
  x.upload.onprogress = e => progress(Math.round(e.loaded / e.total * 100));
  x.onload = () => x.status < 300 ? ok(JSON.parse(x.responseText).id) : no(new Error('Upload failed'));
  x.onerror = () => no(new Error('Connection lost. Choose the file again'));
  x.send(file);
});

async function check(res: Response) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'Something went wrong. Try again');
  return body;
}

export default function Page() {
  const { code } = useParams<{ code: string }>();
  const { t, lang, toggle } = useLang();
  const [data, setData] = useState<{ name: string; cover: string | null; open: boolean; total: number; items: Item[] }>();
  const [pages, setPages] = useState(1);
  const [name, setName] = useState('');
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const composer = useRef<HTMLDialogElement>(null);
  useEffect(() => { try { setName(localStorage.getItem('guestName') ?? ''); } catch {} }, []);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState('');
  const [grid, setGrid] = useState(false);
  const [view, setView] = useState<Item>();
  const dialog = useRef<HTMLDialogElement>(null);

  const load = useCallback(async () => {
    try { setData(await check(await fetch(`/api/events/${code}?pages=${pages}`))); }
    catch (e) { setStatus((e as Error).message); }
  }, [code, pages]);
  useEffect(() => { load(); const i = setInterval(load, 10000); return () => clearInterval(i); }, [load]);

  async function upload(files: File[]) {
    composer.current?.close();
    if (!name.trim()) return;
    setStatus('');
    let failed = '';
    for (const [i, file] of files.entries()) {
      const label = `${i + 1}/${files.length}`;
      setProgress(label);
      try {
        const { url } = await check(await fetch('/api/uploads', { method: 'POST', body: JSON.stringify({ code, name: file.name, type: file.type, size: file.size, guestName: name }) }));
        const fileId = await send(url, file, p => setProgress(`${label} · ${p}%`));
        const form = new FormData();
        form.set('code', code); form.set('fileId', fileId); form.set('guestName', name); form.set('caption', caption);
        const thumb = await thumbnail(file);
        if (thumb) form.set('thumb', thumb, 't.jpg');
        await check(await fetch('/api/uploads/complete', { method: 'POST', body: form }));
        await load();
      } catch (e) { failed = (e as Error).message; }
    }
    setProgress('');
    setCaption('');
    setStatus(failed || 'Uploaded');
  }

  async function react(item: Item, emoji: string) {
    try {
      await check(await fetch(`/api/uploads/${item.id}/reaction`, item.mine === emoji ? { method: 'DELETE' } : { method: 'PUT', body: JSON.stringify({ emoji }) }));
      await load();
    } catch (e) { setStatus((e as Error).message); }
  }
  const open = (item: Item) => { setView(item); dialog.current?.showModal(); };
  const ago = (date: string) => {
    const min = Math.round((Date.parse(date) - Date.now()) / 60000);
    const f = new Intl.RelativeTimeFormat(lang === 'tl' ? 'fil' : 'en', { numeric: 'auto' });
    return min > -60 ? f.format(min, 'minute') : min > -1440 ? f.format(Math.round(min / 60), 'hour') : f.format(Math.round(min / 1440), 'day');
  };

  if (!data) return <p className="pad">{t(status || 'Loading')}</p>;
  return <>
    <header className="bar"><span className="brand"><img src="/logo.png" alt="" width={32} height={32} />EventSnap</span><button onClick={toggle}>{lang === 'en' ? 'Tagalog' : 'English'}</button></header>
    {data.cover && <div className="hero"><img className="cover" src={data.cover} alt="" /><h1 className="title">{data.name}</h1></div>}
    <div className="pad">
      {!data.cover && <h1 className="title">{data.name}</h1>}
      <span className="muted">{data.total} {t('posts')}</span>
      {data.open ? <>
        <input type="text" aria-label={t('Your name')} placeholder={t('Your name')} value={name} required maxLength={40} onChange={e => { setName(e.target.value); try { localStorage.setItem('guestName', e.target.value); } catch {} }} />
        {!name.trim() && <span className="muted">{t('Enter your name to share.')}</span>}
        <span className="muted">{t('Everyone with this link can see your uploads.')}</span>
      </> : <span>{t('Uploads are closed')}</span>}
      <span role="status">{t(status)}</span>
    </div>
    <div className="tabs">
      <button aria-pressed={!grid} onClick={() => setGrid(false)}>{t('Feed')}</button>
      <button aria-pressed={grid} onClick={() => setGrid(true)}>{t('Grid')}</button>
    </div>
    {!data.items.length && <p className="pad muted">{t('No photos yet. Share the first one.')}</p>}
    {grid ? <div className="grid">{data.items.map(item => <button key={item.id} className="tile" aria-label={item.name ?? t('Guest')} onClick={() => open(item)}>
      {item.thumb ? <img src={item.thumb} alt="" loading="lazy" /> : item.video ? '▶' : ''}
    </button>)}</div> : data.items.map(item => <article key={item.id}>
      <div className="who">
        <span className="avatar">{(item.name ?? t('Guest'))[0].toUpperCase()}</span>
        <strong>{item.name ?? t('Guest')}</strong><span className="muted">{ago(item.date)}</span>
      </div>
      <button className="media" aria-label={item.name ?? t('Guest')} onClick={() => open(item)}>
        {(item.thumb || !item.video) && <img src={item.thumb ?? `/api/media/${item.id}`} alt="" loading="lazy" />}
        {item.video && <span className="play">▶ Video</span>}
      </button>
      <div className="reacts">{EMOJIS.map(e => <button key={e} disabled={!data.open} aria-pressed={item.mine === e} onClick={() => react(item, e)}>{e}{item.counts[e] && <small>{item.counts[e]}</small>}</button>)}</div>
      {item.caption && <p className="caption"><strong>{item.name}</strong> {item.caption}</p>}
    </article>)}
    {data.items.length < data.total && pages < 20 && <div className="pad"><button className="btn quiet" onClick={() => setPages(pages + 1)}>{t('Show more')}</button></div>}
    {data.open && <label className="fab">{progress ? `${t('Uploading')} ${progress}` : `+ ${t('Add photos or videos')}`}
      <input type="file" multiple accept="image/*,video/*" disabled={!!progress || !name.trim()} onChange={e => { const picked = [...e.target.files!]; e.target.value = ''; if (picked.length) { setFiles(picked); composer.current?.showModal(); } }} />
    </label>}
    <dialog ref={composer} className="composer">
      <div className="pad">
        <span>{files.map(x => x.name).join(', ')}</span>
        <textarea aria-label={t('Write a caption')} placeholder={t('Write a caption')} rows={4} maxLength={300} value={caption} onChange={e => setCaption(e.target.value)} />
        <button className="btn" onClick={() => upload(files)}>{t('Share')}</button>
        <button onClick={() => composer.current?.close()}>{t('Cancel')}</button>
      </div>
    </dialog>
    <dialog ref={dialog} onClose={() => setView(undefined)}>
      {view && (view.video ? <video src={`/api/media/${view.id}`} controls playsInline autoPlay /> : <img src={`/api/media/${view.id}`} alt="" />)}
      <button onClick={() => dialog.current?.close()}>{t('Close')}</button>
    </dialog>
  </>;
}
