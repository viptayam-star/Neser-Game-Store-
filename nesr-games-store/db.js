/* طبقة البيانات (Supabase) */
const LIVE = !!(window.SUPABASE_URL && window.SUPABASE_KEY && window.supabase);
const feeFor = mb => mb > 1024 ? 5 : 1;
let DB;
if (LIVE) {
  const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const ok = r => { if (r.error) throw r.error; return r.data; };
  const put = async (bucket, file, uid) => {
    const path = `${uid}/${Date.now()}.${(file.type.split('/')[1] || 'jpg')}`;
    ok(await sb.storage.from(bucket).upload(path, file));
    return path;
  };
  DB = {
    async me() { const { data: { session } } = await sb.auth.getSession(); if (!session) return null;
      return ok(await sb.from('profiles').select('*').eq('id', session.user.id).single()); },
    async signup(name, email, password) { const d = ok(await sb.auth.signUp({ email, password, options: { data: { name } } })); return !!d.session; },
    async login(email, password) { ok(await sb.auth.signInWithPassword({ email, password })); },
    async logout() { await sb.auth.signOut(); },
    async settings() { return ok(await sb.from('settings').select('*').single()); },
    async saveSettings(s) { ok(await sb.from('settings').update(s).eq('id', 1)); },
    async games() { return ok(await sb.from('games').select('*').order('created_at', { ascending: false })); },
    async addGame(g, file, cover, me) {
      if (cover) g.cover_url = sb.storage.from('covers').getPublicUrl(await put('covers', cover, me.id)).data.publicUrl;
      const row = ok(await sb.from('games').insert(g).select().single());
      ok(await sb.from('game_files').insert({ game_id: row.id, ...file }));
      return row;
    },
    async file(id) { return ok(await sb.from('game_files').select('*').eq('game_id', id).maybeSingle()); },
    async order(o, receipt, me) { o.receipt = await put('receipts', receipt, me.id);
      ok(await sb.from('orders').insert({ ...o, amount_usd: 0, amount_egp: 0, user_id: me.id })); },
    async orders() { return ok(await sb.from('orders').select('*').order('created_at', { ascending: false })); },
    async receiptUrl(p) { return ok(await sb.storage.from('receipts').createSignedUrl(p, 300)).signedUrl; },
    async setOrder(id, status) { ok(await sb.from('orders').update({ status }).eq('id', id)); },
    async setGame(id, status) { ok(await sb.from('games').update({ status }).eq('id', id)); },
    async sales() { return ok(await sb.rpc('sales')); },
    async payouts() { return ok(await sb.from('payouts').select('*')); },
    async addPayout(game_id, amount_usd) { ok(await sb.from('payouts').insert({ game_id, amount_usd })); },
  };
} else {
  const soon = async () => { throw Error('التسجيل والنشر بيفتحوا قريب'); };
  DB = { me: async () => null, settings: async () => ({ egp_rate: 50 }), games: async () => [], orders: async () => [], file: async () => null,
    signup: soon, login: soon, logout: async () => {} };
}
