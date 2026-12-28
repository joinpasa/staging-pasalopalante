/*
 * The website's /numbers page. The figures are not in these files: this asks the team-numbers function for them with
 * the key from the private link, /numbers#<key>. The script at the top of index.html has already moved the key from the
 * address into this browser, so the page opens without the link the next time.
 */
(function () {
  'use strict';
  var API = 'https://tipfbleltjexofsjffwb.supabase.co/functions/v1/team-numbers';
  var STORE = 'kf-numbers-key', KEY = /^[a-z0-9]{6,64}$/, HOURS = 6;
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;

  function keep(k) { try { if (k) localStorage.setItem(STORE, k); else localStorage.removeItem(STORE); } catch (e) { /* storage blocked */ } }
  function stored() { try { return localStorage.getItem(STORE) || ''; } catch (e) { return ''; } }
  /* the key in a pasted link, or typed by itself */
  function keyIn(text) {
    var t = String(text || '').trim(), k = (t.indexOf('#') >= 0 ? t.slice(t.lastIndexOf('#') + 1) : t).trim().toLowerCase();
    return KEY.test(k) ? k : '';
  }
  function say(text) { $('gate-msg').textContent = text; }
  function gate(text) {
    root.className = 'locked'; $('gate').hidden = false; $('gate-go').disabled = false; say(text || '');
  }

  function ask(key) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: key }), cache: 'no-store', referrerPolicy: 'no-referrer' })
      .then(function (r) {
        if (r.ok) return r.json();
        throw r.status === 401 ? 'key' : r.status === 429 ? 'many' : 'down';
      }, function () { throw 'down'; });
  }

  window.KF_OPEN = function (start) {
    var opened = 0;
    function open(key, typed) {
      if ($('gate-go')) $('gate-go').disabled = true;
      ask(key).then(function (x) {
        keep(key); opened = Date.now();
        $('gate').hidden = true; root.className = '';
        start(x.data, x.files);
      }).catch(function (why) {
        if (why === 'key') { if (!typed) keep(''); gate(typed ? 'That code did not open the page. Please check it and try again.' : 'This link no longer opens the page. Please ask the team for the new one.'); }
        else if (why === 'many') gate('There were a lot of tries in a short time. Please wait ten minutes and try again.');
        else gate('The numbers could not be loaded. Please check your connection and try again.');
        if (why !== 'key') $('gate-key').value = key;
      });
    }
    $('gate').addEventListener('submit', function (e) {
      e.preventDefault();
      var k = keyIn($('gate-key').value);
      if (!k) { say('Please paste the whole link, or type the code at the end of it.'); $('gate-key').focus(); return; }
      say('Opening the numbers.'); open(k, true);
    });
    /* a tab that comes back after some hours gets the newest figures, unless a video is playing */
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' || !opened || Date.now() - opened < HOURS * 3600e3) return;
      var playing = Array.prototype.some.call(document.querySelectorAll('.post video'), function (v) { return !v.paused; });
      if (!playing) location.reload();
    });
    /* the link opened again in a tab that is already here */
    window.addEventListener('hashchange', function () {
      var k = keyIn(location.hash);
      if (k) { keep(k); try { history.replaceState(null, '', location.pathname); } catch (e) { /* stays in the address */ } location.reload(); }
    });
    var key = stored() || keyIn(location.hash);
    if (key) open(key, false); else gate('');
  };
})();
