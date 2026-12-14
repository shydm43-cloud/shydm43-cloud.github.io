/* 바로계산 — 공용 스크립트
   계산 로직은 assets/calc/*.js 에 있고, 이 파일은 화면 동작만 담당한다. */
(function () {
  'use strict';

  var App = {};

  /* ---------- 숫자/금액 ---------- */
  App.num = function (v) {
    var n = typeof v === 'number' ? v : parseFloat(String(v || '').replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  };
  App.comma = function (n) {
    if (!isFinite(n)) return '0';
    var neg = n < 0;
    var s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s;
  };
  App.won = function (n) { return App.comma(n) + '원'; };
  App.eok = function (n) {
    // 억/만원 단위 병기 (큰 금액 가독성)
    var abs = Math.abs(n);
    if (abs >= 100000000) {
      var eok = Math.floor(abs / 100000000);
      var man = Math.round((abs % 100000000) / 10000);
      return (n < 0 ? '-' : '') + eok + '억' + (man ? ' ' + App.comma(man) + '만' : '') + '원';
    }
    if (abs >= 10000) {
      var m = Math.round(abs / 10000);
      return (n < 0 ? '-' : '') + App.comma(m) + '만원';
    }
    return App.won(n);
  };
  App.pct = function (n, digits) {
    var d = digits == null ? 2 : digits;
    return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d) + '%';
  };

  /* ---------- 결과 렌더 ---------- */
  App.setValue = function (id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  App.rows = function (target, rows) {
    var box = typeof target === 'string' ? document.getElementById(target) : target;
    if (!box) return;
    box.innerHTML = rows.map(function (r) {
      var cls = 'row' + (r.cls ? ' ' + r.cls : '');
      return '<div class="' + cls + '"><span class="k">' + r.k + '</span><span class="v">' + r.v + '</span></div>';
    }).join('');
  };
  App.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };

  /* ---------- 복사 / 공유 ---------- */
  App.copy = function (text) {
    var done = function () { App.toast('복사했습니다'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { App.fallbackCopy(text, done); });
    } else {
      App.fallbackCopy(text, done);
    }
  };
  App.fallbackCopy = function (text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { App.toast('복사에 실패했습니다'); }
    document.body.removeChild(ta);
  };
  App.share = function (data) {
    if (navigator.share) {
      navigator.share(data).catch(function () { /* 사용자가 취소 */ });
    } else {
      App.copy((data.title ? data.title + '\n' : '') + (data.text || '') + (data.url ? '\n' + data.url : ''));
    }
  };
  App.toast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'toast'; t.className = 'toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(App._tt); App._tt = setTimeout(function () { t.classList.remove('show'); }, 1800);
  };

  /* ---------- 테마 ---------- */
  App.setTheme = function (name) {
    document.documentElement.setAttribute('data-theme', name);
    try { localStorage.setItem('brc-theme', name); } catch (e) {}
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = name === 'dark' ? '☀' : '☾';
      btn.setAttribute('aria-label', name === 'dark' ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기');
      btn.setAttribute('title', name === 'dark' ? '라이트 모드' : '다크 모드');
    }
  };
  App.toggleTheme = function () {
    var cur = document.documentElement.getAttribute('data-theme') || 'light';
    App.setTheme(cur === 'dark' ? 'light' : 'dark');
  };

  /* ---------- 폼 바인딩 ---------- */
  // 특정 계산기 폼의 모든 입력이 바뀔 때 콜백 실행 (입력 중 즉시 계산)
  App.bind = function (formId, fn) {
    var form = document.getElementById(formId);
    if (!form) return;
    var run = function () { try { fn(); } catch (e) { if (window.console) console.error(e); } };
    form.addEventListener('input', run);
    form.addEventListener('change', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    var reset = form.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', function () { form.reset(); run(); });
    run();
  };
  // 폼 값 읽기 도우미 — 라디오 그룹은 체크된 항목의 값을 돌려준다
  App.val = function (formId, name) {
    var list = document.querySelectorAll('#' + formId + ' [name="' + name + '"]');
    if (list && list.length) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].type === 'radio') {
          if (list[i].checked) return list[i].value;
        } else {
          return list[i].value;
        }
      }
      return '';
    }
    var el = document.querySelector('#' + formId + ' [name="' + name + '"]');
    return el ? el.value : '';
  };
  App.nval = function (formId, name) { return App.num(App.val(formId, name)); };
  App.checked = function (formId, name) {
    var el = document.querySelector('#' + formId + ' [name="' + name + '"]');
    return !!(el && el.checked);
  };
  // 억/만원 단위로 입력한 금액을 원으로
  App.manwon = function (formId, name) { return App.nval(formId, name) * 10000; };

  /* ---------- 날짜 ---------- */
  App.days = function (fromStr, toStr) {
    if (!fromStr || !toStr) return 0;
    var a = new Date(fromStr + 'T00:00:00');
    var b = new Date(toStr + 'T00:00:00');
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.round((b - a) / 86400000);
  };
  App.today = function () {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  /* ---------- 상환 스케줄 표 ---------- */
  App.schedule = function (targetId, rows, opts) {
    var box = document.getElementById(targetId);
    if (!box) return;
    var o = opts || {};
    var head = '<tr><th>회차</th><th class="num">납입액</th><th class="num">원금</th><th class="num">이자</th><th class="num">남은 원금</th></tr>';
    var body = rows.map(function (r) {
      if (r.n === '…') {
        return '<tr class="row-sep"><td colspan="5" aria-hidden="true">…</td></tr>';
      }
      return '<tr><td>' + r.n + '</td><td class="num">' + App.comma(r.pay) + '</td><td class="num">' +
        App.comma(r.principal) + '</td><td class="num">' + App.comma(r.interest) + '</td><td class="num">' +
        App.comma(r.balance) + '</td></tr>';
    }).join('');
    box.innerHTML = '<table><caption>' + (o.caption || '상환 스케줄') + '</caption><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  };

  // 첫 화면에서 테마 버튼 아이콘을 현재 모드에 맞춘다
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    var cur = document.documentElement.getAttribute('data-theme') || 'light';
    btn.textContent = cur === 'dark' ? '\u2600' : '\u263E';
    btn.setAttribute('aria-label', cur === 'dark' ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기');
  });

  window.App = App;
})();
