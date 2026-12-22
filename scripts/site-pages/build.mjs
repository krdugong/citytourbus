// Builds the site's own pages from the page data: /about, /disclosure, /guide and the guides under it.
// These replaced the near-empty pages left over from the old Astro scaffold (AdSense flagged the site for
// low-value content). Every number here is counted or copied from data/keyword-pages/*.json, so the pages stay
// true when the data changes. Usage (from repo root, after scripts/keyword-pages/build.mjs):
//   node scripts/site-pages/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { TAG, ICONS, PRECONNECT, fontLinks } from '../head-bits.mjs';
import { labelTables } from '../table-labels.mjs';

const ROOT = process.cwd();
const SITE = 'https://www.citytourbus.kr';
const DATA_DIR = path.join(ROOT, 'data/keyword-pages');
const CSS = ['city-guide.css', 'keyword-page.css'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8').trim()).join('\n');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pages = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort()
  .map(f => JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8')));
const bySlug = Object.fromEntries(pages.map(p => [p.slug, p]));

const buses = pages.filter(p => !p.parent);
const sights = pages.filter(p => p.spotCard && !p.slug.endsWith('-pass'));
const rides = pages.filter(p => p.rideCard);
const passes = ['london-pass', 'paris-pass', 'rome-pass', 'sydney-pass', 'barcelona-pass', 'new-york-city-pass', 'osaka-amazing-pass'].filter(s => bySlug[s]);
const i18n = ['en', 'ja'].map(l => fs.existsSync(l) ? fs.readdirSync(l).filter(f => f.endsWith('.html') && f !== 'index.html').length : 0);
const sims = Object.keys(JSON.parse(fs.readFileSync('data/simulator/cities.json', 'utf8'))).length;
const latest = pages.map(p => p.updated).sort().at(-1);
const [ly, lm] = latest.split('-');
const updatedThisMonth = pages.filter(p => p.updated.startsWith(`${ly}-${lm}`)).length;
const countries = new Set(buses.map(p => p.flag)).size;
const opName = { 'city-sightseeing': 'City Sightseeing', bigbus: 'Big Bus' };
const opCount = (k) => buses.filter(p => p.operator === k).length;
const withNight = buses.filter(p => p.night).length;
const multiRoute = buses.filter(p => p.routes.length > 1).length;

const REGIONS = [
  ['kr', '국내', ['🇰🇷']],
  ['asia', '아시아·오세아니아', ['🇯🇵', '🇭🇰', '🇸🇬', '🇹🇭', '🇻🇳', '🇦🇺']],
  ['europe', '유럽', ['🇬🇧', '🇪🇸', '🇳🇴', '🇬🇷', '🇩🇪', '🇵🇹', '🇸🇪', '🇩🇰', '🇮🇪', '🇭🇷', '🇲🇹', '🇳🇱', '🇭🇺', '🇫🇮', '🇫🇷', '🇨🇿', '🇮🇸', '🇱🇻', '🇮🇹', '🇪🇪', '🇦🇹', '🇵🇱']],
  ['america', '미주', ['🇺🇸', '🇨🇦', '🇨🇴', '🇵🇦']],
  ['mea', '중동·아프리카', ['🇦🇪', '🇸🇦', '🇿🇦']]
];
const regionOf = (p) => (REGIONS.find(r => r[2].includes(p.flag)) || ['etc', '기타'])[0];

function page({ url, title, description, h1, h1Sub, lead, crumbs, sections, ld = [] }) {
  const toc = sections.filter(s => s.toc).map(s => `<a href="#${s.id}">${esc(s.toc)}</a>`).join('');
  const body = sections.map((s, i) => `<section id="${s.id}" class="card"><p class="section-no">${String(i + 1).padStart(2, '0')} · ${esc(s.label)}</p><h2>${esc(s.h2)}</h2>${s.html}</section>`).join('\n');
  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '홈', item: `${SITE}/` }, ...crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 2, name: n, item: `${SITE}${u}` }))] },
    ...ld
  ];
  return `<!doctype html>
<html lang="ko">
<head>
${TAG}
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="article"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="CITYTOURBUS">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}/og-image.jpg">
${ICONS}
${PRECONNECT}${fontLinks()}
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head><body>
<header class="site-header"><div class="header-inner"><a class="logo" href="/"><span>CITY</span>TOURBUS<small>.KR</small></a><nav aria-label="주요 메뉴"><a href="/">전체 도시</a><a href="/compare">한눈에 비교</a><a href="/guide">가이드</a></nav></div></header>
<main><div class="wrap">
<nav class="breadcrumbs" aria-label="이동 경로"><a href="/">홈</a>${crumbs.map(([n, u], i) => `<span>›</span>${i < crumbs.length - 1 ? `<a href="${u}">${esc(n)}</a>` : `<span>${esc(n)}</span>`}`).join('')}</nav>
<section class="hero kw-hero"><div><p class="eyebrow">CITYTOURBUS · ${ly}년 ${Number(lm)}월 기준</p><h1>${esc(h1)}${h1Sub ? `<br><span>${esc(h1Sub)}</span>` : ''}</h1><p class="lead">${esc(lead)}</p></div></section>
${toc ? `<nav class="kw-toc" aria-label="목차">${toc}</nav>` : ''}
<div class="grid"><article class="main-content">
${body}
</article><aside><div class="aside-card"><strong>더 보기</strong><p>도시별 노선·가격·예약 방법은 각 도시 페이지에 정리했습니다.</p><a class="aside-link" href="/">전체 ${buses.length}개 도시 보기 →</a><a class="aside-link" href="/guide/city-tour-bus-prices">도시별 가격표 →</a><a class="aside-link" href="/guide/compare-tickets">티켓 고르는 법 →</a><a class="aside-link" href="/guide/city-pass-vs-bus">시티패스 vs 버스 →</a></div></aside></div>
</div></main><footer><div class="wrap"><a href="/">CITYTOURBUS.KR</a><p>전 세계 시티투어버스를 비교합니다. 일부 예약 링크는 제휴 링크라 예약 시 수수료를 받을 수 있으며, 이용자가 내는 금액은 같습니다.</p><p>문의·제휴 <a href="mailto:contact@citytourbus.kr">contact@citytourbus.kr</a></p><a href="/about">서비스 소개</a> · <a href="/guide">가이드</a> · <a href="/disclosure">제휴 고지</a> · <a href="/terms">이용약관</a> · <a href="/privacy">개인정보처리방침</a></div></footer>
</body></html>
`;
}
const kv = (rows) => `<div class="table-scroll"><table><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${b}</td></tr>`).join('')}</tbody></table></div>`;
const table = (head, rows) => `<div class="table-scroll"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const P = (...ts) => ts.map(t => `<p>${t}</p>`).join('');
const ul = (items) => `<ul>${items.map(t => `<li>${t}</li>`).join('')}</ul>`;
const link = (slug, text) => `<a href="/${slug}">${esc(text || bySlug[slug].keyword)}</a>`;
const article = (url, headline, description, published) => ({ '@type': 'Article', headline, description, inLanguage: 'ko-KR', datePublished: published, dateModified: latest, mainEntityOfPage: `${SITE}${url}`, image: `${SITE}/og-image.jpg`, author: { '@type': 'Organization', name: 'CITYTOURBUS', url: `${SITE}/about` }, publisher: { '@type': 'Organization', name: 'CITYTOURBUS', logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } } });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (faq) => faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

