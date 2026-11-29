/* NH Attendance Plan — Firebase 연결 어댑터
   앱 본문(index.html)은 claude.use('db'|'user'|'downloads') 형식을 쓰므로,
   이 파일이 같은 모양의 함수를 Firebase(Firestore + Google 로그인)로 제공합니다. */
(function () {
  'use strict';
  var cfg = (window.NH_CONFIG || {}).firebase || {};
  var configured = !!(cfg.apiKey && cfg.projectId && !/YOUR_/i.test(cfg.apiKey + cfg.projectId));

  /* ---------- 화면 안내(로그인·권한) ---------- */
  var css = document.createElement('style');
  css.textContent =
    '#nhgate{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;background:rgba(255,255,255,.96);font-family:Inter,"Noto Sans KR",system-ui,sans-serif;color:#1a1a1a}' +
    '#nhgate .box{width:min(460px,100%);text-align:center}#nhgate h2{font-size:28px;margin:0 0 6px;letter-spacing:-.02em}#nhgate h2 b{color:#009a44}' +
    '#nhgate p{color:#555;line-height:1.6;margin:10px 0}#nhgate button{min-height:46px;padding:0 20px;border-radius:8px;border:1px solid #1a1a1a;background:#1a1a1a;color:#fff;font:600 16px inherit;cursor:pointer;margin:6px}' +
    '#nhgate button.sub{background:#fff;color:#1a1a1a;border-color:#ddd}#nhgate code{background:#f3f3f3;padding:2px 6px;border-radius:4px}' +
    '.nhuser{display:inline-flex;align-items:center;gap:6px;margin-left:10px;font-size:12px;color:#6b6b6b;align-self:center}.nhuser button{border:1px solid #e0e0e0;background:none;border-radius:6px;padding:3px 8px;font:inherit;cursor:pointer;color:inherit}';
  document.head.appendChild(css);
  var decided = false;
  function gate(html, initial) {
    if (initial && decided) return null;
    if (!initial) decided = true;
    if (!document.body) { whenBody(function () { if (!initial || !decided) { var g0 = document.getElementById('nhgate'); gateNow(html); bind(); } }); return null; }
    return gateNow(html);
  }
  function gateNow(html) {
    var g = document.getElementById('nhgate');
    if (!g) { g = document.createElement('div'); g.id = 'nhgate'; document.body.appendChild(g); }
    g.innerHTML = '<div class="box"><h2><b>NH</b> Attendance Plan</h2>' + html + '</div>';
    g.style.display = 'grid';
    return g;
  }
  function hideGate() { decided = true; var g = document.getElementById('nhgate'); if (g) g.style.display = 'none'; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function whenBody(fn) { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn); }

  /* 다운로드(엑셀·PDF)는 Firebase 없이도 동작 */
  var downloads = {
    save: function (o) {
      return new Promise(function (res, rej) {
        try {
          var blob = o.data instanceof Blob ? o.data : new Blob([o.data]);
          var url = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = url; a.download = o.filename || 'download'; document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
          res({ status: 'saved' });
        } catch (e) { rej({ code: 'unavailable', message: String(e) }); }
      });
    }
  };

  if (!configured || !window.firebase) {
    window.NH_GH = { access: null, saveAccess: function () { return Promise.reject(); } };
    window.claude = { use: function (n) { return Promise.resolve(n === 'downloads' ? downloads : null); } };
    whenBody(function () {
      gate(!window.firebase
        ? '<p>Firebase 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침하세요.</p>'
        : '<p>아직 Firebase 설정이 없습니다.</p><p><code>config.js</code> 파일에 Firebase 웹 앱 설정값을 넣어 주세요.<br>방법은 저장소의 <code>README.md</code>를 참고하세요.</p>');
    });
    return;
  }

  firebase.initializeApp(cfg);
  var auth = firebase.auth(), fs = firebase.firestore();

  /* ---------- Firestore → 앱 형식 변환 ---------- */
  function mapErr(e) {
    var c = e && e.code;
    if (c === 'permission-denied' || c === 'invalid-argument' || c === 'not-found' || c === 'failed-precondition') return { code: 'invalid_argument', message: e.message };
    if (c === 'resource-exhausted') return { code: 'quota_exceeded', message: e.message };
    return { code: 'unavailable', message: e && e.message };
  }
  function rethrow(e) { throw mapErr(e); }
  function convDoc(s) { return { id: s.id, exists: s.exists, data: function () { return s.exists ? s.data() : undefined; }, metadata: s.metadata }; }
  function convQ(s) { var d = s.docs.map(convDoc); return { docs: d, size: d.length, empty: !d.length, metadata: s.metadata, docChanges: function () { return []; } }; }
  function isPlain(o) { return o && typeof o === 'object' && !Array.isArray(o) && !(o instanceof Date); }
  /* 앱의 update()는 중첩 객체를 '병합'하는 의미 → Firestore 필드 경로(d.3, bal.sub)로 바꿔서 전송 */
  function flat(d) {
    var out = {};
    Object.keys(d).forEach(function (k) {
      var v = d[k];
      if (isPlain(v) && Object.keys(v).length) Object.keys(v).forEach(function (sk) { out[k + '.' + sk] = v[sk]; });
      else out[k] = v;
    });
    return out;
  }
  function wrapDoc(ref) {
    return {
      id: ref.id, path: ref.path,
      get: function () { return ref.get().then(convDoc, rethrow); },
      set: function (d) { return ref.set(d).catch(rethrow); },
      update: function (d) { return ref.update(flat(d)).catch(rethrow); },
      delete: function () { return ref.delete().catch(rethrow); },
      onSnapshot: function (n, e) { return ref.onSnapshot(function (s) { n(convDoc(s)); }, function (err) { if (e) e(mapErr(err)); }); },
      collection: function (p) { return wrapQ(ref.collection(p)); }
    };
  }
  function wrapQ(q) {
    return {
      path: q.path,
      where: function (f, o, v) { return wrapQ(q.where(f, o, v)); },
      orderBy: function (f, d) { return wrapQ(q.orderBy(f, d || 'asc')); },
      limit: function (n) { return wrapQ(q.limit(n)); },
      get: function () { return q.get().then(convQ, rethrow); },
      onSnapshot: function (n, e) { return q.onSnapshot(function (s) { n(convQ(s)); }, function (err) { if (e) e(mapErr(err)); }); },
      doc: function (id) { return wrapDoc(id ? q.doc(id) : q.doc()); },
      add: function (d) { return q.add(d).then(wrapDoc, rethrow); }
    };
  }
  var db = { doc: function (p) { return wrapDoc(fs.doc(p)); }, collection: function (p) { return wrapQ(fs.collection(p)); } };

  /* ---------- 로그인·권한 ---------- */
  var me = null, role = 'none', resolveReady, ready = new Promise(function (r) { resolveReady = r; });
  var accRef = fs.doc('access/list');
  window.NH_GH = {
    access: null,
    saveAccess: function (a) { return accRef.update({ admins: a.admins, members: a.members, viewers: a.viewers }); }
  };
  function roleOf(acc, email) {
    if (!acc) return 'none';
    var L = function (x) { return (x || []).map(function (s) { return String(s).toLowerCase(); }); };
    if (String(acc.owner || '').toLowerCase() === email) return 'owner';
    if (L(acc.admins).indexOf(email) >= 0) return 'admin';
    if (L(acc.members).indexOf(email) >= 0) return 'member';
    if (L(acc.viewers).indexOf(email) >= 0) return 'viewer';
    return 'none';
  }
  function login() {
    var p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    auth.signInWithPopup(p).catch(function (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) auth.signInWithRedirect(p);
      else if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request')
        gate('<p>로그인하지 못했습니다.</p><p style="font-size:13px">' + esc(e.code || e.message) + '</p><p style="font-size:13px">카카오톡 등 앱 안의 브라우저에서는 구글 로그인이 막힐 수 있습니다. 크롬·사파리·엣지로 열어 주세요.</p><button id="nhlogin">다시 로그인</button>');
      bind();
    });
  }
  function logout() { auth.signOut().then(function () { location.reload(); }); }
  function bind() {
    var b = document.getElementById('nhlogin'); if (b) b.onclick = login;
    var o = document.getElementById('nhout'); if (o) o.onclick = logout;
    var c = document.getElementById('nhclaim'); if (c) c.onclick = claim;
  }
  function claim() {
    var email = (me.email || '').toLowerCase();
    accRef.set({ owner: email, admins: [], members: [], viewers: [] })
      .then(function () { location.reload(); })
      .catch(function (e) { gate('<p>소유자로 등록하지 못했습니다.</p><p style="font-size:13px">' + esc(e.code || e.message) + '</p><p style="font-size:13px">Firestore 보안 규칙(firestore.rules)을 게시했는지 확인하세요.</p><button class="sub" id="nhout">로그아웃</button>'); bind(); });
  }
  function userChip() {
    var host = document.getElementById('role');
    if (!host || document.getElementById('nhuserchip')) return;
    var s = document.createElement('span'); s.className = 'nhuser'; s.id = 'nhuserchip';
    s.innerHTML = esc(me.email) + ' <button type="button" id="nhout2">로그아웃</button>';
    host.parentNode.insertBefore(s, host.nextSibling);
    document.getElementById('nhout2').onclick = logout;
  }

  whenBody(function () { gate('<p>로그인 상태를 확인하는 중…</p>', true); });
  auth.onAuthStateChanged(function (u) {
    if (!u) {
      whenBody(function () { gate('<p>팀 근태 일정표입니다. 회사에서 등록한 <b>구글 계정</b>으로 로그인하세요.</p><button id="nhlogin">Google 계정으로 로그인</button>'); bind(); });
      return;
    }
    me = u;
    var email = (u.email || '').toLowerCase();
    accRef.get().then(function (snap) {
      if (!snap.exists) {
        gate('<p>처음 사용하는 앱입니다.</p><p><b>' + esc(email) + '</b> 계정을 이 앱의 <b>소유자(최고 관리자)</b>로 등록할까요?<br>소유자는 팀원 이메일을 등록해 권한을 줄 수 있습니다.</p><button id="nhclaim">소유자로 등록</button><button class="sub" id="nhout">다른 계정으로</button>');
        bind(); return;
      }
      role = roleOf(snap.data(), email);
      if (role === 'none') { denied(email); return; }
      window.NH_GH.access = snap.data();
      accRef.onSnapshot(function (s) { if (s.exists) { window.NH_GH.access = s.data(); role = roleOf(s.data(), email); } }, function () {});
      fs.doc('users/' + u.uid).set({ name: u.displayName || email, email: email }, { merge: true }).catch(function () {});
      hideGate(); resolveReady(true); setTimeout(userChip, 300);
    }, function (e) {
      if (e && e.code === 'permission-denied') denied(email);
      else { gate('<p>데이터에 연결하지 못했습니다.</p><p style="font-size:13px">' + esc(e && (e.code || e.message)) + '</p><button id="nhlogin">다시 시도</button>'); var b = document.getElementById('nhlogin'); if (b) b.onclick = function () { location.reload(); }; }
    });
  });
  function denied(email) {
    gate('<p><b>' + esc(email) + '</b> 계정은 아직 접근 권한이 없습니다.</p><p>팀장(관리자)에게 이 이메일을 ‘근무코드·기준 → 접근 권한’에 등록해 달라고 요청하세요.</p><button class="sub" id="nhout">다른 계정으로 로그인</button>');
    bind();
  }

  var userApi = {
    isOwner: function () { return Promise.resolve(role === 'owner'); },
    canEdit: function () { return Promise.resolve(role === 'owner' || role === 'admin'); },
    can: function (n) { return Promise.resolve(n === 'data.write' ? role !== 'viewer' : null); },
    id: function () { return Promise.resolve(me ? me.uid : null); },
    me: function () { return Promise.resolve({ id: me && me.uid, name: me && (me.displayName || me.email) || '' }); },
    profiles: function (ids) {
      return Promise.all(ids.map(function (id) { return fs.doc('users/' + id).get().then(function (s) { return [id, { id: id, name: s.exists ? (s.data().name || '') : '' }]; }, function () { return [id, { id: id, name: '' }]; }); }))
        .then(function (arr) { var o = {}; arr.forEach(function (p) { o[p[0]] = p[1]; }); return o; });
    }
  };
  window.claude = {
    use: function (n) {
      if (n === 'downloads') return Promise.resolve(downloads);
      if (n !== 'db' && n !== 'user') return Promise.resolve(null);
      return ready.then(function () { return n === 'db' ? db : userApi; });
    }
  };
})();
