/* Runs in the background so an alarm can arrive while the phone is locked. It stores nothing. */
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Check baby', { body: d.body || 'Open the app.', tag: 'baby-alarm', renotify: true, requireInteraction: true, icon: '/face-192.png', badge: '/badge-96.png', vibrate: [400, 150, 400, 150, 400], data: { id: d.id }, actions: d.id && d.id !== 'test' ? [{ action: 'ack', title: 'I’m checking' }] : [] }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const id = e.notification.data && e.notification.data.id;
  e.waitUntil((async () => {
    if (e.action === 'ack' && id) await fetch('/api/ack', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, text: 'Checking' }) }).catch(() => {});
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (l.length) { await l[0].focus().catch(() => {}); l[0].postMessage('open'); } else await self.clients.openWindow('/');
  })());
});