const out = {};

// ---------- /about ----------
out['about/index.html'] = page({
  url: '/about', title: '서비스 소개 · 정보 확인 방식 | CITYTOURBUS', crumbs: [['서비스 소개', '/about']],
  description: `CITYTOURBUS는 전 세계 ${buses.length}개 도시의 시티투어버스와 명소 ${sights.length}곳의 입장권 정보를 한국어로 정리합니다. 운영사 공식 정보만 싣는 확인 방식, 가격 표기 원칙, 갱신 주기, 수익 구조를 설명합니다.`,
  h1: '서비스 소개', h1Sub: '무엇을, 어떻게 확인해 싣는지',
  lead: `CITYTOURBUS.KR은 ${countries}개 나라 ${buses.length}개 도시의 시티투어버스(홉온홉오프 2층버스)를 한국어로 비교하는 독립 사이트입니다. 노선·정류장·운행 시간·가격은 운영사 공식 사이트에서 직접 확인한 내용만 싣고, 페이지마다 확인일을 적습니다. ${ly}년 ${Number(lm)}월에만 ${updatedThisMonth}개 페이지를 새로 확인해 고쳤습니다.`,
  sections: [
    { id: 'what', label: 'WHAT', toc: '하는 일', h2: '이 사이트에서 볼 수 있는 것', html:
      P('여행 중 시티투어버스를 탈지 말지, 탄다면 어느 회사 몇 시간권을 살지 정하려면 노선도, 운행 시간, 가격, 탑승 위치를 여러 사이트에서 찾아 맞춰 봐야 합니다. 이 사이트는 그 정보를 도시마다 한 페이지에 모으고, 버스로 가기 좋은 명소의 입장권과 예약 방법을 따로 정리합니다.') +
      kv([
        ['도시별 시티투어버스', `${buses.length}개 도시 (국내 ${buses.filter(p => p.flag === '🇰🇷').length}곳 · 해외 ${buses.filter(p => p.flag !== '🇰🇷').length}곳)`],
        ['운영사별', `City Sightseeing ${opCount('city-sightseeing')}개 도시 · Big Bus ${opCount('bigbus')}개 도시 · 그 밖의 지역 운영사 ${buses.length - opCount('city-sightseeing') - opCount('bigbus')}곳`],
        ['명소·투어 페이지', `${sights.length}곳 (입장권 공식 가격, 운영시간, 가까운 버스 정류장)`],
        ['이색 탈것 페이지', `${rides.length}곳 (수상버스, 고카트, 인력거 등)`],
        ['시티패스 비교', `${passes.length}개 도시 (본전 계산 표 포함)`],
        ['하루 코스 시뮬레이터', `${sims}개 도시 (가고 싶은 곳을 넣으면 탈 노선과 내릴 정류장을 계산)`],
        ['영어·일본어 페이지', `국내 도시 영어 ${i18n[0]}개 · 일본어 ${i18n[1]}개`]
      ]) },
    { id: 'verify', label: 'HOW WE CHECK', toc: '확인 방식', h2: '정보를 확인하는 방식', html:
      ul([
        '노선, 정류장 순서, 운행 시간과 간격, 티켓 가격은 버스 운영사의 공식 사이트에서 직접 확인합니다. 명소 입장료와 운영시간은 박물관·전망대·철도회사 같은 시설의 공식 안내를 기준으로 합니다.',
        '각 페이지 맨 위에 <b>공식 정보 확인일</b>을 적습니다. 같은 내용이라도 확인일이 오래됐다면 예약 화면에서 한 번 더 보시길 권합니다.',
        '공식 가격이 없는 투어(예: 근교 크루즈, 섬 투어)는 여행 안내 사이트의 가격을 쓰고, 그 경우 본문에 출처 이름을 밝힙니다.',
        '직접 확인하지 못한 내용(예: 오디오 가이드의 한국어 지원 여부)은 단정하지 않고 "예약 화면에서 확인하세요"라고 따로 적습니다. 숫자를 추정해서 채우지 않습니다.',
        'GetYourGuide 상품의 평점과 후기 수는 확인한 날짜와 함께 적습니다. 후기 수가 많은 순서로 고르고, 수수료율에 따라 순서를 바꾸지 않습니다.'
      ]) },
    { id: 'price', label: 'PRICES', toc: '가격 표기', h2: '가격을 원래 통화로 적는 이유', html:
      P('가격은 운영사가 파는 통화(€, £, US$, ¥, ฿ 등) 그대로 적고 원화로 바꾸지 않습니다. 결제일의 환율과 카드사 수수료에 따라 실제 청구액이 달라져, 원화 환산액을 적으면 오히려 틀린 숫자가 되기 쉽기 때문입니다.',
        '"부터"가 붙은 가격은 확인일 기준 성인 1명의 가장 낮은 가격입니다. 날짜, 요일, 프로모션에 따라 오르내리니 결제 화면의 최종 금액을 확인하세요. 해외 결제 화면에서 원화(KRW)와 현지 통화가 함께 나오면 현지 통화를 고르는 편이 쌉니다. 원화를 고르면 이중 환전(DCC) 수수료가 붙습니다.') },
    { id: 'update', label: 'UPDATES', toc: '갱신 주기', h2: '얼마나 자주 고치나요', html:
      P(`도시 페이지는 한 달에 한 번 이상 다시 확인하고, 운영사가 노선 변경, 비수기 운행 축소, 가격 인상을 발표하면 해당 페이지를 바로 고칩니다. City Sightseeing 도시의 가격은 정기적으로 공식 사이트와 대조해 바뀐 곳을 갱신합니다. 가장 최근 확인일은 ${esc(latest)}이고, ${ly}년 ${Number(lm)}월에 고친 페이지는 ${updatedThisMonth}개입니다.`,
        '틀린 정보나 바뀐 가격을 발견하면 아래 메일이나 블로그 댓글로 알려주세요. 공식 출처에서 확인한 뒤 고치고 확인일을 새로 적습니다.') },
    { id: 'money', label: 'REVENUE', toc: '수익 구조', h2: '사이트는 어떻게 운영되나요', html:
      P('예약 버튼 대부분은 제휴 링크입니다. 이 링크로 예약하면 사이트가 예약 금액의 일부를 수수료로 받고, 이용자가 내는 금액은 같습니다. 페이지에는 Google 광고가 함께 나올 수 있습니다. 제휴가 없는 운영사(예: 서울·부산 시티투어버스 등 국내 운영사 다수)는 공식 예약 페이지로 바로 연결합니다.',
        `제휴 여부는 가격 비교 결과나 결론에 영향을 주지 않습니다. 예를 들어 <a href="/guide/city-pass-vs-bus">시티패스 비교</a>에서는 파리·로마·바르셀로나처럼 패스보다 따로 사는 편이 싼 도시를 그대로 "따로 사는 게 싸다"고 적었습니다. 자세한 원칙은 <a href="/disclosure">제휴 고지</a>에 있습니다.`) },
    { id: 'contact', label: 'CONTACT', toc: '문의', h2: '운영과 문의', html:
      P('CITYTOURBUS.KR은 특정 버스 운영사나 여행사에 속하지 않은 독립 비교 사이트입니다. 도시별 이용 후기와 팁은 <a href="https://blog.naver.com/u5j4gjymi" rel="noopener">네이버 블로그</a>에도 올립니다.',
        '정보 정정, 제휴, 기타 문의: <a href="mailto:contact@citytourbus.kr">contact@citytourbus.kr</a>') }
  ],
  ld: [{ '@type': 'AboutPage', name: '서비스 소개', url: `${SITE}/about`, inLanguage: 'ko-KR', dateModified: latest, publisher: { '@type': 'Organization', name: 'CITYTOURBUS', url: `${SITE}/`, email: 'contact@citytourbus.kr' } }]
});

