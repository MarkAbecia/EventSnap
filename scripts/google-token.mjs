import { createServer } from 'http';
const redirect_uri = 'http://localhost:5555';
const { GOOGLE_CLIENT_ID: client_id, GOOGLE_CLIENT_SECRET: client_secret } = process.env;
console.log('Open this URL:\nhttps://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
  client_id, redirect_uri, response_type: 'code', access_type: 'offline', prompt: 'consent',
  scope: 'https://www.googleapis.com/auth/drive.file' }));
const server = createServer(async (req, res) => {
  const code = new URL(req.url, redirect_uri).searchParams.get('code');
  if (!code) return res.end();
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    body: new URLSearchParams({ code, client_id, client_secret, redirect_uri, grant_type: 'authorization_code' }) });
  console.log('GOOGLE_REFRESH_TOKEN=' + (await r.json()).refresh_token);
  res.end('Done. Check your terminal.');
  server.close();
}).listen(5555);
