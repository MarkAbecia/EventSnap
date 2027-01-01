'use client';
import { useEffect, useState } from 'react';

const tl: Record<string, string> = {
  'Add photos or videos':'Magdagdag ng larawan o video','Your name':'Pangalan mo','Enter your name to share.':'Ilagay ang pangalan mo para makapag-share.','Write a caption':'Maglagay ng caption','Share':'I-share','Cancel':'Kanselahin',
  'Everyone with this link can see your uploads.':'Makikita ng lahat ng may link ang in-upload mo.',
  'Uploads are closed':'Sarado na ang pag-upload','No photos yet. Share the first one.':'Wala pang larawan. Ikaw ang maunang mag-share.',
  'Uploading':'Ina-upload','Uploaded':'Na-upload na','Show more':'Tingnan pa','Close':'Isara','Guest':'Bisita','posts':'post',
  'Feed':'Feed','Grid':'Grid','Loading':'Naglo-load','Event not found':'Hindi nahanap ang event',
  'Reload the page and try again':'I-reload ang page at subukan ulit','Use a photo or video under 200 MB':'Larawan o video na mas mababa sa 200 MB lang',
  'You reached the upload limit':'Naabot mo na ang limit ng upload','Upload failed':'Hindi na-upload',
  'Connection lost. Choose the file again':'Naputol ang koneksyon. Piliin ulit ang file',
  'Something went wrong. Try again':'Nagkaproblema. Subukan ulit',
  'Manage events':'Pamahalaan ang mga event','Admin key':'Admin key','Sign in':'Mag-sign in','New event name':'Pangalan ng bagong event',
  'Create event':'Gumawa ng event','Add cover photo':'Maglagay ng cover photo','Change cover photo':'Palitan ang cover photo',
  'Download QR code':'I-download ang QR code','Close uploads':'Isara ang upload','Open uploads':'Buksan ang upload',
  'Latest uploads':'Mga bagong upload','View':'Tingnan','Hide':'Itago','Unhide':'Ipakita','Hidden':'Nakatago',
  'Scan your event QR code to share photos and videos.':'I-scan ang QR code ng event para mag-share ng larawan at video.','Privacy policy':'Patakaran sa privacy'
};

export function useLang() {
  const [lang, set] = useState<'en' | 'tl'>('en');
  useEffect(() => { try { if (localStorage.getItem('lang') === 'tl') set('tl'); } catch {} }, []);
  const toggle = () => { const next = lang === 'en' ? 'tl' : 'en'; set(next); try { localStorage.setItem('lang', next); } catch {} };
  return { lang, toggle, t: (s: string) => (lang === 'tl' ? tl[s] ?? s : s) };
}