// ---------- /disclosure ----------
const gygCount = pages.filter(p => /getyourguide\.com/.test(p.booking.url)).length;
const cjCount = pages.filter(p => /jdoqocy|dpbolvw|anrdoezrs|kqzyfj/.test(p.booking.url)).length;
const directCount = pages.filter(p => p.affiliate === false).length;
out['disclosure/index.html'] = page({
  url: '/disclosure', title: '제휴 고지 · 광고 정책 | CITYTOURBUS', crumbs: [['제휴 고지', '/disclosure']],
  description: 'CITYTOURBUS의 예약 링크 중 어떤 것이 제휴 링크인지, 어떤 회사와 제휴하는지, 제휴가 추천과 순서에 영향을 주지 않도록 지키는 원칙과 광고 표시 방식을 설명합니다.',
  h1: '제휴 고지', h1Sub: '어떤 링크가 수수료를 받는지',
  lead: `이 사이트의 예약 링크 대부분은 제휴 링크입니다. 이 링크로 예약하면 사이트가 수수료를 받지만 이용자가 내는 금액은 같습니다. 어떤 회사와 제휴하는지, 제휴가 내용에 영향을 주지 않도록 무엇을 지키는지 정리했습니다.`,
  sections: [
    { id: 'partners', label: 'PARTNERS', toc: '제휴 회사', h2: '제휴 회사와 링크 종류', html:
      table(['제휴', '쓰는 곳', '페이지 수'], [
        ['GetYourGuide 파트너 프로그램', '명소 입장권·투어 예약 버튼, "인기 상품"·"같이 많이 예약하는 것" 카드, 일부 버스 예약', `${gygCount}개 페이지의 주 예약 버튼`],
        ['CJ 제휴 네트워크', 'City Sightseeing·Big Bus 등 버스 운영사 공식 예약 페이지로 가는 버튼', `${cjCount}개 페이지의 주 예약 버튼`],
        ['제휴 없음', '국내 지자체·지역 운영사 등 공식 예약 페이지로 바로 연결', `${directCount}개 페이지`]
      ]) +
      P('제휴 링크에는 <code>rel="sponsored"</code> 속성을 붙여 검색엔진에도 광고성 링크임을 알립니다. 할인 코드(예: City Sightseeing 결제 화면의 CJTRAVEL10)를 소개할 때는 도시마다 적용 여부가 다를 수 있다는 점을 함께 적습니다.') },
    { id: 'rules', label: 'RULES', toc: '원칙', h2: '제휴가 내용에 영향을 주지 않도록 지키는 것', html:
      ul([
        '가격, 운행 시간, 노선 같은 사실 정보는 제휴사 화면이 아니라 운영사·시설의 공식 안내를 기준으로 적습니다.',
        '상품은 후기 수가 많은 순서로 고르고, 수수료가 높다는 이유로 순서를 올리지 않습니다.',
        '비교 결과가 제휴 상품에 불리해도 그대로 적습니다. 시티패스 비교에서 파리·로마·바르셀로나는 "따로 사는 게 싸다"는 결론을 그대로 실었습니다.',
        '공식 사이트에서 직접 사는 게 더 싸거나(예: 온라인 할인) 현장 구매만 되는 경우 그 사실을 본문에 적습니다.',
        '제휴 회사의 요청으로 문구를 바꾸거나 후기를 고르지 않습니다.'
      ]) },
    { id: 'ads', label: 'ADS', toc: '광고', h2: '광고 표시', html:
      P('페이지에는 Google AdSense 광고가 나올 수 있습니다. 광고는 Google이 자동으로 고르며, 사이트는 광고 내용을 정하지 않습니다. 광고와 본문이 헷갈리지 않도록 본문의 예약 버튼과 카드는 사이트 디자인 안에서만 쓰고, 광고 영역에는 사이트가 만든 문구를 넣지 않습니다. 광고 쿠키와 개인정보 처리 방식은 <a href="/privacy">개인정보처리방침</a>에 있습니다.') },
    { id: 'contact', label: 'CONTACT', toc: '문의', h2: '문의', html:
      P('제휴 관계나 링크에 대해 궁금한 점은 <a href="mailto:contact@citytourbus.kr">contact@citytourbus.kr</a>로 보내 주세요. 사이트를 만드는 방식은 <a href="/about">서비스 소개</a>에 있습니다.') }
  ]
});

