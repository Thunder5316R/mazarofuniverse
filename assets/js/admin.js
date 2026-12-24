/* Mazar of the Universes: content manager.
   Reads and writes the JSON files in /data through the GitHub REST API, so every
   change becomes a commit in the repository. The access token is typed by the
   admin and kept only in this browser. Never put a token in the code. */
(function () {
  'use strict';

  var API = 'https://api.github.com';
  var KEY = 'mazar-admin';
  var MAX_IMAGE = 2 * 1024 * 1024;

  /* What each data file holds. Field: [key, label, type] */
  var SCHEMA = {
    urs: { label: 'ওরশ ও মাহফিল', title: 'title', sub: 'date', fields: [
      ['date', 'তারিখ', 'date'], ['title', 'আয়োজনের নাম', 'text'], ['place', 'দরবার ও ঠিকানা', 'text'],
      ['bangla', 'বাংলা তারিখ (যেমন ১০ পৌষ ১৪৩৩)', 'text'], ['hijri', 'হিজরি তারিখ (যেমন ১৫ রজব ১৪৪৮)', 'text']] },
    mazars: { label: 'মাজার', title: 'name', sub: 'district', fields: [
      ['name', 'মাজার বা দরবারের নাম', 'text'], ['district', 'জেলা', 'district'], ['area', 'উপজেলা বা এলাকা', 'text'],
      ['summary', 'এক লাইনের পরিচিতি', 'text'], ['history', 'ইতিহাস', 'long'], ['urs', 'ওরশ ও আয়োজন', 'long'],
      ['map', 'গুগল ম্যাপের লিংক', 'url'], ['image', 'ছবি', 'image']] },
    places: { label: 'পবিত্র স্থান', title: 'name', sub: 'location', fields: [
      ['name', 'স্থানের নাম', 'text'], ['location', 'শহর ও দেশ', 'text'], ['text', 'বিবরণ', 'long'], ['image', 'ছবি', 'image']] },
    karamat: { label: 'অলৌকিক ঘটনা', title: 'title', sub: 'source', fields: [
      ['title', 'শিরোনাম', 'text'], ['text', 'ঘটনা', 'long'], ['source', 'সূত্র', 'text'], ['image', 'ছবি', 'image']] },
    posts: { label: 'ব্লগ', title: 'title', sub: 'date', fields: [
      ['title', 'শিরোনাম', 'text'], ['date', 'তারিখ', 'date'], ['author', 'লেখক', 'text'],
      ['excerpt', 'সারসংক্ষেপ (এক-দুই লাইন)', 'text'], ['body', 'পুরো লেখা (অনুচ্ছেদের মাঝে একটি ফাঁকা লাইন দিন)', 'long'], ['image', 'ছবি', 'image']] }
  };

  var $ = function (id) { return document.getElementById(id); };
  var cfg = {}, state = { col: null, items: [], sha: null, edit: null }, districts = [];

  function h(tag, attrs) {
    var e = document.createElement(tag), k, v;
    for (k in attrs || {}) {
      v = attrs[k];
      if (v == null || v === false) continue;
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    [].slice.call(arguments, 2).forEach(function add(c) {
      if (Array.isArray(c)) return c.forEach(add);
      if (c == null || c === false) return;
      e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    });
    return e;
  }
  function say(text, bad) { var s = $('status'); s.textContent = text || ''; s.className = bad ? 'bad' : ''; }

  /* ---------- text <-> base64 (UTF-8 safe) ---------- */
  function encode(text) {
    var bytes = new TextEncoder().encode(text), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function decode(b64) {
    var bin = atob(String(b64).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- GitHub ---------- */
  function gh(path, opt) {
    opt = opt || {};
    return fetch(API + '/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) + path, {
      method: opt.method || 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28' },
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) {
      if (r.ok) return r.json();
      var e = new Error(r.status === 401 ? 'টোকেন ঠিক নেই বা মেয়াদ শেষ।'
        : r.status === 403 ? 'এই টোকেনে লেখার অনুমতি নেই।'
        : r.status === 404 ? 'রিপোজিটরি, ব্রাঞ্চ বা ফাইল পাওয়া যায়নি। নাম ও টোকেনের অনুমতি মিলিয়ে দেখুন।'
        : r.status === 409 || r.status === 422 ? 'ফাইলটি এর মধ্যে অন্য কেউ বদলেছে। তালিকা নতুন করে আনা হলো, আবার চেষ্টা করুন।'
        : 'গিটহাব থেকে ত্রুটি এসেছে (' + r.status + ')।');
      e.status = r.status;
      throw e;
    });
  }
  function filePath(p) { return '/contents/' + p.split('/').map(encodeURIComponent).join('/'); }
  function readJson(p) {
    return gh(filePath(p) + '?ref=' + encodeURIComponent(cfg.branch)).then(function (f) {
      return { sha: f.sha, data: JSON.parse(decode(f.content)) };
    });
  }
  function writeFile(p, base64, message, sha) {
    return gh(filePath(p), { method: 'PUT', body: { message: message, content: base64, branch: cfg.branch, sha: sha || undefined } });
  }

  /* ---------- connection ---------- */
  function guess() {
    var m = /^([^.]+)\.github\.io$/.exec(location.hostname);
    if (!m) return {};
    var first = location.pathname.split('/')[1] || '';
    return { owner: m[1], repo: first && first.indexOf('.') < 0 ? first : location.hostname };
  }
  function restore() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || '{}'); } catch (e) {}
    var g = guess();
    $('owner').value = saved.owner || g.owner || '';
    $('repo').value = saved.repo || g.repo || '';
    $('branch').value = saved.branch || 'main';
    $('token').value = saved.token || '';
    $('remember').checked = !!saved.remember;
  }
  function connect() {
    cfg = { owner: $('owner').value.trim(), repo: $('repo').value.trim(), branch: $('branch').value.trim() || 'main', token: $('token').value.trim(), remember: $('remember').checked };
    if (!cfg.owner || !cfg.repo || !cfg.token) return say('ইউজারনেম, রিপোজিটরি ও টোকেন দিন।', true);
    try {
      localStorage.removeItem(KEY); sessionStorage.removeItem(KEY);
      (cfg.remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(cfg));
    } catch (e) {}
    say('সংযোগ হচ্ছে…');
    gh('').then(function () {
      return fetch('data/site.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).catch(function () { return {}; });
    }).then(function (site) {
      districts = site.districts || [];
      $('editor').hidden = false;
      drawTabs();
      return open('urs');
    }).catch(function (e) { say(e.message, true); });
  }
  function forget() {
    try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}
    $('token').value = ''; cfg.token = '';
    $('editor').hidden = true;
    say('টোকেন এই ব্রাউজার থেকে মুছে ফেলা হয়েছে।');
  }

  /* ---------- list ---------- */
  function drawTabs() {
    $('tabs').replaceChildren.apply($('tabs'), Object.keys(SCHEMA).map(function (k) {
      return h('button', { type: 'button', 'aria-pressed': String(k === state.col), onclick: function () { open(k); } }, SCHEMA[k].label);
    }));
  }
  function open(col) {
    state.col = col; state.edit = null;
    drawTabs(); $('form').hidden = true;
    say('তালিকা আনা হচ্ছে…');
    return readJson('data/' + col + '.json').then(function (f) {
      state.items = f.data; state.sha = f.sha;
      drawList(); say('');
    }).catch(function (e) { say(e.message, true); });
  }
  function drawList() {
    var s = SCHEMA[state.col], list = $('list');
    list.hidden = false;
    list.replaceChildren.apply(list, [
      h('div', { class: 'bar', style: 'margin:0 0 14px;justify-content:space-between;align-items:center' },
        h('h2', { style: 'margin:0' }, s.label + ' (' + String(state.items.length).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }) + 'টি)'),
        h('button', { class: 'primary', type: 'button', onclick: function () { edit(-1); } }, 'নতুন যোগ করুন'))
    ].concat(state.items.map(function (it, i) {
        var del = h('button', { class: 'danger', type: 'button' }, 'মুছুন'), armed = false;
        del.addEventListener('click', function () {
          if (!armed) { armed = true; del.textContent = 'নিশ্চিত মুছবেন?'; setTimeout(function () { armed = false; del.textContent = 'মুছুন'; }, 4000); return; }
          var next = state.items.slice(); next.splice(i, 1);
          commit(next, s.label + ': "' + (it[s.title] || '') + '" মুছে ফেলা হলো');
        });
        return h('div', { class: 'item' },
          h('div', null, h('b', null, it[s.title] || '(নাম নেই)'), h('span', null, it[s.sub] || '')),
          h('div', { class: 'bar', style: 'margin:0' }, h('button', { type: 'button', onclick: function () { edit(i); } }, 'সম্পাদনা'), del));
      })));
  }

  /* ---------- form ---------- */
  function edit(index) {
    var s = SCHEMA[state.col], item = index < 0 ? {} : state.items[index], form = $('form');
    state.edit = index;
    $('list').hidden = true; form.hidden = false;
    form.replaceChildren(h('div', null,
      h('h2', null, s.label + ': ' + (index < 0 ? 'নতুন' : 'সম্পাদনা')),
      s.fields.map(function (f) {
        var id = 'f-' + f[0], val = item[f[0]] || '', input;
        if (f[2] === 'long') input = h('textarea', { id: id, value: val });
        else if (f[2] === 'district') {
          var opts = districts.slice(); if (val && opts.indexOf(val) < 0) opts.push(val);
          input = h('select', { id: id }, opts.map(function (d) { return h('option', { value: d, selected: d === val }, d); }));
        } else if (f[2] === 'image') {
          input = [h('input', { id: id, type: 'text', value: val, placeholder: 'ছবি বেছে নিলে এখানে তার ঠিকানা বসবে' }),
            h('input', { type: 'file', accept: 'image/*', 'aria-label': 'ছবি আপলোড করুন', style: 'margin-top:8px', onchange: function (e) { upload(e.target, $(id)); } }),
            h('p', { class: 'hint' }, 'সর্বোচ্চ ২ এমবি। ছবিটি রিপোজিটরির assets/uploads ফোল্ডারে জমা হবে।')];
        } else input = h('input', { id: id, type: f[2] === 'date' ? 'date' : f[2] === 'url' ? 'url' : 'text', value: val });
        return [h('label', { for: id }, f[1]), input];
      }),
      h('div', { class: 'bar' },
        h('button', { class: 'primary', type: 'submit' }, 'সংরক্ষণ করুন'),
        h('button', { type: 'button', onclick: function () { form.hidden = true; $('list').hidden = false; } }, 'বাতিল'))));
    form.scrollIntoView({ block: 'start' });
  }
  function save(e) {
    e.preventDefault();
    var s = SCHEMA[state.col], old = state.edit < 0 ? {} : state.items[state.edit], item = {};
    item.id = old.id || state.col.charAt(0) + Date.now().toString(36);
    s.fields.forEach(function (f) { item[f[0]] = $('f-' + f[0]).value.trim(); });
    if (!item[s.title]) return say('"' + s.fields.filter(function (f) { return f[0] === s.title; })[0][1] + '" ঘরটি খালি রাখা যাবে না।', true);
    if (s.fields.some(function (f) { return f[2] === 'date' && !item[f[0]]; })) return say('তারিখ দিন।', true);
    var next = state.items.slice();
    if (state.edit < 0) next.push(item); else next[state.edit] = item;
    commit(next, s.label + ': "' + item[s.title] + '" ' + (state.edit < 0 ? 'যোগ করা হলো' : 'হালনাগাদ করা হলো'));
  }
  function commit(items, message) {
    var col = state.col;
    say('গিটহাবে সংরক্ষণ হচ্ছে…');
    lock(true);
    writeFile('data/' + col + '.json', encode(JSON.stringify(items, null, 2) + '\n'), message, state.sha).then(function (r) {
      state.items = items; state.sha = r.content.sha;
      $('form').hidden = true; drawList();
      say('সংরক্ষণ হয়েছে। এক-দুই মিনিটের মধ্যে ওয়েবসাইটে দেখা যাবে।');
    }).catch(function (e) {
      say(e.message, true);
      if (e.status === 409 || e.status === 422) return readJson('data/' + col + '.json').then(function (f) { state.items = f.data; state.sha = f.sha; });
    }).then(function () { lock(false); });
  }
  function lock(on) { [].forEach.call(document.querySelectorAll('#editor button'), function (b) { b.disabled = on; }); }

  function upload(fileInput, target) {
    var file = fileInput.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) return say('শুধু ছবি আপলোড করা যাবে।', true);
    if (file.size > MAX_IMAGE) return say('ছবিটি ২ এমবির বেশি। ছোট করে আবার দিন।', true);
    var name = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
    var path = 'assets/uploads/' + Date.now() + '-' + name;
    var reader = new FileReader();
    reader.onload = function () {
      say('ছবি আপলোড হচ্ছে…'); lock(true);
      writeFile(path, String(reader.result).split(',')[1], 'ছবি যোগ: ' + name).then(function () {
        target.value = path; say('ছবি আপলোড হয়েছে। এবার সংরক্ষণ করুন।');
      }).catch(function (e) { say(e.message, true); }).then(function () { lock(false); });
    };
    reader.readAsDataURL(file);
  }

  $('go').addEventListener('click', connect);
  $('forget').addEventListener('click', forget);
  $('form').addEventListener('submit', save);
  restore();
})();
