// CJ affiliate links get one SID per page and button: 'ctb-<page>-<position>' (page = the page's file name without
// .html, position = where the button sits). The CJ report then shows which button on which page led to a booking,
// the same idea as the 'pt-<page>-<position>' clickref on proteify.kr. Data files keep their old SID; builders call
// withSid() when they render a link. CJ allows up to 64 characters, so longer SIDs are cut.
//   hero   = top button in the page header      book   = button under "예약 방법"
//   aside  = right-hand booking card            sticky = bar fixed to the bottom on phones
//   ticket = ticket pick on a bus simulator      bb/cs  = Big Bus / City Sightseeing card on /compare and city hubs
//   list   = tour row in the /compare list       extra  = other row on /compare
export const CJ_RE = /^https?:\/\/www\.(jdoqocy|dpbolvw|anrdoezrs|kqzyfj|tkqlhce)\.(com|net)\/click-\d+-\d+/;
export const isCj = (u) => CJ_RE.test(String(u || ''));
export const sidFor = (page, pos) => `ctb-${page}-${pos}`.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64);

// Fever (impact.com) links get the same label as subId1, so the impact report shows the page and button too.
export const FEVER_RE = /^https?:\/\/fever\.pxf\.io\/c\//;

export function withSid(url, page, pos) {
  const u = String(url || '');
  if (FEVER_RE.test(u)) return /[?&]subId1=/.test(u) ? u : `${u}${u.includes('?') ? '&' : '?'}subId1=${sidFor(page, pos)}`;
  if (!isCj(u)) return u;
  const sid = sidFor(page, pos);
  if (/[?&]sid=/.test(u)) return u.replace(/([?&]sid=)[^&]*/, `$1${sid}`);
  return u.replace(CJ_RE, (m) => `${m}?sid=${sid}`).replace(`?sid=${sid}?`, `?sid=${sid}&`);
}