// ---------- /guide/city-tour-bus-prices ----------
const priceRows = (list) => list.sort((a, b) => a.city.localeCompare(b.city, 'ko')).map(p => {
  const t = p.tickets[0];
  return [`${p.flag} ${link(p.slug, p.city)}`, esc(opName[p.operator] || (p.booking.label || '').replace(/ ?(공식 )?(예약|구매).*$/, '') || '지역 운영사') + `<small class="kw-fare-meta">${[p.routes.length && `노선 ${p.routes.length}개`, p.night && '야경 있음', `${p.verified} 확인`].filter(Boolean).join(' · ')}</small>`,
    t ? `${esc(t.name)}<br><b>${esc(t.price)}</b>` : '—', `${p.routes.length || '—'}`, p.night ? '있음' : '—', esc(p.verified)];
});
const priceSections = REGIONS.map(([key, name, flags]) => {
  const list = buses.filter(p => regionOf(p) === key);
  return list.length ? { id: `r-${key}`, label: name.toUpperCase ? 'REGION' : '', toc: name, h2: `${name} 시티투어버스 가격 (${list.length}개 도시)`,
    html: `<div class="kw-fares">${table(['도시', '운영사', '기본 티켓 · 성인 가격', '노선', '야경', '확인일'], priceRows(list))}</div>` } : null;
}).filter(Boolean);
const PRICE_FAQ = [
  ['시티투어버스 가격은 원화로 얼마인가요?', '이 표는 운영사가 파는 통화 그대로 적었습니다. 결제일 환율과 카드 수수료에 따라 원화 청구액이 달라지니, 결제 화면에서 현지 통화로 결제하고 카드 명세서로 확인하세요.'],
  ['"부터"는 무슨 뜻인가요?', '확인일 기준 성인 1명의 가장 낮은 가격입니다. 날짜나 프로모션에 따라 더 비싸질 수 있습니다.'],
  ['24시간권과 1일권은 다른가요?', '다릅니다. 24시간권은 처음 탄(또는 활성화한) 시각부터 24시간이라 다음 날 오전까지 탈 수 있고, 1일권은 그날 운행이 끝나면 끝납니다. 각 도시 페이지의 티켓 표에서 유효 기간을 확인하세요.'],
  ['어린이 요금은 어디서 보나요?', '도시 페이지의 가격 표에 어린이 요금과 무료 나이를 함께 적었습니다. 이 표는 성인 기본 티켓만 모았습니다.']
];
out['guide/city-tour-bus-prices/index.html'] = page({
  url: '/guide/city-tour-bus-prices', title: `전 세계 시티투어버스 가격 비교표 ${buses.length}개 도시 (${ly}년 ${Number(lm)}월)`, crumbs: [['가이드', '/guide'], ['도시별 가격표', '/guide/city-tour-bus-prices']],
  description: `전 세계 ${buses.length}개 도시 시티투어버스의 기본 티켓 성인 가격을 지역별 한 표로 모았습니다. 운영사, 노선 수, 야경 투어 여부, 공식 정보 확인일까지 원래 통화 그대로 비교합니다.`,
  h1: '전 세계 시티투어버스 가격표', h1Sub: `${buses.length}개 도시 · 지역별 한 표`,
  lead: `${countries}개 나라 ${buses.length}개 도시 시티투어버스의 기본 티켓 성인 가격을 한 표로 모았습니다. City Sightseeing ${opCount('city-sightseeing')}개 도시, Big Bus ${opCount('bigbus')}개 도시가 가장 많고, ${multiRoute}개 도시는 노선이 2개 이상, ${withNight}개 도시는 야경 투어가 따로 있습니다. 가격은 운영사 공식 사이트에서 확인한 원래 통화 그대로입니다.`,
  sections: [
    ...priceSections,
    { id: 'how', label: 'HOW TO READ', toc: '보는 법', h2: '이 표를 보는 법', html:
      ul([
        '<b>기본 티켓</b>은 각 도시 페이지 가격 표의 첫 번째 티켓입니다. 대개 가장 짧은(24시간 또는 1일) 승하차권이고, 더 긴 권종과 명소 결합권은 도시 페이지에 있습니다.',
        '<b>노선</b>은 같은 티켓으로 탈 수 있는 순환 노선 수입니다. 노선이 많을수록 하루에 볼 수 있는 범위가 넓지만, 노선마다 배차 간격이 달라 갈아타는 시간이 듭니다.',
        '<b>야경</b>이 "있음"인 도시는 승하차 없이 한 바퀴 도는 나이트 투어를 따로 팝니다. 낮 티켓에 포함되는지는 도시마다 다릅니다.',
        '<b>확인일</b>이 오래된 도시는 가격이 바뀌었을 수 있으니 예약 화면에서 다시 확인하세요.'
      ]) },
    { id: 'faq', label: 'FAQ', toc: 'FAQ', h2: '시티투어버스 가격 자주 묻는 질문', html: faqHtml(PRICE_FAQ) }
  ],
  ld: [article('/guide/city-tour-bus-prices', `전 세계 시티투어버스 가격 비교표 ${buses.length}개 도시`, '도시별 기본 티켓 성인 가격, 운영사, 노선 수, 야경 투어 여부', '2026-12-03'), faqLd(PRICE_FAQ)]
});

