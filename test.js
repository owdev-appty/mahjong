// 実行: node test.js（NG が出なければOK）
require('./kz4wq8tnv2/engine.js');
const M = globalThis.MJ;
const P = s => { const r = []; for (const [, d, k] of s.matchAll(/(\d+)([mpsz])/g)) for (const x of d) r.push('mpsz'.indexOf(k) * 9 + +x - 1); return r; };
const c = s => M.count(P(s));
const ev = (s, w, o = {}) => M.evaluate({ c: c(s), melds: [], win: P(w)[0], tsumo: false, seat: 1, dora: 29, ...o });
const n = r => r && r.yaku.map(y => y[0] + y[1]).join(',');
let bad = 0;
const T = (label, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', label, ok ? '' : `結果 ${JSON.stringify(a)} / 期待 ${JSON.stringify(b)}`); };
// 役
T('タンヤオ', n(ev('234567m234p66888s', '8s')), 'タンヤオ1');
T('ピンフ', n(ev('123456m789p23455s', '2s')), 'ピンフ1');
T('役なし', n(ev('123456m789p12355s', '3s')), '');
T('二盃口', n(ev('223344m223344p55s', '5s')), 'タンヤオ1,二盃口3');
T('七対子', n(ev('1133m2255p4477s11z', '1z')), '七対子2');
T('国士無双', n(ev('19m19p19s12345677z', '7z')), '国士無双13');
T('四暗刻', n(ev('111333m555p77799s', '9s')), '四暗刻13');
T('三暗刻と対々和', n(ev('111333m555p77799s', '7s')), '三暗刻2,対々和（トイトイ）2');
T('一気通貫', n(ev('123456789m11p555z', '5z')), '役牌（白）1,一気通貫2');
T('三色同順', n(ev('123m123p123s78955m', '5m')), '三色同順2');
T('九蓮宝燈', n(ev('11123455678999m', '5m')), '九蓮宝燈13');
T('鳴いた役牌', n(ev('234m678p55s234s', '5s', { melds: [{ k: 't', t: 33 }] })), '役牌（中）1');
T('ダブルリーチ', n(ev('123456m78955p123s', '7p', { riichi: 2 })), 'ダブルリーチ2');
// 符
T('ピンフのロンは30符', ev('123456m789p23455s', '2s').fu, 30);
T('ピンフのツモは20符', ev('123456m789p23455s', '2s', { tsumo: true }).fu, 20);
T('七対子は25符', ev('1133m2255p4477s11z', '1z').fu, 25);
T('中を自分でそろえてロンは40符', ev('345m789p234s99s777z', '2s', { riichi: 1 }).fu, 40);
// 点数
const pt = (h, f, d, t) => { const p = M.points(h, f, d, t); return p.all || (p.big ? [p.small, p.big] : p.total); };
T('子ロン30符', [1, 2, 3, 4].map(h => pt(h, 30, false, false)), [1000, 2000, 3900, 7700]);
T('親ロン30符', [1, 2, 3, 4].map(h => pt(h, 30, true, false)), [1500, 2900, 5800, 11600]);
T('子の満貫以上', [5, 6, 8, 11, 13].map(h => pt(h, 30, false, false)), [8000, 12000, 16000, 24000, 32000]);
T('子の満貫ツモ', pt(5, 30, false, true), [2000, 4000]);
T('親の満貫ツモ', pt(5, 30, true, true), 4000);
// 向聴数・待ち
T('6シャンテン', M.shanten(c('147m258p369s1234z'), 0), 6);
T('テンパイ', M.shanten(c('123456m789p2355s'), 0), 0);
T('九面待ち', M.waits(c('1112345678999m'), 0).length, 9);
// お題までの距離（-1 が完成）
T('お題 一気通貫 完成', M.goalDist(c('123456789m11p555z'), [], 'ittsu'), -1);
T('お題 三色同順 完成', M.goalDist(c('123m123p123s78955m'), [], 'sanshoku'), -1);
T('お題 タンヤオは1があると未完成', M.goalDist(c('123456m789p23455s'), [], 'tanyao') > -1, true);
T('お題 七対子は鳴くと不可', M.goalDist(c('1133m2255p44s'), [{ k: 't', t: 33 }], 'chiitoi'), 99);
console.log(bad ? `NG ${bad}件` : 'すべてOK'); process.exitCode = bad ? 1 : 0;
