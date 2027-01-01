/* Kindness Forward in numbers: reads data.json and draws every tab. No libraries. */
(function () {
  'use strict';
  var C = { navy: '#0e234b', sky: '#00a3e0', gold: '#fdb813', orange: '#f37023', magenta: '#d81b60', rule: '#d9dee7', quiet: '#b9c1cf', ink2: '#47536b' };
  var TABS = [['overview', 'Overview'], ['pledges', 'Pledges'], ['signups', 'Sign-ups'], ['website', 'Website'], ['broadcasts', 'Broadcasts'], ['social', 'Social'], ['reach', 'Reach'], ['email', 'Email and press']];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var D, state = { tab: 'overview', period: 'm', platform: 'All' };
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- words and numbers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return Math.round(n).toLocaleString('en-GB'); }
  function big(n) {
    if (n >= 1e6) return mil(n) + ' million';
    return fmt(n);
  }
  function mil(n) { var k = n < 1e7 ? 100 : 10, m = Math.round(n / (1e6 / k)) / k; return String(m); }
  function bigHTML(n) {
    if (n >= 1e6) return mil(n) + '<span class="unit">million</span>';
    return fmt(n);
  }
  function pct1(a, b) { return b ? (Math.round(1000 * a / b) / 10).toLocaleString('en-GB') + '%' : ''; }
  function ms(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function dayMonth(s) { var p = s.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1]; }
  function dayMon(s) { var p = s.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1].slice(0, 3); }
  function fullDate(s) { return dayMonth(s) + ' ' + s.slice(0, 4); }
  function monthName(s) { return MONTHS[+s.slice(5, 7) - 1]; }
  function range(a, b) { return a === b ? dayMonth(a) : a.slice(0, 7) === b.slice(0, 7) ? (+a.slice(8)) + ' to ' + dayMonth(b) : dayMonth(a) + ' to ' + dayMonth(b); }
  function plural(n, one, many) { return fmt(n) + ' ' + (n === 1 ? one : many); }
  function addDays(s, n) { return new Date(ms(s) + n * 864e5).toISOString().slice(0, 10); }

  var ARROW = '<svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path d="M6.5 1 12.5 12H.5z" fill="' + C.navy + '"/></svg>';

  /* ---------- periods: all words come from the dates ---------- */
  var PREV = { d1: 'pd1', w7: 'p7', m: 'pm', launch: 'before' };
  function P() { return state.period; }
  function per(p) { return p === 'all' ? ['0000-00-00', D.meta.through] : D.meta.periods[p]; }
  function inRange(d, a, b) { return d >= a && d <= b; }
  function lastOfMonth(s) { return addDays(s, 1).slice(8) === '01'; }
  function launchWords() { return dayMonth(D.meta.launch); }
  /* "yesterday", "in the last 7 days", "so far in December", "since 1 November" */
  function nowPhrase(p, b) {
    b = b || per(p);
    if (p === 'd1') return b[1] === addDays(D.meta.updated, -1) ? 'yesterday' : 'on ' + dayMonth(b[1]);
    if (p === 'w7') return b[1] === D.meta.through ? 'in the last 7 days' : 'in the 7 days to ' + dayMonth(b[1]);
    if (p === 'm') return (lastOfMonth(b[1]) ? 'in ' : 'so far in ') + monthName(b[1]);
    if (p === 'launch') return 'since ' + launchWords();
    return 'so far';
  }
  /* "the day before", "the 7 days before", "the same days of November", "the 57 days before 1 November" */
  function prevPhrase(p, pb) {
    pb = pb || per(PREV[p]);
    if (p === 'd1') return 'the day before';
    if (p === 'w7') return 'the 7 days before';
    if (p === 'm') return pb[0].slice(8) === '01' && lastOfMonth(pb[1]) ? monthName(pb[0]) : 'the same days of ' + monthName(pb[0]);
    if (p === 'launch') return 'the ' + (Math.round((ms(pb[1]) - ms(pb[0])) / 864e5) + 1) + ' days before ' + launchWords();
    return '';
  }
  function periodTitle(p) {
    var b = per(p);
    return { d1: 'Yesterday, ' + dayMonth(b[1]), w7: 'The last 7 days, ' + range(b[0], b[1]), m: monthName(b[1]) + (lastOfMonth(b[1]) ? '' : ' so far') + ', ' + range(b[0], b[1]), launch: 'Since ' + launchWords(), all: 'All time, through ' + dayMonth(b[1]) }[p];
  }
  function eventName(e) { return /[a-z]/i.test(e.short) ? 'the ' + dayMonth(e.date) + ' broadcast' : e.short; }
  function eventNote(cb, pb) {
    var names = D.meta.events.filter(function (e) { return inRange(e.date, pb[0], pb[1]) && !inRange(e.date, cb[0], cb[1]); }).map(eventName);
    return names.length ? ', which included ' + names.join(' and ') : '';
  }
  /* One comparison. Rose: arrow, bold change, the earlier number and its period.
     Fell or equal: plain grey text with the earlier number and its period, nothing else. */
  function cmp(cur, prev, p, o) {
    o = o || {};
    if (prev == null || cur == null || !PREV[p]) return '';
    var cb = o.cb || per(p), pb = o.pb || per(PREV[p]), f = o.fmt || fmt, words = prevPhrase(p, pb);
    if (cur > prev) {
      var counts = p === 'd1' || cur < 20 || prev < 20 || Math.round((cur - prev) / prev * 100) < 1;   // never "+0%"
      var amount = counts ? '+' + fmt(cur - prev) : '+' + Math.round((cur - prev) / prev * 100) + '%';
      return '<div class="growth' + (o.small ? ' small' : '') + '">' + ARROW + '<span><b>' + amount + '</b> from ' + f(prev) + ' in ' + words + '</span></div>';
    }
    return '<div class="cmp' + (o.small ? ' small' : '') + '">' + cap1(f(prev)) + ' in ' + words + eventNote(cb, pb) + '.</div>';
  }
  function added(n, p, o) {
    if (p === 'all' || n == null) return '';
    o = o || {};
    var when = p === 'd1' ? 'on ' + dayMonth((o.b || per(p))[1]) : nowPhrase(p, o.b);
    if (n === 0) return '<div class="added' + (o.small ? ' small' : '') + '">' + (o.none || 'Nothing new') + ' ' + when + '</div>';
    return '<div class="added' + (o.small ? ' small' : '') + '">' + (o.approx ? 'about ' : '') + '+' + (o.big ? big(n) : fmt(n)) + ' ' + nowPhrase(p, o.b) + '</div>';
  }
  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function mark(kind) { var t = { measured: 'Measured by us', partner: 'Reported by a partner', potential: 'Potential audience' }[kind]; return '<span class="mark ' + kind + '" role="img" aria-label="' + t + '" title="' + t + '"></span>'; }
  function tile(o) {
    return '<div class="tile">' +
      '<div class="tile-label">' + mark(o.mark || 'measured') + '<span>' + esc(o.label) + '</span></div>' +
      '<div class="tile-num">' + (o.approx ? '<span class="about">about</span>' : '') + o.value + '</div>' +
      (o.added || '') + (o.cmp || '') + (o.cap ? '<div class="cap">' + o.cap + '</div>' : '') + '</div>';
  }
  function lead(o) {
    return '<div class="lead block"><div class="lead-label">' + esc(o.label) + '</div>' +
      '<div class="lead-num' + (o.approx ? ' has-about' : '') + '">' + (o.approx ? '<span class="about">about</span>' : '') + o.value + '</div>' +
      (o.added || '') + (o.cmp || '') + (o.cap ? '<div class="cap">' + o.cap + '</div>' : '') + '</div>';
  }
  function bars(rows, color, quietName) {
    if (!rows.length) return '<p class="cap">Nothing to show for this period.</p>';
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
    return '<div class="bars">' + rows.map(function (r) {
      return '<div class="bar-row"><span class="name" title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="bar-track">' +
        '<span class="bar-fill" style="width:' + Math.max(1, Math.round(r[1] / max * 78)) + '%;background:' + (r[0] === quietName ? C.quiet : color || C.navy) + '"></span>' +
        '<span class="bar-val">' + fmt(r[1]) + '</span></span></div>';
    }).join('') + '</div>';
  }

  /* ---------- tooltip ---------- */
  var tipEl;
  function tipShow(html, x, y) {
    tipEl.innerHTML = html; tipEl.classList.add('on');
    var w = tipEl.offsetWidth, h = tipEl.offsetHeight, vw = document.documentElement.clientWidth;
    var left = Math.min(Math.max(8, x - w / 2), vw - w - 8), top = y - h - 14;
    if (top < 8) top = y + 18;
    tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
  }
  function tipHide() { tipEl.classList.remove('on'); }
  function bindTip(node, html) {
    node.addEventListener('pointerenter', function (e) { tipShow(html, e.clientX, e.clientY); });
    node.addEventListener('pointermove', function (e) { tipShow(html, e.clientX, e.clientY); });
    node.addEventListener('pointerleave', tipHide);
    node.addEventListener('click', function (e) { tipShow(html, e.clientX, e.clientY); e.stopPropagation(); });
    node.addEventListener('focus', function () { var r = node.getBoundingClientRect(); tipShow(html, r.left + r.width / 2, r.top); });
    node.addEventListener('blur', tipHide);
  }

  /* ---------- svg helpers ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function S(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function niceTicks(max, count) {
    if (max <= 0) return [0, 1];
    var raw = max / (count || 3), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    if (step < 1) step = 1;
    var out = [], v = 0;
    while (v < max + step * 0.999) { out.push(v); v += step; }
    return out;
  }
  function short(n) { return n >= 1e6 ? (n / 1e6) + 'm' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : fmt(n); }
  function monoPath(pt) {
    var n = pt.length, i;
    if (n < 2) return '';
    if (n === 2) return 'M' + pt[0][0] + ',' + pt[0][1] + 'L' + pt[1][0] + ',' + pt[1][1];
    var d = [], m = [];
    for (i = 0; i < n - 1; i++) d.push((pt[i + 1][1] - pt[i][1]) / (pt[i + 1][0] - pt[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    var path = 'M' + pt[0][0].toFixed(1) + ',' + pt[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = (pt[i + 1][0] - pt[i][0]) / 3;
      path += 'C' + (pt[i][0] + h).toFixed(1) + ',' + (pt[i][1] + m[i] * h).toFixed(1) + ' ' + (pt[i + 1][0] - h).toFixed(1) + ',' + (pt[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' + pt[i + 1][0].toFixed(1) + ',' + pt[i + 1][1].toFixed(1);
    }
    return path;
  }

  /* The ribbon: one smooth, even, thick line. pts = [{d:'2026-11-01', v:430, tip:'...'}] */
  function ribbon(box, pts, o) {
    box.innerHTML = '';
    var W = Math.max(280, box.clientWidth), H = o.height || 300, phone = W < 520;
    var thick = o.thick || (phone ? 11 : 16);
    var mL = o.flat ? 40 : 6, mR = phone ? 62 : 84, mT = 34, mB = 30;
    var x0 = ms(pts[0].d), x1 = ms(pts[pts.length - 1].d);
    var vals = pts.map(function (p) { return p.v; }), vmax = Math.max.apply(null, vals), vmin = Math.min.apply(null, vals);
    var base = o.zero ? 0 : Math.max(0, vmin - (vmax - vmin) * 0.18);
    var top = vmax + (vmax - base) * 0.04;
    var X = function (t) { return mL + thick / 2 + (x1 === x0 ? 0 : (t - x0) / (x1 - x0)) * (W - mL - mR - thick); };
    var Y = function (v) { return mT + (1 - (v - base) / ((top - base) || 1)) * (H - mT - mB); };
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img', 'aria-label': o.summary });
    // quiet horizontal guides with the value written on the line
    var ticks = [], st, tv;
    if (o.zero) ticks = niceTicks(top, 3).filter(function (t) { return t > 0 && t <= top; });
    else { st = niceTicks(vmax - vmin, 3)[1] || 1; for (tv = Math.ceil(base / st) * st; tv <= top; tv += st) if (o.flat || Y(tv) < Y(pts[0].v) - thick - 14) ticks.push(tv); }
    ticks.forEach(function (t) {
      svg.appendChild(S('line', { x1: mL, x2: W - mR + 20, y1: Y(t), y2: Y(t), stroke: C.rule, 'stroke-width': 1 }));
      svg.appendChild(o.flat ? S('text', { x: mL - 6, y: Y(t) + 4, 'text-anchor': 'end' }, fmt(t)) : S('text', { x: mL, y: Y(t) - 5 }, fmt(t)));
    });
    // x labels
    (o.xLabels || []).forEach(function (l) {
      var xx = X(ms(l.d));
      svg.appendChild(S('text', { x: xx, y: H - 8, 'text-anchor': l.anchor || 'middle' }, l.label));
      svg.appendChild(S('line', { x1: xx, x2: xx, y1: H - mB + 2, y2: H - mB + 7, stroke: C.quiet, 'stroke-width': 1 }));
    });
    // event markers
    (o.markers || []).forEach(function (mk) {
      var t = ms(mk.date); if (t < x0 || t > x1) return;
      var xx = X(t);
      svg.appendChild(S('line', { x1: xx, x2: xx, y1: mT - 12, y2: H - mB, stroke: C.navy, 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }));
      svg.appendChild(S('text', { x: xx, y: mT - 18, 'text-anchor': xx > W - mR - 40 ? 'end' : 'middle', 'class': 'strong' }, mk.short));
    });
    var xy = pts.map(function (p) { return [X(ms(p.d)), Y(p.v)]; });
    svg.appendChild(S('path', { d: (o.flat ? 'M' + xy.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L') : monoPath(xy)), fill: 'none', stroke: o.color || C.navy, 'stroke-width': thick, 'stroke-linecap': 'butt', 'stroke-linejoin': 'round' }));
    // ribbon tail: a small notch cut into the start of the line
    if (!o.flat) { var s = xy[0], ang = Math.atan2(xy[1][1] - s[1], xy[1][0] - s[0]) * 180 / Math.PI;
    svg.appendChild(S('path', { d: 'M-2,' + (-thick / 2 - 2) + 'L' + (thick * 0.55) + ',0L-2,' + (thick / 2 + 2) + 'L' + (-thick) + ',' + (thick / 2 + 2) + 'L' + (-thick) + ',' + (-thick / 2 - 2) + 'Z', fill: '#fff', transform: 'translate(' + s[0].toFixed(1) + ',' + s[1].toFixed(1) + ') rotate(' + ang.toFixed(1) + ')' })); }
    var e = xy[xy.length - 1];
    svg.appendChild(S('circle', { cx: e[0], cy: e[1], r: o.flat ? 6 : thick * 0.72, fill: C.gold, stroke: '#fff', 'stroke-width': 3 }));
    svg.appendChild(S('text', { x: e[0] + thick + 4, y: e[1] + 6, 'class': 'end' }, o.endLabel));
    // hover and tap
    var dot = S('circle', { r: 6, fill: '#fff', stroke: C.navy, 'stroke-width': 3, visibility: 'hidden' });
    svg.appendChild(dot);
    var hit = S('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent', 'class': 'hit' });
    function near(ev) {
      var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * (W / r.width), best = 0, bd = 1e9;
      xy.forEach(function (q, i) { var dd = Math.abs(q[0] - px); if (dd < bd) { bd = dd; best = i; } });
      dot.setAttribute('cx', xy[best][0]); dot.setAttribute('cy', xy[best][1]); dot.setAttribute('visibility', 'visible');
      tipShow(pts[best].tip, r.left + xy[best][0] * (r.width / W), r.top + xy[best][1] - 8);
    }
    hit.addEventListener('pointermove', near); hit.addEventListener('pointerdown', near);
    hit.addEventListener('pointerleave', function () { dot.setAttribute('visibility', 'hidden'); tipHide(); });
    svg.appendChild(hit);
    box.appendChild(svg);
  }

  /* Columns: cats = [{label, parts:[{v,color}], tip, dim, marker}] ; grouped puts the parts side by side */
  function columns(box, cats, o) {
    box.innerHTML = '';
    o = o || {};
    var W = Math.max(280, box.clientWidth), H = o.height || 250, mL = 38, mR = 4, mT = 30, mB = 26;
    var tot = cats.map(function (c) { return o.grouped ? Math.max.apply(null, c.parts.map(function (p) { return p.v; })) : c.parts.reduce(function (a, p) { return a + p.v; }, 0); });
    var ticks = niceTicks(Math.max.apply(null, tot), 3), top = ticks[ticks.length - 1];
    var Y = function (v) { return mT + (1 - v / top) * (H - mT - mB); };
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img', 'aria-label': o.summary });
    ticks.forEach(function (t) {
      svg.appendChild(S('line', { x1: mL, x2: W - mR, y1: Y(t), y2: Y(t), stroke: t === 0 ? C.navy : C.rule, 'stroke-width': t === 0 ? 1.5 : 1 }));
      if (t > 0) svg.appendChild(S('text', { x: mL - 6, y: Y(t) + 4, 'text-anchor': 'end' }, short(t)));
    });
    var band = (W - mL - mR) / cats.length, bw = Math.min(o.maxBar || 46, band * (o.grouped ? 0.8 : 0.72));
    var every = Math.ceil(cats.length / Math.max(2, Math.floor((W - 20) / (o.labelWidth || 62))));
    cats.forEach(function (c, i) {
      var cx = mL + band * (i + 0.5), g = S('g', { tabindex: 0, 'class': 'hit', role: 'img', 'aria-label': c.aria || '' });
      var yy = Y(0);
      if (o.grouped) {
        var w1 = bw / c.parts.length;
        c.parts.forEach(function (p, j) {
          var h = Y(0) - Y(p.v);
          g.appendChild(S('rect', { x: cx - bw / 2 + j * w1 + 1, y: Y(p.v), width: w1 - 2, height: Math.max(h, 0), fill: p.color }));
          g.appendChild(S('text', { x: cx - bw / 2 + (j + 0.5) * w1, y: Y(p.v) - 6, 'text-anchor': 'middle', 'class': 'strong' }, (p.approx ? 'about ' : '') + fmt(p.v)));
        });
      } else {
        c.parts.forEach(function (p) {
          var h = Y(0) - Y(p.v); if (h <= 0) return;
          yy -= h;
          g.appendChild(S('rect', { x: cx - bw / 2, y: yy, width: bw, height: Math.max(h - (yy + h < Y(0) - 0.5 ? 1 : 0), 0.5), fill: c.dim ? C.quiet : p.color }));
        });
        if (o.directLabels && tot[i] > 0) g.appendChild(S('text', { x: cx, y: yy - 5, 'text-anchor': 'middle', 'class': 'strong' }, fmt(tot[i])));
      }
      g.appendChild(S('rect', { x: cx - band / 2, y: mT - 10, width: band, height: H - mT - mB + 10, fill: 'transparent' }));
      if (c.marker) {
        svg.appendChild(S('line', { x1: cx, x2: cx, y1: mT - 8, y2: Math.min(yy - (o.directLabels ? 20 : 4), Y(0)), stroke: C.navy, 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }));
        svg.appendChild(S('text', { x: cx, y: mT - 14, 'text-anchor': cx > W - 50 ? 'end' : cx < 30 ? 'start' : 'middle', 'class': 'strong' }, c.marker));
      }
      if (c.label && (i % every === (cats.length - 1) % every)) svg.appendChild(S('text', { x: cx, y: H - 7, 'text-anchor': 'middle' }, c.label));
      bindTip(g, c.tip);
      svg.appendChild(g);
    });
    box.appendChild(svg);
  }

  /* ---------- data helpers ---------- */
  function W(p) { return D.pledges.windows[p || P()]; }
  function Wq(p) { return PREV[p || P()] ? D.pledges.windows[PREV[p || P()]] : null; }
  function eventOn(d) { var e = D.meta.events.filter(function (x) { return x.date === d; })[0]; return e ? e.short : null; }
  function eventInWeek(wk) { var e = D.meta.events.filter(function (x) { return x.date >= wk && x.date <= addDays(wk, 6); })[0]; return e ? e.short : null; }
  function accLabel(a) { return a.brand + ' on ' + a.platform; }
  function accShort(a) { return (a.id.indexOf('pa-') === 0 ? 'P\u00e1salo ' : '') + a.platform; }   // fits beside a bar on a phone
  function socAccounts() { return D.social.accounts.filter(function (a) { return state.platform === 'All' || a.platform === state.platform; }); }
  function socWeeks(p) { var s = D.social; return s.weekly.filter(function (w) { return p === 'all' || w.wk >= s.launch_from; }); }
  function socKey(o, key) { if (!o) return 0; if (key === 'engagement') return o.likes + (o.comments || 0); return o[key] || 0; }
  /* one social number for a period; null where we hold nothing for that period */
  function soc(key, p, accounts) {
    var s = D.social, acc = accounts || s.accounts, sum = 0, src;
    if (p === 'before') return null;
    if (p === 'd1' || p === 'pd1') {
      if (key === 'shares' || key === 'comments') return null;
      src = s.daily[s.daily.length - (p === 'd1' ? 1 : 2)]; if (!src) return null; src = src.accounts;
    } else if (p === 'w7' || p === 'p7') src = s.week[p === 'w7' ? 'this' : 'last'];
    else if (p === 'm' || p === 'pm') src = s.month[p];
    if (src) { acc.forEach(function (a) { sum += socKey(src[a.id], key); }); return sum; }
    if (key === 'shares') return null;
    socWeeks(p).forEach(function (w) { acc.forEach(function (a) { sum += socKey(w.accounts[a.id], key); }); });
    return sum;
  }
  function socSince(p) {
    var s = D.social, first = p === 'all' ? s.weekly[0].wk : s.launch_from;
    return (p === 'all' ? 'Since ' + dayMonth(first) + ', the first week on file' : 'Since Monday ' + dayMonth(first)) + ', through ' + dayMonth(addDays(s.weekly[s.weekly.length - 1].wk, 6));
  }
  function mail(b) {
    var o = { delivered: 0, opened: 0, clicked: 0, n: 0, first: null };
    D.email.campaigns.forEach(function (c) { if (inRange(c.date, b[0], b[1])) { o.delivered += c.delivered; o.opened += c.opened; o.clicked += c.clicked; o.n++; if (!o.first) o.first = c.date; } });
    return o;
  }
  function webWin(p) { return D.web.mode === 'daily' ? D.web.windows[p] || null : null; }
  function aboutFmt(x) { return function (v) { return (x && x.approx ? 'about ' : '') + fmt(v); }; }
  function webCmp(key, p, small) {
    var a = webWin(p), b = PREV[p] ? webWin(PREV[p]) : null;
    return a && b ? cmp(a[key], b[key], p, { small: small, cb: [a.from, a.to], pb: [b.from, b.to], fmt: aboutFmt(b) }) : '';
  }
  function webBehind() { return D.web.mode === 'daily' && D.web.behind ? 'Website figures run through ' + dayMonth(D.web.through) + '.' : ''; }
  /* colours for a run of days: this period navy, the comparison sky, the rest grey */
  function dayColor(d, p) {
    var a = per(p), b = PREV[p] ? per(PREV[p]) : null;
    if (p === 'm' || p === 'launch' || p === 'all') return C.navy;
    return inRange(d, a[0], a[1]) ? C.navy : b && inRange(d, b[0], b[1]) ? C.sky : C.quiet;
  }
  function dayLegend(p) {
    if (p === 'd1') return '<span><i class="sw" style="background:' + C.navy + '"></i>Yesterday</span><span><i class="sw" style="background:' + C.sky + '"></i>The day before</span><span><i class="sw" style="background:' + C.quiet + '"></i>Earlier days</span>';
    if (p === 'w7') return '<span><i class="sw" style="background:' + C.navy + '"></i>Last 7 days</span><span><i class="sw" style="background:' + C.sky + '"></i>The 7 days before</span>';
    return '';
  }
  function chartFrom(p) { return p === 'd1' || p === 'w7' ? per('p7')[0] : per(p)[0]; }
  function chartWords(p) { return p === 'd1' || p === 'w7' ? 'The last 14 days' : p === 'm' ? 'Every day of ' + monthName(per('m')[1]) + (lastOfMonth(per('m')[1]) ? '' : ' so far') : cap1(nowPhrase(p)); }

  /* ---------- the week's recommendations (focus.json, written by hand each Monday) ---------- */
  function focusWeek() { return 'Week of ' + range(D.focus.week, D.focus.to); }
  function ideaHTML(it, n) {
    return '<li class="idea">' + (n ? '<span class="idea-n" aria-hidden="true">' + n + '</span>' : '') +
      '<h4>' + esc(it.title) + '</h4><p class="idea-when">' + esc(it.when) + '</p><p>' + esc(it.do) + '</p>' +
      (it.say ? '<p class="idea-say"><span>' + esc(it.say[0]) + '</span>' + esc(it.say[1]) + '</p>' : '') +
      '<p class="idea-why"><b>Why:</b> ' + esc(it.why) + '</p></li>';
  }
  function focusHTML() {
    if (!D.focus) return '';
    var f = D.focus;
    return '<section class="focus" aria-labelledby="focus-h"><div class="focus-top"><h3 id="focus-h">What to focus on</h3><p>' + focusWeek() + '</p></div>' +
      '<ol class="ideas three">' + f.priorities.map(function (it, i) { return ideaHTML(it, i + 1); }).join('') + '</ol>' +
      '<div class="focus-more"><div><h4>One more idea for each area</h4><ul class="focus-links">' + TABS.filter(function (t) { return f.tabs[t[0]]; }).map(function (t) {
        var it = f.tabs[t[0]].filter(function (x) { return x.front; })[0] || f.tabs[t[0]][0];
        return '<li><button type="button" data-goto="' + t[0] + '"><b>' + esc(t[1]) + '</b><span>' + esc(it.title) + '</span></button></li>';
      }).join('') + '</ul></div>' +
      (f.dates && f.dates.length ? '<div><h4>Dates to get ready for</h4><ul class="focus-dates">' + f.dates.map(function (x) { return '<li><b>' + esc(x.day) + '</b><span>' + esc(x.what) + '</span></li>'; }).join('') + '</ul></div>' : '') +
      '</div></section>';
  }
  /* On every other tab the ideas come right after the headline figures, before the detail. */
  function addIdeas(body) {
    var list = D.focus && D.focus.tabs[state.tab];
    if (!list) return;
    var box = T('section', 'focus'), at = body.querySelector('.tiles') || body.querySelector('.hero');
    box.innerHTML = '<div class="focus-top"><h3>Ideas for the week</h3><p>' + focusWeek() + '</p></div><ul class="ideas ' + (list.length === 4 ? 'four' : 'three') + '">' + list.map(function (it) { return ideaHTML(it); }).join('') + '</ul>';
    while (at && at.parentNode !== body) at = at.parentNode;
    if (at) body.insertBefore(box, at.nextSibling); else body.appendChild(box);
  }

  /* ---------- Overview ---------- */
  function growing() {
    var p = P(), list = [], out = [];
    function add(subject, cur, prev, pp, approx) {
      if (cur == null || prev == null || cur <= prev || cur < 20 || prev < 20 || Math.round((cur - prev) / prev * 100) < 1) return;
      list.push({ r: cur / prev, own: pp !== 'launch' || p === 'launch', subject: subject, cur: cur, prev: prev, p: pp, approx: approx });
    }
    if (p === 'd1' || p === 'w7' || p === 'm') {
      var q = PREV[p], a = W(p), b = W(q), wa = webWin(p), wb = webWin(q);
      add(function (v) { return 'Our posts were shown ' + v + ' times'; }, soc('impressions', p), soc('impressions', q), p);
      add(function (v) { return 'Our social accounts gained ' + v + ' followers'; }, soc('new_followers', p), soc('new_followers', q), p);
      add(function (v) { return 'We published ' + v + ' posts'; }, soc('posts', p), soc('posts', q), p);
      add(function (v) { return v + ' pledges were registered'; }, a.pledge_entries, b.pledge_entries, p);
      add(function (v) { return v + ' kindness stories were shared'; }, a.stories, b.stories, p);
      add(function (v) { return 'Pledges came from ' + v + ' countries and territories'; }, a.countries, b.countries, p);
      add(function (v) { return v + ' institutions pledged'; }, a.institutions, b.institutions, p);
      if (wa && wb) add(function (v) { return 'Our websites had ' + v + ' visits'; }, wa.visits, wb.visits, p, wa.approx || wb.approx);
    }
    var L = W('launch'), B = W('before');
    add(function (v) { return v + ' pledges were registered'; }, L.pledge_entries, B.pledge_entries, 'launch');
    add(function (v) { return v + ' kindness stories were shared'; }, L.stories, B.stories, 'launch');
    add(function (v) { return v + ' accounts were created on our website'; }, L.accounts, B.accounts, 'launch');
    add(function (v) { return 'Pledges came from ' + v + ' countries and territories'; }, L.countries, B.countries, 'launch');
    list.sort(function (x, y) { return (y.own - x.own) || y.r - x.r; });
    list.slice(0, 4).forEach(function (x) {
      var ab = x.approx ? 'about ' : '';
      out.push(x.subject(ab + fmt(x.cur)) + ' ' + nowPhrase(x.p) + (x.p === 'd1'
        ? ', up from ' + fmt(x.prev) + ' ' + prevPhrase(x.p) + '.'
        : ', ' + Math.round((x.cur - x.prev) / x.prev * 100) + '% more than the ' + ab + fmt(x.prev) + ' in ' + prevPhrase(x.p) + '.'));
    });
    if (!out.length && p !== 'all') {
      var w = W(p);
      out.push(cap1(nowPhrase(p)) + ' we added ' + plural(w.new_pledgers, 'person or organisation who pledged', 'people and organisations who pledged') + ', ' + plural(w.stories, 'kindness story', 'kindness stories') + ' and ' + plural(soc('new_followers', p) || 0, 'new follower', 'new followers') + '.');
    }
    return out;
  }
  function pledgeSeries() {
    var pl = D.pledges, m = D.meta, pts = [], run, p = P();
    if (p === 'all') {
      run = 0;
      pts.push({ d: addDays(pl.weekly[0].wk, -1), v: 0, tip: '<b>Before the first pledge</b>0 pledges' });
      pl.weekly.forEach(function (w) {
        run += w.ind + w.org; var end = addDays(w.wk, 6) > m.through ? m.through : addDays(w.wk, 6);
        pts.push({ d: end, v: run, tip: '<b>Week to ' + dayMon(end) + '</b>' + fmt(run) + ' pledges in total<br>' + fmt(w.ind + w.org) + ' that week' });
      });
      return pts;
    }
    var from = chartFrom(p);
    run = pl.before_daily;
    pl.daily.forEach(function (x) {
      if (x.d < from) { run += x.ind + x.org; return; }
      if (!pts.length) pts.push({ d: addDays(from, -1), v: run, tip: '<b>' + dayMon(addDays(from, -1)) + '</b>' + fmt(run) + ' pledges in total' });
      run += x.ind + x.org;
      pts.push({ d: x.d, v: run, tip: '<b>' + dayMon(x.d) + '</b>' + fmt(run) + ' pledges in total<br>' + fmt(x.ind + x.org) + ' that day' });
    });
    return pts;
  }
  function xLabelsFor(pts) {
    var a = pts[0].d, b = pts[pts.length - 1].d, out = [], span = (ms(b) - ms(a)) / 864e5, d;
    if (span <= 20) { for (d = a; d <= b; d = addDays(d, 1)) if (((ms(b) - ms(d)) / 864e5) % 3 === 0) out.push({ d: d, label: dayMon(d) }); return out; }
    if (span <= 35) { for (d = a; d <= b; d = addDays(d, 1)) if (((ms(b) - ms(d)) / 864e5) % 7 === 0) out.push({ d: d, label: dayMon(d) }); return out; }
    if (span <= 80) { for (d = a; d <= b; d = addDays(d, 1)) if (d.slice(8) === '01' || d.slice(8) === '15') out.push({ d: d, label: dayMon(d) }); return out; }
    for (d = a; d <= b; d = addDays(d, 1)) if (d.slice(8) === '01') out.push({ d: d, label: MONTHS[+d.slice(5, 7) - 1].slice(0, 3) });
    return out;
  }
  function overview(el) {
    var p = P(), w = W(p), q = Wq(p), all = W('all'), m = D.meta, tiles = [];
    var c = function (key) { return q ? cmp(w[key], q[key], p, { small: true }) : ''; };
    tiles.push(tile({ label: 'Acts of kindness pledged', value: bigHTML(all.acts_total),
      cap: 'All time. Individuals ' + fmt(all.acts_individuals) + ', institutions ' + big(all.acts_institutions) + '.' }));
    tiles.push(tile({ label: 'Countries and territories', value: fmt(all.countries), added: added(w.new_countries, p, { small: true, none: 'No new countries' }), cmp: c('new_countries'),
      cap: 'With at least one pledge. The plus counts first pledges from a country.' }));
    if (D.web.mode === 'daily') {
      var wa = D.web.windows.all, wp = webWin(p);
      tiles.push(tile({ label: 'Website visits', value: fmt(wa.visits), approx: wa.approx, added: wp ? added(wp.visits, p, { small: true, approx: wp.approx, b: [wp.from, wp.to], none: 'No visits' }) : '', cmp: webCmp('visits', p, true),
        cap: 'Since ' + dayMonth(wa.from) + ', on both websites. ' + webBehind() }));
    } else tiles.push(tile({ label: 'Website visits', value: fmt(D.web.all.visits), approx: true, cap: cap1(range(D.web.all.from, D.web.all.to)) + '. Website figures run through ' + dayMonth(D.web.through) + '.' }));
    var sq = PREV[p];
    tiles.push(tile({ label: 'Times our posts were shown', value: fmt(soc('impressions', 'all')), added: added(soc('impressions', p), p, { small: true, none: 'No posts shown' }), cmp: sq ? cmp(soc('impressions', p), soc('impressions', sq), p, { small: true }) : '',
      cap: 'On social media, since ' + dayMonth(D.social.weekly[0].wk) + '.' }));
    tiles.push(tile({ label: 'New followers', value: fmt(soc('new_followers', 'all')), added: added(soc('new_followers', p), p, { small: true, none: 'No new followers' }), cmp: sq ? cmp(soc('new_followers', p), soc('new_followers', sq), p, { small: true }) : '',
      cap: 'Gained across our social accounts since ' + dayMonth(D.social.weekly[0].wk) + '.' }));
    var yt = D.social.youtube, su = D.signups;
    tiles.push(tile({ label: 'YouTube views', value: fmt(yt.latest.views), cmp: ytGrowth(true), cap: 'All time, on our Kindness Forward channel. Read on ' + dayMonth(yt.latest.date) + '.' }));
    tiles.push(tile({ label: 'Ambassadors', value: fmt(su.totals.ambassadors), added: added(signupSum('amb', p), p, { small: true, none: 'No new ambassadors' }), cmp: signupCmp('amb', p, true), cap: 'From ' + fmt(su.countries) + ' countries and territories.' }));
    tiles.push(tile({ label: 'Partners on our website', value: fmt(su.site.all), cap: fmt(su.site.orgs) + ' organisations and ' + fmt(su.site.towns) + ' towns, on the partner page today.' }));
    var pts = pledgeSeries(), first = pts[0], last = pts[pts.length - 1], g = growing();
    var summary = 'Pledges registered, running total: from ' + fmt(first.v) + ' on ' + dayMonth(first.d) + ' to ' + fmt(last.v) + ' on ' + dayMonth(last.d) + '.';
    el.innerHTML =
      '<div class="hero">' +
        lead({ label: 'People and organisations who have pledged', value: fmt(all.pledgers), added: added(w.new_pledgers, p, { none: 'No new pledges' }), cmp: q ? cmp(w.new_pledgers, q.new_pledgers, p) : '',
          cap: plural(all.individuals, 'individual', 'individuals') + ' and ' + plural(all.institutions, 'institution', 'institutions') + ', in ' + plural(all.pledge_entries, 'pledge', 'pledges') + '. Some pledged more than once.' }) +
        '<div class="block"><h3>Pledges registered, running total</h3><div class="sub">' + (p === 'all' ? 'All time, through ' + dayMonth(m.through) : chartWords(p)) + '. Each pledge is one entry on our website.</div>' +
        '<div class="chart" id="ov-ribbon"></div><p class="summary">' + summary + '</p></div>' +
      '</div>' +
      focusHTML() +
      '<div class="tiles four">' + tiles.join('') + '</div>' +
      '<div class="moved"><h3>What is growing</h3>' + (g.length ? '<div class="moved-cols n' + Math.min(g.length, 4) + '">' + g.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') + '</div>' : '') +
      '<p class="moved-note">This box lists what rose. Every comparison, higher or lower, is on the tabs.</p></div>' +
      '<div id="ov-posts"></div>';
    postsSection($('ov-posts'), 4, true);
    ribbon($('ov-ribbon'), pts, { height: 262, zero: p === 'all', markers: m.events, endLabel: fmt(last.v), summary: summary, xLabels: xLabelsFor(pts) });
  }

  /* ---------- Pledges ---------- */
  function pledges(el) {
    var w = W(), q = Wq(), p = P(), pl = D.pledges, m = D.meta, now = nowPhrase(p);
    var c = function (key, small) { return q ? cmp(w[key], q[key], p, { small: small }) : ''; };
    var instP = p === 'all' || p === 'launch' ? p : 'launch', typeP = pl.institution_types[p] ? p : 'launch', ctryP = pl.countries_top[p] ? p : 'w7';
    var inWords = p === 'all' ? '' : ' ' + now;
    var tiles = [
      tile({ label: 'Institutions that pledged' + inWords, value: fmt(w.institutions), cmp: c('institutions', true), cap: 'Organisations, companies, schools and towns, counted once each.' }),
      tile({ label: 'Acts pledged by individuals' + inWords, value: fmt(w.acts_individuals), cmp: c('acts_individuals', true), cap: 'The numbers individuals promised, added together.' }),
      tile({ label: 'Acts pledged by institutions', value: bigHTML(W(instP).acts_institutions), cap: (instP === 'launch' ? 'Since ' + launchWords() + '. ' : 'All time. ') + (instP !== p ? 'Institutions pledge in large single entries, so this is shown for the whole season.' : 'The numbers institutions promised, added together.') }),
      tile({ label: 'Countries and territories' + inWords, value: fmt(w.countries), cmp: c('countries', true), cap: 'With at least one pledge ' + now + '.' }),
      tile({ label: 'Kindness stories shared' + inWords, value: fmt(w.stories), cmp: c('stories', true), cap: 'Stories people posted on our website.' })
    ];
    var chartTitle, chartSub, legend, summary, cats;
    if (p === 'd1' || p === 'w7' || p === 'm') {
      var from = chartFrom(p);
      chartTitle = 'Pledges each day'; chartSub = chartWords(p) + '.'; legend = dayLegend(p);
      cats = pl.daily.filter(function (x) { return x.d >= from; }).map(function (x) {
        var n = x.ind + x.org;
        return { label: dayMon(x.d), parts: [{ v: n, color: dayColor(x.d, p) }], marker: eventOn(x.d), tip: '<b>' + dayMonth(x.d) + '</b>' + plural(n, 'pledge', 'pledges') };
      });
      summary = plural(w.pledge_entries, 'pledge', 'pledges') + ' ' + now + (q ? ', and ' + fmt(q.pledge_entries) + ' in ' + prevPhrase(p) : '') + '.';
    } else {
      var weeks = pl.weekly.filter(function (x) { return p === 'all' || addDays(x.wk, 6) >= m.launch; });
      chartTitle = 'Pledges each week'; chartSub = (p === 'all' ? 'Since the first pledge in ' + monthName(pl.first_pledge_day) + ' ' + pl.first_pledge_day.slice(0, 4) : 'Since the week of ' + launchWords()) + '. Weeks run Monday to Sunday.';
      legend = '<span><i class="sw" style="background:' + C.navy + '"></i>Individuals</span><span><i class="sw" style="background:' + C.orange + '"></i>Institutions</span>';
      cats = weeks.map(function (x) {
        return { label: dayMon(x.wk), parts: [{ v: x.ind, color: C.navy }, { v: x.org, color: C.orange }], marker: eventInWeek(x.wk),
          tip: '<b>Week of ' + dayMonth(x.wk) + (x.partial ? ', so far' : '') + '</b>' + plural(x.ind, 'pledge', 'pledges') + ' from individuals<br>' + fmt(x.org) + ' from institutions' };
      });
      var bestW = weeks.reduce(function (a, x) { return x.ind + x.org > a.ind + a.org ? x : a; });
      summary = 'The busiest week began on ' + dayMonth(bestW.wk) + ' with ' + fmt(bestW.ind + bestW.org) + ' pledges.';
    }
    var cp = pl.countries_top[ctryP] || [];
    var types = pl.institution_types[typeP] || {}, tn = { company: 'Companies', faith: 'Faith groups', municipality: 'Towns and cities', nonprofit: 'Nonprofits', school: 'Schools', other: 'Other', 'not given': 'Type not given' };
    var trows = Object.keys(types).map(function (k) { return [tn[k] || cap1(k), types[k]]; }).sort(function (a, b) { return (a[0] === 'Type not given') - (b[0] === 'Type not given') || b[1] - a[1]; });
    el.innerHTML =
      '<div class="hero">' +
        lead({ label: p === 'all' ? 'Individuals who have pledged' : 'Individuals who pledged ' + now, value: fmt(w.individuals), cmp: c('individuals'),
          cap: 'Each person is counted once. Together with institutions they made ' + plural(w.pledge_entries, 'pledge', 'pledges') + ' ' + now + '.' }) +
        '<div class="block"><h3>' + chartTitle + '</h3><div class="sub">' + chartSub + '</div>' + (legend ? '<div class="legend">' + legend + '</div>' : '') + '<div class="chart" id="pl-cols"></div><p class="summary">' + summary + '</p></div>' +
      '</div>' +
      '<div class="tiles">' + tiles.join('') + '</div>' +
      '<div class="cols c2">' +
        '<div class="block"><h3>Where pledges come from</h3><div class="sub">The ten countries and territories with the most pledges ' + nowPhrase(ctryP) + '.</div>' + bars(cp.map(function (r) { return [r.country, r.pledges]; })) + '</div>' +
        '<div class="block"><h3>Kinds of institution</h3><div class="sub">' + (typeP === 'all' ? 'All institutions that have pledged.' : 'Institutions that pledged ' + nowPhrase(typeP) + '.') + '</div>' + bars(trows, C.orange, 'Type not given') + '</div>' +
      '</div>';
    columns($('pl-cols'), cats, { height: 235, summary: summary, directLabels: cats.length <= 16, labelWidth: 58 });
  }

  /* ---------- Sign-ups ---------- */
  function signupSum(key, p, b) {
    b = b || per(p);
    return D.signups.daily.reduce(function (a, x) { return inRange(x.d, b[0], b[1]) ? a + x[key] : a; }, 0);
  }
  function signupCmp(key, p, small) {   // the days before launch are left out: our lists moved to the website in November
    return PREV[p] && p !== 'launch' ? cmp(signupSum(key, p), signupSum(key, PREV[p]), p, { small: small }) : '';
  }
  function signups(el) {
    var su = D.signups, t = su.totals, p = P(), acc = D.pledges.windows, m = D.meta;
    var hub = t.hub_orgs + t.hub_ambassadors, cats, title, sub, summary, key = function (x) { return x.amb + x.org; };
    var tiles = [
      tile({ label: 'Organisations that pledged', value: fmt(t.orgs), added: added(signupSum('org', p), p, { small: true, none: 'No new organisations' }), cmp: signupCmp('org', p, true), cap: 'Counted once each, on the day of their first pledge.' }),
      tile({ label: 'Partners on our website', value: fmt(su.site.all), cap: fmt(su.site.orgs) + ' organisations and ' + fmt(su.site.towns) + ' towns, on the partner page today.' }),
      tile({ label: 'Partners Hub accounts', value: fmt(hub), added: added(signupSum('hub', p), p, { small: true, none: 'No new accounts' }), cap: fmt(t.hub_orgs) + ' organisations and ' + fmt(t.hub_ambassadors) + ' ambassadors. ' + fmt(t.hub_signed_in) + ' have signed in.' }),
      tile({ label: 'Accounts on our website', value: fmt(acc.all.accounts), added: added(acc[p].accounts, p, { small: true, none: 'No new accounts' }), cmp: Wq(p) ? cmp(acc[p].accounts, Wq(p).accounts, p, { small: true }) : '', cap: 'People who created an account with us.' })
    ];
    var tipOf = function (head, x) { return '<b>' + head + '</b>' + plural(x.amb, 'ambassador', 'ambassadors') + '<br>' + plural(x.org, 'organisation', 'organisations'); };
    var parts = function (x) { return [{ v: x.amb, color: C.navy }, { v: x.org, color: C.orange }]; };
    if (p === 'd1' || p === 'w7' || p === 'm') {
      var from = chartFrom(p), days = su.daily.filter(function (x) { return x.d >= from; });
      title = 'New sign-ups each day'; sub = chartWords(p) + '.';
      cats = days.map(function (x) { return { label: dayMon(x.d), parts: parts(x), marker: eventOn(x.d), tip: tipOf(dayMonth(x.d), x) }; });
      var bd = days.reduce(function (a, x) { return key(x) > key(a) ? x : a; });
      summary = key(bd) ? 'The busiest of these days was ' + dayMonth(bd.d) + ', with ' + plural(key(bd), 'sign-up', 'sign-ups') + '.' : 'No sign-ups on these days.';
    } else {
      var weeks = {};
      su.daily.forEach(function (x) {
        var wk = addDays(x.d, -((new Date(ms(x.d)).getUTCDay() + 6) % 7));
        if (p === 'launch' && addDays(wk, 6) < m.launch) return;
        weeks[wk] = weeks[wk] || { wk: wk, amb: 0, org: 0 }; weeks[wk].amb += x.amb; weeks[wk].org += x.org;
      });
      var ws = Object.keys(weeks).sort().map(function (k) { return weeks[k]; });
      title = 'New sign-ups each week'; sub = (p === 'all' ? 'Since October' : 'Since the week of ' + launchWords()) + '. Weeks run Monday to Sunday.';
      cats = ws.map(function (x) { return { label: dayMon(x.wk), parts: parts(x), marker: eventInWeek(x.wk), tip: tipOf('Week of ' + dayMonth(x.wk), x) }; });
      var bw = ws.reduce(function (a, x) { return key(x) > key(a) ? x : a; });
      summary = 'The busiest week began on ' + dayMonth(bw.wk) + ', with ' + plural(key(bw), 'sign-up', 'sign-ups') + '.';
    }
    el.innerHTML =
      '<div class="hero">' +
        lead({ label: 'Ambassadors', value: fmt(t.ambassadors), added: added(signupSum('amb', p), p, { none: 'No new ambassadors' }), cmp: signupCmp('amb', p),
          cap: 'From ' + fmt(su.countries) + ' countries and territories. ' + fmt(t.ambassadors_copied) + ' of them were already on our list when it moved to the website on 4 November, so they are in the total and not in any day or month.' }) +
        '<div class="block"><h3>' + title + '</h3><div class="sub">' + sub + '</div><div class="legend"><span><i class="sw" style="background:' + C.navy + '"></i>Ambassadors</span><span><i class="sw" style="background:' + C.orange + '"></i>Organisations that pledged</span></div><div class="chart" id="su-cols"></div><p class="summary">' + summary + '</p></div>' +
      '</div>' +
      '<div class="tiles">' + tiles.join('') + '</div>' +
      '<div class="cols c2">' +
        '<div class="block"><h3>Where our ambassadors are</h3><div class="sub">The ten countries and territories with the most ambassadors, all time.</div>' + bars(su.places) + '</div>' +
        '<div class="block"><h3>Why the totals differ</h3><div class="sub">Each list answers its own question.</div><ul class="plain-list">' +
          '<li><b>Partners on our website: ' + fmt(su.site.all) + '</b><span>Everyone approved for the partner page. It includes the ' + fmt(su.site.towns) + ' towns of Puerto Rico and partners our team added.</span></li>' +
          '<li><b>Organisations that pledged: ' + fmt(t.orgs) + '</b><span>Those that filled in the pledge form on our website themselves.</span></li>' +
          '<li><b>Partners Hub accounts: ' + fmt(hub) + '</b><span>Those with their own page for posts, kits and ideas.</span></li></ul></div>' +
      '</div>';
    columns($('su-cols'), cats, { height: 235, summary: summary, directLabels: cats.length <= 16, labelWidth: 58 });
  }

  /* ---------- Website ---------- */
  function website(el) {
    var w = D.web, p = P(), m = D.meta, tiles = [];
    var conv = function (pl, vis) { return (Math.round(1000 * pl / vis) / 10).toLocaleString('en-GB') + '%'; };
    var foot = '<p class="cap" style="margin-top:24px;max-width:90ch">A visit is counted each time someone arrives from elsewhere or directly. It counts visits, not unique people.</p>';
    if (w.mode === 'monthly') {
      var months = w.months, summary = months.map(function (x) { return monthName(x.month) + ': about ' + fmt(x.views) + ' page views and ' + fmt(x.visits) + ' visits'; }).join('. ') + '.';
      months.forEach(function (x) { tiles.push(tile({ label: 'Visits in ' + monthName(x.month), value: fmt(x.visits), approx: true, cap: 'With about ' + fmt(x.views) + ' page views.' })); });
      el.innerHTML = '<div class="hero">' + lead({ label: 'Page views in ' + monthName(w.all.from) + ' and ' + monthName(w.all.to), value: fmt(w.all.views), approx: true,
        cap: 'Website figures run through ' + fullDate(w.through) + ' and are read month by month for now, so the period control does not change them.' }) +
        '<div class="block"><h3>Page views and visits by month</h3><div class="sub">Both websites together. Counted in real browsers, so close estimates.</div>' +
        '<div class="legend"><span><i class="sw" style="background:' + C.navy + '"></i>Page views</span><span><i class="sw" style="background:' + C.orange + '"></i>Visits</span></div>' +
        '<div class="chart" id="web-chart"></div><p class="summary">' + summary + '</p></div></div><div class="tiles">' + tiles.join('') + '</div>' + foot;
      columns($('web-chart'), months.map(function (x) {
        return { label: monthName(x.month) + ' ' + x.month.slice(0, 4), parts: [{ v: x.views, color: C.navy, approx: true }, { v: x.visits, color: C.orange, approx: true }],
          tip: '<b>' + monthName(x.month) + '</b>About ' + fmt(x.views) + ' page views<br>About ' + fmt(x.visits) + ' visits' };
      }), { height: 262, grouped: true, maxBar: 220, summary: summary, labelWidth: 120 });
      return;
    }
    var win = w.windows[p], lw = w.windows.launch, w7 = w.windows.w7, b = [win.from, win.to], now = p === 'all' ? 'since ' + dayMonth(win.from) : nowPhrase(p, b);
    var fromDay = p === 'd1' || p === 'w7' ? w.windows.p7.from : win.from;
    var days = w.days.filter(function (x) { return x.d >= fromDay; });
    var ab = function (x) { return x.approx ? 'about ' : ''; };
    tiles.push(tile({ label: 'Visits ' + now, value: fmt(win.visits), approx: win.approx, cmp: webCmp('visits', p, true), cap: 'Times someone arrived on either website.' }));
    if (p === 'launch') tiles.push(tile({ label: 'Page views ' + nowPhrase('w7', [w7.from, w7.to]), value: fmt(w7.views), approx: w7.approx, cmp: webCmp('views', 'w7', true), cap: cap1(range(w7.from, w7.to)) + '.' }));
    else tiles.push(tile({ label: 'Page views since ' + launchWords(), value: fmt(lw.views), approx: lw.approx, cap: cap1(range(lw.from, lw.to)) + '.' }));
    if (win.pledges != null && win.visits) tiles.push(tile({ label: 'Visits that became a pledge', value: conv(win.pledges, win.visits), approx: win.approx, cap: plural(win.pledges, 'pledge', 'pledges') + ' from ' + ab(win) + fmt(win.visits) + ' visits ' + now + '.' }));
    tiles.push(tile({ label: 'Busiest day', value: dayMonth(w.busiest.date), cap: cap1(ab(w.busiest) + fmt(w.busiest.visits)) + ' visits and ' + fmt(w.busiest.views) + ' page views.' }));
    var pts = days.map(function (x) { return { d: x.d, v: x.visits, tip: '<b>' + dayMon(x.d) + '</b>' + fmt(x.visits) + ' visits<br>' + fmt(x.views) + ' page views' }; });
    var top = days.reduce(function (a, x) { return w.automated_days.indexOf(x.d) < 0 && x.visits > a.visits ? x : a; }, { visits: -1 });
    var sum2 = 'Daily visits from ' + dayMonth(pts[0].d) + ' to ' + dayMonth(pts[pts.length - 1].d) + '. The busiest of these days was ' + dayMonth(top.d) + ' with ' + (top.d < w.exact_from ? 'about ' : '') + fmt(top.visits) + ' visits.';
    var auto = w.automated_days.filter(function (x) { return x >= pts[0].d; }).map(function (x) { return ' The peak on ' + dayMonth(x) + ' looks automated.'; }).join('');
    el.innerHTML = '<div class="hero">' +
      lead({ label: 'Page views ' + now, value: fmt(win.views), approx: win.approx, cmp: webCmp('views', p),
        cap: cap1(range(win.from, win.to)) + '. Pages opened in real browsers on both websites. ' + webBehind() }) +
      '<div class="block"><h3>Visits each day</h3><div class="sub">Both websites together. ' + (p === 'd1' || p === 'w7' ? 'The last 14 days on file.' : cap1(range(pts[0].d, pts[pts.length - 1].d)) + '.') + auto + '</div><div class="chart" id="web-chart"></div><p class="summary">' + sum2 + '</p></div></div>' +
      '<div class="tiles">' + tiles.join('') + '</div>' + foot;
    ribbon($('web-chart'), pts, { height: 262, zero: true, thick: 5, flat: true, markers: m.events, endLabel: fmt(pts[pts.length - 1].v), summary: sum2, xLabels: xLabelsFor(pts) });
  }

  /* ---------- Broadcasts ---------- */
  function figVal(f) {
    if (f.unit === 'minutes') return Math.floor(f.value / 60) + ' h ' + ('0' + f.value % 60).slice(-2) + ' min';
    return (f.approx ? '<small>about</small>' : '') + fmt(f.value) + (f.unit === 'hours' && f.id === 'hours_live' ? ' hours' : '');
  }
  function broadcasts(el) {
    var b = D.broadcasts;
    var col = function (e) {
      var pd = e.pledge_day, lead0 = e.figures[0], rest = e.figures.slice(1);
      var rows = rest.map(function (f) { return '<div class="fig"><div class="fl">' + esc(f.label) + '<small>' + esc(f.what) + '</small></div><div class="fv">' + figVal(f) + '</div></div>'; });
      rows.push('<div class="fig"><div class="fl">Pledges that day<small>' + plural(pd.individuals, 'individual', 'individuals') + ' and ' + plural(pd.institutions, 'institution', 'institutions') + ' from ' + plural(pd.countries, 'country or territory', 'countries and territories') + '. Puerto Rico day.</small></div><div class="fv">' + fmt(pd.pledge_entries) + '</div></div>');
      return '<section class="block"><h2>' + esc(e.name) + '</h2><div class="when">' + fullDate(e.date) + '</div>' +
        '<div class="tile-label" style="margin-top:14px">' + mark('measured') + '<span>' + esc(lead0.label) + '</span></div>' +
        '<div class="lead-num" style="font-size:clamp(52px,6vw,84px)">' + fmt(lead0.value) + '</div>' +
        '<div class="cap" style="margin:0 0 14px">' + esc(lead0.what) + '.</div>' + rows.join('') + '</section>';
    };
    el.innerHTML = '<p class="eyebrow" style="margin-bottom:18px">Each broadcast keeps its own day, so the period control does not change this tab.</p>' +
      '<div class="duo">' + b.events.map(col).join('') + '</div>' +
      '<div class="partner-box"><h3>' + mark('partner') + '<span>Reported by partners</span></h3><div class="sub">Views counted on a partner\u2019s own channel. They sit beside our numbers and are never added to them.</div>' +
      '<div class="duo tight">' + b.partners.map(function (f) { return '<div class="fig"><div class="fl">' + esc(f.label) + '<small>' + esc(f.what) + (/[.]$/.test(f.what) ? '' : '.') + ' Read ' + dayMonth(f.read) + '.</small></div><div class="fv">' + fmt(f.value) + ' <small style="margin:0 0 0 4px">views</small></div></div>'; }).join('') + '</div></div>';
  }

  /* ---------- YouTube ---------- */
  function ytGrowth(small) {
    var y = D.social.youtube, a = y.latest, b = y.earlier;
    if (!b || a.views <= b.views) return '';
    var pc = Math.round((a.views - b.views) / b.views * 100);
    return '<div class="growth' + (small ? ' small' : '') + '">' + ARROW + '<span><b>+' + (pc < 1 ? fmt(a.views - b.views) : pc + '%') + '</b> from ' + fmt(b.views) + ' on ' + dayMonth(b.date) + '</span></div>';
  }
  function ytUrl(v) { return v.kind === 'Short' ? 'https://www.youtube.com/shorts/' + v.id : 'https://www.youtube.com/watch?v=' + v.id; }
  function youtube() {
    var y = D.social.youtube, a = y.latest, t = y.tool, fig = {}, tiles = [];
    D.broadcasts.events.forEach(function (e) { e.figures.forEach(function (f) { fig[e.id + f.id] = f; }); });
    var v11 = fig['1111yt_views'], h11 = fig['1111watch_hours'], s11 = fig['1111new_subscribers'], v21 = fig['1221yt_views'], p21 = fig['1221peak_viewers'];
    tiles.push(tile({ label: 'Subscribers', value: fmt(a.subscribers), cap: 'Read on ' + dayMonth(a.date) + '.' + (s11 ? ' ' + fmt(s11.value) + ' joined on 11 November.' : '') }));
    if (v11) tiles.push(tile({ label: '11.11 broadcast', value: fmt(v11.value), cap: 'Views over 10 to 12 November.' + (h11 ? ' People watched for ' + fmt(h11.value) + ' hours on the day.' : '') }));
    if (v21) tiles.push(tile({ label: '21 December live', value: fmt(v21.value), cap: 'Views, read on ' + dayMonth(v21.read) + '.' + (p21 ? ' Up to ' + fmt(p21.value) + ' people watched at once.' : '') }));
    tiles.push(tile({ label: 'Videos on the channel', value: fmt(a.videos), cap: 'Live broadcasts, films and Shorts.' }));
    if (t) tiles.push(tile({ label: 'Likes and comments', value: fmt(t.likes + t.comments), cap: cap1(range(t.from, t.to)) + ', with ' + plural(t.new_followers, 'new subscriber', 'new subscribers') + '.' }));
    return '<div class="hero">' +
        lead({ label: 'Views on our YouTube channel', value: fmt(a.views), cmp: ytGrowth(false),
          cap: 'All time, every video on the Kindness Forward channel, both broadcasts included. Read on ' + dayMonth(a.date) + '. YouTube gives running totals, so the period buttons do not change this view.' }) +
        '<div class="block"><h3>Most watched on our channel</h3><div class="sub">All time, as YouTube shows the views on ' + dayMonth(y.top.read) + '.</div>' +
        '<table class="tbl yt"><thead><tr><th scope="col">Video</th><th scope="col">Kind</th><th scope="col" class="n">Views</th></tr></thead><tbody>' +
        y.top.items.map(function (v) { return '<tr><td><a href="' + esc(ytUrl(v)) + '" target="_blank" rel="noopener">' + esc(v.title) + '</a></td><td>' + esc(v.kind) + '</td><td class="n">' + esc(v.views_text) + '</td></tr>'; }).join('') +
        '</tbody></table></div></div>' +
      '<div class="tiles">' + tiles.join('') + '</div>';
  }

  /* ---------- Social ---------- */
  function social(el) {
    var s = D.social, p = P(), q = PREV[p], acc = socAccounts(), m = D.meta, now = p === 'all' ? '' : ' ' + nowPhrase(p);
    var plats = ['All'].concat(s.accounts.map(function (a) { return a.platform; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; }));
    var g = function (key, small) { return q ? cmp(soc(key, p, acc), soc(key, q, acc), p, { small: small }) : ''; };
    var since = p === 'launch' || p === 'all' ? socSince(p) + '. ' : '';
    var tiles = [
      tile({ label: (p === 'd1' ? 'Likes' : 'Likes and comments') + now, value: fmt(soc('engagement', p, acc)), cmp: g('engagement', true), cap: p === 'd1' ? 'Comments are counted by week and month, not by day.' : 'Added together.' }),
      tile({ label: 'New followers' + now, value: fmt(soc('new_followers', p, acc)), cmp: g('new_followers', true), cap: 'Followers gained in the period.' }),
      tile({ label: 'Posts published' + now, value: fmt(soc('posts', p, acc)), cmp: g('posts', true), cap: 'Across the accounts shown.' })
    ];
    if (soc('shares', p, acc) != null) tiles.splice(1, 0, tile({ label: 'Shares' + now, value: fmt(soc('shares', p, acc)), cmp: g('shares', true), cap: 'Times a post was shared on.' }));
    var imp = soc('impressions', p, acc), cats, title, sub, legend = '', summary, bestI = 0;
    var monthDaily = p === 'm' && s.daily[0].d <= per('m')[0];
    if (p === 'd1' || p === 'w7' || monthDaily) {
      var from = chartFrom(p);
      title = 'Times our posts were shown, day by day'; sub = chartWords(p) + '.'; legend = dayLegend(p);
      cats = s.daily.filter(function (x) { return x.d >= from; }).map(function (x) {
        var v = 0; acc.forEach(function (a) { v += socKey(x.accounts[a.id], 'impressions'); });
        return { label: dayMon(x.d), parts: [{ v: v, color: dayColor(x.d, p) }], marker: eventOn(x.d), tip: '<b>' + dayMonth(x.d) + '</b>Shown ' + fmt(v) + ' times', d: x.d };
      });
      cats.forEach(function (c, i) { if (c.parts[0].v > cats[bestI].parts[0].v) bestI = i; });
      summary = 'The strongest of these days was ' + dayMonth(cats[bestI].d) + ', when posts were shown ' + fmt(cats[bestI].parts[0].v) + ' times.';
    } else {
      var mb = per('m');
      title = 'Times our posts were shown, week by week';
      sub = 'Weeks run Monday to Sunday.' + (p === 'm' ? ' Weeks that touch ' + monthName(mb[1]) + ' are navy. Day by day starts on ' + dayMonth(s.daily[0].d) + ' and fills in from there.' : p === 'launch' ? ' Weeks before ' + launchWords() + ' are grey.' : '');
      cats = s.weekly.map(function (w) {
        var v = 0; acc.forEach(function (a) { v += socKey(w.accounts[a.id], 'impressions'); });
        var inP = p === 'all' || (p === 'launch' && w.wk >= s.launch_from) || (p === 'm' && addDays(w.wk, 6) >= mb[0] && w.wk <= mb[1]);
        return { label: dayMon(w.wk), parts: [{ v: v, color: C.navy }], dim: !inP, marker: eventInWeek(w.wk), tip: '<b>Week of ' + dayMonth(w.wk) + '</b>Shown ' + fmt(v) + ' times', d: w.wk };
      });
      cats.forEach(function (c, i) { if (c.parts[0].v > cats[bestI].parts[0].v) bestI = i; });
      summary = 'The strongest week on file began on ' + dayMonth(cats[bestI].d) + ', when posts were shown ' + fmt(cats[bestI].parts[0].v) + ' times.';
    }
    var rows = acc.map(function (a) { return [accShort(a), soc('impressions', p, [a])]; }).filter(function (r) { return r[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    var ytNote = ' YouTube counts views instead: ' + fmt(s.youtube.latest.views) + ' so far, under YouTube above.';
    if (s.late['kf-yt'] && (p === 'd1' || p === 'w7')) ytNote += ' YouTube\u2019s likes and new subscribers last came in on ' + dayMonth(s.late['kf-yt']) + ', so they are not in this period.';
    else if (s.late['kf-yt'] && p === 'm' && s.late['kf-yt'] >= per('m')[0]) ytNote += ' Its likes and new subscribers run through ' + dayMonth(s.late['kf-yt']) + '.';
    if (state.platform !== 'All') ytNote = '';
    var chips = '<div class="chips" role="group" aria-label="Platform">' + plats.map(function (x) { return '<button type="button" data-platform="' + x + '" aria-pressed="' + (x === state.platform) + '">' + (x === 'All' ? 'All platforms' : x) + '</button>'; }).join('') + '</div>';
    var wire = function () { Array.prototype.forEach.call(el.querySelectorAll('[data-platform]'), function (b) { b.addEventListener('click', function () { state.platform = b.getAttribute('data-platform'); render(); var again = document.querySelector('[data-platform="' + state.platform + '"]'); if (again) again.focus(); }); }); };
    if (state.platform === 'YouTube') { el.innerHTML = chips + youtube(); wire(); return; }
    el.innerHTML = chips +
      '<div class="hero">' +
        lead({ label: 'Times our posts were shown' + now, value: fmt(imp), cmp: g('impressions'),
          cap: since + 'One person can see a post several times, so this is not a count of people.' + ytNote }) +
        '<div class="block"><h3>' + title + '</h3><div class="sub">' + sub + '</div>' + (legend ? '<div class="legend">' + legend + '</div>' : '') + '<div class="chart" id="so-cols"></div><p class="summary">' + summary + '</p></div>' +
      '</div>' +
      '<div class="tiles">' + tiles.join('') + '</div>' + '<div id="so-posts"></div>' +
      (rows.length > 1 ? '<div class="cols c2"><div class="block"><h3>Where our posts were shown</h3><div class="sub">By account' + (p === 'all' ? '' : ',' + now) + '.</div>' + bars(rows) + '</div>' + (followersBlock() || '<div></div>') + '</div>' : '');
    if (state.platform === 'All' || state.platform === D.posts.platform) postsSection($('so-posts'), 8, false);
    columns($('so-cols'), cats, { height: 235, summary: summary, directLabels: false, labelWidth: 58 });
    wire();
  }

  function followersBlock() {          // totals read by hand, each with the day they were read
    var f = D.social.followers; if (!f) return '';
    var about = f.approx.length ? ' ' + D.social.accounts.filter(function (a) { return f.approx.indexOf(a.id) >= 0; }).map(accShort).join(' and ') + ' is rounded.' : '';
    return '<div class="block"><h3>Followers on each account</h3><div class="sub">Read on ' + dayMonth(f.read) + '. One person can follow several accounts, so these are not added together.' + about + '</div>' +
      bars(D.social.accounts.filter(function (a) { return f.accounts[a.id] != null; }).map(function (a) { return [accShort(a), f.accounts[a.id]]; }).sort(function (a, b) { return b[1] - a[1]; })) + '</div>';
  }

  /* ---------- Posts that are working ---------- */
  function roundWords(n) {            // "about 2 million", "about 253,000"
    if (n >= 1e6) { var m = Math.round(n / 1e5) / 10; return 'about ' + m + ' million'; }
    return 'about ' + fmt(n >= 1e4 ? Math.round(n / 1e3) * 1e3 : n);
  }
  function postsPeriod() { var p = P(); return p === 'd1' ? 'w7' : p; }
  var FILES = {};                     // on the website: links to the pictures and videos, which last a day
  function fileUrl(f) { return f ? (FILES[f] || f) : ''; }
  function safeUrl(u) { return /^https:\/\/www\.instagram\.com\/(reel|p)\/[A-Za-z0-9_-]+\/$/.test(u) ? u : null; }
  function safeFile(f, ext) { return typeof f === 'string' && new RegExp('^posts/[A-Za-z0-9_-]+\\.(' + ext + ')$').test(f) ? f : null; }
  function T(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function postCard(x, photo) {
    var card = T('article', 'post'), url = safeUrl(x.url), img = safeFile(x.image, 'webp|jpg|png'), vid = safeFile(x.video, 'mp4');
    card.setAttribute('data-id', x.id);
    var media = T('div', 'post-media'), pic = document.createElement('img');
    pic.src = fileUrl(img); pic.alt = x.title; pic.loading = 'lazy'; pic.decoding = 'async'; pic.width = 480; pic.height = 600;
    if (vid) {
      media.appendChild(pic);
      var play = T('button', 'post-play'); play.type = 'button'; play.setAttribute('aria-label', 'Play the video: ' + x.title);
      play.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z" fill="#fff"/></svg><span>Play</span>';
      play.addEventListener('click', function () {
        var v = document.createElement('video');
        v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none'; v.src = fileUrl(vid); v.poster = fileUrl(img); v.setAttribute('aria-label', x.title);
        v.addEventListener('play', function () { Array.prototype.forEach.call(document.querySelectorAll('.post video'), function (o) { if (o !== v) o.pause(); }); });
        media.innerHTML = ''; media.appendChild(v); v.focus();
        var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      });
      media.appendChild(play);
    } else if (url) {
      var a = T('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(pic); media.appendChild(a);
    } else media.appendChild(pic);
    card.appendChild(media);
    if (photo) card.appendChild(T('div', 'post-tag', 'Most liked photo'));
    card.appendChild(T('h4', 'post-title', x.title));
    card.appendChild(T('div', 'post-views', photo ? fmt(x.likes) + ' likes' : x.views_text + ' views'));
    var bits = [];
    if (!photo && x.likes != null) bits.push(plural(x.likes, 'like', 'likes'));
    if (x.comments != null) bits.push(plural(x.comments, 'comment', 'comments'));
    if (bits.length) card.appendChild(T('div', 'post-small', bits.join(', ')));
    card.appendChild(T('div', 'post-small', dayMonth(x.date) + (x['with'] ? '. With ' + x['with'] : '')));
    if (url) { var l = T('a', 'post-link', 'Open on Instagram'); l.href = url; l.target = '_blank'; l.rel = 'noopener'; l.setAttribute('aria-label', 'Open on Instagram: ' + x.title); card.appendChild(l); }
    return card;
  }
  function postsSection(box, max, onOverview) {
    var ps = D.posts, pp = postsPeriod(), b = per(pp), r = ps.reels || {};
    var list = ps.posts.filter(function (x) { return inRange(x.date, b[0], b[1]); }).sort(function (x, y) { return y.views - x.views; });
    var photo = !onOverview && pp === 'm' && ps.most_liked_photo && inRange(ps.most_liked_photo.date, b[0], b[1]) ? ps.most_liked_photo : null;
    list = list.slice(0, photo ? max - 1 : max);
    var sec = T('section', 'posts');
    sec.appendChild(T('h3', '', 'Posts that are working'));
    var when = pp === 'w7' ? 'Published in the last 7 days' : pp === 'm' ? 'Published ' + nowPhrase('m') : pp === 'launch' ? 'Published since ' + launchWords() : 'All time';
    sec.appendChild(T('div', 'sub', when + ', strongest by views. Views as ' + ps.platform + ' shows them on ' + dayMonth(ps.read) + '. A post shared with another account counts both audiences.'));
    if (!onOverview && r.all) {
      var line = 'Reels on our ' + ps.platform + ' have been viewed ' + roundWords(r.all.views) + ' times since ' + dayMonth(r.all.from) + '.';
      if (pp === 'm' && r.m) line = 'Reels on our ' + ps.platform + ' have been viewed ' + roundWords(r.all.views) + ' times since ' + dayMonth(r.all.from) + ', ' + roundWords(r.m.views) + ' for the ' + fmt(r.m.count) + ' published in ' + monthName(b[1]) + '.';
      sec.appendChild(T('p', 'posts-line', line));
    }
    if (!list.length && !photo) sec.appendChild(T('p', 'cap', 'No reel on our list was published in this period.'));
    var grid = T('div', 'post-grid');
    list.forEach(function (x) { grid.appendChild(postCard(x, false)); });
    if (photo) grid.appendChild(postCard(photo, true));
    sec.appendChild(grid);
    if (onOverview) {
      var more = T('button', 'text-btn', 'See more on the Social tab'); more.type = 'button';
      more.addEventListener('click', function () { state.tab = 'social'; state.platform = 'All'; render(); var t = $('tab-social'); t.focus(); window.scrollTo(0, 0); });
      sec.appendChild(more);
    }
    box.appendChild(sec);
  }
  function reelRow() {
    var ps = D.posts, r = ps.reels && ps.reels.all;
    if (!r) return '';
    return '<li><b>Views of reels on our ' + esc(ps.platform) + ': ' + roundWords(r.views) + '</b><span>' + fmt(r.count) + ' reels since ' + dayMonth(r.from) + '. Includes the audiences of the accounts we post with. It overlaps with the times our posts were shown, so it is not added to the total. ' + esc(ps.who) + ', read ' + dayMonth(ps.read) + '.</span></li>';
  }

  /* ---------- Reach ---------- */
  function reach(el) {
    var r = D.reach;
    var when = function (f) { return f.from ? range(f.from, f.to) : 'read ' + dayMonth(f.read); };
    var row = function (f) {
      var v = (f.more_than ? 'more than ' : f.approx ? 'about ' : '') + big(f.value);
      return '<li><b>' + esc(f.label) + ': ' + v + ' ' + esc(f.unit) + '</b><span>' + esc(f.what) + (/[.]$/.test(f.what) ? '' : '.') + ' ' + esc(f.who) + ', ' + when(f) + '.</span></li>';
    };
    var partnerViews = r.partners.filter(function (f) { return f.unit === 'video views'; }).reduce(function (a, f) { return a + f.value; }, 0);
    var top = r.potential[0];
    el.innerHTML =
      '<div class="hero wide-left">' +
        lead({ label: 'Views and impressions measured on our own channels', value: bigHTML(r.measured_total), approx: true,
          cap: 'Website page views, YouTube video views and social media posts shown, added together. The three are different units, and one person can count many times.' }) +
        '<div class="note"><p><strong>What the big number is made of.</strong> The figures below sit in three separate groups: what we measured ourselves, what partners counted on their own channels, and audiences that could have seen us. The groups are never added together.</p>' +
        '<p>' + esc(r.launch_release_sentence) + '</p>' +
        '<p>The one billion in our materials is the goal for acts of kindness pledged. Pledges are counted on the Pledges tab and are never added to views.</p></div>' +
      '</div>' +
      '<div class="cols c3 ledger">' +
        '<div class="block"><h3>' + mark('measured') + '<span>Measured by us</span></h3><div class="sub">Counted on channels we run.</div><div class="subtotal">about ' + big(r.measured_total) + '<small>views and impressions</small></div><ul class="plain-list">' + r.measured.map(row).join('') + '</ul>' +
          '<div class="sub" style="margin:14px 0 0">Shown apart, not in the total:</div><ul class="plain-list">' + r.measured_apart.map(row).join('') + reelRow() + '</ul></div>' +
        '<div class="block"><h3>' + mark('partner') + '<span>Reported by partners</span></h3><div class="sub">Counted on a partner\u2019s channel or in a partner\u2019s report.</div><div class="subtotal">' + fmt(partnerViews) + '<small>video views on partner channels</small></div><ul class="plain-list">' + r.partners.map(row).join('') + '</ul></div>' +
        '<div class="block"><h3>' + mark('potential') + '<span>Potential audience</span></h3><div class="sub">People who could have seen us. These audiences overlap, so they are not added.</div><div class="subtotal">' + (top.more_than ? 'more than ' : '') + big(top.value) + '<small>the largest of them</small></div><ul class="plain-list">' + r.potential.map(row).join('') + '</ul></div>' +
      '</div>';
  }

  /* ---------- Email and press ---------- */
  function email(el) {
    var p = P(), q = PREV[p] && PREV[p] !== 'before' ? PREV[p] : null, e = mail(per(p)), prev = q ? mail(per(q)) : null, L = D.email.lists, pr = D.press, now = p === 'all' ? '' : ' ' + nowPhrase(p);
    var size = L.pledged.size + L.pasalo.size, add = L.pledged.added_this_week + L.pasalo.added_this_week, addPrev = L.pledged.added_last_week + L.pasalo.added_last_week;
    var relIn = function (b) { return pr.release_dates.filter(function (x) { return inRange(x, b[0], b[1]); }).length; };
    var tiles = [];
    if (e.delivered) {
      tiles.push(tile({ label: 'Opened', value: pct1(e.opened, e.delivered), cap: fmt(e.opened) + ' of the delivered emails were opened.' }));
      tiles.push(tile({ label: 'Clicked', value: pct1(e.clicked, e.delivered), cap: fmt(e.clicked) + ' led to a click on a link.' }));
    }
    tiles.push(tile({ label: 'People on our lists', value: fmt(size), cap: 'On the Kindness Forward and P\u00e1salo Pa\u2019lante lists today. ' + fmt(add) + ' joined in the last 7 days, and ' + fmt(addPrev) + ' in the 7 days before.' }));
    tiles.push(tile({ label: 'Items on our press page', value: fmt(pr.items), cap: 'Articles, broadcasts and mentions listed today.' }));
    tiles.push(tile({ label: 'Press releases sent' + now, value: fmt(relIn(per(p))), cmp: q ? cmp(relIn(per(p)), relIn(per(q)), p, { small: true }) : '', cap: (p === 'all' ? 'Since ' + monthName(pr.first_release) + ' ' + pr.first_release.slice(0, 4) + '. ' : '') + 'The latest went out on ' + fullDate(pr.latest_release) + '.' }));
    var recent = D.email.campaigns.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.delivered - a.delivered; }).slice(0, 5);
    var kindName = { 'Articles': 'Articles', 'Social': 'Social media mentions', 'Other Outlets': 'Other outlets', 'Videos': 'Videos', 'Broadcast': 'Television and radio', 'Digital Press': 'Digital press' };
    el.innerHTML =
      '<div class="hero">' +
        lead({ label: 'Emails delivered' + now, value: fmt(e.delivered), cmp: prev ? cmp(e.delivered, prev.delivered, p) : '',
          cap: plural(e.n, 'campaign', 'campaigns') + (p === 'all' && e.first ? ' since ' + dayMonth(e.first) + ', the first on file' : now) + '. Delivered means the email reached an inbox.' }) +
        '<div class="block"><h3>The five latest campaigns</h3><div class="sub">Share of delivered emails that were opened and clicked.</div>' +
        '<table class="tbl"><thead><tr><th scope="col">Sent</th><th scope="col">Campaign</th><th scope="col" class="n">Opened</th><th scope="col" class="n">Clicked</th></tr></thead><tbody>' +
        recent.map(function (c) { return '<tr><td style="white-space:nowrap">' + dayMon(c.date) + '</td><td>' + esc(c.name) + (c.language === 'ES' ? ' (Spanish)' : c.language === 'EN' ? ' (English)' : '') + '</td><td class="n">' + pct1(c.opened, c.delivered) + '</td><td class="n">' + pct1(c.clicked, c.delivered) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' +
      '</div>' +
      '<div class="tiles">' + tiles.join('') + '</div>' +
      '<div class="cols c2"><div class="block"><h3>What is on our press page</h3><div class="sub">' + fmt(pr.items) + ' items listed today, by kind.</div>' + bars(pr.kinds.map(function (k) { return [kindName[k[0]] || k[0], k[1]]; })) + '</div>' +
      '<div class="block"><h3>Press releases by month</h3><div class="sub">' + fmt(pr.releases) + ' releases in all.</div>' + bars(pr.releases_by_month.map(function (k) { return [monthName(k[0]) + ' ' + k[0].slice(0, 4), k[1]]; }), C.sky) + '</div></div>';
  }

  /* ---------- footer ---------- */
  function about() {
    var m = D.meta, pl = D.pledges, w = D.web, s = D.social, items = [], missing = m.not_read_yet.slice();
    items.push(['How we count pledges', [
      'A pledge is one entry on our website. Individuals are counted once each, by email address. Institutions are counted once each, by name.',
      'Acts pledged are the numbers people and institutions promised when they pledged, added together. If someone pledged twice, both numbers count.',
      'Countries and territories are the ones pledgers chose from a list.',
      plural(pl.excluded_test_rows, 'entry that looks like a test is', 'entries that look like tests are') + ' left out everywhere.',
      'The headline counts everyone who has pledged. The plus under it counts those who pledged for the first time in the chosen period, so the two always add up.',
      'Days are counted in world time (UTC), four hours ahead of Puerto Rico. The two broadcast days are counted as Puerto Rico days.'
    ]]);
    items.push(['How we count sign-ups', [
      'Ambassadors are the people on the ambassador page of our website, counted on the day they were added.',
      'Organisations that pledged are counted once each, by name, on the day of their first pledge.',
      'Partners on our website are the approved organisations and towns on the partner page today.'
    ]]);
    var web = ['Website figures come from Cloudflare Web Analytics and count pages opened in real browsers on both websites. A visit is not a unique person.'];
    if (w.mode === 'monthly') {
      web.push('They are close estimates, read for whole months, and run through ' + fullDate(w.through) + '.');
      w.months.forEach(function (x) { if (x.automated_visits) web.push(monthName(x.month) + ' includes about ' + fmt(x.automated_visits) + ' visits on ' + dayMonth(x.automated_day) + ' that look automated.'); });
      missing.push('Website visits and page views after ' + fullDate(w.through) + ', and day by day.');
    } else {
      if (w.behind) web.push('Website figures run through ' + fullDate(w.through) + '. Each website period ends on that day.');
      web.push('Days from ' + dayMonth(w.exact_from) + ' on are exact. Earlier days are close estimates, rounded to the nearest ten.');
      w.automated_days.forEach(function (x) { web.push('Visits on ' + dayMonth(x) + ' look automated. They stay in the totals and are left out of the busiest day.'); });
    }
    items.push(['Website', web]);
    items.push(['Social media, email and press', [
      'Social media figures come from our scheduling tool (HighLevel) for ' + s.accounts.map(accLabel).join(', ') + '. Weeks run Monday to Sunday.',
      'YouTube does not report how often a post was shown there. Its views are the channel\u2019s own running total, read on ' + dayMonth(s.youtube.latest.date) + ', under YouTube on the Social tab.',
      'Comments are counted by week and month, not by day. Shares are counted for the last 7 days and for the month.',
      'This month is compared with the same days of the month before. Since ' + launchWords() + ' is compared with the same number of days before it.',
      'Email figures cover campaigns sent from our email tool. Automatic emails, such as the thank-you after a pledge, are not included.'
    ]]);
    items.push(['Not on this page yet', missing]);
    return '<footer class="foot"><div class="legend"><span>' + mark('measured') + 'Measured by us</span><span>' + mark('partner') + 'Reported by a partner</span><span>' + mark('potential') + 'Potential audience</span></div>' +
      '<details id="about"><summary>About these numbers</summary>' + items.map(function (i) { return '<h4>' + i[0] + '</h4><ul>' + i[1].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; }).join('') + '</details></footer>';
  }

  /* ---------- shell ---------- */
  var RENDER = { overview: overview, pledges: pledges, signups: signups, website: website, broadcasts: broadcasts, social: social, reach: reach, email: email };
  var aboutOpen = false;
  function render() {
    var page = $('page'), old = $('about');
    if (old) aboutOpen = old.open;
    tipHide();
    page.innerHTML = '<section class="panel" role="tabpanel" id="panel" aria-labelledby="tab-' + state.tab + '" tabindex="-1"><h2 class="vh">' + TABS.filter(function (t) { return t[0] === state.tab; })[0][1] + '</h2><div id="panel-body"></div></section>' + about();
    if (aboutOpen) $('about').open = true;
    RENDER[state.tab]($('panel-body'));
    addIdeas($('panel-body'));
    Array.prototype.forEach.call(document.querySelectorAll('[data-goto]'), function (b) { b.addEventListener('click', function () {
      state.tab = b.getAttribute('data-goto'); render();
      var t = $('tab-' + state.tab), box = document.querySelector('.focus'); t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (box) box.scrollIntoView({ block: 'start' });
    }); });
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
      var on = b.getAttribute('data-tab') === state.tab;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-period]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-period') === state.period); });
  }
  function start(data) {
    D = data; tipEl = $('tip');
    var m = D.meta;
    $('updated').textContent = 'Updated ' + fullDate(m.updated) + '. Figures run through ' + dayMonth(m.through) + '.';
    $('period-note').textContent = 'Launch is ' + fullDate(m.launch) + ', the ' + m.launch_what.charAt(0).toLowerCase() + m.launch_what.slice(1) + '.';
    var tabs = $('tabs');
    tabs.innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" id="tab-' + t[0] + '" data-tab="' + t[0] + '" aria-controls="panel" aria-selected="false" tabindex="-1">' + t[1] + '</button>'; }).join('');
    tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state.tab = b.getAttribute('data-tab'); render(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    tabs.addEventListener('keydown', function (e) {
      var i = TABS.map(function (t) { return t[0]; }).indexOf(state.tab), n = TABS.length, j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % n; else if (e.key === 'ArrowLeft') j = (i + n - 1) % n; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = n - 1;
      if (j < 0) return;
      e.preventDefault(); state.tab = TABS[j][0]; render();
      var b = $('tab-' + state.tab); b.focus(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-period]'), function (b) { b.addEventListener('click', function () { state.period = b.getAttribute('data-period'); render(); }); });
    document.addEventListener('click', tipHide);
    window.addEventListener('scroll', tipHide, { passive: true });
    var lastW = window.innerWidth, timer;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(timer);
      timer = setTimeout(function () {   // a video that is playing is left alone; the page redraws on the next change
        var playing = Array.prototype.some.call(document.querySelectorAll('.post video'), function (v) { return !v.paused; });
        if (!playing) render();
      }, 120);
    });
    render();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
    window.__kf = { state: state, render: render, data: D };
  }
  function boot() {
    if (window.KF_OPEN) { window.KF_OPEN(function (data, files) { FILES = files || {}; start(data); }); return; }   // the website: see open.js
    fetch('data.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(start)
      .catch(function () { $('page').innerHTML = '<p class="err">The numbers could not be loaded. Please try again in a moment.</p>'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