// ---------- /guide/city-pass-vs-bus ----------
const VERDICT = {
  'london-pass': '2일 이상이면 패스가 이득', 'sydney-pass': '2일이면 패스가 조금 이득', 'paris-pass': '따로 사는 편이 쌈 (뮤지엄 패스 + 버스)',
  'rome-pass': '따로 사는 편이 쌈 (로마 패스 + 버스)', 'barcelona-pass': '따로 사는 편이 쌈', 'new-york-city-pass': '패스 종류에 따라 버스 포함 여부가 갈림', 'osaka-amazing-pass': '3곳만 가도 1일권 본전'
};
const worth = (p) => { const w = (p.extra || []).find(x => x.id === 'worth'); return w ? w.paras.at(-1) : ((p.extra || [])[0] || {}).paras?.[0] || p.lead; };
const PASS_FAQ = [
  ['시티패스를 사면 시티투어버스도 탈 수 있나요?', '패스마다 다릅니다. 런던패스·시드니·바르셀로나 Go City 패스와 뉴욕 패스(Go City)에는 버스가 들어 있지만, 로마 패스와 뉴욕 시티패스(CityPASS)에는 관광버스가 없습니다. 도시별 표의 "버스" 칸을 보세요.'],
  ['패스가 이득인지 어떻게 계산하나요?', '가려는 명소의 공식 입장료와 버스 요금을 더한 금액을 패스 가격과 비교합니다. 각 도시 패스 페이지의 "본전 계산" 표에 하루·이틀 일정 예시를 공식 가격으로 계산해 두었습니다.'],
  ['패스는 언제부터 날짜가 계산되나요?', 'Go City 패스는 첫 입장일부터 달력 기준으로 세고, 뉴욕 시티패스는 첫 사용일부터 9일입니다. 오사카 주유패스는 오전 3시부터 다음 날 오전 2시 59분까지를 하루로 칩니다.']
];
out['guide/city-pass-vs-bus/index.html'] = page({
  url: '/guide/city-pass-vs-bus', title: `시티패스 vs 시티투어버스 비교: 런던패스·파리패스·로마패스 본전 계산 (${ly}년 ${Number(lm)}월)`, crumbs: [['가이드', '/guide'], ['시티패스 vs 버스', '/guide/city-pass-vs-bus']],
  description: `런던·파리·로마·시드니·바르셀로나·뉴욕·오사카 ${passes.length}개 도시의 시티패스를 공식 입장료로 본전 계산해 버스만 사는 경우와 비교했습니다. 버스 포함 여부와 도시별 결론을 한 표로 봅니다.`,
  h1: '시티패스 vs 시티투어버스', h1Sub: `${passes.length}개 도시 본전 계산 한 번에`,
  lead: `시티패스는 명소 입장과 버스를 한 번에 묶어 팔지만, 모든 도시에서 이득은 아닙니다. 공식 입장료로 하루·이틀 일정을 계산해 보면 런던과 시드니는 패스가 싸고, 파리·로마·바르셀로나는 따로 사는 편이 쌉니다. 도시별 결론과 버스 포함 여부를 한 표로 정리했습니다.`,
  sections: [
    { id: 'summary', label: 'SUMMARY', toc: '한눈에', h2: '도시별 결론 한눈에', html:
      table(['도시 · 패스', '가격 · 버스', '결론'], passes.map(s => { const p = bySlug[s]; return [`${p.flag} ${link(s, p.keyword.replace(/ 예약$/, ''))}`, esc(p.spotCard ? p.spotCard.desc : p.h1Sub), esc(VERDICT[s] || '')]; })) +
      P('가격은 각 패스 운영사 공식 사이트의 확인일 기준 성인 가격입니다. 본전 계산은 명소 시설의 공식 입장료와 버스 운영사의 공식 요금으로 했습니다.') },
    ...passes.map(s => { const p = bySlug[s]; return { id: s, label: p.city, toc: p.city, h2: `${p.keyword}: ${VERDICT[s] || p.h1Sub}`,
      html: P(esc(p.lead), esc(worth(p))) + `<p class="kw-sublink"><a href="/${s}">${esc(p.keyword)} 가격·본전 계산 표 자세히 →</a></p>` }; }),
    { id: 'who', label: 'WHO', toc: '누가 사야 하나', h2: '패스가 맞는 사람, 버스만 사면 되는 사람', html:
      ul([
        '<b>패스가 맞는 경우:</b> 비싼 전망대·궁전·투어를 하루 3곳 이상 몰아서 보고, 버스로 그 사이를 옮겨 다닐 계획일 때. 런던처럼 버스 2일권이 패스에 들어 있는 도시에서 특히 차이가 큽니다.',
        '<b>버스만 사면 되는 경우:</b> 미술관 위주로 보거나(파리 뮤지엄 패스처럼 더 싼 공공 패스가 있는 도시), 하루에 1~2곳만 천천히 볼 때. 이때는 버스 24시간권과 필요한 입장권만 따로 사는 편이 쌉니다.',
        '<b>먼저 확인할 것:</b> 꼭 가고 싶은 곳이 패스에 들어 있는지, 사전 예약이 필요한지, 패스 날짜가 달력 기준인지 사용 시간 기준인지.'
      ]) },
    { id: 'faq', label: 'FAQ', toc: 'FAQ', h2: '시티패스 자주 묻는 질문', html: faqHtml(PASS_FAQ) }
  ],
  ld: [article('/guide/city-pass-vs-bus', '시티패스 vs 시티투어버스 비교', `${passes.length}개 도시 시티패스 본전 계산과 버스 포함 여부`, '2026-12-03'), faqLd(PASS_FAQ)]
});

