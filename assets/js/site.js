/* Mazar of the Universes: public site.
   Every page is a small HTML shell. This script draws the header, the footer
   and the page content from the JSON files in /data. All text from the data
   files is inserted as plain text, never as HTML. */
(function () {
  'use strict';

  var page = document.body.dataset.page || 'home';
  var qs = new URLSearchParams(location.search);

  var NAV = [
    ['home', 'index.html', 'হোম'],
    ['about', 'about.html', 'আমাদের কথা'],
    ['mazars', 'mazars.html', 'মাজারসমূহ'],
    ['places', 'places.html', 'পবিত্র স্থান'],
    ['karamat', 'karamat.html', 'অলৌকিক ঘটনা'],
    ['blog', 'blog.html', 'ব্লগ'],
    ['contact', 'contact.html', 'যোগাযোগ']
  ];
  var ACTIVE = { mazar: 'mazars', post: 'blog' };
  var TOP = {
    about: ['আমাদের কথা', 'কেন এই উদ্যোগ, আর কারা আছেন এর সঙ্গে।'],
    mazars: ['মাজারসমূহ', 'জেলা বেছে নিন, অথবা নাম লিখে খুঁজুন।'],
    places: ['পবিত্র স্থান', 'মুসলিম জাহানের পবিত্র স্থান ও জিয়ারতের ঠিকানা।'],
    karamat: ['অলৌকিক ঘটনা', 'মানুষের মুখে মুখে ফেরা কারামতের কাহিনি। প্রতিটির সঙ্গে সূত্র লেখা থাকে।'],
    blog: ['ব্লগ', 'দরবার, অলি-আউলিয়া ও ওরশ নিয়ে লেখা।'],
    contact: ['যোগাযোগ', 'ওরশের তারিখ, দরবারের ইতিহাস বা ছবি পাঠাতে যোগাযোগ করুন।']
  };
  var LOGO = '<svg width="54" height="54" viewBox="0 0 64 64" aria-hidden="true"><path d="M6 27a27 27 0 1 0 52 0 23 23 0 0 1-52 0Z" fill="#ffd489"/><path d="M18 33c-3-9 5-17 14-21 9 4 17 12 14 21Z" fill="#7fc39b"/><path d="M32 13V5" stroke="#ffd489" stroke-width="1.600"/><circle cx="32" cy="8.600" r="2.200" fill="#ffd489"/><circle cx="32" cy="4" r="1.300" fill="#ffd489"/></svg>';

  /* ---------- small helpers ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag), k, v;
    for (k in attrs || {}) {
      v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    [].slice.call(arguments, 2).forEach(function add(c) {
      if (Array.isArray(c)) return c.forEach(add);
      if (c == null || c === false) return;
      e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    });
    return e;
  }
  var cache = {};
  function load(name) {
    return cache[name] || (cache[name] = fetch('data/' + name + '.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(name);
      return r.json();
    }));
  }
  function paras(text) {
    return String(text || '').split(/\n\s*\n/).filter(function (t) { return t.trim(); })
      .map(function (t) { return h('p', null, t.trim()); });
  }
  function pic(src, alt) {
    return src ? h('img', { src: src, alt: alt || '', loading: 'lazy' }) : h('div', { class: 'ph', role: 'img', 'aria-label': alt || '' });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }
  function toDate(s) { var p = String(s || '').split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function parts(d, opt) {
    var o = {};
    new Intl.DateTimeFormat('bn-BD', opt).formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  function longDate(s) { var p = parts(toDate(s), { day: 'numeric', month: 'long', year: 'numeric' }); return p.day + ' ' + p.month + ' ' + p.year; }
  function section(cls, id) {
    var w = h('div', { class: 'wrap' }, [].slice.call(arguments, 2));
    return h('section', { class: 'band ' + cls, id: id }, w);
  }

  /* ---------- header and footer ---------- */
  function nav(site) {
    var brand = h('a', { class: 'brand', href: 'index.html' });
    brand.innerHTML = LOGO;
    brand.appendChild(h('div', null, h('b', null, site.name), h('span', null, site.tagline)));
    var cur = ACTIVE[page] || page;
    return h('div', { class: 'nav' }, brand, h('nav', { 'aria-label': 'প্রধান মেনু' }, NAV.map(function (n) {
      return h('a', { href: n[1], 'aria-current': n[0] === cur ? 'page' : null }, n[2]);
    })));
  }
  function footer(site) {
    return h('footer', { class: 'night' }, h('div', { class: 'wrap' }, h('b', null, site.name), h('span', null, site.footer)));
  }
  function pageTop(site, title, lead) {
    return h('header', { class: 'pagetop' }, nav(site), h('div', { class: 'wrap' }, h('h1', null, title), lead && h('p', null, lead)));
  }

  /* ---------- building blocks ---------- */
  function ursBlock(list) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var up = list.filter(function (u) { return toDate(u.date) >= today; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (!up.length) return h('div', { class: 'empty', style: 'color:#0a2f45' }, 'সামনের ওরশের তারিখ শিগগিরই যোগ করা হবে।');
    function when(u) { var p = parts(toDate(u.date), { month: 'long', weekday: 'long' }); return p.month + ', ' + p.weekday; }
    function num(u) { return parts(toDate(u.date), { day: '2-digit' }).day; }
    var f = up[0], fp = parts(toDate(f.date), { month: 'long', weekday: 'long', year: 'numeric' });
    return h('div', { class: 'urs' },
      h('article', { class: 'urs-card' },
        h('div', null, h('div', { class: 'num' }, num(f)), h('div', { class: 'day' }, fp.month + ' ' + fp.year + ', ' + fp.weekday),
          h('div', null, [f.bangla, f.hijri].filter(Boolean).join(', '))),
        h('div', null, h('h3', null, f.title), h('div', null, f.place))),
      h('div', { class: 'urs-list' }, up.slice(1, 7).map(function (u) {
        return h('div', { class: 'urs-row' }, h('div', { class: 'num' }, num(u)),
          h('div', { class: 'body' },
            h('div', { class: 'what' }, h('b', null, u.title), h('span', { class: 'mute' }, u.place)),
            h('div', { class: 'when' }, when(u), h('br'), [u.bangla, u.hijri].filter(Boolean).join(', '))));
      })));
  }

  function directory(site, mazars, opt) {
    var state = { d: 'সব', q: opt.q || '' };
    var chips = h('div', { class: 'chips' }), list = h('div');
    function draw() {
      chips.replaceChildren.apply(chips, ['সব'].concat(site.districts).map(function (d) {
        return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(d === state.d), onclick: function () { state.d = d; draw(); } }, d);
      }));
      var q = state.q.trim();
      var rows = mazars.filter(function (m) {
        return (state.d === 'সব' || m.district === state.d) &&
          (!q || [m.name, m.district, m.area, m.summary].join(' ').indexOf(q) > -1);
      });
      if (opt.limit && state.d === 'সব' && !q) rows = rows.slice(0, opt.limit);
      list.replaceChildren.apply(list, rows.length ? rows.map(function (m) {
        return h('a', { class: 'row', href: 'mazar.html?id=' + encodeURIComponent(m.id) },
          h('span', { class: 'name' }, m.name), h('span', { class: 'dist' }, m.district),
          h('span', { class: 'info' }, [m.area, m.summary].filter(Boolean).join('। ')));
      }) : [h('div', { class: 'empty' }, 'এখানে এখনো কোনো দরবারের তথ্য নেই। আপনার জানা থাকলে পাঠিয়ে দিন, যাচাই করে যোগ করা হবে।', h('br'), h('a', { href: 'contact.html' }, 'দরবারের তথ্য পাঠান'))]);
    }
    draw();
    var side = h('div', { class: 'side' }, opt.heading,
      opt.search && h('label', { for: 'q', style: 'display:block;margin-bottom:6px;font-weight:600' }, 'নাম বা এলাকা লিখুন'),
      opt.search && h('input', { id: 'q', class: 'field', type: 'search', value: state.q, oninput: function (e) { state.q = e.target.value; state.d = 'সব'; draw(); } }),
      chips);
    return h('div', { class: 'cols' }, side, h('div', { class: 'main' }, list, opt.more));
  }

  function placeCard(p, full) {
    return h('article', { class: 'card' }, pic(p.image, p.name), h('h3', null, p.name), h('span', null, p.location), full && paras(p.text));
  }
  function story(k, big) {
    return h('article', { class: 'story' + (big ? ' big' : '') }, pic(k.image, k.title),
      h('div', null, h('h3', null, k.title), paras(k.text), k.source && h('p', { class: 'src' }, 'সূত্র: ' + k.source)));
  }
  function postRow(p) {
    return h('a', { class: 'post', href: 'post.html?id=' + encodeURIComponent(p.id) },
      h('time', { datetime: p.date }, longDate(p.date)), h('h3', null, p.title), h('p', null, p.excerpt));
  }
  function byNewest(posts) { return posts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function contactBlock(site) {
    return [h('a', { class: 'big-link', href: 'tel:' + site.phone }, site.phoneDisplay),
      h('div', { class: 'links' },
        h('a', { href: 'mailto:' + site.email }, site.email),
        safeUrl(site.facebookPage) && h('a', { href: site.facebookPage, rel: 'noopener' }, 'ফেসবুক পেজ'),
        safeUrl(site.facebookGroup) && h('a', { href: site.facebookGroup, rel: 'noopener' }, 'ফেসবুক গ্রুপ'))];
  }

  /* ---------- pages ---------- */
  var PAGES = {
    home: function (site) {
      return Promise.all(['urs', 'mazars', 'places', 'karamat', 'posts'].map(load)).then(function (d) {
        var hero = h('header', { class: 'hero' }, h('img', { src: site.heroImage, alt: site.heroAlt || '' }), nav(site),
          h('div', { class: 'hero-text' }, h('h1', null, site.heroTitle), h('p', null, site.heroText),
            h('form', { class: 'search', action: 'mazars.html', method: 'get', role: 'search' },
              h('input', { type: 'search', name: 'q', 'aria-label': 'মাজার খুঁজুন', placeholder: 'দরবার বা এলাকার নাম লিখুন' }),
              h('button', { class: 'btn', type: 'submit' }, 'খুঁজুন'))));
        var k = d[3];
        return [hero, h('main', null,
          section('night', 'urs', h('div', { class: 'head' }, h('h2', null, 'সামনের ওরশ ও মাহফিল'),
            h('p', { class: 'mute' }, 'হিজরি তারিখ চাঁদ দেখার ওপর নির্ভর করে। যাওয়ার আগে দরবারে জেনে নিন।')), ursBlock(d[0])),
          section('light', 'mazars', directory(site, d[1], {
            limit: 7,
            heading: [h('h2', { style: 'margin-bottom:14px' }, 'মাজারসমূহ'), h('p', { class: 'mute', style: 'max-width:400px;margin-bottom:26px' }, 'জেলা বেছে নিন। সব মাজার দেখতে নিচের লিংকে যান।')],
            more: h('a', { class: 'more', href: 'mazars.html' }, 'সব মাজার দেখুন')
          })),
          section('peach', 'holy', h('h2', { style: 'margin-bottom:34px' }, 'পবিত্র স্থান'),
            h('div', { class: 'grid' }, d[2].slice(0, 6).map(function (p) { return placeCard(p); })),
            h('a', { class: 'more', href: 'places.html' }, 'সব পবিত্র স্থান দেখুন')),
          section('teal', 'karamat', h('h2', { style: 'margin-bottom:12px' }, 'অলৌকিক ঘটনা'),
            h('p', { class: 'lead', style: 'margin-bottom:44px' }, TOP.karamat[1]),
            k[0] && story(k[0], true), h('div', { class: 'two' }, k.slice(1, 3).map(function (x) { return story(x); })),
            h('a', { class: 'more', href: 'karamat.html' }, 'সব ঘটনা পড়ুন')),
          section('light', 'blog', h('h2', { style: 'margin-bottom:28px' }, 'ব্লগ'),
            byNewest(d[4]).slice(0, 3).map(postRow), h('a', { class: 'more', href: 'blog.html' }, 'সব লেখা পড়ুন')),
          section('peach', 'about', h('div', { class: 'two' },
            h('div', null, h('h2', { style: 'margin-bottom:18px' }, 'আমাদের কথা'), paras(site.about.slice(0, 2).join('\n\n')), h('a', { class: 'more', style: 'margin-top:8px', href: 'about.html' }, 'আরও পড়ুন')),
            h('div', null, h('h2', { style: 'margin-bottom:18px' }, 'যোগাযোগ'), h('p', null, site.contactText), contactBlock(site)))))];
      });
    },
    about: function (site) {
      return [pageTop(site, TOP.about[0], TOP.about[1]), h('main', null, section('light', 'main', h('div', { class: 'article' }, paras(site.about.join('\n\n')))))];
    },
    contact: function (site) {
      return [pageTop(site, TOP.contact[0], TOP.contact[1]), h('main', null, section('light', 'main', h('div', { class: 'article' }, h('p', null, site.contactText), contactBlock(site))))];
    },
    mazars: function (site) {
      return load('mazars').then(function (m) {
        return [pageTop(site, TOP.mazars[0], TOP.mazars[1]), h('main', null, section('light', 'main', directory(site, m, { search: true, q: qs.get('q') || '' })))];
      });
    },
    mazar: function (site) {
      return load('mazars').then(function (all) {
        var m = all.filter(function (x) { return x.id === qs.get('id'); })[0];
        if (!m) return missing(site, 'এই মাজারের তথ্য পাওয়া যায়নি।', 'mazars.html', 'সব মাজার দেখুন');
        document.title = m.name + ' | ' + site.name;
        var map = safeUrl(m.map);
        return [pageTop(site, m.name, [m.area, m.district].filter(Boolean).join(', ')), h('main', null, section('light', 'main', h('div', { class: 'article' },
          m.image && pic(m.image, m.name), m.summary && h('p', null, m.summary),
          h('h2', null, 'ইতিহাস'), m.history ? paras(m.history) : h('p', { class: 'mute' }, 'এই দরবারের ইতিহাস এখনো যোগ করা হয়নি। আপনার জানা থাকলে আমাদের পাঠান।'),
          m.urs && [h('h2', null, 'ওরশ ও আয়োজন'), paras(m.urs)],
          map && [h('h2', null, 'ঠিকানা'), h('p', null, h('a', { href: map, rel: 'noopener', style: 'text-decoration:underline;text-underline-offset:5px' }, 'মানচিত্রে দেখুন'))],
          h('a', { class: 'back', href: 'mazars.html' }, 'সব মাজার দেখুন'))))];
      });
    },
    places: function (site) {
      return load('places').then(function (p) {
        return [pageTop(site, TOP.places[0], TOP.places[1]), h('main', null, section('peach', 'main', h('div', { class: 'grid' }, p.map(function (x) { return placeCard(x, true); }))))];
      });
    },
    karamat: function (site) {
      return load('karamat').then(function (k) {
        return [pageTop(site, TOP.karamat[0], TOP.karamat[1]), h('main', null, section('teal', 'main', h('div', { class: 'two' }, k.map(function (x) { return story(x); }))))];
      });
    },
    blog: function (site) {
      return load('posts').then(function (p) {
        return [pageTop(site, TOP.blog[0], TOP.blog[1]), h('main', null, section('light', 'main',
          p.length ? byNewest(p).map(postRow) : h('div', { class: 'empty' }, 'এখনো কোনো লেখা প্রকাশ হয়নি।')))];
      });
    },
    post: function (site) {
      return load('posts').then(function (all) {
        var p = all.filter(function (x) { return x.id === qs.get('id'); })[0];
        if (!p) return missing(site, 'এই লেখাটি পাওয়া যায়নি।', 'blog.html', 'সব লেখা পড়ুন');
        document.title = p.title + ' | ' + site.name;
        return [pageTop(site, p.title), h('main', null, section('light', 'main', h('article', { class: 'article' },
          h('div', { class: 'meta' }, h('time', { datetime: p.date }, [longDate(p.date), p.author].filter(Boolean).join(' | '))),
          p.image && pic(p.image, p.title), paras(p.body), h('a', { class: 'back', href: 'blog.html' }, 'সব লেখা পড়ুন'))))];
      });
    }
  };
  function missing(site, text, href, label) {
    return [pageTop(site, 'পাওয়া যায়নি'), h('main', null, section('light', 'main', h('div', { class: 'empty' }, text, h('br'), h('a', { href: href }, label))))];
  }

  /* ---------- start ---------- */
  load('site').then(function (site) {
    if (TOP[page]) document.title = TOP[page][0] + ' | ' + site.name;
    return Promise.resolve(PAGES[page](site)).then(function (nodes) {
      document.body.replaceChildren.apply(document.body, nodes.concat(footer(site)));
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    });
  }).catch(function () {
    document.body.replaceChildren(h('div', { class: 'notice' },
      'The site data could not be loaded. Open the site through a web server (GitHub Pages, or XAMPP on your computer), not by double-clicking the HTML file. Also check that the files in the data folder are valid JSON.'));
  });
})();
