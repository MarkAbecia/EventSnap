const CONTACT = 'your-email@example.com'; // change this

export default function Privacy() {
  return <>
    <h1>Privacy policy</h1>
    <p>EventSnap lets event guests share photos and videos.</p>
    <h2>What we collect</h2>
    <p>The photos and videos you upload (including any details embedded in the files), the name you type if any, your reactions, and a cookie with a random ID that remembers your uploads and reactions.</p>
    <h2>Who can see it</h2>
    <p>Anyone with the event link can see uploads, names and reaction counts.</p>
    <h2>Where it is stored</h2>
    <p>Original files are stored in the organizer’s Google Drive. Records and thumbnails are stored in Supabase. The app is served by our hosting provider.</p>
    <h2>Google user data</h2>
    <p>The app asks the organizer for access only to the Drive files and folders it creates. It uses them to store and show event uploads, and does not sell this data or use it for advertising.</p>
    <h2>Retention and removal</h2>
    <p>Uploads are kept until the organizer deletes them. To have yours removed, or to ask about your data, email {CONTACT}.</p>
  </>;
}