// ---------- /guide/compare-tickets ----------
const ex = (slug) => bySlug[slug] ? link(slug, bySlug[slug].keyword) : '';
const TICKET_FAQ = [
  ['시티투어버스는 미리 예약해야 하나요?', '대부분 현장 구매도 되지만 온라인이 더 싼 도시가 많습니다. 부산은 온라인 사전 구매가 5% 싸고, 바르셀로나 Bus Turístic는 온라인 가격이 €29.70으로 현장(€33)보다 쌉니다. 도시 페이지의 "현장구매" 칸에서 차이를 확인하세요.'],
  ['비가 오면 환불되나요?', '대부분의 운영사는 날씨로 환불하지 않습니다. 다만 탑승일 24시간 전까지 무료 취소되는 예약이 많으니, 예보를 보고 전날까지 정하는 편이 안전합니다.'],
  ['한국어 오디오 가이드가 있나요?', '도시와 운영사마다 다릅니다. 확인한 도시는 페이지에 적었고, 확인하지 못한 곳은 "예약 화면에서 확인하세요"라고 적었습니다.'],
  ['종이 티켓이 필요한가요?', 'Big Bus는 앱에 예약번호를 넣어 휴대폰으로 타고, City Sightseeing은 이메일로 받은 모바일 바우처를 보여주면 됩니다. 국내 시티투어버스는 현장 발권이나 예약 확인 문자를 쓰는 곳이 많습니다.']
];
out['guide/compare-tickets/index.html'] = page({
  url: '/guide/compare-tickets', title: '시티투어버스 티켓 고르는 법: 24시간권·1일권·노선·야경투어 비교 기준', crumbs: [['가이드', '/guide'], ['티켓 고르는 법', '/guide/compare-tickets']],
  description: '시티투어버스 티켓을 고를 때 볼 것 여섯 가지: 24시간권과 1일권의 차이, 활성화 시점, 운행 요일과 시간, 노선 수와 배차, 야경 투어, 결제 통화와 취소 조건을 실제 도시 예시로 설명합니다.',
  h1: '시티투어버스 티켓 고르는 법', h1Sub: '예약 전에 볼 여섯 가지',
  lead: `시티투어버스 티켓은 가격만 보면 비슷해 보여도 "몇 시부터 몇 시까지, 어느 노선을" 탈 수 있는지가 다릅니다. ${buses.length}개 도시를 정리하면서 예약 실수가 가장 많이 나는 여섯 가지를 실제 도시 예시와 함께 모았습니다.`,
  sections: [
    { id: 'validity', label: '1 · VALIDITY', toc: '24시간 vs 1일', h2: '1. 24시간권과 1일권은 다릅니다', html:
      P('24시간권은 처음 탄 시각(또는 앱에서 활성화한 시각)부터 24시간이라, 오후 2시에 처음 타면 다음 날 오후 2시까지 탈 수 있습니다. 1일권은 그날 운행이 끝나면 끝납니다. 도착한 날 오후와 다음 날 오전을 묶고 싶다면 24시간권이 유리하고, 하루를 꽉 채워 탈 거라면 1일권도 충분합니다.',
        `Big Bus는 탑승 당일 아침 앱에서 "Activate"를 눌러야 시간이 계산되고, 예약한 날짜에만 활성화할 수 있습니다(${ex('london-big-bus')}, ${ex('paris-big-bus')} 등). 날짜를 잘못 고르면 그날 못 타니 예약 날짜를 한 번 더 확인하세요.`) },
    { id: 'days', label: '2 · DAYS', toc: '운행 요일·시간', h2: '2. 운행 요일과 막차 시간을 먼저 보세요', html:
      P(`매일 다니지 않는 버스가 생각보다 많습니다. ${ex('busan-city-tour-bus')}는 수~일요일만 운행하고, ${ex('aarhus-city-tour-bus')}처럼 크루즈선이 들어오는 날에만 다니는 도시도 있습니다. ${ex('bangkok-city-tour-bus')}는 10:00–15:30에만 다녀 오후 늦게 시작하면 거의 못 탑니다.`,
        '여행 날짜가 운행일인지, 마지막 버스가 몇 시인지 확인한 뒤 일정을 짜세요. 막차를 놓치면 숙소까지 대중교통으로 돌아와야 합니다.') },
    { id: 'routes', label: '3 · ROUTES', toc: '노선·배차', h2: '3. 노선 수보다 가려는 곳과 배차 간격', html:
      P(`${multiRoute}개 도시는 같은 티켓으로 노선 2개 이상을 탑니다. 노선이 많다고 좋은 게 아니라, 내가 갈 곳이 어느 노선에 있고 그 노선이 몇 분마다 오는지가 중요합니다. 예를 들어 부산은 레드·그린 노선이 50분, 오렌지 노선이 80분 간격이라 정류장에서 오래 기다릴 수 있습니다.`,
        `가고 싶은 곳을 넣으면 탈 노선과 내릴 정류장을 계산해 주는 <a href="/bus-simulator">하루 코스 시뮬레이터</a>(${sims}개 도시)로 미리 동선을 맞춰 보세요.`) },
    { id: 'night', label: '4 · NIGHT', toc: '야경 투어', h2: '4. 야경 투어는 따로 사는 경우가 많습니다', html:
      P(`${withNight}개 도시는 승하차 없이 한 바퀴 도는 야경(나이트) 투어를 따로 팝니다. 낮 승하차권에 포함되는 도시도 있지만, 대부분 별도 티켓이고 출발 장소와 시간이 정해져 있습니다. 부산 야경투어는 19:30 출발(11~3월 19:00)에 사전 예약제입니다.`) },
    { id: 'pay', label: '5 · PAYMENT', toc: '결제·할인', h2: '5. 결제 통화와 할인 코드', html:
      P('해외 운영사 예약 화면에서 원화(KRW)와 현지 통화가 함께 나오면 현지 통화를 고르세요. 원화 결제(DCC)를 고르면 3~8%가 더 붙습니다. 해외 결제 수수료가 없는 트래블카드를 쓰면 가장 쌉니다.',
        'City Sightseeing 도시는 결제 화면에 CJTRAVEL10 코드를 넣으면 10% 할인되는 경우가 있지만, 도시마다 적용 여부가 달라 결제 전에 금액이 바뀌는지 확인해야 합니다. 명소 입장권과 묶은 결합권이 따로 사는 것보다 싼 도시도 있으니 도시 페이지의 티켓 표를 비교하세요.') },
    { id: 'cancel', label: '6 · CANCEL', toc: '취소 조건', h2: '6. 취소 조건과 날씨', html:
      P('대부분의 온라인 예약은 탑승 24시간 전까지 무료 취소되고, City Sightseeing 바우처는 구매 후 12개월 안에 쓰는 도시가 많습니다. 반대로 비나 바람으로 운행이 줄어도 환불하지 않는 운영사가 대부분이라, 예보가 나쁘면 전날까지 취소하거나 날짜를 바꾸는 편이 안전합니다.',
        '오픈탑 2층버스는 겨울과 비 오는 날 위층이 춥고 젖습니다. 도시 페이지에 계절별 운행 시간 변화를 함께 적었습니다.') },
    { id: 'faq', label: 'FAQ', toc: 'FAQ', h2: '티켓 고를 때 자주 묻는 질문', html: faqHtml(TICKET_FAQ) }
  ],
  ld: [article('/guide/compare-tickets', '시티투어버스 티켓 고르는 법', '24시간권과 1일권, 운행 요일, 노선, 야경 투어, 결제 통화, 취소 조건', '2026-10-27'), faqLd(TICKET_FAQ)]
});

