/* bimdocs offline support */
var V='bd-a4824145',CORE=["./", "offline.html", "assets/css/site.css?v=a4824145", "assets/js/site.js?v=a4824145", "assets/js/motion.js?v=a4824145", "assets/js/adjust.js?v=a4824145", "assets/js/calc.js?v=a4824145", "assets/search-index.json", "favicon.svg", "assets/fonts/inter-latin-400-normal.woff2", "assets/fonts/inter-latin-600-normal.woff2", "assets/fonts/instrument-serif-latin-400-normal.woff2"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(CORE)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  if(q.mode==='navigate'){e.respondWith(fetch(q).then(function(r){var c=r.clone();caches.open(V).then(function(x){x.put(q,c)});return r}).catch(function(){return caches.match(q).then(function(r){return r||caches.match('offline.html')})}));return}
  e.respondWith(fetch(q).then(function(n){if(n.ok){var c=n.clone();caches.open(V).then(function(x){x.put(q,c)})}return n}).catch(function(){return caches.match(q)}))});
