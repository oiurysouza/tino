// Painel do Tino desenhado em SVG (13/11, correção do autor: as caixas nativas não davam canto arredondado nem
// espaçamento fino, e o painel ficou diferente do mock aprovado, protótipo dashboard).
// Cada cartão é um SVG com altura calculada aqui; só os botões são nativos, por cima.

const FONTE = `'Anthropic Sans', -apple-system, system-ui, sans-serif`
export const C = {
  fundo: '#191919', cartao: '#222122', degrau: '#2d2c2e', ativo: '#343335', trilho: '#3b3a3b', filete: '#2c2b2d',
  texto: '#ececec', apagado: '#9d9c9e', rotulo: '#a0a0a0', azul: '#3ea8ff', azulClaro: '#8fdcff',
  ambar: '#f2b84b', critico: '#d93b30', cinza: '#6f6e70',
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** Largura aproximada de um texto (Anthropic Sans): 0,52 do corpo por caractere. */
export const larg = (s: string, tam: number) => s.length * tam * 0.52
export function corta(s: string, tam: number, max: number): string {
  if (larg(s, tam) <= max) return s
  let t = s
  while (t.length > 1 && larg(t + '…', tam) > max) t = t.slice(0, -1)
  return t.replace(/[\s,·]+$/, '') + '…'
}
export const txt = (x: number, y: number, s: string, tam: number, cor: string, anc: 'start' | 'middle' | 'end' = 'start') =>
  `<text x="${x}" y="${y}" font-size="${tam}" font-weight="400" fill="${cor}" text-anchor="${anc}" font-family="${FONTE}">${esc(s)}</text>`
export const barra = (x: number, y: number, w: number, frac: number, cor: string, alto = 6) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${alto}" rx="${alto / 2}" fill="${C.trilho}"/>` +
  (frac > 0 ? `<rect x="${x}" y="${y}" width="${Math.max(alto, w * Math.min(1, frac))}" height="${alto}" rx="${alto / 2}" fill="${cor}"/>` : '')
/** Um cartão: fundo arredondado de 12 pt, padding de 16 pt. `corpo` recebe a largura interna e devolve o SVG e a altura usada. */
export function cartao(W: number, titulo: string | undefined, corpo: (w: number) => { svg: string; h: number }): { svg: string; h: number } {
  const P = 16, topo = titulo ? 34 : P
  const c = corpo(W - 2 * P)
  const H = topo + c.h + P
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="12" fill="${C.cartao}"/>` +
    (titulo ? txt(P, 26, titulo, 12, C.rotulo) : '') + `<g transform="translate(${P} ${topo})">${c.svg}</g></svg>`
  return { svg: s, h: H }
}
/** Abas: trilho arredondado com o segmento ativo; os nomes são desenhados aqui e os botões nativos ficam por cima. */
export function abasSvg(W: number, nomes: string[], ativa: number): string {
  const H = 34, w = (W - 6) / nomes.length
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="10" fill="${C.cartao}"/>`
  s += `<rect x="${3 + ativa * w}" y="3" width="${w}" height="${H - 6}" rx="8" fill="${C.ativo}"/>`
  nomes.forEach((n, i) => { s += txt(3 + i * w + w / 2, 22, n, 13, i === ativa ? C.texto : C.apagado, 'middle') })
  return s + '</svg>'
}
/** Linhas rótulo · valor separadas por filete (Projeto, Ajustes). */
export function filas(w: number, linhas: [string, string][]): { svg: string; h: number } {
  let s = '', y = 0
  linhas.forEach(([r, v], i) => {
    if (i) s += `<rect x="0" y="${y}" width="${w}" height="1" fill="${C.filete}"/>`
    s += txt(0, y + 21, r, 13, C.texto) + txt(w, y + 21, corta(v, 13, w - larg(r, 13) - 24), 13, C.apagado, 'end')
    y += 32
  })
  return { svg: s, h: y - 6 }
}
/** Chips "Skill · direcao-de-arte": fundo de degrau, rótulo cinza e valor claro, em uma linha que quebra. */
export function chips(w: number, itens: [string, string][]): { svg: string; h: number } {
  let s = '', x = 0, y = 0
  for (const [r, v] of itens) {
    // Rótulo e valor num só texto (tspan), para o espaço entre eles ser o da fonte, não uma estimativa.
    const cw = larg(`${r}  ${v}`, 12) + 18
    if (x && x + cw > w) { x = 0; y += 30 }
    s += `<rect x="${x}" y="${y}" width="${cw}" height="24" rx="7" fill="${C.degrau}"/><text x="${x + 9}" y="${y + 16}" font-size="12" font-weight="400" font-family="${FONTE}"><tspan fill="${C.apagado}">${esc(r)}</tspan><tspan fill="${C.texto}" dx="5">${esc(v)}</tspan></text>`
    x += cw + 6
  }
  return { svg: s, h: itens.length ? y + 24 : 0 }
}

// ---------- Direção v2 do painel (13/11, aprovada: protótipo dashboard-v2) ----------
export const R = 20 // raio dos cartões
/** Anel de progresso (trilho #3b3a3b, arco na cor do estado, começa no topo). */
export function anel(cx: number, cy: number, r: number, esp: number, frac: number, cor: string): string {
  const c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac))
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.trilho}" stroke-width="${esp}"/>` +
    (f > 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${cor}" stroke-width="${esp}" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${cx} ${cy})"/>` : '')
}
export const fundoCartao = (W: number, H: number) => `<rect width="${W}" height="${H}" rx="${R}" fill="${C.cartao}"/>`
export const abre = (W: number, H: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
const ICONES: Record<string, string> = {
  agora: '<circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 1.5"/>',
  limites: '<path d="M2 12.5h12M4 12.5V8.5M8 12.5V4M12 12.5V6.5"/>',
  projeto: '<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="M5.2 8l2 2 3.8-4"/>',
  avisos: '<path d="M4 11V7a4 4 0 018 0v4l1 1.5H3z"/><path d="M6.5 14h3"/>',
  ajustes: '<path d="M2.5 5h11M2.5 11h11"/><circle cx="6" cy="5" r="1.7"/><circle cx="10" cy="11" r="1.7"/>',
}
export const icone = (n: string, x: number, y: number, cor: string) =>
  `<g transform="translate(${x} ${y})" fill="none" stroke="${cor}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONES[n] ?? ''}</g>`
/** Controle segmentado em pílula: trilho, segmento ativo, ícone opcional e selo (contador âmbar). */
export function segmentado(W: number, H: number, itens: { nome: string; icone?: string; selo?: number }[], ativo: number, fundo = C.cartao): string {
  const p = 4, w = (W - 2 * p) / itens.length
  let s = `<rect width="${W}" height="${H}" rx="${H / 2}" fill="${fundo}"/><rect x="${p + ativo * w}" y="${p}" width="${w}" height="${H - 2 * p}" rx="${(H - 2 * p) / 2}" fill="${C.ativo}"/>`
  itens.forEach((it, i) => {
    const cor = i === ativo ? C.texto : C.apagado
    const tam = H >= 40 ? 13 : 12
    const selo = it.selo ? 22 : 0
    const tw = larg(it.nome, tam) + (it.icone ? 22 : 0) + selo
    let x = p + i * w + (w - tw) / 2
    if (it.icone) { s += icone(it.icone, x, H / 2 - 8, cor); x += 22 }
    s += txt(x, H / 2 + 4.5, it.nome, tam, cor)
    if (it.selo) s += `<rect x="${x + larg(it.nome, tam) + 5}" y="${H / 2 - 9}" width="18" height="18" rx="9" fill="${C.ambar}"/>` + txt(x + larg(it.nome, tam) + 14, H / 2 + 4, String(it.selo), 11, '#191919', 'middle')
  })
  return s
}
/** Pílula de rótulo + valor (Skill · direcao-de-arte). Devolve o SVG e a largura. */
export function pilula(x: number, y: number, rotulo: string, valor: string, h = 28): { svg: string; w: number } {
  const w = larg(`${rotulo}  ${valor}`, 12) + 24
  return { svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.degrau}"/><text x="${x + 12}" y="${y + h / 2 + 4}" font-size="12" font-weight="400" font-family="${FONTE}"><tspan fill="${C.apagado}">${esc(rotulo)}</tspan><tspan fill="${C.texto}" dx="5">${esc(valor)}</tspan></text>`, w }
}