// ---------- /guide ----------
const GUIDES = [
  ['/guide/compare-tickets', '시티투어버스 티켓 고르는 법', '24시간권과 1일권의 차이, 운행 요일, 노선과 배차, 야경 투어, 결제 통화, 취소 조건을 실제 도시 예시로 정리했습니다.'],
  ['/guide/city-tour-bus-prices', `전 세계 시티투어버스 가격표 (${buses.length}개 도시)`, '도시별 기본 티켓 성인 가격, 운영사, 노선 수, 야경 투어 여부를 지역별 한 표로 봅니다.'],
  ['/guide/city-pass-vs-bus', '시티패스 vs 시티투어버스', `${passes.length}개 도시의 시티패스를 공식 입장료로 본전 계산해 버스만 사는 경우와 비교했습니다.`]
];
const regionLists = REGIONS.map(([key, name]) => {
  const list = buses.filter(p => regionOf(p) === key).sort((a, b) => a.city.localeCompare(b.city, 'ko'));
  return list.length ? `<h3>${esc(name)} (${list.length})</h3><div class="related-links">${list.map(p => `<a href="/${p.slug}">${p.flag} ${esc(p.keyword)}</a>`).join('')}</div>` : '';
}).join('');
out['guide/index.html'] = page({
  url: '/guide', title: '시티투어버스 이용 가이드: 티켓 고르는 법·가격표·시티패스 비교 | CITYTOURBUS', crumbs: [['가이드', '/guide']],
  description: `시티투어버스를 예약하기 전에 볼 가이드 모음입니다. 티켓 고르는 법, ${buses.length}개 도시 가격표, ${passes.length}개 도시 시티패스 본전 계산, 하루 코스 시뮬레이터와 도시별 페이지를 한곳에 모았습니다.`,
  h1: '시티투어버스 이용 가이드', h1Sub: '예약 전에 읽을 것',
  lead: `도시를 정하기 전, 티켓을 고르기 전, 패스를 살지 고민될 때 읽을 가이드를 모았습니다. 모든 숫자는 ${buses.length}개 도시 페이지에서 공식 출처로 확인한 데이터에서 가져왔습니다.`,
  sections: [
    { id: 'guides', label: 'GUIDES', toc: '가이드', h2: '가이드 글', html: `<div class="kw-kids">${GUIDES.map(([u, t, d]) => `<a class="kw-kid" href="${u}"><b>${esc(t)}</b><span>${esc(d)}</span><em>읽기 →</em></a>`).join('')}</div>` },
    { id: 'tools', label: 'TOOLS', toc: '도구', h2: '동선 짜는 도구', html:
      P(`<a href="/bus-simulator">하루 코스 시뮬레이터</a>는 가고 싶은 관광지·맛집·호텔을 고르면 탈 노선과 내릴 정류장, 걷는 거리를 순서대로 계산합니다(${sims}개 도시). <a href="/compare">한눈에 비교</a>에서는 도시를 고르면 그 도시에서 탈 수 있는 버스와 현재 확인 가격을 나란히 봅니다.`) },
    { id: 'cities', label: 'CITIES', toc: '도시별', h2: `도시별 시티투어버스 (${buses.length}개 도시)`, html: regionLists }
  ],
  ld: [{ '@type': 'CollectionPage', name: '시티투어버스 이용 가이드', url: `${SITE}/guide`, inLanguage: 'ko-KR', dateModified: latest }]
});

