// Bible in a Year — offline-first service worker.
//
// Strategy: stale-while-revalidate. Every request is answered from the
// on-device cache immediately if available (so the app opens instantly with
// no network dependency), while a fresh copy is fetched in the background
// and stored for next time. This means after you upload a new version of
// index.html to GitHub, the FIRST time you reopen the app it may still show
// the previous version (served instantly from cache), and the updated
// version will be ready the time after that, once the background fetch has
// completed. No action is needed on your part for this to happen.

const CACHE_NAME = 'bible-in-a-year-cache-v1';

self.addEventListener('install', function(event){
  self.skipWaiting();
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(names){
      return Promise.all(
        names.filter(function(name){ return name !== CACHE_NAME; })
             .map(function(name){ return caches.delete(name); })
      );
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event){
  if(event.request.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.match(event.request).then(function(cachedResponse){
        var networkFetch = fetch(event.request).then(function(networkResponse){
          if(networkResponse && networkResponse.status === 200){
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        }).catch(function(){
          return cachedResponse; // offline and nothing new to serve — fall back to cache
        });
        // Serve the cached copy immediately if we have one; otherwise wait on the network.
        return cachedResponse || networkFetch;
      });
    })
  );
});
