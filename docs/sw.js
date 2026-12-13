/* bimdocs offline support */
var V='bd-3bd4dc5c6f',CORE=["./", "offline.html", "assets/css/site.css?v=4", "assets/js/site.js?v=4", "assets/js/motion.js?v=4", "assets/js/adjust.js?v=4", "assets/js/calc.js?v=4", "assets/search-index.json", "favicon.svg", "assets/fonts/inter-latin-400-normal.woff2", "assets/fonts/inter-latin-600-normal.woff2", "assets/fonts/instrument-serif-latin-400-normal.woff2"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(CORE)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  if(q.mode==='navigate'){e.respondWith(fetch(q).then(function(r){var c=r.clone();caches.open(V).then(function(x){x.put(q,c)});return r}).catch(function(){return caches.match(q).then(function(r){return r||caches.match('offline.html')})}));return}
  e.respondWith(caches.match(q).then(function(r){return r||fetch(q).then(function(n){if(n.ok){var c=n.clone();caches.open(V).then(function(x){x.put(q,c)})}return n})}))});
