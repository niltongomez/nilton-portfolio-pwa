// Service Worker para NILTON Portfolio PWA
const CACHE_NAME = 'nilton-portfolio-v1.0.0';
const CACHE_URLS = [
  '/',
  '/index.html',
  '/estilo1.css',
  '/manifest.json',
  'https://unpkg.com/ionicons@7.1.0/dist/ionicons/ionicons.esm.js',
  'https://unpkg.com/ionicons@7.1.0/dist/ionicons/ionicons.js'
];

// Instalación del Service Worker
self.addEventListener('install', event => {
  console.log('💾 Service Worker: Instalando...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('💾 Service Worker: Cachéando archivos...');
        return cache.addAll(CACHE_URLS);
      })
      .then(() => {
        console.log('✅ Service Worker: Instalación completada!');
        return self.skipWaiting();
      })
  );
});

// Activación del Service Worker
self.addEventListener('activate', event => {
  console.log('🚀 Service Worker: Activándose...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('🗑️ Service Worker: Eliminando caché antigua:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
      console.log('✅ Service Worker: Activado correctamente!');
      return self.clients.claim();
    })
  );
});

// Intercepción de requests (estrategia Cache First con Network Fallback)
self.addEventListener('fetch', event => {
  // Solo intercepiar requests GET
  if (event.request.method !== 'GET') return;
  
  // Ignorer requests de chrome extension
  if (event.request.url.startsWith('chrome-extension://')) return;
  
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Si está en cache, retornar del cache
        if (response) {
          console.log('📦 Desde Cache:', event.request.url);
          return response;
        }
        
        // Si no está en cache, hacer request a la red
        console.log('🌐 Desde Red:', event.request.url);
        return fetch(event.request)
          .then(response => {
            // Si es una respuesta válida, agregar al cache
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(CACHE_NAME)
                .then(cache => {
                  cache.put(event.request, responseClone);
                });
            }
            return response;
          })
          .catch(() => {
            // Si falla la red, mostrar página offline personalizada
            if (event.request.destination === 'document') {
              return new Response(`
                <!DOCTYPE html>
                <html>
                <head>
                  <title>NILTON - Offline</title>
                  <style>
                    body {
                      font-family: 'Segoe UI', sans-serif;
                      background: linear-gradient(135deg, #1e293b, #334155);
                      color: white;
                      text-align: center;
                      padding: 50px 20px;
                      min-height: 100vh;
                      margin: 0;
                      display: flex;
                      flex-direction: column;
                      justify-content: center;
                    }
                    .offline-logo {
                      font-size: 3rem;
                      margin-bottom: 20px;
                      color: #3b82f6;
                    }
                    h1 { color: #3b82f6; }
                    p { font-size: 1.2rem; margin: 20px 0; }
                    .retry-btn {
                      background: linear-gradient(45deg, #3b82f6, #8b5cf6);
                      color: white;
                      padding: 15px 30px;
                      border: none;
                      border-radius: 25px;
                      font-size: 1.1rem;
                      cursor: pointer;
                      margin-top: 30px;
                    }
                  </style>
                </head>
                <body>
                  <div class="offline-logo">📱</div>
                  <h1>&lt; NILTON /&gt;</h1>
                  <h2>Modo Offline</h2>
                  <p>No hay conexión a internet, pero puedes seguir usando la app!</p>
                  <p>El contenido estático está disponible en modo offline.</p>
                  <button class="retry-btn" onclick="window.location.reload()">
                    🔄 Reintentar Conexión
                  </button>
                </body>
                </html>
              `, {
                headers: { 'Content-Type': 'text/html' }
              });
            }
          });
      })
  );
});

// Notification API para updates
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Push notifications (opcional para futuro)
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body || 'Nueva actualización disponible!',
      icon: '/manifest.json',
      badge: '/manifest.json',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: data.primaryKey || 1
      },
      actions: [
        {
          action: 'explore',
          title: 'Ver Portfolio',
          icon: '/manifest.json'
        },
        {
          action: 'close',
          title: 'Cerrar',
          icon: '/manifest.json'
        }
      ]
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title || 'NILTON Portfolio', options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

console.log('🔥 NILTON Portfolio Service Worker cargado correctamente!');