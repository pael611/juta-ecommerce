(function(){
  if (window.APP_ENV) return;
  async function loadEnv(){
    // Prefer injected env from /asset/config/env.js on Vercel/static hosting
    if (window.APP_ENV && Object.keys(window.APP_ENV).length) return window.APP_ENV;
    try {
      // Attempt to load public config script if not already loaded
      await new Promise((resolve) => {
        const existing = document.querySelector('script[src*="/asset/config/env.js"]');
        if (existing) return resolve();
        const s = document.createElement('script');
        s.src = '/asset/config/env.js';
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => resolve();
        document.head.appendChild(s);
      });
    } catch {}
    if (window.APP_ENV && Object.keys(window.APP_ENV).length) return window.APP_ENV;

    // Fallback: try to fetch .env (only works in local dev if served)
    const href = window.location.pathname || '';
    const candidates = href.includes('/pages/') ? ['../.env','./.env'] : ['./.env','./pages/.env'];
    let res = null;
    for (const p of candidates) {
      try { const r = await fetch(p); if (r.ok) { res = r; break; } } catch {}
    }
    if (!res) { window.APP_ENV = {}; return {}; }
    const text = await res.text();
    const env = {};
    text.split(/\r?\n/).forEach(line => {
      const l = line.trim(); if (!l || l.startsWith('#')) return;
      const i = l.indexOf('='); if (i > -1) env[l.slice(0,i).trim()] = l.slice(i+1).trim();
    });
    window.APP_ENV = env;
    return env;
  }
  window.loadEnv = loadEnv;
})();
