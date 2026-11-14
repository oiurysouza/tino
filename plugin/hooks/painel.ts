import { C, R, abre, anel, barra, corta, fundoCartao, larg, pilula, segmentado, txt } from './dash'
import { t } from './idioma'

// Blocos do painel na direção v2 (protótipo dashboard-v2, aprovada pelo autor em 13/11).
// Funções puras: recebem a largura e os dados e devolvem um SVG com a altura. register.tsx põe os botões nativos por cima;
// a prévia (scratchpad) usa as mesmas funções, para o que eu fotografo ser o que o app desenha.

export type Bloco = { svg: string; h: number }
const P = 18 // padding dos cartões

export function blocoResposta(W: number, d: { rotulo: string; titulo: string; sub: string; frac?: number; chips: [string, string][] }): Bloco {
  const temAnel = d.frac !== undefined
  const wt = W - 2 * P - (temAnel ? 80 : 0)
  let x = P, y = 112, chips = ''
  for (const [r, v] of d.chips) {
    const p = pilula(0, 0, r, v)
    if (x > P && x + p.w > W - P) { x = P; y += 36 }
    chips += pilula(x, y, r, v).svg
    x += p.w + 6
  }
  const H = (d.chips.length ? y + 28 : 96) + P
  let s = abre(W, H) + fundoCartao(W, H) + txt(P, 30, d.rotulo, 12, C.apagado) + txt(P, 66, corta(d.titulo, 28, wt), 28, C.texto) + txt(P, 90, corta(d.sub, 12, wt), 12, C.apagado)
  if (temAnel) s += anel(W - P - 32, 56, 29, 6, d.frac!, C.azul) + txt(W - P - 32, 61, `${Math.round(Math.min(1, d.frac!) * 100)}%`, 13, C.texto, 'middle')
  return { svg: s + chips + '</svg>', h: H }
}

export type Metrica = { nome: string; valor: string; frac: number; cor: string; apoio: string; risco: boolean }
export function blocoMetricas(W: number, itens: Metrica[]): Bloco {
  const g = 10, cw = (W - g * (itens.length - 1)) / itens.length, H = 118
  let s = abre(W, H)
  itens.forEach((m, i) => {
    const x = i * (cw + g)
    s += `<g transform="translate(${x} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` +
      txt(P, 34, m.nome, 13, C.texto) + anel(cw - P - 14, 29, 12, 4, m.frac, m.cor) +
      txt(P, 78, m.valor, 28, m.risco ? C.ambar : C.texto) + txt(P, 100, corta(m.apoio, 12, cw - 2 * P), 12, m.risco ? C.ambar : C.apagado) + '</g>'
  })
  return { svg: s + '</svg>', h: H }
}

/** Cartão "Até quando dura": título, seletor 5 horas | Semana (os botões nativos ficam por cima, metade cada) e a linha do tempo. */
/** Cartão da linha do tempo. Com `titulo`, o nome vai no topo (aba Limites); sem ele, o cartão começa direto na linha
 *  (aba Agora, onde o título e o seletor 5 horas | Semana são nativos, acima do cartão). */
export function blocoTempo(W: number, linha: string | undefined, alturaLinha: number, apoio: string, destaque?: string, titulo?: string, valor?: [string, string]): Bloco {
  const y0 = titulo ? 52 : P
  // No risco o eixo já diz "acaba" e "sem cota": o apoio embaixo sai, para não repetir.
  const H = y0 + (linha ? alturaLinha : 0) + (apoio ? 34 : 14)
  let s = abre(W, H) + fundoCartao(W, H)
  if (titulo) s += txt(P, 32, titulo, 13, C.texto)
  if (titulo && valor) s += txt(W - P, 34, valor[0], 17, valor[1], 'end')
  if (linha) s += `<g transform="translate(${P} ${y0})">${linha.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`
  const y = y0 + (linha ? alturaLinha : 0) + 20
  if (apoio) s += destaque
    ? `<text x="${P}" y="${y}" font-size="12" font-family="'Anthropic Sans', -apple-system, sans-serif"><tspan fill="${C.ambar}">${destaque}</tspan><tspan fill="${C.apagado}"> · ${apoio}</tspan></text>`
    : txt(P, y, apoio, 12, C.apagado)
  return { svg: s + '</svg>', h: H }
}

