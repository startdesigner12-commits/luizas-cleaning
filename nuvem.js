/* Liga o app ao Supabase: conta com e-mail e senha, dados sincronizados e aviso de atualização.
   A chave abaixo é pública por definição. Quem protege os dados são as regras (RLS) do banco. */
(() => {
  const URL_ = 'https://tdhmivtdmfyxghtkbrqa.supabase.co', KEY = 'sb_publishable_bXS4aivNqKqVYVY4XEyFvA_mxdWY8Mj';
  const VERSION = document.querySelector('meta[name=app-version]').content;
  const sb = supabase.createClient(URL_, KEY), en = () => { try { return localStorage.getItem('luiza-lang') === 'en' } catch { return false } }, t = (pt, e) => en() ? e : pt;
  const css = document.createElement('style');
  css.textContent = `body>dialog.lc,body>dialog.lu{visibility:visible!important}dialog.lc::before,dialog.lu::before{display:none!important}.lc{border:0;margin:0;padding:max(24px,env(safe-area-inset-top)) 24px 32px;width:100%;height:100%;max-width:none;max-height:none;background:linear-gradient(#22314f,#1d4f63 45%,#22314f);color:#f3f6fc;overflow:auto}.lc[open]{display:grid;place-items:center}.lc form{width:100%;max-width:340px;display:grid;grid-template-columns:minmax(0,1fr)!important;gap:14px;padding:0}.lc form>*{grid-column:1!important}.lc img{width:min(46vw,170px,24dvh);height:auto;margin:0 auto}.lc h2{text-align:center;font-size:26px;margin:0}.lc p{margin:0;text-align:center;color:#c8d3e8}.lc label{display:grid;gap:6px;font-weight:600}.lc input{font:inherit;font-size:16px;padding:14px;border-radius:14px;border:1px solid #4a5d86;background:#131f38;color:#f3f6fc;width:100%}.lc button{font:inherit;font-weight:700;min-height:50px;border-radius:16px;border:0;cursor:pointer;background:#bfe593;color:#14233f}.lc button.gg{background:#fff;color:#1f1f1f}.lc button.alt{background:none;color:#bfe593}.lc button:disabled{opacity:.6}.lc .er{color:#ffab98;min-height:1.5em}.lu{border:0;border-radius:26px;padding:26px 22px;max-width:340px;width:calc(100% - 40px);background:#22314f;color:#f3f6fc;text-align:center}.lu::backdrop{background:#0b1325b3}.lu h2{margin:0 0 8px;font-size:22px}.lu p{margin:0 0 18px;color:#c8d3e8}.lu button{font:inherit;font-weight:700;width:100%;min-height:50px;border-radius:16px;border:0;cursor:pointer;background:#bfe593;color:#14233f}.lu button+button{background:none;color:#bfe593;margin-top:6px}`;
  document.head.append(css);

  /* ---------- conta ---------- */
  let denied = false, invite = (location.hash.match(/convite=([\w-]+)/) || [])[1] || '';
  const allowed = async () => { const { data, error } = await sb.from('members').select('user_id').maybeSingle(); if (error) throw error; return !!data };
  const ERR = {
    email: ['Confira o e-mail.', 'Check the email.'], password: ['Escolha uma senha mais forte, com pelo menos 8 caracteres.', 'Choose a stronger password, with at least 8 characters.'],
    invite: ['Este convite já foi usado ou venceu. Peça outro.', 'This invite was already used or expired. Ask for a new one.'], invite_email: ['Este convite foi feito para outro e-mail.', 'This invite is for a different email.'],
    exists: ['Este e-mail já tem acesso. Use Entrar.', 'This email already has access. Use Sign in.'], login: ['E-mail ou senha errados.', 'Wrong email or password.'],
    none: ['Esta conta não tem acesso ao app.', 'This account has no access to the app.'], net: ['Não consegui conectar. Confira a internet e tente de novo.', 'Could not connect. Check the internet and try again.']
  };
  function login() {
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'lc'; d.addEventListener('cancel', e => e.preventDefault()); document.body.append(d);
      let first = !!invite, email = '';
      const draw = () => {
        d.innerHTML = `<form><img src="logo.webp" width="520" height="625" alt="Luiza's Cleaning"><h2>${first ? t('Primeiro acesso', 'First access') : t('Entrar', 'Sign in')}</h2><p>${first ? t('Crie sua conta com e-mail e senha.', 'Create your account with an email and password.') : t('Use seu e-mail e sua senha.', 'Use your email and password.')}</p><label>E-mail<input name="email" type="email" autocomplete="username" required></label><label>${t('Senha', 'Password')}<input name="password" type="password" autocomplete="${first ? 'new-password' : 'current-password'}" minlength="${first ? 8 : 1}" maxlength="72" required></label><p class="er" role="alert"></p><button>${first ? t('Criar conta', 'Create account') : t('Entrar', 'Sign in')}</button>${invite ? `<button type="button" class="alt">${first ? t('Já tenho conta', 'I already have an account') : t('É meu primeiro acesso', 'This is my first access')}</button>` : `<p>${t('Esqueceu a senha? Peça um novo convite.', 'Forgot your password? Ask for a new invite.')}</p>`}</form>`;
        const f = d.querySelector('form'), er = d.querySelector('.er'), b = f.querySelector('button'), alt = d.querySelector('.alt'); f.email.value = email;
        if (alt) alt.onclick = () => { email = f.email.value; first = !first; draw() };
        f.onsubmit = async e => {
          e.preventDefault(); b.disabled = true; er.textContent = ''; email = f.email.value.trim().toLowerCase(); const password = f.password.value; let code = '';
          try {
            if (first) {
              const r = await fetch(URL_ + '/functions/v1/primeiro-acesso', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, code: invite }) });
              if (!r.ok) code = (await r.json().catch(() => ({}))).error || 'net';
              else { invite = ''; first = false; history.replaceState(null, '', location.pathname) }
            }
            if (!code) {
              const { error } = await sb.auth.signInWithPassword({ email, password });
              if (error) code = error.status === 400 ? 'login' : 'net'; else if (!await allowed()) { await sb.auth.signOut(); code = 'none' }
            }
          } catch { code = 'net' }
          if (code) { const m = ERR[code] || ERR.net; er.textContent = t(...m); b.disabled = false; return }
          d.close(); d.remove(); done();
        };
      };
      let google = false; const draw0 = draw;
      const gb = () => { if (!google || first || d.querySelector('.gg')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'gg'; b.textContent = t('Entrar com Google', 'Sign in with Google'); b.onclick = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); d.querySelector('form>button').after(b) };
      draw0(); d.showModal(); if (denied) d.querySelector('.er').textContent = t(...ERR.none);
      new MutationObserver(gb).observe(d, { childList: true }); fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } }).then(r => r.json()).then(c => { google = !!c.external?.google; gb() }).catch(() => {});
    });
  }
  /* a abertura com a logo piscando toca antes do login */
  const splash = new Promise(r => setTimeout(r, 2400));
  const session = (async () => {
    const { data } = await sb.auth.getSession();
    if (data.session && !invite) {
      try { if (await allowed()) return; denied = true; await sb.auth.signOut() } catch (e) { return }
    }
    await splash; await login();
  })();
  let left = false;
  window.LC = { backup: () => backup(), sair: async () => { left = true; await sb.auth.signOut({ scope: 'local' }); location.reload() } };
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && started && !left) location.reload() });

  /* ---------- dados ---------- */
  let started = false, writes = 0, busy = null, again = false, timer; const cache = new Map(), subs = [];
  const id = () => [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, '0')).join('');
  const snap = c => ({ docs: [...cache].filter(([p]) => p.startsWith(c + '/')).map(([p, d]) => ({ id: p.slice(c.length + 1), data: () => structuredClone(d) })), metadata: { fromCache: false } });
  const fire = c => subs.forEach(([k, f]) => { if (!c || k === c) f(snap(k)) });
  async function pull() {
    if (busy) { again = true; return busy }
    busy = (async () => {
      const w = writes, rows = [];
      for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('docs').select('path,data').order('path').range(i, i + 999); if (error) throw error; rows.push(...data); if (data.length < 1000) break }
      if (w !== writes) { again = true; return }
      const old = JSON.stringify([...cache]); cache.clear(); rows.forEach(r => cache.set(r.path, r.data)); if (!started || JSON.stringify([...cache]) !== old) fire();
    })().finally(() => { busy = null });
    await busy; if (again) { again = false; return pull() }
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(() => pull().catch(() => {}), 300) };
  const ok = ({ error }) => { if (error) throw error };
  const doc = p => ({
    id: p.split('/')[1],
    set: async v => { v = JSON.parse(JSON.stringify(v)); writes++; ok(await sb.from('docs').upsert({ path: p, data: v })); writes++; cache.set(p, v); fire(p.split('/')[0]) },
    delete: async () => { writes++; ok(await sb.from('docs').delete().eq('path', p)); writes++; cache.delete(p); fire(p.split('/')[0]) }
  });
  const db = { doc, collection: c => ({ doc: i => doc(c + '/' + (i || id())), onSnapshot: (f, bad) => { subs.push([c, f]); first.then(() => f(snap(c)), e => bad?.(e)) } }) };
  let first;
  const open = (async () => {
    await session; first = pull(); await first; started = true;
    sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, soon).subscribe();
    sb.rpc('fazer_backup', { p_kind: 'auto' }).then(() => {}, () => {});
    addEventListener('online', soon); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon() });
    return db;
  })();
  open.catch(() => {});

  /* ---------- backup ---------- */
  function backup() {
    const d = document.createElement('dialog'); d.setAttribute('aria-labelledby', 'bkh'); document.body.append(d); d.onclose = () => d.remove();
    const when = x => new Date(x).toLocaleString(en() ? 'en-GB' : 'pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), KIND = { auto: ['Automática', 'Automatic'], manual: ['Feita por você', 'Made by you'], antes: ['Antes de recuperar', 'Before restoring'] };
    let msg = '', list = null, ask = null, mail = '';
    const act = async (f, good) => { msg = t('Aguarde…', 'Please wait…'); draw(); try { await f(); msg = good } catch (e) { msg = e?.code === 'file' ? t('Este arquivo não é uma cópia do app.', 'This file is not a copy from the app.') : t('Não deu certo. Confira a internet e tente de novo.', 'It did not work. Check the internet and try again.') } await load() };
    const load = async () => { try { const { data, error } = await sb.from('backups').select('id,kind,made_at,items').order('made_at', { ascending: false }).limit(60); if (error) throw error; list = data } catch { list ||= []; msg ||= t('Não consegui abrir as cópias. Confira a internet.', 'Could not open the copies. Check the internet.') } draw() };
    const restore = f => act(async () => { ok(await f()); await pull() }, t('Dados recuperados. A versão de antes ficou guardada na lista.', 'Data restored. The previous version was kept in the list.'));
    function draw() {
      if (!d.isConnected) return;
      if (ask) {
        d.innerHTML = `<form><h2 id="bkh">${t('Recuperar esta cópia?', 'Restore this copy?')}</h2><p class="w" id="bkq"></p><div class="w end"><button type="button" id="bkn">${t('Cancelar', 'Cancel')}</button><button type="button" class="pri" id="bky">${t('Recuperar', 'Restore')}</button></div></form>`;
        d.querySelector('#bkq').textContent = ask.label + '. ' + t('Os dados de agora serão trocados pelos da cópia. Antes disso, o app guarda uma cópia de como está hoje.', 'The current data will be replaced by the copy. Before that, the app keeps a copy of how it is now.');
        d.querySelector('#bkn').onclick = () => { ask = null; draw() }; d.querySelector('#bky').onclick = () => { const f = ask.run; ask = null; restore(f) }; return;
      }
      d.innerHTML = `<form><h2 id="bkh">Backup</h2><p class="w" id="bkm"></p><button type="button" class="pri w" id="bkf">${t('Fazer cópia agora', 'Make a copy now')}</button><div class="w end"><button type="button" id="bkd">${t('Baixar cópia', 'Download copy')}</button><button type="button" id="bku">${t('Usar arquivo', 'Use a file')}</button></div><input type="file" accept=".json,application/json" hidden><p class="w" role="status"></p><h2 class="w">${t('Cópias guardadas', 'Saved copies')}</h2><div class="w">${list ? list.map(b => `<div class="rr"><span>${when(b.made_at)}<br><small class="soft">${t(...KIND[b.kind])}, ${b.items} ${b.items === 1 ? t('registro', 'record') : t('registros', 'records')}</small></span><button type="button" data-b="${b.id}">${t('Recuperar', 'Restore')}</button></div>`).join('') || `<p class="soft">${t('Nenhuma cópia ainda. O app faz uma por dia sozinho.', 'No copies yet. The app makes one a day by itself.')}</p>` : `<p class="soft">${t('Abrindo…', 'Opening…')}</p>`}</div><div class="w end"><button type="button" id="bkc">${t('Fechar', 'Close')}</button></div></form>`;
      d.querySelector('#bkm').textContent = (mail ? t('Conta: ', 'Account: ') + mail + '. ' : '') + t('Tudo fica salvo nesta conta. Em um celular novo, é só entrar com ela.', 'Everything is saved in this account. On a new phone, just sign in with it.');
      d.querySelector('[role=status]').textContent = msg; const file = d.querySelector('[type=file]');
      d.querySelector('#bkc').onclick = () => d.close(); d.querySelector('#bku').onclick = () => file.click();
      d.querySelector('#bkf').onclick = () => act(async () => ok(await sb.rpc('fazer_backup', { p_kind: 'manual' })), t('Cópia feita.', 'Copy made.'));
      d.querySelector('#bkd').onclick = async () => { try { await downloads.save({ filename: 'luizas-cleaning-backup-' + new Date().toISOString().slice(0, 10) + '.json', data: JSON.stringify({ app: 'luizas-cleaning', at: new Date().toISOString(), docs: Object.fromEntries([...cache].filter(([p]) => p !== 'settings/lock')) }) }); msg = t('Guarde este arquivo em um lugar seguro: ele tem os dados dos clientes.', 'Keep this file somewhere safe: it has your clients\' data.') } catch (e) { if (e.code !== 'declined') msg = t('Não consegui salvar o arquivo.', 'Could not save the file.') } draw() };
      file.onchange = async () => { const f = file.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.app !== 'luizas-cleaning' || !j.docs || typeof j.docs !== 'object' || Array.isArray(j.docs)) throw 0; ask = { label: t('Arquivo ', 'File ') + f.name, run: () => sb.rpc('recuperar', { p_data: j.docs }) }; msg = '' } catch { msg = t('Este arquivo não é uma cópia do app.', 'This file is not a copy from the app.') } draw() };
      d.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const x = list.find(y => y.id === +b.dataset.b); msg = ''; ask = { label: when(x.made_at), run: () => sb.rpc('recuperar_backup', { p_id: x.id }) }; draw() });
    }
    draw(); d.showModal(); sb.auth.getSession().then(({ data }) => { mail = data.session?.user?.email || ''; draw() }); load();
  }

  /* ---------- arquivos: no celular abre o compartilhar, no computador baixa ---------- */
  const downloads = { save: async ({ filename, data }) => {
    const f = new File([data], filename, { type: filename.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return { status: 'saved' } } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' } } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { status: 'saved' };
  } };
  window.claude = { use: async n => n === 'db' ? open : n === 'downloads' ? downloads : null };

  /* ---------- aviso de atualização ---------- */
  let later = 0;
  async function check() {
    if (document.hidden || Date.now() < later || document.querySelector('dialog[open]')) return;
    try {
      const v = (await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json()).v; if (!v || v === VERSION || document.querySelector('dialog[open]')) return;
      const d = document.createElement('dialog'); d.className = 'lu'; d.innerHTML = `<h2>${t('Tem uma atualização', 'There is an update')}</h2><p>${t('O app ganhou novidades. Leva só um segundo.', 'The app has something new. It only takes a second.')}</p><button>${t('Atualizar agora', 'Update now')}</button><button>${t('Depois', 'Later')}</button>`;
      const [a, b] = d.querySelectorAll('button'); a.onclick = () => location.reload(); b.onclick = () => d.close(); d.onclose = () => { later = Date.now() + 36e5; d.remove() }; document.body.append(d); d.showModal();
    } catch {}
  }
  setInterval(check, 60000); document.addEventListener('visibilitychange', check);
})();
