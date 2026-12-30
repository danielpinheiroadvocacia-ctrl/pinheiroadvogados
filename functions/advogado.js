// Preenche título, descrição e imagem de pré-visualização (WhatsApp, redes sociais)
// para /advogado?p=... a partir de data/equipe.json. Gerado para o site Pinheiro Advogados.
const PADRAO = '/img/og-padrao.jpg';
const SITE = 'Pinheiro Advogados';
function slug(n) { return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function texto(s, max) {
  s = String(s || '').replace(/[*_#>\[\]()`]/g, '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
class Meta {
  constructor(nome, valor) { this.nome = nome; this.valor = valor; }
  element(el) { el.setAttribute('content', this.valor); }
}
class Titulo { constructor(t) { this.t = t; } element(el) { el.setInnerContent(this.t); } }
class Cabeca {
  constructor(extra) { this.extra = extra; }
  element(el) { el.append(this.extra, { html: true }); }
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

export async function onRequestGet(ctx) {
  const resp = await ctx.next();
  try {
    const url = new URL(ctx.request.url);
    const id = url.searchParams.get('p');
    if (!id || !(resp.headers.get('content-type') || '').includes('text/html')) return resp;
    const dados = await ctx.env.ASSETS.fetch(new URL('/data/equipe.json', url.origin)).then(r => r.json());
    const lista = (dados && dados.membros) || [];
    const x = lista.find(i => slug(i.nome) === id);
    if (!x) return resp;
    const titulo = x.nome + (x.cargo ? ' · ' + x.cargo : '');
    const desc = texto(x.bio || x.cargo, 200);
    let imagem = x.foto || PADRAO;
    if (!/^https?:/.test(imagem)) imagem = new URL(imagem.startsWith('/') ? imagem : '/' + imagem, url.origin).href;
    const extra =
      '<meta property="og:image" content="' + esc(imagem) + '">' +
      '<meta property="og:url" content="' + esc(url.href) + '">' +
      '<meta property="og:type" content="profile">' +
      '<meta name="twitter:card" content="summary_large_image">';
    return new HTMLRewriter()
      .on('title', new Titulo(titulo + ' · ' + SITE))
      .on('meta[name="description"]', new Meta('description', desc))
      .on('meta[property="og:title"]', new Meta('og:title', titulo))
      .on('meta[property="og:description"]', new Meta('og:description', desc))
      .on('meta[property="og:image"], meta[property="og:image:width"], meta[property="og:image:height"], meta[property="og:url"], meta[property="og:type"], meta[name="twitter:card"]', { element(el) { el.remove(); } })
      .on('head', new Cabeca(extra))
      .transform(resp);
  } catch (e) {
    return resp;
  }
}
