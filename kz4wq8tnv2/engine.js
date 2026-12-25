// 麻雀エンジン: 牌は 0-8 萬子, 9-17 筒子, 18-26 索子, 27-30 東南西北, 31 白 32 發 33 中
(function (root) {
  const KANJI = '一二三四五六七八九', HON = '東南西北白發中';
  const name = t => t < 27 ? (t < 9 ? KANJI[t] + '萬' : (t % 9 + 1) + (t < 18 ? '筒' : '索')) : HON[t - 27];
  const count = a => { const c = Array(34).fill(0); a.forEach(t => c[t]++); return c; };
  const isEnd = t => t > 26 || t % 9 === 0 || t % 9 === 8;
  let mine = 0; // あなたの席の風（0 東, 1 南, 2 西, 3 北）
  const setSeat = w => { mine = w; };
  const yakuhai = t => t === 27 || t === 27 + mine || t > 30; // 場の風は東で固定
  const nextTile = t => t < 27 ? (t % 9 === 8 ? t - 8 : t + 1) : t < 31 ? 27 + (t - 26) % 4 : 31 + (t - 30) % 3;

  // 1種類分について [雀頭あり?][面子数] => 塔子の最大数
  const memo = new Map();
  function suit(c, o, n) {
    let key = n; for (let i = 0; i < n; i++) key = key * 5 + c[o + i];
    let r = memo.get(key); if (r) return r;
    r = Array(10).fill(-1);
    const a = c.slice(o, o + n), seq = n === 9;
    (function run(i, m, t, p) {
      while (i < n && !a[i]) i++;
      if (i >= n) { const k = p * 5 + m; if (t > r[k]) r[k] = t; return; }
      const go = (ts, dm, dt, dp) => { ts.forEach(x => a[x]--); run(i, m + dm, t + dt, p + dp); ts.forEach(x => a[x]++); };
      if (m + t < 4) {
        if (a[i] > 2) go([i, i, i], 1, 0, 0);
        if (a[i] > 1) go([i, i], 0, 1, 0);
        if (seq && i < 8 && a[i + 1]) { if (i < 7 && a[i + 2]) go([i, i + 1, i + 2], 1, 0, 0); go([i, i + 1], 0, 1, 0); }
        if (seq && i < 7 && a[i + 2]) go([i, i + 2], 0, 1, 0);
      }
      if (!p && a[i] > 1) go([i, i], 0, 0, 1);
      run(i + 1, m, t, p);
    })(0, 0, 0, 0);
    memo.set(key, r); return r;
  }
  // 向聴数: -1 アガリ, 0 テンパイ
  function shanten(c, open) {
    let cur = Array(10).fill(-1); cur[open] = 0;
    for (const [o, n] of [[0, 9], [9, 9], [18, 9], [27, 7]]) {
      const s = suit(c, o, n), nx = Array(10).fill(-1);
      for (let k = 0; k < 10; k++) if (cur[k] >= 0) for (let j = 0; j < 10; j++) if (s[j] >= 0) {
        const p = (k > 4) + (j > 4), m = k % 5 + j % 5;
        if (p > 1 || m > 4) continue;
        const q = p * 5 + m, v = cur[k] + s[j]; if (v > nx[q]) nx[q] = v;
      }
      cur = nx;
    }
    let b = 8;
    cur.forEach((t, k) => { if (t >= 0) b = Math.min(b, 8 - 2 * (k % 5) - Math.min(t, 4 - k % 5) - (k > 4)); });
    if (!open) {
      const pairs = c.filter(x => x > 1).length, kinds = c.filter(x => x).length;
      b = Math.min(b, 6 - pairs + Math.max(0, 7 - kinds));
      let k = 0, d = 0; c.forEach((x, t) => { if (x && isEnd(t)) { k++; if (x > 1) d = 1; } });
      b = Math.min(b, 13 - k - d);
    }
    return b;
  }
  // 表示用: いちばん完成に近い組み分け
  function groups(c0, open) {
    const c = c0.slice(), g = []; let best = 1e9, out = [];
    function run(i, m, t, p, q) {
      while (i < 34 && !c[i]) i++;
      if (i >= 34 || m + t >= 4) { const v = (8 - 2 * m - t - p) * 100 - q; if (v < best) { best = v; out = g.map(x => x.slice()); } return; }
      const go = (ts, dm, dt, w) => { ts.forEach(x => c[x]--); g.push(ts); run(i, m + dm, t + dt, p, q + w); g.pop(); ts.forEach(x => c[x]++); };
      const r = i < 27 ? i % 9 : 9;
      if (c[i] > 2) go([i, i, i], 1, 0, 20);
      if (r < 7 && c[i + 1] && c[i + 2]) go([i, i + 1, i + 2], 1, 0, 20);
      if (r < 8 && c[i + 1]) go([i, i + 1], 0, 1, r > 0 && r < 7 ? 4 : 1);
      if (c[i] > 1) go([i, i], 0, 1, 2);
      if (r < 7 && c[i + 2]) go([i, i + 2], 0, 1, 1);
      run(i + 1, m, t, p, q);
    }
    for (let i = 0; i < 34; i++) if (c[i] > 1) { c[i] -= 2; g.push(['p', i, i]); run(0, open, 0, 1, 0); g.pop(); c[i] += 2; }
    run(0, open, 0, 0, 0);
    return out;
  }
  function splits(c0) {
    const c = c0.slice(), res = [];
    function run(i, g, pr) {
      while (i < 34 && !c[i]) i++;
      if (i >= 34) { res.push({ pair: pr, g: g.slice() }); return; }
      if (c[i] > 2) { c[i] -= 3; run(i, [...g, { k: 't', t: i }], pr); c[i] += 3; }
      if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; run(i, [...g, { k: 'r', t: i }], pr); c[i]++; c[i + 1]++; c[i + 2]++; }
    }
    for (let i = 0; i < 34; i++) if (c[i] > 1) { c[i] -= 2; run(0, [], i); c[i] += 2; }
    return res;
  }
  // h: {c(アガリ牌込み), melds:[{k,t}], win, tsumo, riichi, ippatsu, last, seat, dora}
  function evaluate(h) {
    const { c, melds, win, tsumo } = h, closed = !melds.length;
    if (shanten(c, melds.length) !== -1) return null;
    const all = c.slice(); melds.forEach(m => m.k === 't' ? all[m.t] += 3 : [0, 1, 2].forEach(i => all[m.t + i]++));
    const ts = []; all.forEach((x, t) => x && ts.push(t));
    const base = [], ym = [];
    if (h.riichi) base.push(h.riichi === 2 ? ['ダブルリーチ', 2] : ['リーチ', 1]); if (h.ippatsu) base.push(['一発', 1]);
    if (closed && tsumo) base.push(['門前清自摸和（ツモ）', 1]);
    if (h.last) base.push([tsumo ? '海底摸月' : '河底撈魚', 1]);
    if (ts.every(t => !isEnd(t))) base.push(['タンヤオ', 1]);
    const suits = new Set(ts.filter(t => t < 27).map(t => t / 9 | 0)), hon = ts.some(t => t > 26);
    if (suits.size === 1) base.push(hon ? ['混一色（ホンイツ）', closed ? 3 : 2] : ['清一色（チンイツ）', closed ? 6 : 5]);
    if (!suits.size) ym.push(['字一色', 13]);
    if (ts.every(t => t < 27 && isEnd(t))) ym.push(['清老頭', 13]);
    if (ts.every(t => [19, 20, 21, 23, 25, 32].includes(t))) ym.push(['緑一色', 13]);
    const honro = ts.every(isEnd) && ts.some(t => t < 27) && hon;
    const cand = [], add = (y, fu, fus) => cand.push({ y, fu, fus });
    if (closed && ts.length === 13 && ts.every(isEnd)) add([['国士無双', 13]], 30, []);
    if (closed && ts.length === 7 && ts.every(t => c[t] === 2)) add(ym.length ? ym : [...base, ['七対子', 2], ...(honro ? [['混老頭', 2]] : [])], 25, [['七対子は、いつも25符', 25]]);
    if (closed && suits.size === 1 && !hon) { const o = [...suits][0] * 9; if ([3, 1, 1, 1, 1, 1, 1, 1, 3].every((n, i) => c[o + i] >= n)) add([['九蓮宝燈', 13]], 30, []); }
    for (const s of splits(c)) {
      const all4 = [...s.g, ...melds], runs = all4.filter(g => g.k === 'r'), trips = all4.filter(g => g.k === 't');
      const places = s.g.filter(g => g.k === 't' ? g.t === win : win >= g.t && win <= g.t + 2 && g.t < 27); if (s.pair === win) places.push(null);
      for (const w of places) {
        const y = [], z = ym.slice();
        const tr = trips.map(g => g.t), rn = runs.map(g => g.t), has = t => tr.includes(t);
        if (closed && runs.length === 4 && s.pair !== 27 + h.seat && !(s.pair === 27 || s.pair > 30) && w && w.k === 'r' && ((win === w.t && win % 9 !== 6) || (win === w.t + 2 && w.t % 9 !== 0))) y.push(['ピンフ', 1]);
        tr.forEach(t => { if (t > 30) y.push(['役牌（' + name(t) + '）', 1]); else { if (t === 27) y.push(['役牌（場風の東）', 1]); if (t === 27 + h.seat) y.push(['役牌（自風の' + name(t) + '）', 1]); } });
        if (closed) { const n = {}; rn.forEach(t => n[t] = (n[t] || 0) + 1); const d = Object.values(n).reduce((a, x) => a + (x >> 1), 0); if (d === 2) y.push(['二盃口', 3]); else if (d) y.push(['一盃口', 1]); }
        const tri = l => l.some(t => t < 9 && l.includes(t + 9) && l.includes(t + 18));
        if (tri(rn)) y.push(['三色同順', closed ? 2 : 1]); if (tri(tr)) y.push(['三色同刻', 2]);
        if ([0, 9, 18].some(o => [0, 3, 6].every(i => rn.includes(o + i)))) y.push(['一気通貫', closed ? 2 : 1]);
        const conc = s.g.filter(g => g.k === 't').length - (!tsumo && w && w.k === 't' ? 1 : 0);
        if (conc === 4) z.push(['四暗刻', 13]); else if (conc === 3) y.push(['三暗刻', 2]);
        if (trips.length === 4) y.push(['対々和（トイトイ）', 2]);
        const dr = tr.filter(t => t > 30).length, wi = tr.filter(t => t > 26 && t < 31).length;
        if (dr === 3) z.push(['大三元', 13]); else if (dr === 2 && s.pair > 30) y.push(['小三元', 2]);
        if (wi === 4) z.push(['大四喜', 13]); else if (wi === 3 && s.pair > 26 && s.pair < 31) z.push(['小四喜', 13]);
        if (honro) y.push(['混老頭', 2]);
        else if (runs.length && isEnd(s.pair) && all4.every(g => g.k === 't' ? isEnd(g.t) : g.t % 9 === 0 || g.t % 9 === 6)) y.push(hon ? ['チャンタ', closed ? 2 : 1] : ['純チャンタ', closed ? 3 : 2]);
        const f = fuOf(s, w, melds, win, tsumo, closed, y.some(q => q[0] === 'ピンフ'), h.seat); add(z.length ? z : [...base, ...y], f.fu, f.fus);
      }
    }
    const sum = y => y.reduce((a, x) => a + x[1], 0), dora = all[h.dora] || 0, more = dora + (h.more || 0);
    const real = q => q.y.some(x => x[1] === 13), val = q => { const n = sum(q.y); return real(q) ? 1e7 * n : n ? basePt(n + more, q.fu) * 1000 + n * 10 + q.fu / 100 : 0; };
    const best = cand.sort((a, b) => val(b) - val(a))[0] || { y: [], fu: 0, fus: [] }, han = sum(best.y), ykm = real(best);
    return { yaku: best.y, han: han + (han && !ykm ? dora : 0), dora: ykm ? 0 : dora, fu: best.fu, fus: best.fus, ykm };
  }
  // 符。fus は [説明, 符] の一覧で、合計を10単位に切り上げたものが fu
  function fuOf(s, w, melds, win, tsumo, closed, pinfu, seat) {
    if (pinfu) return tsumo ? { fu: 20, fus: [['基本', 20], ['ピンフのツモは、いつも20符', 0]] } : { fu: 30, fus: [['基本', 20], ['鳴かずにロン', 10]] };
    const f = [['基本', 20]];
    if (tsumo) f.push(['ツモ', 2]); else if (closed) f.push(['鳴かずにロン', 10]);
    s.g.forEach(g => { if (g.k === 't') { const ron = g === w && !tsumo, e = isEnd(g.t); f.push([name(g.t) + 'の3枚組' + (ron ? '（ロンで完成）' : '（自分でそろえた）'), (e ? 4 : 2) * (ron ? 1 : 2)]); } });
    melds.forEach(g => { if (g.k === 't') f.push([name(g.t) + 'の3枚組（ポン）', isEnd(g.t) ? 4 : 2]); });
    if (s.pair === 27 || s.pair === 27 + seat || s.pair > 30) f.push(['ペアが役牌の' + name(s.pair), 2]);
    if (!w) f.push(['ペアの片方を待った（単騎）', 2]);
    else if (w.k === 'r') { if (win === w.t + 1) f.push(['間の1枚を待った（カンチャン）', 2]); else if ((win === w.t && win % 9 === 6) || (win === w.t + 2 && w.t % 9 === 0)) f.push(['端の1枚を待った（ペンチャン）', 2]); }
    const n = f.reduce((a, x) => a + x[1], 0);
    return n === 20 ? { fu: 30, fus: [...f, ['鳴いてロンの最低は30符', 10]] } : { fu: Math.ceil(n / 10) * 10, fus: f };
  }
  // 点数。基本点は 符 × 2の(翻+2)乗、満貫で頭打ち
  const basePt = (han, fu) => han >= 13 ? 8000 : han > 10 ? 6000 : han > 7 ? 4000 : han > 5 ? 3000 : han === 5 ? 2000 : Math.min(2000, fu * 2 ** (han + 2));
  const up = x => Math.ceil(x / 100) * 100;
  const rank4 = (han, fu) => han >= 13 ? '役満' : han > 10 ? '三倍満' : han > 7 ? '倍満' : han > 5 ? 'ハネ満' : basePt(han, fu) === 2000 ? '満貫' : '';
  // {total, all}: 親のツモは all を3人から。子のツモは親が big、子が small。ロンは total を1人から
  function points(han, fu, dealer, tsumo, times = 1) {
    const b = basePt(han, fu) * times, label = rank4(han, fu);
    if (!tsumo) return { total: up(b * (dealer ? 6 : 4)), label };
    if (dealer) return { total: up(b * 2) * 3, all: up(b * 2), label };
    return { total: up(b * 2) + up(b) * 2, big: up(b * 2), small: up(b), label };
  }
  const waits = (c, open) => { const w = []; if (shanten(c, open)) return w; for (let t = 0; t < 34; t++) if (c[t] < 4) { c[t]++; if (shanten(c, open) === -1) w.push(t); c[t]--; } return w; };
  // 鳴いた後の役の方針: 'yh' 役牌あり / 'tan' タンヤオ / 'any' 門前 / 'none' 役が見えない
  function plan(c, melds) {
    if (!melds.length) return 'any';
    if (melds.some(m => m.k === 't' && yakuhai(m.t)) || c.some((x, t) => x > 2 && yakuhai(t))) return 'yh';
    if (melds.every(m => m.k === 't' ? !isEnd(m.t) : m.t % 9 > 0 && m.t % 9 < 6)) return 'tan';
    return 'none';
  }
  const view = (c, p) => p === 'tan' ? c.map((x, t) => isEnd(t) ? 0 : x) : c;
  // 捨て牌候補を良い順に
  function rank(c, melds, left) {
    const p = plan(c, melds), o = melds.length, r = [];
    for (let t = 0; t < 34; t++) if (c[t]) {
      c[t]--; const v = view(c, p).slice(), s = shanten(v, o), u = []; let n = 0;
      for (let x = 0; x < 34; x++) if (left[x] > 0 && v[x] < 4 && !(p === 'tan' && isEnd(x))) { v[x]++; if (shanten(v, o) < s) { u.push(x); n += left[x]; } v[x]--; }
      c[t]++;
      const near = t > 26 ? (yakuhai(t) ? 1 : 0) : 2 + Math.min(t % 9, 8 - t % 9, 2);
      r.push({ t, s, u, n, near });
    }
    return r.sort((a, b) => a.s - b.s || b.n - a.n || a.near - b.near);
  }
  // ---- お題の役まで、あと何枚か（-1 完成, 0 テンパイ, 99 もう作れない）
  function goalDist(c, melds, goal) {
    const o = melds.length, runs = melds.filter(m => m.k === 'r').map(m => m.t);
    const fit = tg => { // tg: 必要な組 [{k,t}]
      const need = tg.slice(); let extra = 0;
      melds.forEach(m => { const i = need.findIndex(g => g.k === m.k && g.t === m.t); if (i >= 0) need.splice(i, 1); else extra++; });
      if (tg.length + extra > 4) return 99;
      const r = c.slice(); let miss = 0;
      need.forEach(g => (g.k === 't' ? [g.t, g.t, g.t] : [g.t, g.t + 1, g.t + 2]).forEach(t => { if (r[t]) r[t]--; else miss++; }));
      return miss + shanten(r, tg.length + extra);
    };
    const best = l => Math.min(99, ...l.map(fit)), R = t => ({ k: 'r', t });
    if (goal === 'riichi') return o ? 99 : shanten(c, 0);
    if (goal === 'tanyao') return melds.some(m => m.k === 't' ? isEnd(m.t) : m.t % 9 === 0 || m.t % 9 === 6) ? 99 : shanten(c.map((x, t) => isEnd(t) ? 0 : x), o);
    if (goal === 'yakuhai') return best([...new Set([27, 27 + mine, 31, 32, 33])].map(t => [{ k: 't', t }]));
    if (goal === 'chiitoi') return o ? 99 : 6 - c.filter(x => x > 1).length + Math.max(0, 7 - c.filter(x => x).length);
    if (goal === 'toitoi') { if (runs.length) return 99; const m = o + c.filter(x => x > 2).length, p = c.filter(x => x === 2).length; return 8 - 2 * m - Math.min(p, 5 - m); }
    if (goal === 'honitsu') return Math.min(...[0, 1, 2].map(s => melds.some(m => m.t < 27 && (m.t / 9 | 0) !== s) ? 99 : shanten(c.map((x, t) => t > 26 || (t / 9 | 0) === s ? x : 0), o)));
    if (goal === 'ittsu') return best([0, 9, 18].map(s => [R(s), R(s + 3), R(s + 6)]));
    if (goal === 'sanshoku') return best([0, 1, 2, 3, 4, 5, 6].map(n => [R(n), R(n + 9), R(n + 18)]));
    if (goal === 'iipeiko') return o ? 99 : best(Array.from({ length: 27 }, (_, t) => t).filter(t => t % 9 < 7).map(t => [R(t), R(t)]));
    return 99;
  }
  function goalRank(c, melds, left, goal) {
    const r = [];
    for (let t = 0; t < 34; t++) if (c[t]) { c[t]--; r.push({ t, s: goalDist(c, melds, goal), u: [], n: 0, near: t > 26 ? 0 : 2 + Math.min(t % 9, 8 - t % 9, 2) }); c[t]++; }
    const m = Math.min(...r.map(x => x.s));
    r.forEach(x => { if (x.s > m || m > 90) return; c[x.t]--; for (let y = 0; y < 34; y++) if (left[y] > 0 && c[y] < 4) { c[y]++; if (goalDist(c, melds, goal) < x.s) { x.u.push(y); x.n += left[y]; } c[y]--; } c[x.t]++; });
    return r.sort((a, b) => a.s - b.s || b.n - a.n || a.near - b.near);
  }
  root.MJ = { goalDist, goalRank, points, setSeat, name, count, isEnd, yakuhai, nextTile, shanten, groups, evaluate, waits, plan, view, rank };
})(typeof window === 'undefined' ? globalThis : window);
