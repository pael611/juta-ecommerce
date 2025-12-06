(function(){
  let client = null;
  async function ensureSupabase(){
    if (window.supabase) return true;
    return new Promise((resolve)=>{
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.async = true;
      s.onload = ()=>resolve(true);
      s.onerror = ()=>resolve(false);
      document.head.appendChild(s);
    });
  }
  async function getSupabase(){
    await (window.loadEnv ? window.loadEnv() : Promise.resolve());
    const ok = await ensureSupabase();
    if (!ok) return null;
    if (client) return client;
    const url = window.APP_ENV?.SUPABASE_URL || '';
    const key = window.APP_ENV?.SUPABASE_ANON_KEY || '';
    client = window.supabase.createClient(url, key);
    return client;
  }
  window.getSupabase = getSupabase;
})();
