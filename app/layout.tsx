import './globals.css';
import { Instrument_Serif } from 'next/font/google';
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--serif' });
export const metadata = { title: 'EventSnap', robots: { index: false } };
export const viewport = { themeColor: '#ffffff', viewportFit: 'cover' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={serif.variable}><body><main>{children}</main></body></html>;
}
