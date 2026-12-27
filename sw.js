/* Só cuida dos avisos na tela de bloqueio. Não guarda páginas, para o app sempre abrir na versão nova. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {} } catch {}
  e.waitUntil(registration.showNotification(n.title || "Luiza's Cleaning", { body: n.body || '', lang: n.lang, tag: n.tag, icon: 'icon-180.png', data: n.navigate }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : clients.openWindow(e.notification.data || './')));
});
