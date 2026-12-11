// Phones (<=600px) show each row of a table with a <thead> as a card: the first cell is the card title and
// every other cell gets its column name above it from data-label. Builders call labelTables() on the finished
// HTML, so new tables only need the usual <table><thead>…</thead><tbody>… shape. CSS: .kw-stack in city-guide.css.
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/"/g, '&quot;').trim();

export function labelTables(html) {
  return html.replace(/<table([^>]*)>([\s\S]*?)<\/table>/g, (all, attrs, body) => {
    let head = body.match(/<thead>([\s\S]*?)<\/thead>/);
    let src = head && head[1];
    // hand-written tables: a first row made only of <th> cells works as the header row
    const first = !head && body.match(/<tr[^>]*>((?:\s*<th[^>]*>[\s\S]*?<\/th>)+)\s*<\/tr>/);
    if (first && body.indexOf(first[0]) === body.search(/<tr[\s>]/)) { src = first[1]; body = body.replace(first[0], first[0].replace(/^<tr/, '<tr class="kw-head"')); }
    if (!src) return all;
    const names = [...src.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => strip(m[1]));
    if (names.length < 3) return all;
    const relabel = (inner) => inner.replace(/<tr([^>]*)>([\s\S]*?)<\/tr>/g, (r, ra, cells) => {
      if (/kw-head/.test(ra)) return r;
      let i = -1;
      return `<tr${ra}>${cells.replace(/<(td|th)((?:\s[^>]*)?)>/g, (c, tag, ca) => {
        i += 1;
        if (tag === 'th' || i === 0 || !names[i] || /data-label=/.test(ca)) return c;
        return `<td${ca} data-label="${names[i]}">`;
      })}</tr>`;
    });
    const rows = head ? body.replace(/<tbody>([\s\S]*?)<\/tbody>/, (b, inner) => `<tbody>${relabel(inner)}</tbody>`) : relabel(body);
    const cls = /class="/.test(attrs) ? attrs.replace(/class="/, 'class="kw-stack ') : `${attrs} class="kw-stack"`;
    return `<table${cls}>${rows}</table>`;
  });
}
