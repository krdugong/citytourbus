// Builds the English (/en/...) and Japanese (/ja/...) city pages from data/i18n/<lang>/<slug>.json.
// Each translation file holds the translated text of a Korean keyword page (data/keyword-pages/<slug>.json);
// anything it leaves out (dates, flag, colours, affiliate flag, booking URL) comes from the Korean page.
// Attraction pages (the Korean page has spotCard; the translation has kind:"spot", a "visitor" block for foreign
// visitors and translated gygPicks names) go through mergeSpot()/renderSpot(); GetYourGuide links switch to the
// English or Japanese site with cmp=citytourbuskr-<lang>-<slug>.
// Also writes /en/index.html and /ja/index.html, the localized hero/og card specs, and the sitemap entries.
// Usage (from repo root, after scripts/keyword-pages/build.mjs): node scripts/i18n/build_i18n.mjs
import fs from 'node:fs';
import path from 'node:path';
import { TAG, ICONS, PRECONNECT, fontLinks } from '../head-bits.mjs';
import { alternates, langLinks } from './links.mjs';
import { withSid } from '../cj-sid.mjs';
import { zoomLink, ZOOM_JS } from '../zoom.mjs';
import { labelTables } from '../table-labels.mjs';

const ROOT = process.cwd();
const SITE = 'https://www.citytourbus.kr';
const KO_DIR = path.join(ROOT, 'data/keyword-pages');
const GYG = JSON.parse(fs.readFileSync(path.join(KO_DIR, '_getyourguide.json'), 'utf8'));
const INLINE_CSS = ['city-guide.css', 'keyword-page.css'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8').trim()).join('\n');
// The shared CSS uses word-break:keep-all for Korean; Japanese has no spaces, so keep-all would never wrap a line.
const JA_CSS = '\nhtml:lang(ja) body,html:lang(ja) body *{word-break:normal;line-break:strict;overflow-wrap:anywhere}';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const LANGS = {
  en: {
    html: 'en', og: 'en_US', inLang: 'en-US', gyg: '', home: 'All cities', homeTitle: 'Korea Hop-On Hop-Off Buses 2026: Seoul, Busan, Jeju & More',
    homeDesc: 'Routes, prices, night tours and boarding points for city tour buses in Seoul, Busan, Jeju and six more Korean cities, checked against the official sites.',
    homeH1: 'Korea hop-on hop-off & city tour buses', homeLead: 'Seoul, Busan, Jeju and six more Korean cities run their own city tour buses. Routes, stops, prices, night tours and where to board, checked against each operator\'s official site.',
    homeCities: 'City tour buses in Korea', homeMore: 'Route, prices and how to ride →',
    homeFaq: [
      { q: 'Is there a hop-on hop-off bus in South Korea?', a: 'Yes. Seoul (the Seoul City Tour Bus, also called the Tiger Bus), Busan and Jeju run hop-on hop-off loops with day passes, Gyeongju, Incheon, Daegu, Yeosu, Andong and Paju run their own city tour buses too.' },
      { q: 'Is there a hop-on hop-off bus in Seoul?', a: 'Yes. The Seoul City Tour Bus (Tiger Bus) leaves Gwanghwamun every 25 minutes from 09:20 to 16:50 on a 15-stop loop past Gyeongbokgung Palace, Myeong-dong, N Seoul Tower and DDP. It is closed on Mondays and also runs a 90-minute Han River night tour.' },
      { q: 'Is there a hop-on hop-off bus in Busan?', a: 'Yes. The Busan City Tour Bus runs Red (Haeundae), Green (Taejongdae) and Orange (Dadaepo) lines from Busan Station on one KRW 20,000 day pass, Wednesday to Sunday.' },
      { q: 'Is there a hop-on hop-off bus in Jeju?', a: 'Yes. The Jeju City Tour Bus loops 22 stops around Jeju City, including Jeju Airport stop 3, on a KRW 12,000 day pass you buy when you board. It is closed on Mondays.' },
      { q: 'Do Korean city tour buses run on Mondays?', a: 'Mostly not. Seoul and Jeju close every Monday, and Busan closes on Mondays and Tuesdays. Check each city page before you plan.' }
    ],
    crumbs: 'Breadcrumb', menu: 'Main menu', toc: 'Contents', glance: 'At a glance', aka: 'Also called', route: 'Route and stops', night: 'Night tour',
    price: 'Prices and tickets', booking: 'How to book', ride: 'How to ride', faq: 'FAQ', topics: 'Quick answers', topicsNote: 'Short answers to the questions people search for most, based on the official information on this page.', priceFirst: 'See prices first ↓',
    th: ['Ticket', 'Valid', 'Adult price', 'Includes', 'Best for'], nightLbl: ['Departs', 'From', 'Duration', 'Price'],
    eyebrow: (p) => `${p.flag} ${p.city} · Updated ${MONTHS[Number(p.updated.slice(5, 7)) - 1]} ${p.updated.slice(0, 4)}`,
    verified: (p) => `Official info checked ${p.verified} · ${p.affiliate === false ? 'The booking button goes to the operator\'s official site; GetYourGuide links are affiliate links.' : 'Booking links are affiliate links at no extra cost to you.'}`,
    routeIntro: (p) => `The ${p.keyword} runs ${p.routes.length > 1 ? `${p.routes.length} routes` : 'one route'}: ${p.routes.map(r => r.name).join(', ')}.`,
    more: (p) => `More tours and tickets in ${p.city}`, moreText: (p) => `Besides the city tour bus, you can compare day trips, guided tours and attraction tickets in ${p.city} on GetYourGuide.`,
    moreBtn: 'Browse more tours →', moreNote: 'GetYourGuide affiliate link, no extra cost to you.', related: 'Other city guides', relatedNo: 'MORE GUIDES',
    asideBook: (p) => `${p.keyword}`, asideRoute: 'See route and stops →', book: 'Book →',
    map: (k) => `${k} route map`, zoom: 'Enlarge', mapCap: 'stop-order reference', approx: (n) => `approximate position: ${n}`,
    footer: 'Independent guides to city tour buses. Some booking links earn us a commission at no extra cost to you.', langName: 'English', korean: '한국어',
    // attraction (spot) pages
    checked: (p) => `${p.flag} ${p.city} · Checked ${MONTHS[Number(p.verified.slice(5, 7)) - 1]} ${p.verified.slice(0, 4)}`,
    cardEyebrow: (p) => `CHECKED ${MONTHS[Number(p.verified.slice(5, 7)) - 1].slice(0, 3).toUpperCase()} ${p.verified.slice(0, 4)}`,
    visitorToc: 'Foreign visitors', onsiteToc: 'At the counter', picksToc: 'Tours', busToc: 'City tour bus', glanceToc: 'At a glance',
    picksH: (t) => `${t}: popular tours on GetYourGuide`, picksIntro: 'Picked from GetYourGuide by number of reviews. Prices and free time slots show once you pick a date.',
    picksMeta: (x) => `★ ${x.r} · ${Number(x.c).toLocaleString('en-US')} reviews`, picksEm: 'See price on GetYourGuide →',
    dur: (n, u) => `${n} ${{ h: n === '1' ? 'hour' : 'hours', m: 'min', d: n === '1' ? 'day' : 'days' }[u]}`,
    busH: (p, parent) => `${p.images.main.title.replace('\n', ' ')} and the ${parent.keyword}`, busEm: 'Route, prices and how to ride →',
    spotsH: (k) => `Sights you can pair with the ${k}`, spotsEm: 'Tickets and getting there →', spotsToc: 'Sights',
    pickK: 'Start with this ticket', pickInc: 'Includes', pickMore: (n) => `Compare ${n} other ticket${n > 1 ? 's' : ''} ↓`, pickRoute: 'See route and stops ↓', pickTours: (p) => `Guided ${p.city} day tours on GetYourGuide →`,
    homePopular: 'Popular sights',
    asidePrice: 'See prices →', homeSpots: 'Attractions and tickets in Korea', relatedSpots: 'More sights in Korea',
    homeSpotsNote: 'Ticket prices, how to book as a foreign visitor and how to get there, checked against the official sites.',
  },
  ja: {
    html: 'ja', og: 'ja_JP', inLang: 'ja-JP', gyg: 'ja-jp/', home: 'すべての都市', homeTitle: '韓国シティツアーバス・観光スポット ガイド2026｜ソウル・釜山・済州 | CITYTOURBUS',
    homeDesc: 'ソウル・釜山・済州など韓国9都市のシティツアーバスのルート、料金、乗り方と、エバーランドやロッテワールドなど人気スポットの入場料・予約方法・行き方を、公式情報をもとに日本語でまとめています。',
    homeH1: '韓国のシティツアーバス・観光スポット', homeLead: '韓国9都市のシティツアーバスと、バス旅と組み合わせやすい人気スポットのチケット・行き方を、各公式サイトで確認してまとめています。', homeCities: '韓国のシティツアーバス', homeMore: 'ルート・料金・乗り方 →',
    crumbs: 'パンくずリスト', menu: 'メインメニュー', toc: '目次', glance: '概要', aka: '別の呼び方', route: 'ルート・停留所', night: '夜景ツアー',
    price: '料金・チケット', booking: '予約方法', ride: '乗り方', faq: 'よくある質問', topics: 'ポイント別まとめ', topicsNote: 'よく検索される質問に、このページの公式情報をもとに短く答えています。', priceFirst: '料金を先に見る ↓',
    th: ['チケット', '有効期間', '大人料金', '含まれるもの', 'おすすめ'], nightLbl: ['出発', '出発場所', '所要時間', '料金'],
    eyebrow: (p) => `${p.flag} ${p.city} · ${p.updated.slice(0, 4)}年${Number(p.updated.slice(5, 7))}月更新`,
    verified: (p) => `公式情報確認日 ${p.verified} · ${p.affiliate === false ? '予約ボタンは運営会社の公式サイトにつながります。GetYourGuideのリンクはアフィリエイトリンクです。' : '予約リンクはアフィリエイトリンクで、追加料金はかかりません。'}`,
    routeIntro: (p) => `${p.keyword}は${p.routes.map(r => r.name).join('、')}の${p.routes.length > 1 ? `${p.routes.length}つのルート` : '1ルート'}で運行しています。`,
    more: (p) => `${p.city}のツアー・チケットをもっと見る`, moreText: (p) => `シティツアーバス以外にも、${p.city}発の日帰りツアーやガイドツアー、観光施設のチケットをGetYourGuideで比べられます。`,
    moreBtn: 'ほかのツアーを見る →', moreNote: 'GetYourGuideのアフィリエイトリンクです。追加料金はかかりません。', related: 'ほかの都市のガイド', relatedNo: 'MORE GUIDES',
    asideBook: (p) => `${p.keyword}`, asideRoute: 'ルート・停留所を見る →', book: '予約する →',
    map: (k) => `${k} 路線図`, zoom: '拡大して見る', mapCap: '停留所順の参考図', approx: (n) => `${n}の位置はおおよその推定`,
    footer: 'シティツアーバスを比較する独立ガイドです。一部の予約リンクから手数料を受け取ることがありますが、追加料金はかかりません。', langName: '日本語', korean: '한국어',
    // attraction (spot) pages
    checked: (p) => `${p.flag} ${p.city} · ${p.verified.slice(0, 4)}年${Number(p.verified.slice(5, 7))}月 公式情報確認`,
    cardEyebrow: (p) => `${p.verified.slice(0, 4)}年${Number(p.verified.slice(5, 7))}月確認`,
    visitorToc: '外国人旅行者向け', onsiteToc: '現地購入', picksToc: '人気商品', busToc: 'シティツアーバス', glanceToc: '概要',
    picksH: (t) => `${t}のGetYourGuide人気商品`, picksIntro: 'GetYourGuideで口コミの多い順に選びました。日付を選ぶと料金と空き時間が表示されます。',
    picksMeta: (x) => `★ ${x.r} · 口コミ${Number(x.c).toLocaleString('en-US')}件`, picksEm: 'GetYourGuideで料金を見る →',
    dur: (n, u) => `${n}${{ h: '時間', m: '分', d: '日' }[u]}`,
    busH: (p, parent) => `${p.images.main.title.replace('\n', '')}と${parent.keyword}`, busEm: 'ルート・料金・乗り方を見る →',
    spotsH: (k) => `${k}と組み合わせたい観光スポット`, spotsEm: 'チケット・行き方を見る →', spotsToc: '観光スポット',
    pickK: 'まずはこのチケット', pickInc: '含まれるもの', pickMore: (n) => `ほかのチケット${n}種類と比べる ↓`, pickRoute: 'ルート・停留所を見る ↓', pickTours: (p) => `GetYourGuideで${p.city}のガイドツアーを見る →`,
    homePopular: '人気の観光スポット',
    asidePrice: '料金を見る →', homeSpots: '韓国の観光スポット・チケット', relatedSpots: 'ほかの観光スポット',
    homeSpotsNote: '入場料、外国人旅行者の予約方法、行き方を公式情報で確認してまとめています。',
  },
};

const koPage = (slug) => JSON.parse(fs.readFileSync(path.join(KO_DIR, `${slug}.json`), 'utf8'));
const translations = (lang) => {
  const dir = path.join(ROOT, 'data/i18n', lang);
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => f.replace(/\.json$/, '')) : [];
};