export type Sub = { nome: string; estado: string; rodando: boolean }
export function blocoDuo(W: number, subs: Sub[], total: number, barras: number[], top: [string, number][]): Bloco {
  const g = 10, cw = (W - g) / 2
  const linhasSub = Math.max(1, subs.length)
  const vazio = !subs.length && !total
  const H = vazio ? 120 : Math.max(50 + linhasSub * 52 - 8, top.length ? 196 : 120) + P
  let s = abre(W, H)
  // Subagentes: cada um numa pílula com anel de estado.
  s += `<rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + txt(P, 34, t('Subagentes', 'Subagents'), 13, C.texto)
  const rodando = subs.filter(x => x.rodando).length
  s += txt(cw - P, 34, subs.length ? (rodando ? t(`${rodando} rodando`, `${rodando} running`) : t('nenhum rodando', 'none running')) : '', 12, C.apagado, 'end')
  if (!subs.length) s += txt(P, 70, t('Nenhum nesta sessão.', 'None this session.'), 13, C.apagado)
  subs.forEach((a, i) => {
    const y = 50 + i * 52
    s += `<rect x="${P - 4}" y="${y}" width="${cw - 2 * P + 8}" height="44" rx="14" fill="#2a292b"/>` +
      anel(P + 12, y + 22, 9, 3, a.rodando ? 0.6 : 1, a.rodando ? C.azul : C.cinza) +
      txt(P + 30, y + 19, corta(a.nome, 13, cw - 2 * P - 40), 13, C.texto) + txt(P + 30, y + 35, a.estado, 12, C.apagado)
  })
  // Atividade: número grande, barras por intervalo (a última em azul) e as três ferramentas mais usadas.
  const x0 = cw + g
  s += `<g transform="translate(${x0} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + txt(P, 34, t('Atividade', 'Activity'), 13, C.texto) + txt(cw - P, 34, t('última hora', 'last hour'), 12, C.apagado, 'end')
  const rot = total === 1 ? t('ferramenta', 'tool') : t('ferramentas', 'tools')
  s += txt(P, 86, String(total), 28, C.texto) + txt(P, 106, rot, 12, C.apagado)
  // O gráfico começa 16 pt depois do número e do rótulo (correção do autor, 13/11: "ferramentas" encostava nas barras).
  const bw = 4, bx = Math.max(cw - P - 120, P + Math.max(larg(String(total), 28), larg(rot, 12)) + 16), gw = cw - P - bx, mx = Math.max(1, ...barras)
  barras.forEach((v, i) => {
    const bh = Math.max(3, 40 * v / mx), gap = barras.length > 1 ? (gw - barras.length * bw) / (barras.length - 1) : 0
    s += `<rect x="${bx + i * (bw + gap)}" y="${100 - bh}" width="${bw}" height="${bh}" rx="2" fill="${i === barras.length - 1 && v ? C.azul : '#4a494b'}"/>`
  })
  top.slice(0, 3).forEach(([n, q], i) => { s += txt(P, 136 + i * 22, corta(n, 13, cw - 2 * P - 30), 13, C.texto) + txt(cw - P, 136 + i * 22, String(q), 12, C.apagado, 'end') })
  return { svg: s + '</g></svg>', h: H }
}

export function blocoProjeto(W: number, d: { nome: string; fase?: [number, number]; linhas: [string, string][] }): Bloco {
  const temRegua = !!d.fase
  const y0 = temRegua ? 94 : 72
  const H = y0 + d.linhas.length * 38 + 6
  let s = abre(W, H) + fundoCartao(W, H) + txt(P, 30, t('Projeto', 'Project'), 12, C.apagado) + txt(P, 56, corta(d.nome, 17, W - 2 * P - 120), 17, C.texto)
  if (d.fase) {
    const [k, n] = d.fase
    const p = pilula(0, 0, t('Fase', 'Phase'), t(`${k} de ${n}`, `${k} of ${n}`))
    s += pilula(W - P - p.w, 22, t('Fase', 'Phase'), t(`${k} de ${n}`, `${k} of ${n}`)).svg
    const gw = 4, w = (W - 2 * P - gw * (n - 1)) / n
    for (let i = 0; i < n; i++) s += `<rect x="${P + i * (w + gw)}" y="72" width="${w}" height="6" rx="3" fill="${i < k - 1 ? C.cinza : i === k - 1 ? C.azul : C.trilho}"/>`
  }
  d.linhas.forEach(([r, v], i) => {
    const y = y0 + i * 38
    s += `<rect x="${P}" y="${y}" width="${W - 2 * P}" height="1" fill="${C.filete}"/>` + txt(P, y + 25, r, 13, C.texto) + txt(W - P, y + 25, corta(v, 13, W - 2 * P - larg(r, 13) - 24), 13, C.apagado, 'end')
  })
  return { svg: s + '</svg>', h: H }
}

/** Botões de ação em pílula, todos da mesma largura (o botão nativo invisível por cima ocupa a mesma fração). */
export function acoesSvg(W: number, nomes: string[]): Bloco {
  const g = 6, H = 36, w = (W - g * (nomes.length - 1)) / nomes.length
  let s = abre(W, H)
  nomes.forEach((n, i) => { s += `<rect x="${i * (w + g)}" y="0" width="${w}" height="${H}" rx="${H / 2}" fill="${C.degrau}"/>` + txt(i * (w + g) + w / 2, 22.5, n, 13, C.texto, 'middle') })
  return { svg: s + '</svg>', h: H }
}
export function seloAoVivo(texto: string, cor: string): Bloco {
  const w = larg(texto, 12) + 34
  return { svg: abre(w, 28) + `<rect width="${w}" height="28" rx="14" fill="${C.cartao}"/><circle cx="15" cy="14" r="3.5" fill="${cor}"/>` + txt(25, 18, texto, 12, C.texto) + '</svg>', h: 28 }
}
/** Abas do painel em pílula com ícones (44 pt de altura). */
export const abasV2 = (W: number, itens: { nome: string; icone: string; selo?: number }[], ativa: number): Bloco =>
  ({ svg: abre(W, 44) + segmentado(W, 44, itens, ativa) + '</svg>', h: 44 })
export { barra }

