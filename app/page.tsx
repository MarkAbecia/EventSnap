'use client';
import { useLang } from '@/lib/i18n';
export default function Home() {
  const { t, lang, toggle } = useLang();
  return <>
    <header className="bar"><span className="brand"><img src="/logo.png" alt="" width={32} height={32} />EventSnap</span><button onClick={toggle}>{lang === 'en' ? 'Tagalog' : 'English'}</button></header>
    <div className="pad"><p>{t('Scan your event QR code to share photos and videos.')}</p><a href="/privacy">{t('Privacy policy')}</a></div>
  </>;
}
