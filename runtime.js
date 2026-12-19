/* Standalone runtime for Market intelligence.
   Inside Claude (claude.ai artifacts) the page uses Claude's own runtime and this file does nothing.
   Anywhere else (GitHub Pages, a local server) it provides the same small API:
   - sample:    calls the Anthropic Messages API from the browser with the visitor's own API key
   - db + user: saves reports, profiles and settings in this browser's localStorage
   - downloads: saves Word, PowerPoint and Markdown files with a normal browser download */
(function () {
  if (window.claude && window.claude.use && !/[?&]standalone\b/.test(location.search)) return;
  const NS = 'mi:';
  const KEY = NS + 'apikey', MODEL = NS + 'model';
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch {} },
    keys() { try { return Object.keys(localStorage); } catch { return []; } }
  };

  /* ---------- db: documents as JSON in localStorage ---------- */
  const docKey = p => NS + 'doc:' + p;
  const db = {
    doc(path) {
      return {
        async get() { const raw = store.get(docKey(path)); const d = raw ? JSON.parse(raw) : null; return { exists: !!d, id: path.split('/').pop(), data: () => d }; },
        async set(data) { if (!store.set(docKey(path), JSON.stringify(data))) throw new Error('This browser\'s storage is full or blocked.'); },
        async delete() { store.del(docKey(path)); }
      };
    },
    collection(path) {
      return {
        async get() {
          const pre = docKey(path + '/');
          const docs = store.keys().filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map(k => {
            const d = JSON.parse(store.get(k)); return { id: k.slice(pre.length), data: () => d };
          });
          return { docs, size: docs.length, empty: !docs.length };
        }
      };
    }
  };
  const user = { async id() { return 'local'; } };

  /* ---------- downloads ---------- */
  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  };

  /* ---------- sample: Anthropic Messages API, called from the browser ---------- */
  let webOk = true;
  function err(message, code) { const e = new Error(message); if (code) e.code = code; return e; }
  async function call(body, signal) {
    const key = store.get(KEY);
    if (!key) { window.dispatchEvent(new CustomEvent('mi:needkey')); throw err('Add your Anthropic API key under Sources → Claude API to generate.', 'no_key'); }
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify(body)
    });
    if (!r.ok) {
      let m = ''; try { m = (await r.json())?.error?.message || ''; } catch {}
      if (r.status === 401) throw err('The API key was rejected. Check it under Sources → Claude API.', 'bad_key');
      if (r.status === 429) throw err('Rate limited. Try again in a minute.', 'rate_limited');
      throw err(m || ('Request failed (' + r.status + ')'), r.status === 400 && /web_search|tool/i.test(m) ? 'no_web' : undefined);
    }
    return r.json();
  }
  async function sample(prompt, opts = {}) {
    const model = store.get(MODEL) || 'claude-sonnet-5-5';
    const useWeb = !!opts.webSearch && webOk;
    const messages = [{ role: 'user', content: prompt }];
    const body = { model, max_tokens: 8000, messages };
    if (useWeb) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8 }];
    let res, blocks = [];
    try {
      for (let i = 0; i < 4; i++) {
        res = await call(body, opts.signal);
        blocks = blocks.concat(res.content || []);
        if (res.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: res.content });
      }
    } catch (e) {
      if (e.code === 'no_web' && useWeb) { webOk = false; return sample(prompt, { ...opts, webSearch: false }); }
      throw e;
    }
    const text = blocks.filter(b => b.type === 'text').map(b => b.text).join('');
    const seen = new Set(), sources = [];
    const add = (url, title) => { if (url && /^https?:\/\//.test(url) && !seen.has(url)) { seen.add(url); sources.push({ url, title: title || url }); } };
    blocks.forEach(b => (b.citations || []).forEach(c => add(c.url, c.title)));
    if (!sources.length) blocks.forEach(b => { if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) b.content.forEach(x => add(x.url, x.title)); });
    if (opts.onText) try { opts.onText({ text }); } catch {}
    return { text, sources, truncated: res?.stop_reason === 'max_tokens' };
  }
  sample.json = async (prompt, opts = {}) => {
    const r = await sample(prompt + '\n\nReturn only the JSON object.', opts);
    const m = (r.text || '').match(/\{[\s\S]*\}/); if (!m) throw err('No JSON came back.');
    return JSON.parse(m[0]);
  };
  sample.limits = async () => ({ webSearch: webOk });

  /* ---------- settings used by the page ---------- */
  window.MI_STANDALONE = {
    hasKey: () => !!store.get(KEY),
    setKey: k => k ? store.set(KEY, k.trim()) : store.del(KEY),
    model: () => store.get(MODEL) || 'claude-sonnet-5-5',
    setModel: m => store.set(MODEL, m)
  };

  /* ---------- first visit: load the sample report ---------- */
  if (window.MI_DEMO && !store.get(NS + 'seeded')) {
    const { report, profile } = window.MI_DEMO;
    if (report) store.set(docKey('data/users/local/' + report.id), JSON.stringify(report));
    if (profile && !store.get(docKey('data/users/local/profile'))) store.set(docKey('data/users/local/profile'), JSON.stringify(profile));
    store.set(NS + 'seeded', '1');
  }

  const api = { sample, db, user, downloads };
  window.claude = { use: async name => api[name] || null };
})();