/** Estado vazio em cartão: título e uma linha de explicação. */
export function blocoVazio(W: number, titulo: string, texto: string): Bloco {
  const H = 92
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 38, titulo, 15, C.texto) + txt(P, 62, corta(texto, 12, W - 2 * P), 12, C.apagado) + '</svg>', h: H }
}

// ---------- Painel v3 (13/11): Limites com gráfico, Projeto como painel de decisão ----------
/** Gráfico do uso ao longo da janela: área do uso real, previsão tracejada até 100% (ou até o reset) e o agora. */
export function blocoGrafico(W: number, d: { titulo: string; valor: string; corValor: string; ini: number; fim: number; agora: number; amostras: { t: number; pct: number }[]; acabaEm?: number; cor: string; rotIni: string; rotFim: string; rodape: [string, string][]; prever?: boolean }): Bloco {
  const gx = P, gy = 56, gw = W - 2 * P, gh = 96
  const x = (t: number) => gx + gw * Math.max(0, Math.min(1, (t - d.ini) / (d.fim - d.ini)))
  const y = (p: number) => gy + gh * (1 - Math.max(0, Math.min(100, p)) / 100)
  const pts = d.amostras.filter(a => a.t >= d.ini && a.t <= d.agora).sort((a, b) => a.t - b.t)
  let s = ''
  for (const p of [25, 50, 75, 100]) s += `<rect x="${gx}" y="${y(p)}" width="${gw}" height="1" fill="${C.filete}"/>` + txt(gx + gw, y(p) - 4, `${p}%`, 10, '#6f6e70', 'end')
  if (pts.length > 1) {
    const linha = pts.map((a, i) => `${i ? 'L' : 'M'}${x(a.t).toFixed(1)} ${y(a.pct).toFixed(1)}`).join(' ')
    const ult = pts[pts.length - 1]!
    s += `<path d="${linha} L${x(ult.t)} ${gy + gh} L${x(pts[0]!.t)} ${gy + gh}Z" fill="${d.cor}" fill-opacity=".14"/><path d="${linha}" fill="none" stroke="${d.cor}" stroke-width="2" stroke-linejoin="round"/>`
    // Previsão: do último ponto até 100% (acaba antes do reset) ou até o reset no mesmo ritmo.
    const fimPrev = d.acabaEm && d.acabaEm < d.fim ? d.acabaEm : d.fim
    const taxa = pts.length > 1 ? (ult.pct - pts[0]!.pct) / Math.max(1, ult.t - pts[0]!.t) : 0
    const pPrev = d.acabaEm && d.acabaEm < d.fim ? 100 : Math.min(100, ult.pct + taxa * (d.fim - ult.t))
    if (d.prever !== false) s += `<path d="M${x(ult.t)} ${y(ult.pct)} L${x(fimPrev)} ${y(pPrev)}" stroke="${d.cor}" stroke-width="2" stroke-dasharray="4 4" fill="none" opacity=".7"/>`
    s += `<circle cx="${x(ult.t)}" cy="${y(ult.pct)}" r="4" fill="${d.cor}" stroke="${C.cartao}" stroke-width="2"/>`
  } else s += txt(gx + gw / 2, gy + gh / 2 + 4, t('O gráfico aparece depois de alguns minutos de uso.', 'The chart shows up after a few minutes of use.'), 12, C.apagado, 'middle')
  s += `<rect x="${x(d.agora) - 0.75}" y="${gy - 4}" width="1.5" height="${gh + 8}" fill="${C.texto}" opacity=".5"/>`
  // O início só aparece se couber antes do "agora" (no começo da janela os dois se sobrepunham).
  s += (x(d.agora) - gx > 70 ? txt(gx, gy + gh + 18, d.rotIni, 12, C.apagado) : '') + txt(x(d.agora), gy + gh + 18, t('agora', 'now'), 12, C.texto, x(d.agora) - gx > 70 ? 'middle' : 'start') + txt(gx + gw, gy + gh + 18, d.rotFim, 12, C.apagado, 'end')
  // Rodapé: três números lado a lado.
  const ry = gy + gh + 40, cw = gw / d.rodape.length
  d.rodape.forEach(([r, v], i) => { s += txt(gx + i * cw, ry + 12, r, 12, C.apagado) + txt(gx + i * cw, ry + 34, v, 15, C.texto) })
  const H = ry + 50
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 32, d.titulo, 13, C.texto) + txt(W - P, 34, d.valor, 17, d.corValor, 'end') + s + '</svg>', h: H }
}

/** Grade de números (2 ou 4 por linha) num cartão com título. */
export function blocoNumeros(W: number, titulo: string, itens: [string, string][], porLinha = 4): Bloco {
  const cw = (W - 2 * P) / porLinha, linhas = Math.ceil(itens.length / porLinha)
  let s = ''
  itens.forEach(([r, v], i) => { const cx = P + (i % porLinha) * cw, cy = 50 + Math.floor(i / porLinha) * 56; s += txt(cx, cy + 4, r, 12, C.apagado) + txt(cx, cy + 30, corta(v, 20, cw - 10), 20, C.texto) })
  const H = 50 + linhas * 56
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 30, titulo, 12, C.apagado) + s + '</svg>', h: H }
}

