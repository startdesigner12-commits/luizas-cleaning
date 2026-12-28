/* Liga o app ao Supabase: cada aparelho é liberado por um link de uso limitado, com dados sincronizados e aviso de atualização.
   A chave abaixo é pública por definição. Quem protege os dados são as regras (RLS) do banco. */
(() => {
  const URL_ = 'https://tdhmivtdmfyxghtkbrqa.supabase.co', KEY = 'sb_publishable_bXS4aivNqKqVYVY4XEyFvA_mxdWY8Mj';
  const VERSION = document.querySelector('meta[name=app-version]').content;
  const sb = supabase.createClient(URL_, KEY), en = () => { try { return localStorage.getItem('luiza-lang') === 'en' } catch { return false } }, t = (pt, e) => en() ? e : pt;
  const css = document.createElement('style');
  css.textContent = `body>dialog.lc,body>dialog.lu{visibility:visible!important}dialog.lc::before,dialog.lu::before{display:none!important}.lc{border:0;margin:0;padding:max(24px,env(safe-area-inset-top)) 24px 32px;width:100%;height:100%;max-width:none;max-height:none;background:linear-gradient(#22314f,#1d4f63 45%,#22314f);color:#f3f6fc;overflow:auto}.lc[open]{display:grid;place-items:center}.lc form{width:100%;max-width:340px;display:grid;grid-template-columns:minmax(0,1fr)!important;gap:14px;padding:0}.lc form>*{grid-column:1!important}.lc img{width:min(46vw,170px,24dvh);height:auto;margin:0 auto}.lc h2{text-align:center;font-size:26px;margin:0}.lc p{margin:0;text-align:center;color:#c8d3e8}.lc label{display:grid;gap:6px;font-weight:600}.lc input{font:inherit;font-size:16px;padding:14px;border-radius:14px;border:1px solid #4a5d86;background:#131f38;color:#f3f6fc;width:100%}.lc button{font:inherit;font-weight:700;min-height:50px;border-radius:16px;border:0;cursor:pointer;background:#bfe593;color:#14233f}.lc button.gg{background:#fff;color:#1f1f1f}.lc button.alt{background:none;color:#bfe593}.lc button:disabled{opacity:.6}.lc .er{color:#ffab98;min-height:1.5em}.lu{position:fixed;inset:0;margin:auto;height:fit-content;box-shadow:0 24px 70px #0009;border:1px solid #ffffff1f;border-radius:28px;padding:24px 22px;max-width:340px;width:calc(100% - 40px);background:#22314f;color:#f3f6fc;text-align:center}.lu::backdrop{background:#0b132599;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}.lu img{height:140px;width:140px;object-fit:cover;object-position:top;margin:0 auto 8px;display:block}@media(prefers-reduced-motion:no-preference){.lu[open]{animation:luin .4s cubic-bezier(.2,.9,.3,1.2)}@keyframes luin{from{opacity:0;transform:scale(.86)}}}.lu h2{margin:0 0 8px;font-size:22px}.lu p{margin:0 0 18px;color:#c8d3e8}.lu button{font:inherit;font-weight:700;width:100%;min-height:50px;border-radius:16px;border:0;cursor:pointer;background:#bfe593;color:#14233f}`;
  css.textContent += '.lu .pn{list-style:none;margin:14px 0 0;padding:0;text-align:left;display:grid;gap:10px;color:#c8d3e8;font-size:15px}.lu .pn b{display:block;color:#f3f6fc;font-size:16px}.lu .pn li{padding:12px 14px;border-radius:14px;background:#2e4063}.lu .ph{font-size:14px;margin-top:10px}.lu [role=status]:empty{display:none}.lu button.lt{background:none;color:#bfe593;margin-top:4px}';
  document.head.append(css);

  /* ---------- conta ---------- */
  /* O link libera o aparelho, que fica lembrado. O nome e o PIN são de cada aparelho (ver LOCAL). */
  const ls = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} } };
  const codeOf = x => (x.match(/(?:convite|entrar)=([\w-]+)/) || x.trim().match(/^([\w-]{20,100})$/) || [])[1] || '';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  /* No iPhone, sem manifest, o ícone guarda o endereço aberto, com o link. */
  if (!ios) { const m = document.createElement('link'); m.rel = 'manifest'; m.href = 'manifest.webmanifest'; document.head.append(m) }
  let invite = codeOf(location.hash) || codeOf(location.search);
  if (invite && invite === ls.get('luiza-link')) invite = '';
  const allowed = async () => { const { data, error } = await sb.from('members').select('user_id').maybeSingle(); if (error) throw error; return !!data };
  const ERR = {
    invite: ['Este link já foi usado ou venceu. Peça outro.', 'This link was already used or expired. Ask for a new one.'],
    none: ['Este celular não tem mais acesso. Peça um link novo.', 'This phone no longer has access. Ask for a new link.'],
    net: ['Não consegui conectar. Confira a internet e tente de novo.', 'Could not connect. Check the internet and try again.']
  };
  /* devolve '' se liberou ou o código do erro */
  async function redeem(code) {
    try {
      const r = await fetch(URL_ + '/functions/v1/primeiro-acesso', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) return ERR[j.error] ? j.error : 'net';
      for (let i = 0; ; i++) { const { error } = await sb.auth.verifyOtp({ token_hash: j.token, type: 'magiclink' }); if (!error) break; if (i === 2) return 'net'; await new Promise(r => setTimeout(r, 800)) }
      ls.set('luiza-link', code); ls.set('luiza-lock', null); /* no iPhone o link fica no endereço para o ícone da Tela de Início também abrir direto */ history.replaceState(null, '', location.pathname + (ios ? '?entrar=' + code + '#entrar=' + code : '')); return '';
    } catch { return 'net' }
  }
  function login(err) {
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'lc'; d.addEventListener('cancel', e => e.preventDefault()); document.body.append(d);
      const logo = `<img src="logo.webp" width="520" height="625" alt="Luiza's Cleaning">`;
      const ask = (e, v = '') => {
        d.innerHTML = `<form>${logo}<h2>${t('Liberar este celular', 'Unlock this phone')}</h2><p>${t('Cole o link ou o código de acesso que você recebeu.', 'Paste the access link or code you received.')}</p><label>${t('Link ou código', 'Link or code')}<input name="code" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><p class="er" role="alert"></p><button>${t('Continuar', 'Continue')}</button></form>`;
        const f = d.querySelector('form'), er = d.querySelector('.er'), b = d.querySelector('button'); f.code.value = v; if (e) er.textContent = t(...ERR[e]);
        f.onsubmit = async ev => { ev.preventDefault(); b.disabled = true; er.textContent = ''; const c = codeOf(f.code.value), x = c ? await redeem(c) : 'invite'; if (!x) return end(); er.textContent = t(...ERR[x]); b.disabled = false };
      };
      const end = () => { invite = ''; d.close(); d.remove(); done() };
      ask(err, err === 'net' ? invite : ''); d.showModal();
    });
  }
  /* a abertura com a logo piscando toca antes do primeiro acesso */
  const splash = new Promise(r => setTimeout(r, 2400));
  const session = (async () => {
    const { data } = await sb.auth.getSession(); let err = '';
    if (data.session) {
      if (invite && !(await redeem(invite))) { invite = ''; return }
      invite = '';
      try { if (await allowed()) return; err = 'none'; await sb.auth.signOut({ scope: 'local' }) } catch { return }
    } else if (invite) { err = await redeem(invite); if (!err) { invite = ''; return } }
    await splash; await login(err);
  })();
  window.LC = { backup: () => backup(), push: () => push(), update: () => update() };
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && started) location.reload() });

  /* ---------- dados ---------- */
  let started = false, writes = 0, busy = null, again = false, timer; const cache = new Map(), subs = [];
  /* nome, PIN e tema ficam só neste aparelho: cada pessoa tem os seus */
  const LOCAL = { 'settings/lock': 'luiza-lock', 'settings/theme': 'luiza-theme' };
  const mine = p => { try { return JSON.parse(ls.get(LOCAL[p])) } catch { return null } };
  const id = () => [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, '0')).join('');
  const snap = c => ({ docs: [...[...cache].filter(([p]) => !LOCAL[p]), ...Object.keys(LOCAL).map(p => [p, mine(p)]).filter(x => x[1])].filter(([p]) => p.startsWith(c + '/')).map(([p, d]) => ({ id: p.slice(c.length + 1), data: () => structuredClone(d) })), metadata: { fromCache: false } });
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
    set: async v => { v = JSON.parse(JSON.stringify(v)); if (LOCAL[p]) { ls.set(LOCAL[p], JSON.stringify(v)); return fire(p.split('/')[0]) } writes++; ok(await sb.from('docs').upsert({ path: p, data: v })); writes++; cache.set(p, v); fire(p.split('/')[0]) },
    delete: async () => { if (LOCAL[p]) { ls.set(LOCAL[p], null); return fire(p.split('/')[0]) } writes++; ok(await sb.from('docs').delete().eq('path', p)); writes++; cache.delete(p); fire(p.split('/')[0]) }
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
    let msg = '', list = null, ask = null;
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
      d.querySelector('#bkm').textContent = t('Tudo fica salvo na internet, não só neste celular. Em um celular novo, peça um link de acesso e os dados aparecem.', 'Everything is saved online, not only on this phone. On a new phone, ask for an access link and the data shows up.');
      d.querySelector('[role=status]').textContent = msg; const file = d.querySelector('[type=file]');
      d.querySelector('#bkc').onclick = () => d.close(); d.querySelector('#bku').onclick = () => file.click();
      d.querySelector('#bkf').onclick = () => act(async () => ok(await sb.rpc('fazer_backup', { p_kind: 'manual' })), t('Cópia feita.', 'Copy made.'));
      d.querySelector('#bkd').onclick = async () => { try { await downloads.save({ filename: 'luizas-cleaning-backup-' + new Date().toISOString().slice(0, 10) + '.json', data: JSON.stringify({ app: 'luizas-cleaning', at: new Date().toISOString(), docs: Object.fromEntries([...cache].filter(([p]) => p !== 'settings/lock')) }) }); msg = t('Guarde este arquivo em um lugar seguro: ele tem os dados dos clientes.', 'Keep this file somewhere safe: it has your clients\' data.') } catch (e) { if (e.code !== 'declined') msg = t('Não consegui salvar o arquivo.', 'Could not save the file.') } draw() };
      file.onchange = async () => { const f = file.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.app !== 'luizas-cleaning' || !j.docs || typeof j.docs !== 'object' || Array.isArray(j.docs)) throw 0; ask = { label: t('Arquivo ', 'File ') + f.name, run: () => sb.rpc('recuperar', { p_data: j.docs }) }; msg = '' } catch { msg = t('Este arquivo não é uma cópia do app.', 'This file is not a copy from the app.') } draw() };
      d.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const x = list.find(y => y.id === +b.dataset.b); msg = ''; ask = { label: when(x.made_at), run: () => sb.rpc('recuperar_backup', { p_id: x.id }) }; draw() });
    }
    draw(); d.showModal(); load();
  }

  /* ---------- avisos na tela de bloqueio ---------- */
  /* no iPhone só existe no app aberto pelo ícone da Tela de Início */
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const worker = async () => { await navigator.serviceWorker.register('sw.js'); return navigator.serviceWorker.ready };
  const bytes = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function call(body) {
    const { data } = await sb.auth.getSession();
    const r = await fetch(URL_ + '/functions/v1/avisos', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + data.session?.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('avisos ' + r.status); return r.json();
  }
  async function subOn() {
    const reg = await worker(); let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes((await call({})).key) });
    const j = s.toJSON(), { data } = await sb.auth.getUser();
    ok(await sb.from('push_subs').upsert({ endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: en() ? 'en' : 'pt', active: true, user_id: data.user.id }));
    ls.set('luiza-push', '1'); return s;
  }
  async function subOff() {
    const s = await (await worker()).pushManager.getSubscription();
    if (s) { ok(await sb.from('push_subs').update({ active: false }).eq('endpoint', s.endpoint)); await s.unsubscribe() }
    ls.set('luiza-push', null);
  }
  /* o iPhone pode trocar o endereço de envio: confere ao abrir o app e quando muda o idioma */
  if (can) open.then(() => { const renew = () => { if (ls.get('luiza-push') && Notification.permission === 'granted') subOn().catch(() => {}) }; renew(); document.getElementById('lang')?.addEventListener('click', () => setTimeout(renew, 200)) }, () => {});
  function push() {
    const d = document.createElement('dialog'); d.className = 'lu'; d.setAttribute('aria-labelledby', 'pnh'); document.body.append(d); d.onclose = () => { ls.set('luiza-push-ask', '1'); d.remove() };
    let msg = '', busy = false;
    const run = async f => { busy = true; msg = ''; draw(); try { msg = await f() || '' } catch { msg = t('Não deu certo. Confira a internet e tente de novo.', 'It did not work. Check the internet and try again.') } busy = false; draw() };
    const test = async s => (await call({ test: s.endpoint })).sent ? t('Mandei um aviso de teste. Ele chega em alguns segundos.', 'I sent a test alert. It arrives in a few seconds.') : t('Os avisos estão ligados, mas o teste não saiu. Tente de novo daqui a pouco.', 'Alerts are on, but the test was not sent. Try again in a moment.');
    function draw() {
      if (!d.isConnected) return;
      const on = can && Notification.permission === 'granted' && ls.get('luiza-push'), no = can && Notification.permission === 'denied';
      const title = on ? t('Avisos ligados', 'Alerts are on') : t('Quer receber avisos?', 'Want to get alerts?');
      const text = !can ? t('Abra o app pelo ícone na Tela de Início do iPhone. Os avisos não funcionam dentro do Safari.', 'Open the app from its Home Screen icon. Alerts do not work inside Safari.')
        : no ? t("Os avisos estão bloqueados neste celular. Abra Ajustes, toque em Notificações, escolha Luiza's Cleaning e ligue Permitir Notificações.", "Alerts are blocked on this phone. Open Settings, tap Notifications, choose Luiza's Cleaning and turn on Allow Notifications.")
        : t('Eles chegam na tela de bloqueio, mesmo com o app fechado:', 'They arrive on the lock screen, even with the app closed:');
      d.innerHTML = `<h2 id="pnh">${title}</h2><p>${text}</p>${can && !no ? `<ul class="pn"><li><b>${t('Pagamento do cliente', 'Client payment')}</b>${t('No dia seguinte à limpeza, às 9h', 'The day after the cleaning, at 9 AM')}</li><li><b>${t('Limpeza de amanhã', "Tomorrow's cleaning")}</b>${t('Horário e quem vai, às 18h', 'Time and who is going, at 6 PM')}</li><li><b>${t('Pagar a equipe', 'Pay the team')}</b>${t('A partir de domingo, às 9h, se faltar pagar', 'From Sunday, at 9 AM, if someone is unpaid')}</li><li><b>${t('Atualização do app', 'App update')}</b>${t('Quando sair uma versão nova', 'When a new version is out')}</li></ul><p class="ph">${t('Horários do Reino Unido.', 'UK time.')}</p>` : ''}<p role="status">${msg}</p>${can && !no ? `<button data-a="${on ? 'test' : 'on'}" ${busy ? 'disabled' : ''}>${busy ? t('Aguarde…', 'Please wait…') : on ? t('Enviar um teste', 'Send a test') : t('Ligar avisos', 'Turn on alerts')}</button>` : ''}${on ? `<button class="lt" data-a="off" ${busy ? 'disabled' : ''}>${t('Desligar neste celular', 'Turn off on this phone')}</button>` : ''}<button class="lt" data-a="x">${on || !can || no ? t('Fechar', 'Close') : t('Agora não', 'Not now')}</button>`;
    }
    d.onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'x') return d.close();
      /* a pergunta do iPhone precisa sair direto do toque, antes de qualquer espera */
      if (a === 'on') { const ask = Notification.requestPermission(); return run(async () => { if (await ask !== 'granted') return Notification.permission === 'denied' ? '' : t('Falta tocar em Permitir.', 'You still need to tap Allow.'); return test(await subOn()) }) }
      if (a === 'test') return run(async () => test(await subOn()));
      run(subOff);
    };
    draw(); d.showModal();
  }
  /* oferece uma vez em cada celular, depois do PIN e das novidades */
  if (can) open.then(() => { const offer = setInterval(() => { if (ls.get('luiza-push-ask') || Notification.permission !== 'default') return clearInterval(offer); if (free() && mine('settings/lock') && !document.body.classList.contains('lock')) { clearInterval(offer); push() } }, 1500) }, () => {});

  /* ---------- arquivos: no celular abre o compartilhar, no computador baixa ---------- */
  const downloads = { save: async ({ filename, data }) => {
    const f = new File([data], filename, { type: filename.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return { status: 'saved' } } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' } } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { status: 'saved' };
  } };
  window.claude = { use: async n => n === 'db' ? open : n === 'downloads' ? downloads : null };

  /* ---------- aviso de atualização ---------- */
  /* só aparece sem nenhuma janela aberta, para não perder o que está sendo digitado; atualiza sozinho, reinicia e volta no PIN */
  const free = () => !document.hidden && !document.querySelector('dialog[open]');
  /* devolve a versão nova, ou '' se este aparelho já está na última */
  async function newer() {
    const get = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw Error(r.status); return r };
    const v = (await (await get('version.json?t=' + Date.now(), { cache: 'no-store' })).json()).v; if (!v || v === VERSION) return '';
    /* renova a página guardada e confere se ela já é a nova, para não reiniciar à toa */
    const page = await (await get(location.pathname + location.search, { cache: 'reload' })).text(); return page.includes(`name="app-version" content="${v}"`) ? v : '';
  }
  /* tela Atualização do menu: verifica assim que abre */
  function update() {
    const d = document.createElement('dialog'); d.className = 'lu'; d.setAttribute('aria-labelledby', 'uph'); document.body.append(d); d.onclose = () => d.remove();
    let found = '';
    const show = (title, text, main, off) => { d.innerHTML = `<h2 id="uph">${title}</h2><p>${t('Versão neste celular:', 'Version on this phone:')} <b>${VERSION}</b></p><p role="status">${text}</p><button data-a="go" ${off ? 'disabled' : ''}>${main}</button><button class="lt" data-a="x">${t('Fechar', 'Close')}</button>` };
    const look = async () => {
      show(t('Atualização', 'Update'), t('Verificando…', 'Checking…'), t('Verificar de novo', 'Check again'), true);
      try { found = await newer(); found ? show(t('Tem uma atualização', 'There is an update'), t('Versão nova: ', 'New version: ') + found + '. ' + t('O app vai reiniciar e pedir o PIN.', 'The app will restart and ask for the PIN.'), t('Atualizar agora', 'Update now')) : show(t('O app está atualizado', 'The app is up to date'), t('Não tem nenhuma versão nova agora.', 'There is no new version right now.'), t('Verificar de novo', 'Check again')) }
      catch { show(t('Não consegui verificar', 'Could not check'), t('Confira a internet e tente de novo.', 'Check the internet and try again.'), t('Tentar de novo', 'Try again')) }
    };
    d.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'x') return d.close(); if (!found) return look(); b.disabled = true; b.textContent = t('Atualizando…', 'Updating…'); location.reload() };
    d.showModal(); look();
  }
  async function check() {
    if (!free()) return;
    try {
      if (!await newer() || !free()) return;
      const d = document.createElement('dialog'); d.className = 'lu'; d.setAttribute('aria-labelledby', 'luh'); d.innerHTML = `<img src="boneca.webp" alt=""><h2 id="luh">${t('Tem uma atualização', 'There is an update')}</h2><p>${t('O app vai atualizar e reiniciar. Depois é só digitar seu PIN.', 'The app will update and restart. Then just enter your PIN.')}</p><button></button>`;
      const b = d.querySelector('button'); let n = 10, tick;
      const go = () => { clearInterval(tick); b.disabled = true; b.textContent = t('Atualizando…', 'Updating…'); location.reload() };
      const label = () => { b.textContent = t('Atualizar agora', 'Update now') + ' (' + n + ')' };
      label(); tick = setInterval(() => { --n > 0 ? label() : go() }, 1000); b.onclick = go; d.addEventListener('cancel', e => e.preventDefault()); d.onclose = () => { if (n > 0 && !b.disabled) d.showModal() }; document.body.append(d); d.showModal();
    } catch {}
  }
  setInterval(check, 20000); document.addEventListener('close', () => setTimeout(check, 700), true); /* logo depois do PIN */ document.addEventListener('visibilitychange', check);
})();