for (const [f, html] of Object.entries(out)) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, labelTables(html));
  console.log('built', f);
}

// sitemap: refresh lastmod of these pages and add new ones
let sm = fs.readFileSync('sitemap.xml', 'utf8');
for (const f of Object.keys(out)) {
  const loc = `${SITE}/${f.replace(/\/?index\.html$/, '')}`;
  const entry = `  <url><loc>${loc}</loc><lastmod>${latest}</lastmod><changefreq>monthly</changefreq><priority>${f.startsWith('guide') ? '0.8' : '0.5'}</priority></url>`;
  const re = new RegExp(`  <url><loc>${loc.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}</loc>.*?</url>`);
  sm = re.test(sm) ? sm.replace(re, entry) : sm.replace('</urlset>', `${entry}\n</urlset>`);
}
fs.writeFileSync('sitemap.xml', sm);

// /compare is a JavaScript app, so crawlers saw an almost empty page. Put a static, region-by-region price list
// (the same data as /guide/city-tour-bus-prices, shorter) under the app, between markers so reruns replace it.
{
  const f = 'compare.html';
  const START = '<!-- static-city-list:start -->', END = '<!-- static-city-list:end -->';
  const lists = REGIONS.map(([key, name]) => {
    const list = buses.filter(p => regionOf(p) === key).sort((a, b) => a.city.localeCompare(b.city, 'ko'));
    return list.length ? `<h3 style="margin:28px 0 10px;font-size:17px">${esc(name)} (${list.length}개 도시)</h3><ul style="margin:0;padding-left:18px;columns:2 260px;column-gap:28px;font-size:14px;line-height:1.9">${list.map(p => `<li><a href="/${p.slug}">${p.flag} ${esc(p.keyword)}</a> — ${esc(p.tickets[0] ? p.tickets[0].price : '날짜별 가격')}</li>`).join('')}</ul>` : '';
  }).join('');
  const block = `${START}<section style="background:#fff;padding:40px 32px"><div style="max-width:1100px;margin:0 auto"><h2 style="font-size:24px;margin:0 0 10px">도시별 시티투어버스 기본 티켓 가격 (${buses.length}개 도시)</h2><p style="font-size:15px;line-height:1.8;color:#555;margin:0">위 비교 화면은 도시를 고르면 버스별 현재 가격을 불러옵니다. 아래는 각 도시 페이지에서 확인한 기본 티켓(대개 24시간 또는 1일 승하차권)의 성인 가격입니다. 가격은 운영사가 파는 통화 그대로이며, 운영사·노선 수·야경 투어 여부까지 한 표로 보려면 <a href="/guide/city-tour-bus-prices">전 세계 시티투어버스 가격표</a>를, 티켓 고르는 기준은 <a href="/guide/compare-tickets">티켓 고르는 법</a>을 보세요.</p>${lists}</div></section>${END}\n`;
  let h = fs.readFileSync(f, 'utf8');
  const re = new RegExp(`${START}[\\s\\S]*?${END}\\n?`);
  h = re.test(h) ? h.replace(re, block) : h.replace('<footer>', `${block}<footer>`);
  fs.writeFileSync(f, h);
  console.log('updated', f);
}