function merge(lang, slug) {
  const ko = koPage(slug);
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/i18n', lang, `${slug}.json`), 'utf8'));
  const p = { ...t, slug, flag: ko.flag, published: t.published || ko.published, updated: t.updated || ko.updated, verified: t.verified || ko.verified, affiliate: ko.affiliate };
  p.booking = { url: (t.booking && t.booking.url) || ko.booking.url, label: t.booking.label };
  p.routes = t.routes.map((r, i) => ({ color: (ko.routes[i] || {}).color || '#e2252b', ...r }));
  return p;
}

// GetYourGuide links on the Korean pages point at /ko-kr/ and carry cmp=citytourbuskr-<slug>; the translated pages
// use the English (no prefix) or Japanese (/ja-jp/) site and cmp=citytourbuskr-<lang>-<slug>.
const gygPath = (lang, u) => u.replace(/^\/ko-kr\//, `/${LANGS[lang].gyg}`);
function gygLocal(lang, slug, url) {
  if (!/^https:\/\/www\.getyourguide\.com\//.test(url)) return url;
  const u = new URL(url);
  u.pathname = gygPath(lang, u.pathname);
  u.searchParams.set('cmp', `citytourbuskr-${lang}-${slug}`);
  return u.toString();
}

// Attraction pages (Korean page has spotCard; translation has kind:"spot"): the translation holds the text, the
// Korean page the dates, flag, parent bus page, booking URL and GetYourGuide products.
function mergeSpot(lang, slug) {
  const ko = koPage(slug);
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/i18n', lang, `${slug}.json`), 'utf8'));
  const L = LANGS[lang];
  const p = { ...t, slug, kind: 'spot', flag: ko.flag, parent: ko.parent, cityKey: ko.cityKey, published: t.published || ko.published,
    verified: t.verified || ko.verified, affiliate: ko.affiliate, routes: [] };
  p.updated = [t.updated || ko.updated, p.verified].sort().pop();
  p.booking = { url: gygLocal(lang, slug, ko.booking.url), label: t.booking.label };
  const dur = (d) => { const m = String(d || '').match(/^(\d+(?:\.\d+)?)\s*(시간|분|일)$/); return m ? L.dur(m[1], { 시간: 'h', 분: 'm', 일: 'd' }[m[2]]) : ''; };
  p.gygPicks = (ko.gygPicks || []).map((x, i) => ({ ...x, u: gygPath(lang, x.u), n: (t.gygPicks || [])[i] || x.n, d: dur(x.d) }));
  p.images = { main: { ...ko.images.main, ...t.images.main, eyebrow: L.cardEyebrow(p) } };
  return p;
}

const imgBase = (lang, slug) => `/img/${lang}/${slug}`;

// Route maps drawn by scripts/route-maps/prepare.mjs --lang: one overview, plus one per route when there are
// several. Map route ↔ page route by the Korean route name; returns per page-route index { src, title }.
const routeTitle = (name) => name.replace(/\s*[(（].*?[)）]\s*$/, '').trim();
function routeMap(lang, p) {
  const out = { overview: null, perRoute: [], uncertain: [] };
  const file = path.join(ROOT, 'data/route-maps', `${p.slug}.json`);
  if (!fs.existsSync(file) || !fs.existsSync(path.join(ROOT, `img/${lang}/${p.slug}-map.jpg`))) return out;
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  const ko = koPage(p.slug);
  out.overview = `${imgBase(lang, p.slug)}-map.jpg`;
  for (const r of m.routes) {
    const i = ko.routes.findIndex(k => routeTitle(k.name) === r.title);
    const tr = p.routes[i];
    if (!tr) continue;
    r.stops.forEach((st, k) => { if (st.uncertain && tr.stops && tr.stops[k]) out.uncertain.push(tr.stops[k]); });
    if (m.routes.length > 1 && fs.existsSync(path.join(ROOT, `img/${lang}/${p.slug}-map-${r.key}.jpg`)))
      out.perRoute[i] = { src: `${imgBase(lang, p.slug)}-map-${r.key}.jpg`, title: routeTitle(tr.name) };
  }
  return out;
}
const mapFigure = (L, src, alt, note = '') => `<figure class="kw-figure kw-map">${zoomLink(src, L.zoom, `<img src="${src}" alt="${esc(alt)}" width="1080" height="1080" loading="lazy" decoding="async">`)}<figcaption>${esc(alt)} · ${esc(L.mapCap)}${note ? ` · ${esc(note)}` : ''} · © OpenStreetMap contributors</figcaption></figure>`;
function render(lang, p, all) {
  const L = LANGS[lang];
  const url = `${SITE}/${lang}/${p.slug}`;
  const k = p.keyword;
  const bookHref = (pos) => withSid(p.booking.url, `${lang}-${p.slug}`, pos); // per-button CJ SID, see scripts/cj-sid.mjs
  const cta = (pos) => `<a class="button kw-cta" href="${esc(bookHref(pos))}" target="_blank" rel="${p.affiliate === false ? 'nofollow noopener' : 'sponsored nofollow noopener'}">${esc(p.booking.label)} →</a>`;
  const kv = (rows, cls = '') => `<div class="table-scroll"><table${cls ? ` class="${cls}"` : ''}><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>`;
  const sections = [], toc = [];
  let n = 0;
  const sec = (id, label, title, tocLabel, body) => {
    sections.push(`<section id="${id}" class="card"><p class="section-no">${String(++n).padStart(2, '0')} · ${label}</p><h2>${esc(title)}</h2>${body}</section>`);
    if (tocLabel) toc.push(`<a href="#${id}">${esc(tocLabel)}</a>`);
  };
  sec('summary', 'SUMMARY', `${k}: ${L.glance}`, L.glance, kv([...(p.aka ? [[L.aka, p.aka.join(', ')]] : []), ...p.summary], 'kw-summary'));
  const map = routeMap(lang, p);
  sec('route', 'ROUTE', `${k}: ${L.route}`, L.route, `<p>${esc(L.routeIntro(p))}</p>` +
    (map.overview ? mapFigure(L, map.overview, L.map(k), map.uncertain.length ? L.approx(map.uncertain.join(', ')) : '') : '') +
    p.routes.map((r, i) => `<div class="kw-route" style="--rc:${r.color}"><h3>${esc(r.name)}${r.area ? ` · ${esc(r.area)}` : ''}</h3><p class="small">${[r.duration, r.interval, r.hours].filter(Boolean).map(esc).join(' · ')}</p>${r.stops && r.stops.length ? `<ol class="kw-stops">${r.stops.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}<p>${esc(r.tip)}</p>${map.perRoute[i] ? mapFigure(L, map.perRoute[i].src, L.map(`${k} ${map.perRoute[i].title}`)) : ''}</div>`).join(''));
  if (p.night) sec('night', 'NIGHT TOUR', `${k}: ${L.night}`, L.night,
    `<p>${esc(p.night.text)}</p><ul>${[p.night.time, p.night.start, p.night.duration, p.night.price].map((v, i) => `<li><b>${L.nightLbl[i]}</b> ${esc(v)}</li>`).join('')}</ul>`);
  sec('price', 'PRICE', `${k}: ${L.price}`, L.price,
    `<div class="table-scroll"><table><thead><tr>${L.th.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${p.tickets.map(t => `<tr><th scope="row">${esc(t.name)}</th><td>${esc(t.validity)}</td><td>${esc(t.price)}</td><td>${t.includes.map(esc).join('<br>')}</td><td>${esc(t.for)}</td></tr>`).join('')}</tbody></table></div><p class="small">${esc(p.priceNote)}</p>${cta('table')}`);
  sec('booking', 'BOOKING', `${k}: ${L.booking}`, L.booking, `<ol class="kw-steps">${p.howToBook.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${cta('book')}`);
  sec('ride', 'HOW TO RIDE', `${k}: ${L.ride}`, L.ride, `<ol class="kw-steps">${p.howToRide.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`);
  if (p.topics && p.topics.length) sec('answers', 'QUICK ANSWERS', `${k}: ${L.topics}`, L.topics, `<p class="small">${esc(L.topicsNote)}</p>` +
    p.topics.map(t => `<div class="kw-topic"><h3>${esc(t.h3)}</h3><p>${esc(t.a)} <a href="${t.anchor.startsWith('/') ? esc(t.anchor) : `#${esc(t.anchor)}`}">${esc(t.label)} →</a></p></div>`).join(''));
  sec('faq', 'FAQ', `${k}: ${L.faq}`, L.faq, p.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join(''));
  const spots = all.filter(o => o.kind === 'spot' && o.parent === p.slug);
  if (spots.length) sec('spots', 'SIGHTS', L.spotsH(k), L.spotsToc, `<div class="kw-kids">${spots.map(o => spotCard(lang, o)).join('')}</div>`);
  const loc = GYG.cities[p.slug.replace(/-(big-bus|city-tour-bus)$/, '')];
  if (loc) sections.push(`<section class="card kw-more"><p class="section-no">MORE TOURS</p><h2>${esc(L.more(p))}</h2><p>${esc(L.moreText(p))}</p><a class="button kw-cta" href="https://www.getyourguide.com/${L.gyg}${loc}/?${esc(GYG.partner)}&amp;cmp=citytourbuskr-${lang}-${p.slug}" target="_blank" rel="sponsored nofollow noopener">${L.moreBtn}</a><p class="small">${L.moreNote}</p></section>`);
  const others = all.filter(o => o.slug !== p.slug && o.kind !== 'spot');
  // Same first-screen card as heroPick() in scripts/keyword-pages/build.mjs: one ticket with its price, then the booking button.
  // GetYourGuide sells no Korean city tour bus ticket (checked 2026-12-23), so its button is labelled as guided tours.
  const first = p.tickets[0], [fare, ...rest] = String(first.price).replace(/\s*[((]([^))]*)[))]/g, ' · $1').split(/\s*·\s*/);
  const inc = (first.includes || []).filter(x => !/not included|は別/.test(x)).slice(0, 3).join(lang === 'ja' ? '、' : ', ');
  const gygCity = loc && `https://www.getyourguide.com/${L.gyg}${loc}/?${GYG.partner}&cmp=citytourbuskr-${lang}-${p.slug}`;
  const pick = `<div class="kw-pick"><p class="kw-pick-k">${L.pickK}</p><div class="kw-pick-row"><b>${esc(first.name)}</b><span>${esc(first.validity)}</span></div>`
    + `<p class="kw-pick-price">${esc(fare)}${rest.length ? `<small>${esc(rest.join(' · '))}</small>` : ''}</p>${inc ? `<p class="kw-pick-why">${L.pickInc}: ${esc(inc)}</p>` : ''}${cta('pick')}`
    + (gygCity ? `<a class="button kw-alt" href="${esc(gygCity)}" target="_blank" rel="sponsored nofollow noopener">${esc(L.pickTours(p))}</a>` : '')
    + `<div class="kw-pick-links"><a href="#price">${p.tickets.length > 1 ? L.pickMore(p.tickets.length - 1) : L.price}</a><a href="#route">${L.pickRoute}</a></div></div>`;
  if (others.length) sections.push(`<section class="card related"><p class="section-no">${L.relatedNo}</p><h2>${L.related}</h2><div class="related-links">${others.map(o => `<a href="/${lang}/${o.slug}">${esc(o.keyword)}</a>`).join('')}</div></section>`);

  const og = `${SITE}${imgBase(lang, p.slug)}-og.jpg`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', '@id': `${url}#article`, headline: p.title, description: p.description, inLanguage: L.inLang, datePublished: p.published, dateModified: p.updated,
      mainEntityOfPage: url, image: [og, `${SITE}${imgBase(lang, p.slug)}-main.jpg`], author: { '@type': 'Organization', name: 'CITYTOURBUS', url: `${SITE}/` },
      publisher: { '@type': 'Organization', name: 'CITYTOURBUS', logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: L.home, item: `${SITE}/${lang}` }, { '@type': 'ListItem', position: 2, name: k, item: url }] },
    { '@type': 'FAQPage', mainEntity: p.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
  ] };
  return `<!doctype html>
<html lang="${L.html}">
<head>
${TAG}
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${url}">
${alternates(p.slug)}
<meta property="og:type" content="article"><meta property="og:locale" content="${L.og}"><meta property="og:site_name" content="CITYTOURBUS">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="article:published_time" content="${p.published}T09:00:00+09:00"><meta property="article:modified_time" content="${p.updated}T09:00:00+09:00">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:image" content="${og}">
${ICONS}
${PRECONNECT}${fontLinks()}
<style>${INLINE_CSS}${lang === 'ja' ? JA_CSS : ''}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head><body>
<header class="site-header"><div class="header-inner"><a class="logo" href="/${lang}"><span>CITY</span>TOURBUS<small>.KR</small></a><nav aria-label="${L.menu}"><a href="/${lang}">${L.home}</a>${langLinks(p.slug, lang)}</nav></div></header>
<main><div class="wrap">
<nav class="breadcrumbs" aria-label="${L.crumbs}"><a href="/${lang}">${L.home}</a><span>›</span><span>${esc(k)}</span></nav>
<section class="hero kw-hero kw-hero-pick"><div><p class="eyebrow">${esc(L.eyebrow(p))}</p><h1>${esc(k)}<br><span>${esc(p.h1Sub)}</span></h1><p class="lead">${esc(p.lead)}</p>${pick}<p class="small kw-verified">${esc(L.verified(p))}</p></div><figure class="kw-figure"><img src="${imgBase(lang, p.slug)}-main.jpg" alt="${esc(p.images.main.alt)}" width="1080" height="1080" loading="eager" fetchpriority="high" decoding="async"><figcaption>${esc(p.images.main.alt)}</figcaption></figure></section>
<nav class="kw-toc" aria-label="${L.toc}">${toc.join('')}</nav>
<div class="grid"><article class="main-content">
${sections.join('\n')}
</article><aside><div class="aside-card"><strong>${esc(L.asideBook(p))}</strong><p>${esc(p.asideNote)}</p>${cta('aside')}<a class="aside-link" href="#route">${L.asideRoute}</a></div></aside></div>
</div></main><footer><div class="wrap"><a href="/${lang}">CITYTOURBUS</a><p>${L.footer}</p><a href="/" hreflang="ko" lang="ko">한국어</a></div></footer>
<div class="kw-sticky" id="kw-sticky" hidden><div class="kw-sticky-txt"><b>${esc(k)}</b><small>${esc(p.tickets[0].price)}</small></div><a class="button kw-cta" href="${esc(bookHref('sticky'))}" target="_blank" rel="${p.affiliate === false ? 'nofollow noopener' : 'sponsored nofollow noopener'}">${L.book}</a></div>
<script>(function(){var s=document.getElementById('kw-sticky'),h=document.querySelector('.kw-pick');if(!s||!h||!('IntersectionObserver' in window))return;new IntersectionObserver(function(e){var r=e[0],show=!r.isIntersecting&&r.boundingClientRect.top<0;s.hidden=!show;document.body.classList.toggle('has-sticky',show)}).observe(h)})();</script>
${ZOOM_JS}
</body></html>
`;
}

const spotCard = (lang, o) => `<a class="kw-kid" href="/${lang}/${o.slug}"><b>${esc(o.keyword)}</b><span>${esc(o.asideNote)}</span><em>${esc(LANGS[lang].spotsEm)}</em></a>`;

function renderSpot(lang, p, all) {
  const L = LANGS[lang];
  const url = `${SITE}/${lang}/${p.slug}`;
  const k = p.keyword;
  const name = p.images.main.title.replace('\n', lang === 'ja' ? '' : ' ');
  const h2 = { price: `${k}: ${L.price}`, booking: `${k}: ${L.booking}`, onsite: `${k}: ${L.onsiteToc}`, topics: `${k}: ${L.topics}`, faq: `${k}: ${L.faq}`, ...(p.h2 || {}) };
  const rel = p.affiliate === false ? 'nofollow noopener' : 'sponsored nofollow noopener';
  const cta = (pos) => `<a class="button kw-cta" href="${esc(p.booking.url)}" target="_blank" rel="${rel}" data-pos="${pos}">${esc(p.booking.label)} →</a>`;
  const kv = (rows, cls = '') => `<div class="table-scroll"><table${cls ? ` class="${cls}"` : ''}><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>`;
  const paras = (b) => (b.paras || []).map(x => `<p>${esc(x)}</p>`).join('') + (b.table && b.table.length ? kv(b.table) : '');
  const parent = all.find(o => o.slug === p.parent);
  const sections = [], toc = [];
  let n = 0;
  const sec = (id, label, title, tocLabel, body) => {
    sections.push(`<section id="${id}" class="card"><p class="section-no">${String(++n).padStart(2, '0')} · ${label}</p><h2>${esc(title)}</h2>${body}</section>`);
    if (tocLabel) toc.push(`<a href="#${id}">${esc(tocLabel)}</a>`);
  };
  sec('summary', 'SUMMARY', `${k}: ${L.glance}`, L.glanceToc, kv([...(p.aka && p.aka.length ? [[L.aka, p.aka.join(', ')]] : []), ...p.summary], 'kw-summary') +
    (parent ? `<p class="kw-sublink"><a href="/${lang}/${parent.slug}">${esc(parent.keyword)} →</a></p>` : ''));
  if (p.visitor) sec('visitor', 'FOREIGN VISITORS', p.visitor.h2, L.visitorToc, paras(p.visitor));
  if (p.tickets && p.tickets.length) sec('price', 'PRICE', h2.price, L.price,
    `<div class="table-scroll"><table><thead><tr>${L.th.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${p.tickets.map(t => `<tr><th scope="row">${esc(t.name)}</th><td>${esc(t.validity)}</td><td>${esc(t.price)}</td><td>${t.includes.map(esc).join('<br>')}</td><td>${esc(t.for)}</td></tr>`).join('')}</tbody></table></div><p class="small">${esc(p.priceNote)}</p>${cta('table')}`);
  if (p.gygPicks.length) sec('picks', 'GETYOURGUIDE', L.picksH(name), L.picksToc, `<p>${esc(L.picksIntro)}</p><div class="kw-kids">` +
    p.gygPicks.map(x => `<a class="kw-kid" href="${esc(`https://www.getyourguide.com${x.u}?${GYG.partner}&cmp=citytourbuskr-${lang}-${p.slug}`)}" target="_blank" rel="sponsored nofollow noopener"><b>${esc(x.n)}</b><span>${esc(L.picksMeta(x))}${x.d ? ` · ${esc(x.d)}` : ''}</span><em>${esc(L.picksEm)}</em></a>`).join('') + `</div><p class="small">${esc(L.moreNote)}</p>`);
  for (const x of p.extra || []) sec(x.id, x.label, x.h2, null, paras(x));
  sec('booking', 'BOOKING', h2.booking, L.booking, `<ol class="kw-steps">${p.howToBook.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${cta('book')}`);
  if (p.onsite) sec('onsite', 'ON-SITE', h2.onsite, L.onsiteToc, `<p>${esc(p.onsite.text)}</p>${p.onsite.compare && p.onsite.compare.length ? kv(p.onsite.compare) : ''}`);
  if (parent) sec('bus', 'CITY TOUR BUS', L.busH(p, parent), L.busToc,
    `<p>${esc(p.busTip)}</p><div class="kw-kids"><a class="kw-kid" href="/${lang}/${parent.slug}"><b>${esc(parent.keyword)}</b><span>${esc(parent.asideNote)}</span><em>${esc(L.busEm)}</em></a></div>`);
  if (p.topics && p.topics.length) sec('answers', 'QUICK ANSWERS', h2.topics, L.topics, `<p class="small">${esc(L.topicsNote)}</p>` +
    p.topics.map(t => `<div class="kw-topic"><h3>${esc(t.h3)}</h3><p>${esc(t.a)} <a href="#${esc(t.anchor)}">${esc(t.label)} →</a></p></div>`).join(''));
  sec('faq', 'FAQ', h2.faq, L.faq, p.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join(''));
  const loc = GYG.cities[p.cityKey];
  if (loc) sections.push(`<section class="card kw-more"><p class="section-no">MORE TOURS</p><h2>${esc(L.more(p))}</h2><p>${esc(L.moreText(p))}</p><a class="button kw-cta" href="https://www.getyourguide.com/${L.gyg}${loc}/?${esc(GYG.partner)}&amp;cmp=citytourbuskr-${lang}-${p.slug}" target="_blank" rel="sponsored nofollow noopener">${L.moreBtn}</a><p class="small">${L.moreNote}</p></section>`);
  const sameCity = all.filter(o => o.kind === 'spot' && o.slug !== p.slug && o.parent === p.parent);
  const otherSpots = all.filter(o => o.kind === 'spot' && o.parent !== p.parent);
  const relLinks = [...sameCity, ...otherSpots].map(o => `<a href="/${lang}/${o.slug}">${esc(o.keyword)}</a>`).join('');
  if (relLinks) sections.push(`<section class="card related"><p class="section-no">${L.relatedNo}</p><h2>${L.relatedSpots}</h2><div class="related-links">${relLinks}</div></section>`);

  const og = `${SITE}${imgBase(lang, p.slug)}-og.jpg`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', '@id': `${url}#article`, headline: p.title, description: p.description, inLanguage: L.inLang, datePublished: p.published, dateModified: p.updated,
      mainEntityOfPage: url, image: [og, `${SITE}${imgBase(lang, p.slug)}-main.jpg`], author: { '@type': 'Organization', name: 'CITYTOURBUS', url: `${SITE}/` },
      publisher: { '@type': 'Organization', name: 'CITYTOURBUS', logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: L.home, item: `${SITE}/${lang}` },
      ...(parent ? [{ '@type': 'ListItem', position: 2, name: parent.keyword, item: `${SITE}/${lang}/${parent.slug}` }] : []),
      { '@type': 'ListItem', position: parent ? 3 : 2, name: k, item: url }] },
    { '@type': 'FAQPage', mainEntity: p.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
  ] };
  const loc2 = loc ? `<a class="text-link" href="https://www.getyourguide.com/${L.gyg}${loc}/?${esc(GYG.partner)}&amp;cmp=citytourbuskr-${lang}-${p.slug}" target="_blank" rel="sponsored nofollow noopener">${esc(L.more(p))} →</a>` : '';
  return `<!doctype html>
<html lang="${L.html}">
<head>
${TAG}
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${url}">
${alternates(p.slug)}
<meta property="og:type" content="article"><meta property="og:locale" content="${L.og}"><meta property="og:site_name" content="CITYTOURBUS">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="article:published_time" content="${p.published}T09:00:00+09:00"><meta property="article:modified_time" content="${p.updated}T09:00:00+09:00">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:image" content="${og}">
${ICONS}
${PRECONNECT}${fontLinks()}
<style>${INLINE_CSS}${lang === 'ja' ? JA_CSS : ''}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head><body>
<header class="site-header"><div class="header-inner"><a class="logo" href="/${lang}"><span>CITY</span>TOURBUS<small>.KR</small></a><nav aria-label="${L.menu}"><a href="/${lang}">${L.home}</a>${langLinks(p.slug, lang)}</nav></div></header>
<main><div class="wrap">
<nav class="breadcrumbs" aria-label="${L.crumbs}"><a href="/${lang}">${L.home}</a><span>›</span>${parent ? `<a href="/${lang}/${parent.slug}">${esc(parent.keyword)}</a><span>›</span>` : ''}<span>${esc(k)}</span></nav>
<section class="hero kw-hero"><div><p class="eyebrow">${esc(L.checked(p))}</p><h1>${esc(k)}<br><span>${esc(p.h1Sub)}</span></h1><p class="lead">${esc(p.lead)}</p><div class="hero-actions">${cta('hero')}${loc2}</div><p class="small kw-verified">${esc(L.verified(p))}</p></div><figure class="kw-figure"><img src="${imgBase(lang, p.slug)}-main.jpg" alt="${esc(p.images.main.alt)}" width="1080" height="1080" loading="eager" fetchpriority="high" decoding="async"><figcaption>${esc(p.images.main.alt)}</figcaption></figure></section>
<nav class="kw-toc" aria-label="${L.toc}">${toc.join('')}</nav>
<div class="grid"><article class="main-content">
${sections.join('\n')}
</article><aside><div class="aside-card"><strong>${esc(k)}</strong><p>${esc(p.asideNote)}</p>${cta('aside')}<a class="aside-link" href="#${p.tickets && p.tickets.length ? 'price' : 'picks'}">${L.asidePrice}</a>${parent ? `<a class="aside-link" href="/${lang}/${parent.slug}">${esc(parent.keyword)} →</a>` : ''}</div></aside></div>
</div></main><footer><div class="wrap"><a href="/${lang}">CITYTOURBUS</a><p>${L.footer}</p><a href="/${p.slug}" hreflang="ko" lang="ko">한국어</a></div></footer>
<div class="kw-sticky" id="kw-sticky" hidden><div class="kw-sticky-txt"><b>${esc(k)}</b><small>${esc(p.tickets && p.tickets.length ? p.tickets[0].price : p.asideNote)}</small></div><a class="button kw-cta" href="${esc(p.booking.url)}" target="_blank" rel="${rel}">${L.book}</a></div>
<script>(function(){var s=document.getElementById('kw-sticky'),h=document.querySelector('.hero-actions');if(!s||!h||!('IntersectionObserver' in window))return;new IntersectionObserver(function(e){var r=e[0],show=!r.isIntersecting&&r.boundingClientRect.top<0;s.hidden=!show;document.body.classList.toggle('has-sticky',show)}).observe(h)})();</script>
${ZOOM_JS}
</body></html>
`;
}

// Most-searched cities first, then the rest alphabetically.
const HOME_FIRST = ['seoul-city-tour-bus', 'busan-city-tour-bus', 'jeju-city-tour-bus'];
// Attraction pages linked right under the home headline (searched often, but Google had not indexed them by Dec 2026).
const HOME_POPULAR = ['seoul-dmz-tour', 'seoul-lotte-world', 'seoul-han-river-cruise', 'daegu-eworld', 'gyeongju-world'];
const homeOrder = (pages) => [...pages].sort((a, b) => ((HOME_FIRST.indexOf(a.slug) + 1) || 99) - ((HOME_FIRST.indexOf(b.slug) + 1) || 99) || a.slug.localeCompare(b.slug));

function renderHome(lang, pages) {
  const L = LANGS[lang];
  const url = `${SITE}/${lang}`;
  const other = Object.keys(LANGS).filter(l => l !== lang);
  const buses = pages.filter(p => p.kind !== 'spot');
  const spots = homeOrder(buses).flatMap(b => pages.filter(p => p.kind === 'spot' && p.parent === b.slug));
  const popular = HOME_POPULAR.map(s => spots.find(o => o.slug === s)).filter(Boolean);
  const list = { '@type': 'ItemList', name: L.homeH1, itemListElement: [...homeOrder(buses), ...spots].map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/${lang}/${p.slug}` })) };
  const ld = { '@context': 'https://schema.org', '@graph': [list, ...((L.homeFaq || []).length ? [{ '@type': 'FAQPage', mainEntity: L.homeFaq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : [])] };
  return `<!doctype html>
<html lang="${L.html}">
<head>
${TAG}
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(L.homeTitle)}</title>
<meta name="description" content="${esc(L.homeDesc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="ko" href="${SITE}/">${Object.keys(LANGS).map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}/${l}">`).join('')}<link rel="alternate" hreflang="x-default" href="${SITE}/en">
<meta property="og:type" content="website"><meta property="og:locale" content="${L.og}"><meta property="og:site_name" content="CITYTOURBUS"><meta property="og:title" content="${esc(L.homeTitle)}"><meta property="og:description" content="${esc(L.homeDesc)}"><meta property="og:url" content="${url}">
${ICONS}
${PRECONNECT}${fontLinks()}
<style>${INLINE_CSS}${lang === 'ja' ? JA_CSS : ''}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head><body>
<header class="site-header"><div class="header-inner"><a class="logo" href="/${lang}"><span>CITY</span>TOURBUS<small>.KR</small></a><nav aria-label="${L.menu}"><a href="/" hreflang="ko" lang="ko">한국어</a>${other.map(l => `<a href="/${l}" hreflang="${l}" lang="${l}">${LANGS[l].langName}</a>`).join('')}</nav></div></header>
<main><div class="wrap">
<section class="hero kw-hero"><div><h1>${esc(L.homeH1)}</h1><p class="lead">${esc(L.homeLead)}</p>${popular.length ? `<p class="kw-home-pop"><b>${esc(L.homePopular)}</b>${popular.map(o => `<a href="/${lang}/${o.slug}">${esc(o.keyword)}</a>`).join('')}</p>` : ''}</div></section>
<section class="card"><h2>${esc(L.homeCities || L.home)}</h2><div class="kw-kids">${homeOrder(buses).map(p => `<a class="kw-kid" href="/${lang}/${p.slug}"><b>${p.flag} ${esc(p.keyword)}</b><span>${esc(p.h1Sub)}</span><span>${esc(p.asideNote)}</span><em>${esc(L.homeMore || '→')}</em></a>`).join('')}</div></section>
${spots.length ? `<section class="card"><h2>${esc(L.homeSpots)}</h2><p class="small">${esc(L.homeSpotsNote)}</p><div class="kw-kids">${spots.map(o => spotCard(lang, o)).join('')}</div></section>` : ''}
${(L.homeFaq || []).length ? `<section class="card"><h2>${esc(L.faq)}</h2>${L.homeFaq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>` : ''}
</div></main><footer><div class="wrap"><a href="/${lang}">CITYTOURBUS</a><p>${L.footer}</p></div></footer>
</body></html>
`;
}

// ------------------------------------------------------------------ build
const specs = [];
let sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const setUrl = (loc, lastmod) => {
  const entry = `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`;
  const re = new RegExp(`  <url><loc>${loc.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}</loc>.*?</url>`);
  sitemap = re.test(sitemap) ? sitemap.replace(re, entry) : sitemap.replace('</urlset>', `${entry}\n</urlset>`);
};
let built = 0;
for (const lang of Object.keys(LANGS)) {
  const slugs = translations(lang);
  if (!slugs.length) continue;
  const pages = slugs.map(s => (koPage(s).spotCard ? mergeSpot : merge)(lang, s));
  fs.mkdirSync(path.join(ROOT, lang), { recursive: true });
  for (const p of pages) {
    fs.writeFileSync(path.join(ROOT, lang, `${p.slug}.html`), labelTables((p.kind === 'spot' ? renderSpot : render)(lang, p, pages)));
    const im = p.images.main;
    specs.push({ out: `img/${lang}/${p.slug}-main.jpg`, w: 1080, h: 1080, ...im });
    specs.push({ out: `img/${lang}/${p.slug}-og.jpg`, w: 1200, h: 630, ...im, title: im.title.replace('\n', ' ') });
    setUrl(`${SITE}/${lang}/${p.slug}`, p.updated);
    built++;
  }
  fs.writeFileSync(path.join(ROOT, lang, 'index.html'), renderHome(lang, pages));
  setUrl(`${SITE}/${lang}`, pages.map(p => p.updated).sort().pop());
}
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);
fs.mkdirSync(path.join(ROOT, 'scripts/i18n/.cache'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'scripts/i18n/.cache/cards.json'), JSON.stringify(specs, null, 1));
console.log('i18n pages:', built, 'card specs:', specs.length);