/** Pílulas soltas (skills, conectores) num cartão com título; vazio vira uma linha cinza. */
export function blocoPilulas(W: number, titulo: string, grupos: [string, string[]][]): Bloco {
  let s = '', y = 46
  for (const [rot, itens] of grupos) {
    s += txt(P, y + 4, rot, 12, C.apagado); y += 14
    if (!itens.length) { s += txt(P, y + 16, t('nenhum ainda', 'none yet'), 13, C.apagado); y += 32; continue }
    let x = P
    for (const it of itens) {
      const w = larg(it, 12) + 24
      if (x > P && x + w > W - P) { x = P; y += 34 }
      s += `<rect x="${x}" y="${y}" width="${w}" height="28" rx="14" fill="${C.degrau}"/>` + txt(x + 12, y + 18, it, 12, C.texto)
      x += w + 6
    }
    y += 44
  }
  const H = y + 2
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 30, titulo, 12, C.apagado) + s + '</svg>', h: H }
}

/** Sugestões do Tino: cada uma com um ponto de cor (âmbar = agir agora, azul = dica) e o texto em até duas linhas. */
export function blocoSugestoes(W: number, itens: { texto: string; urgente: boolean }[]): Bloco {
  let s = '', y = 50
  const quebra = (t: string, max: number) => {
    const out: string[] = []; let linha = ''
    for (const p of t.split(' ')) { if (larg(`${linha} ${p}`, 13) > max && linha) { out.push(linha); linha = p } else linha = linha ? `${linha} ${p}` : p }
    if (linha) out.push(linha); return out.slice(0, 2)
  }
  for (const it of itens) {
    const ls = quebra(it.texto, W - 2 * P - 18)
    s += `<circle cx="${P + 4}" cy="${y - 4}" r="4" fill="${it.urgente ? C.ambar : C.azul}"/>`
    ls.forEach((l, i) => { s += txt(P + 18, y + i * 19, l, 13, C.texto) })
    y += ls.length * 19 + 14
  }
  if (!itens.length) { s += txt(P, y, t('Nada pedindo atenção agora.', 'Nothing needs attention now.'), 13, C.apagado); y += 20 }
  const H = y + 4
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 30, t('Sugestões do Tino', 'Tino suggests'), 12, C.apagado) + s + '</svg>', h: H }
}

