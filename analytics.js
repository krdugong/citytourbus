// Google Analytics (GA4), Naver Analytics and GoatCounter for every page, plus GA click events for outbound and affiliate links.
// Loaded from <head> next to gtag.js. Events: affiliate_click (booking / GetYourGuide links) and outbound_click.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-BS2Y7SJ7BT');

// Naver Analytics (site id from analytics.naver.com). Loaded once the page has finished loading: wcslog.js pulls in
// a chain of further Naver scripts and frames, and none of that should compete with the first paint.
window.wcs_add = window.wcs_add || {};
wcs_add['wa'] = '1b9fef917767ec0';
(function () {
  function load() {
    var s = document.createElement('script');
    s.src = 'https://wcs.pstatic.net/wcslog.js';
    s.async = true;
    s.onload = function () { if (window.wcs) wcs_do(); };
    document.head.appendChild(s);
  }
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load, { once: true });
})();

// GoatCounter (krdugong.goatcounter.com): simple visitor counts per page, referrer and country.
(function () {
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://krdugong.goatcounter.com/count');
  document.head.appendChild(s);
})();

(function () {
  var CJ = /(^|\.)(jdoqocy|dpbolvw|anrdoezrs|kqzyfj|tkqlhce)\.(com|net)$/;
  function partnerOf(host) {
    if (/getyourguide\./.test(host)) return 'getyourguide';
    if (/city-sightseeing\./.test(host)) return 'city_sightseeing';
    if (/bigbustours\./.test(host)) return 'big_bus';
    if (/tootbus\./.test(host)) return 'tootbus';
    return '';
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { return; }
    if (!/^https?:$/.test(u.protocol) || u.hostname === location.hostname) return;
    var host = u.hostname.replace(/^www\./, '');
    var dest = host;
    if (CJ.test(host)) {
      // CJ affiliate links carry the real destination in ?url=
      try { dest = new URL(u.searchParams.get('url')).hostname.replace(/^www\./, ''); } catch (_) {}
    }
    var partner = partnerOf(dest);
    var affiliate = CJ.test(host) || /sponsored/.test(a.rel) || /partner_id=/.test(u.search);
    gtag('event', affiliate ? 'affiliate_click' : 'outbound_click', {
      partner: partner || dest,
      link_domain: dest,
      link_text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100),
      link_url: u.href.slice(0, 300),
      cj_sid: CJ.test(host) ? (u.searchParams.get('sid') || '') : '', // 'ctb-<page>-<button>', same as the CJ report
      page_path: location.pathname,
      transport_type: 'beacon'
    });
  }, true);
})();