// ---------- Projeto v4 (13/11): fase em destaque, dica única e discreta, números em cartões, atividade larga ----------
/** Cartão da fase: nome grande, anel com k de n, régua de fases, próxima etapa e, embaixo, uma dica discreta do Tino. */
export function blocoFase(W: number, d: { nome: string; fase?: [number, number]; proximo: string; dica?: { texto: string; urgente: boolean } }): Bloco {
  const temAnel = !!d.fase
  const wt = W - 2 * P - (temAnel ? 84 : 0)
  let s = txt(P, 30, t('Projeto', 'Project'), 12, C.apagado) + txt(P, 62, corta(d.nome, 22, wt), 22, C.texto)
  let y = 84
  if (d.fase) {
    const [k, n] = d.fase
    s += anel(W - P - 32, 50, 28, 6, k / n, C.azul) + txt(W - P - 32, 55, `${k}/${n}`, 13, C.texto, 'middle')
    const gw = 4, w = (W - 2 * P - gw * (n - 1)) / n
    for (let i = 0; i < n; i++) s += `<rect x="${P + i * (w + gw)}" y="${y + 10}" width="${w}" height="6" rx="3" fill="${i < k - 1 ? C.cinza : i === k - 1 ? C.azul : C.trilho}"/>`
    y += 30
  }
  s += txt(P, y + 18, t('Próxima etapa', 'Next step'), 12, C.apagado) + txt(P, y + 40, corta(d.proximo, 15, W - 2 * P), 15, C.texto)
  y += 52
  if (d.dica) {
    s += `<rect x="${P}" y="${y + 6}" width="${W - 2 * P}" height="1" fill="${C.filete}"/>`
    s += `<circle cx="${P + 4}" cy="${y + 28}" r="3.5" fill="${d.dica.urgente ? C.ambar : C.azul}"/>` + txt(P + 16, y + 32, corta(d.dica.texto, 12, W - 2 * P - 16), 12, C.apagado)
    y += 44
  }
  const H = y + 10
  return { svg: abre(W, H) + fundoCartao(W, H) + s + '</svg>', h: H }
}
/** Quatro números em cartões pequenos, lado a lado. */
export function blocoTiles(W: number, tiles: [string, string, string][]): Bloco {
  const g = 10, cw = (W - g * (tiles.length - 1)) / tiles.length, H = 96
  let s = abre(W, H)
  tiles.forEach(([r, v, sub], i) => {
    const x = i * (cw + g)
    s += `<g transform="translate(${x} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + txt(16, 28, r, 12, C.apagado) + txt(16, 60, corta(v, 22, cw - 24), 22, C.texto) + txt(16, 80, corta(sub, 12, cw - 24), 12, C.apagado) + '</g>'
  })
  return { svg: s + '</svg>', h: H }
}
/** Atividade da última hora em barras largas (uma por 5 min), com o total e o pico. */
export function blocoAtividade(W: number, barras: number[], total: number): Bloco {
  const H = 170, gx = P, gw = W - 2 * P, gy = 60, gh = 70
  const mx = Math.max(1, ...barras), n = barras.length, bw = (gw - (n - 1) * 6) / n
  let s = abre(W, H) + fundoCartao(W, H) + txt(P, 30, t('Atividade na última hora', 'Activity in the last hour'), 13, C.texto) + txt(W - P, 32, t(`${total} ${total === 1 ? 'ferramenta' : 'ferramentas'}`, `${total} ${total === 1 ? 'tool' : 'tools'}`), 13, C.apagado, 'end')
  barras.forEach((v, i) => {
    const bh = v ? Math.max(4, gh * v / mx) : 3
    s += `<rect x="${gx + i * (bw + 6)}" y="${gy + gh - bh}" width="${bw}" height="${bh}" rx="3" fill="${i === n - 1 ? C.azul : v ? '#5a595c' : C.trilho}"/>`
  })
  s += txt(gx, gy + gh + 22, '60 min', 12, C.apagado) + txt(gx + gw / 2, gy + gh + 22, '30 min', 12, C.apagado, 'middle') + txt(gx + gw, gy + gh + 22, t('agora', 'now'), 12, C.texto, 'end')
  return { svg: s + '</svg>', h: H }
}
/** Quem está trabalhando: subagentes à esquerda, ferramentas mais usadas (barras horizontais) à direita. */
export function blocoQuem(W: number, subs: Sub[], top: [string, number][]): Bloco {
  const g = 10, cw = (W - g) / 2
  const linhas = Math.max(1, subs.length, top.length)
  const H = 50 + linhas * 46 + 8
  let s = abre(W, H) + `<rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + txt(P, 32, t('Subagentes', 'Subagents'), 13, C.texto)
  if (!subs.length) s += txt(P, 68, t('Nenhum nesta sessão.', 'None this session.'), 13, C.apagado)
  subs.forEach((a, i) => {
    const y = 46 + i * 46
    s += `<rect x="${P - 4}" y="${y}" width="${cw - 2 * P + 8}" height="38" rx="12" fill="#2a292b"/>` + anel(P + 11, y + 19, 8, 3, a.rodando ? 0.6 : 1, a.rodando ? C.azul : C.cinza) +
      txt(P + 28, y + 17, corta(a.nome, 13, cw - 2 * P - 36), 13, C.texto) + txt(P + 28, y + 31, a.estado, 12, C.apagado)
  })
  s += `<g transform="translate(${cw + g} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + txt(P, 32, t('Ferramentas mais usadas', 'Most used tools'), 13, C.texto)
  if (!top.length) s += txt(P, 68, t('Nenhuma ainda.', 'None yet.'), 13, C.apagado)
  const mx = top[0]?.[1] ?? 1
  top.forEach(([n, q], i) => {
    const y = 46 + i * 46
    s += txt(P, y + 16, corta(n, 13, cw - 2 * P - 30), 13, C.texto) + txt(cw - P, y + 16, String(q), 12, C.apagado, 'end') + barra(P, y + 24, cw - 2 * P, q / mx, i ? '#5a595c' : C.azul)
  })
  return { svg: s + '</g></svg>', h: H }
}

// ---------- Projeto v5 (13/11): nome, desde quando, chats, tarefa em andamento ----------
/** Quebra um texto em até `max` linhas na largura dada (o resto vira reticências). */
export function linhas(t: string, tam: number, w: number, max = 2): string[] {
  const out: string[] = []; let l = ''
  for (const p of t.split(' ')) {
    if (larg(`${l} ${p}`, tam) > w && l) { out.push(l); l = p } else l = l ? `${l} ${p}` : p
  }
  if (l) out.push(l)
  if (out.length > max) { out.length = max; out[max - 1] = corta(out[max - 1]! + ' …', tam, w) }
  return out
}
export function blocoProjetoTopo(W: number, d: { nome: string; meta: string; rotulo?: string; estado?: string; fase?: [number, number]; proximo: string; dica?: { texto: string; urgente: boolean } }): Bloco {
  const wt = W - 2 * P - (d.fase ? 84 : 0)
  let s = txt(P, 30, d.rotulo ?? t('Projeto', 'Project'), 12, C.apagado) + txt(P, 62, corta(d.nome, 22, wt), 22, C.texto) + (d.meta ? txt(P, 84, corta(d.meta, 12, wt), 12, C.apagado) : '')
  let y = d.meta ? 96 : 76
  if (d.fase) {
    const [k, n] = d.fase
    s += anel(W - P - 32, 54, 28, 6, k / n, C.azul) + txt(W - P - 32, 59, `${k}/${n}`, 13, C.texto, 'middle')
    const gw = 4, w = (W - 2 * P - gw * (n - 1)) / n
    for (let i = 0; i < n; i++) s += `<rect x="${P + i * (w + gw)}" y="${y + 8}" width="${w}" height="6" rx="3" fill="${i < k - 1 ? C.cinza : i === k - 1 ? C.azul : C.trilho}"/>`
    y += 26
  }
  if (d.estado) {
    s += txt(P, y + 18, 'Estado', 12, C.apagado)
    linhas(d.estado, 13, W - 2 * P).forEach((l, i) => { s += txt(P, y + 38 + i * 18, l, 13, C.texto) })
    y += 30 + linhas(d.estado, 13, W - 2 * P).length * 18
  }
  s += txt(P, y + 18, t('Próxima etapa', 'Next step'), 12, C.apagado)
  linhas(d.proximo, 13, W - 2 * P).forEach((l, i) => { s += txt(P, y + 38 + i * 18, l, 13, C.texto) })
  y += 30 + linhas(d.proximo, 13, W - 2 * P).length * 18
  if (d.dica) {
    const ls = linhas(d.dica.texto, 12, W - 2 * P - 16)
    s += `<rect x="${P}" y="${y + 6}" width="${W - 2 * P}" height="1" fill="${C.filete}"/><circle cx="${P + 4}" cy="${y + 27}" r="3.5" fill="${d.dica.urgente ? C.ambar : C.azul}"/>`
    ls.forEach((l, i) => { s += txt(P + 16, y + 31 + i * 17, l, 12, C.apagado) })
    y += 22 + ls.length * 17
  }
  const H = y + 14
  return { svg: abre(W, H) + fundoCartao(W, H) + s + '</svg>', h: H }
}
/** Tarefa em andamento: o último pedido do usuário e se está rodando ou pronta. */
export function blocoTarefa(W: number, d: { pedido: string; status: string; rodando: boolean; frac?: number }): Bloco {
  const ls = linhas(`“${d.pedido}”`, 15, W - 2 * P, 2)
  const H = 74 + ls.length * 21 + (d.frac !== undefined ? 16 : 0)
  let s = abre(W, H) + fundoCartao(W, H) + txt(P, 30, t('Tarefa em andamento', 'Current task'), 12, C.apagado)
  s += `<circle cx="${W - P - larg(d.status, 12) - 12}" cy="${26}" r="4" fill="${d.rodando ? C.azul : C.cinza}"/>` + txt(W - P, 30, d.status, 12, d.rodando ? C.azulClaro : C.apagado, 'end')
  ls.forEach((l, i) => { s += txt(P, 58 + i * 21, l, 15, C.texto) })
  if (d.frac !== undefined) s += barra(P, 58 + ls.length * 21, W - 2 * P, d.frac, C.azul)
  return { svg: s + '</svg>', h: H }
}
/** Chats do projeto: total e os mais recentes, com quando foram usados e o tamanho. */
export function blocoChats(W: number, chats: { quando: string; tam: string; atual: boolean }[], total: number): Bloco {
  const H = 50 + Math.max(1, chats.length) * 34 + 8
  let s = abre(W, H) + fundoCartao(W, H) + txt(P, 30, t('Chats do projeto', 'Project chats'), 13, C.texto) + txt(W - P, 32, `${total} ${total === 1 ? 'chat' : 'chats'}`, 12, C.apagado, 'end')
  if (!chats.length) s += txt(P, 66, t('Nenhum chat guardado para esta pasta.', 'No saved chats for this folder.'), 13, C.apagado)
  chats.forEach((c, i) => {
    const y = 46 + i * 34
    if (i) s += `<rect x="${P}" y="${y}" width="${W - 2 * P}" height="1" fill="${C.filete}"/>`
    s += `<circle cx="${P + 4}" cy="${y + 17}" r="3.5" fill="${c.atual ? C.azul : C.cinza}"/>` + txt(P + 16, y + 22, c.atual ? t(`${c.quando} · este chat`, `${c.quando} · this chat`) : c.quando, 13, C.texto) + txt(W - P, y + 22, c.tam, 12, C.apagado, 'end')
  })
  return { svg: s + '</svg>', h: H }
}

// ---------- Projeto v6 (13/11): seções por espécie de informação ----------
/** Cartão de pares rótulo · valor em duas colunas, com pílulas opcionais embaixo. */
export function blocoChaves(W: number, titulo: string, pares: [string, string][], pilulas: string[] = []): Bloco {
  const cw = (W - 2 * P - 16) / 2
  let s = '', y = 46
  pares.forEach(([r, v], i) => {
    const x = P + (i % 2) * (cw + 16), yy = y + Math.floor(i / 2) * 50
    s += txt(x, yy + 8, r, 12, C.apagado) + txt(x, yy + 30, corta(v, 15, cw), 15, C.texto)
  })
  y += Math.ceil(pares.length / 2) * 50
  if (pilulas.length) {
    let x = P
    for (const p of pilulas) {
      const w = larg(p, 12) + 24
      if (x > P && x + w > W - P) { x = P; y += 34 }
      s += `<rect x="${x}" y="${y}" width="${w}" height="28" rx="14" fill="${C.degrau}"/>` + txt(x + 12, y + 18, p, 12, C.texto)
      x += w + 6
    }
    y += 40
  }
  const H = y + 4
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 30, titulo, 13, C.texto) + s + '</svg>', h: H }
}
/** Lista com marcador, título (até 2 linhas) e linha de apoio; `direita` opcional. */
export function blocoLista(W: number, titulo: string, direita: string, itens: { t: string; sub?: string; cor?: string }[], vazio: string): Bloco {
  let s = '', y = 48
  if (!itens.length) { s += txt(P, y + 16, vazio, 13, C.apagado); y += 30 }
  itens.forEach((it, i) => {
    if (i) { s += `<rect x="${P}" y="${y}" width="${W - 2 * P}" height="1" fill="${C.filete}"/>`; y += 12 }
    const ls = linhas(it.t, 13, W - 2 * P - 16)
    s += `<circle cx="${P + 4}" cy="${y + 10}" r="3.5" fill="${it.cor ?? C.cinza}"/>`
    ls.forEach((l, j) => { s += txt(P + 16, y + 14 + j * 18, l, 13, C.texto) })
    y += ls.length * 18
    if (it.sub) { s += txt(P + 16, y + 12, corta(it.sub, 12, W - 2 * P - 16), 12, C.apagado); y += 18 }
    y += 6
  })
  const H = y + 10
  return { svg: abre(W, H) + fundoCartao(W, H) + txt(P, 30, titulo, 13, C.texto) + (direita ? txt(W - P, 32, direita, 12, C.apagado, 'end') : '') + s + '</svg>', h: H }
}

// ---------- Projeto v7 (13/11, mock protótipo dashboard-projeto aprovado): dashboard de bater o olho ----------
const par = (W: number, H: number, a: string, b: string, g = 10) => {
  const cw = (W - g) / 2
  return abre(W, H) + `<rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>${a}<g transform="translate(${cw + g} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>${b}</g></svg>`
}
/** Topo: projeto · trabalho, nome grande da fase, linha de apoio, anel k/n e régua de fases. */
export function blocoTopoV7(W: number, d: { sobre: string; titulo: string; apoio: string; fase?: [number, number] }): Bloco {
  const wt = W - 2 * P - (d.fase ? 96 : 0)
  let s = txt(P, 32, corta(d.sobre, 12, wt), 12, C.apagado) + txt(P, 66, corta(d.titulo, 26, wt), 26, C.texto) + txt(P, 90, corta(d.apoio, 12, wt), 12, C.apagado)
  let H = 108
  if (d.fase) {
    const [k, n] = d.fase
    s += anel(W - P - 38, 58, 34, 7, k / n, C.azul) + txt(W - P - 38, 63, `${k}/${n}`, 15, C.texto, 'middle')
    const gw = 3, w = (W - 2 * P - gw * (n - 1)) / n
    for (let i = 0; i < n; i++) s += `<rect x="${P + i * (w + gw)}" y="112" width="${w}" height="6" rx="3" fill="${i < k - 1 ? C.cinza : i === k - 1 ? C.azul : C.trilho}"/>`
    H = 136
  }
  return { svg: abre(W, H) + fundoCartao(W, H) + s + '</svg>', h: H }
}
/** Três anéis com rótulo e valor ao lado. */
export function blocoAneis(W: number, itens: { nome: string; valor: string; frac: number; cor: string; corValor?: string }[]): Bloco {
  const g = 10, cw = (W - g * 2) / 3, H = 84
  let s = abre(W, H)
  itens.forEach((it, i) => {
    s += `<g transform="translate(${i * (cw + g)} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + anel(P + 22, H / 2, 20, 5, it.frac, it.cor) + txt(P + 54, 36, it.nome, 12, C.apagado) + txt(P + 54, 60, corta(it.valor, 20, cw - P - 62), 20, it.corValor ?? C.texto) + '</g>'
  })
  return { svg: s + '</svg>', h: H }
}
/** Próxima etapa (com a dica embaixo) ao lado da atividade (número grande e barras). */
export function blocoProximaAtividade(W: number, proximo: string, dica: { texto: string; urgente: boolean } | undefined, total: number, barras: number[]): Bloco {
  const cw = (W - 10) / 2, H = 150
  const ls = linhas(proximo, 15, cw - 2 * P, 2)
  let a = txt(P, 32, t('Próxima etapa', 'Next step'), 12, C.apagado)
  ls.forEach((l, i) => { a += txt(P, 60 + i * 20, l, 15, C.texto) })
  if (dica) {
    const ld = linhas(dica.texto, 12, cw - 2 * P - 14, 2)
    a += `<circle cx="${P + 4}" cy="${H - 26 - (ld.length - 1) * 15 - 4}" r="3.5" fill="${dica.urgente ? C.ambar : C.azul}"/>`
    ld.forEach((l, i) => { a += txt(P + 14, H - 26 - (ld.length - 1 - i) * 15, l, 12, C.apagado) })
  }
  let b = txt(P, 32, t('Atividade', 'Activity'), 12, C.apagado) + txt(cw - P, 32, t('última hora', 'last hour'), 12, C.apagado, 'end') + txt(P, 68, String(total), 26, C.texto)
  const n = barras.length, gw = 4, bw = (cw - 2 * P - (n - 1) * gw) / n, mx = Math.max(1, ...barras)
  barras.forEach((v, i) => { const bh = v ? Math.max(4, 44 * v / mx) : 3; b += `<rect x="${P + i * (bw + gw)}" y="${H - P - bh}" width="${bw}" height="${bh}" rx="2.5" fill="${i === n - 1 && v ? C.azul : v ? '#5a595c' : C.trilho}"/>` })
  return { svg: par(W, H, a, b), h: H }
}
/** Quatro números grandes (o valor pode ter cor própria). */
export function blocoQuatro(W: number, itens: { nome: string; valor: string; sub: string; cor?: string }[]): Bloco {
  const g = 10, cw = (W - g * 3) / 4, H = 106
  let s = abre(W, H)
  itens.forEach((it, i) => {
    s += `<g transform="translate(${i * (cw + g)} 0)"><rect width="${cw}" height="${H}" rx="${R}" fill="${C.cartao}"/>` + txt(16, 30, it.nome, 12, C.apagado) + txt(16, 68, corta(it.valor, 28, cw - 24), 28, it.cor ?? C.texto) + txt(16, 90, corta(it.sub, 12, cw - 24), 12, C.apagado) + '</g>'
  })
  return { svg: s + '</svg>', h: H }
}
/** Quem trabalha (subagentes e skills) ao lado da última correção e da última decisão. */
export function blocoQuemRegistro(W: number, subs: Sub[], skills: string[], correcao: string, decisao: string): Bloco {
  const cw = (W - 10) / 2
  const lc = linhas(correcao, 13, cw - 2 * P, 3), ld = linhas(decisao, 13, cw - 2 * P, 2)
  const hB = 56 + lc.length * 18 + 32 + ld.length * 18 + P
  const hA = 50 + Math.max(1, subs.length) * 26 + (skills.length ? 44 : 0) + P
  const H = Math.max(hA, hB, 132)
  let a = txt(P, 32, t('Quem trabalha', 'Who is working'), 12, C.apagado) + txt(cw - P, 32, subs.filter(x => x.rodando).length ? t(`${subs.filter(x => x.rodando).length} rodando`, `${subs.filter(x => x.rodando).length} running`) : '', 12, C.apagado, 'end')
  if (!subs.length) a += txt(P, 64, t('Só o Claude, sem subagentes.', 'Just Claude, no subagents.'), 13, C.apagado)
  subs.forEach((x, i) => { const y = 62 + i * 26; a += `<circle cx="${P + 4}" cy="${y - 4}" r="4" fill="${x.rodando ? C.azul : C.cinza}"/>` + txt(P + 16, y, corta(x.nome, 13, cw - 2 * P - 70), 13, C.texto) + txt(cw - P, y, x.estado, 12, C.apagado, 'end') })
  if (skills.length) {
    let x = P; const y = 50 + Math.max(1, subs.length) * 26 + 6
    for (const sk of skills.slice(0, 3)) { const w = larg(sk, 11) + 20; if (x + w > cw - P) break; a += `<rect x="${x}" y="${y}" width="${w}" height="24" rx="12" fill="${C.degrau}"/>` + txt(x + 10, y + 16, sk, 12, C.texto); x += w + 6 }
  }
  let b = txt(P, 32, t('Última correção', 'Last correction'), 12, C.apagado)
  lc.forEach((l, i) => { b += txt(P, 56 + i * 18, l, 13, lc.length && correcao ? C.texto : C.apagado) })
  const yd = 56 + lc.length * 18 + 16
  b += txt(P, yd, t('Última decisão', 'Last decision'), 12, C.apagado)
  ld.forEach((l, i) => { b += txt(P, yd + 24 + i * 18, l, 13, C.texto) })
  return { svg: par(W, H, a, b), h: H }
}
/** Linha do tempo dos últimos dias: chats como pontos (raio pelo tamanho) e commits como marcas âmbar. */
export function blocoLinhaTempo(W: number, agora: number, chats: { t: number; kb: number }[], commits: number[], dias = 6): Bloco {
  const H = 132, x0 = P + 8, x1 = W - P - 8, ini = new Date(agora); ini.setHours(0, 0, 0, 0)
  const inicio = ini.getTime() - (dias - 1) * 864e5, fim = ini.getTime() + 864e5
  const x = (t: number) => x0 + (x1 - x0) * (t - inicio) / (fim - inicio)
  let s = txt(P, 32, t('Linha do tempo do projeto', 'Project timeline'), 12, C.apagado) + txt(W - P, 32, t(`últimos ${dias} dias`, `last ${dias} days`), 12, C.apagado, 'end')
  s += `<circle cx="${P + 4}" cy="${H - 14}" r="3.5" fill="${C.cinza}"/>` + txt(P + 12, H - 10, 'chats', 12, C.apagado) + `<rect x="${P + 56}" y="${H - 19}" width="2" height="10" rx="1" fill="${C.ambar}"/>` + txt(P + 64, H - 10, 'commits', 12, C.apagado)
  const yl = 68
  s += `<rect x="${x0}" y="${yl}" width="${x1 - x0}" height="2" fill="${C.trilho}"/>`
  for (let i = 0; i < dias; i++) {
    const ti = inicio + i * 864e5, d = new Date(ti)
    s += `<rect x="${x(ti)}" y="${yl - 4}" width="1" height="10" fill="${C.filete}"/>` + txt(x(ti + 432e5), yl + 28, i === dias - 1 ? t('hoje', 'today') : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, 12, i === dias - 1 ? C.texto : C.apagado, 'middle')
  }
  for (const c of commits.filter(t => t >= inicio)) s += `<rect x="${x(c) - 1}" y="${yl - 22}" width="2" height="11" rx="1" fill="${C.ambar}" opacity=".85"/>`
  const mxkb = Math.max(1, ...chats.map(c => c.kb))
  chats.filter(c => c.t >= inicio).forEach((c, i) => { const r = 3.5 + 6.5 * Math.sqrt(c.kb / mxkb); s += `<circle cx="${x(c.t)}" cy="${yl + 1}" r="${r}" fill="${i === 0 ? C.azul : C.cinza}" stroke="${C.cartao}" stroke-width="1.5"/>` })
  return { svg: abre(W, H) + fundoCartao(W, H) + s + '</svg>', h: H }
}
