import type { Janela } from '../types'
import { CINCO, HORA, SEMANA, diaHora, duracao, hhmm } from './avisos'
import { t } from './idioma'
import type { Secoes } from './perfil'

// Modo expandido (fase 6). Fonte: protótipo caminho-ac (AC · expandida) e DESIGN.md (Medidores, Linha do tempo).
// O eixo é o tempo da janela, do início ao reset. Antes do agora: cinza #8a898b. Do agora até "dura até": âmbar
// de 35% a 60%. Depois: trilho (sem cota). Haste branca no agora, âmbar no "dura até", cinza no reset.

const FONTE = `'Anthropic Sans', -apple-system, system-ui, sans-serif`
const CINZA = '#a0a0a0'
const AGORA = '#ececec'
const AMBAR = '#f2b84b'

type Rotulo = { t: number; txt: string; cor?: string; ancora?: 'start' | 'middle' | 'end'; prioridade: number }

// Largura aproximada de um rótulo de 12 pt (Anthropic Sans: ~6,2 pt por caractere).
const largTexto = (s: string) => s.length * 6.2

export function linhaSvg(W: number, ini: number, fim: number, agora: number, acaba: number | undefined, divs: number[], rotulos: Rotulo[]): string {
  const passo = 6, n = Math.floor((W + 3) / passo), xt = (t: number) => (t - ini) / (fim - ini) * W
  const risco = acaba !== undefined && acaba < fim
  const xa = Math.max(1, Math.min(W - 1, xt(agora))), xf = xt(risco ? acaba! : fim)
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="30" viewBox="0 0 ${W} 30"><defs><linearGradient id="lt" x1="${xa}" x2="${xf}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${AMBAR}" stop-opacity=".35"/><stop offset="1" stop-color="${AMBAR}" stop-opacity=".6"/></linearGradient></defs>`
  const marcas = divs.map(xt)
  for (let i = 0; i < n; i++) {
    const x = i * passo, meio = x + 1.5
    const div = marcas.some(m => Math.abs(m - meio) < passo / 2)
    let fill = '#3b3a3b'
    if (meio < xa) fill = '#8a898b'
    else if (risco && meio < xf) fill = 'url(#lt)'
    s += `<rect x="${x}" y="${div ? 1 : 3}" width="3" height="${div ? 10 : 6}" rx="1.5" fill="${fill}"/>`
  }
  if (risco) s += `<rect x="${xf - 1}" y="0" width="2" height="12" rx="1" fill="${AMBAR}"/>`
  s += `<rect x="${W - 1.5}" y="0" width="1.5" height="12" rx=".75" fill="${CINZA}"/>`
  s += `<rect x="${xa - .75}" y="0" width="1.5" height="12" rx=".75" fill="${AGORA}"/>`
  // Rótulos 4 pt abaixo das marcas. Entram por prioridade e só se não encostam (8 pt de folga) num já posto.
  const postos: [number, number][] = []
  for (const r of [...rotulos].sort((a, b) => a.prioridade - b.prioridade)) {
    const x = r.t >= fim ? W : r.t <= ini ? 0 : xt(r.t)
    // A caixa estimada só serve para evitar encostar; o desenho usa a âncora real do SVG,
    // para o fim do texto bater na marca (reset, dura até) e o início no começo do eixo.
    let ancora = r.ancora ?? 'middle'
    const w = largTexto(r.txt)
    let a = ancora === 'start' ? x : ancora === 'end' ? x - w : x - w / 2
    if (a < 0) { a = 0; ancora = 'start' } else if (a + w > W) { a = W - w; ancora = 'end' }
    if (postos.some(([p, q]) => a < q + 8 && a + w > p - 8)) continue
    postos.push([a, a + w])
    const xd = ancora === 'start' ? Math.max(0, a) : ancora === 'end' ? Math.min(W, a + w) : x
    const anc = ancora === 'middle' ? 'middle' : ancora
    s += `<text x="${xd}" y="27" text-anchor="${anc}" fill="${r.cor ?? CINZA}" font-size="12" font-weight="400" font-family="${FONTE}">${r.txt}</text>`
  }
  return s + '</svg>'
}

// ---------- Linha do tempo (refeita em 13/11, pedido do autor: "não dá para entender os pontos") ----------
// Três trechos cheios, cada um com o nome em cima e os horários embaixo:
//   passou (cinza) · a cota dura (âmbar no risco, azul quando chega ao reset) · sem cota (hachura avermelhada).
// Sem amostra de ritmo, o trecho depois do agora fica neutro ("faltam X para o reset").
type Marca = { x: number; txt: string; cor: string; ancora: 'start' | 'middle' | 'end'; prioridade: number }
function rotulos(W: number, y: number, ms: Marca[]): string {
  const postos: [number, number][] = []
  let s = ''
  for (const m of [...ms].sort((a, b) => a.prioridade - b.prioridade)) {
    const w = largTexto(m.txt)
    let a = m.ancora === 'start' ? m.x : m.ancora === 'end' ? m.x - w : m.x - w / 2
    let anc = m.ancora
    if (a < 0) { a = 0; anc = 'start' } else if (a + w > W) { a = W - w; anc = 'end' }
    if (postos.some(([p, q]) => a < q + 10 && a + w > p - 10)) continue
    postos.push([a, a + w])
    const xd = anc === 'start' ? a : anc === 'end' ? a + w : m.x
    s += `<text x="${xd}" y="${y}" text-anchor="${anc}" fill="${m.cor}" font-size="12" font-weight="400" font-family="${FONTE}">${m.txt}</text>`
  }
  return s
}
export const ALTURA_TEMPO = 42
function tempoSvg(W: number, fracAgora: number, fracAcaba: number | undefined, modo: 'risco' | 'ok' | 'sem-amostra' | 'esgotado', topo: Marca[], base: Marca[]): string {
  const xa = Math.max(3, Math.min(W - 3, W * fracAgora))
  const xf = fracAcaba === undefined ? W : Math.max(xa + 4, Math.min(W, W * fracAcaba))
  const cor = modo === 'risco' ? AMBAR : '#3ea8ff'
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${ALTURA_TEMPO}" viewBox="0 0 ${W} ${ALTURA_TEMPO}"><defs><pattern id="hx" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#2f2e30"/><rect width="2" height="6" fill="#6a4f4b"/></pattern></defs>`
  const barra = (x: number, w: number, fill: string) => (w > 1 ? `<rect x="${x}" y="15" width="${w}" height="9" rx="3" fill="${fill}"/>` : '')
  s += barra(0, xa - 2, '#6f6e70')
  if (modo === 'sem-amostra') s += barra(xa + 1, W - xa - 1, '#3b3a3b')
  else if (modo === 'esgotado') s += barra(xa + 1, W - xa - 1, 'url(#hx)')
  else { s += barra(xa + 1, xf - xa - 2, cor); if (modo === 'risco') s += barra(xf + 1, W - xf - 1, 'url(#hx)') }
  s += `<rect x="${xa - 1}" y="13" width="2" height="13" rx="1" fill="${AGORA}"/>`
  return s + rotulos(W, 10, topo) + rotulos(W, 40, base) + '</svg>'
}

/** A linha do tempo das 5 horas e o apoio da faixa. */
export function faixaCinco(j: Janela | undefined, agora: number, W: number): { svg: string; apoio: string; destaque?: string } | undefined {
  if (!j?.reset) return undefined
  const fim = new Date(j.reset).getTime(), ini = fim - CINCO, fr = (t: number) => (t - ini) / CINCO
  const esgotado = j.pct >= 100, risco = !esgotado && !!j.acabaEm && j.acabaEm < fim
  const modo = esgotado ? 'esgotado' : !j.temAmostra ? 'sem-amostra' : risco ? 'risco' : 'ok'
  const topo: Marca[] = largTexto(t(`passou ${duracao(agora - ini)}`, `${duracao(agora - ini)} elapsed`)) + 8 < W * fr(agora) ? [{ x: 0, txt: t(`passou ${duracao(agora - ini)}`, `${duracao(agora - ini)} elapsed`), cor: '#9d9c9e', ancora: 'start', prioridade: 3 }] : []
  if (modo === 'risco') {
    topo.push({ x: W * fr(agora) + 6, txt: t(`cota dura mais ${duracao(j.acabaEm! - agora)}`, `quota lasts ${duracao(j.acabaEm! - agora)} more`), cor: AMBAR, ancora: 'start', prioridade: 1 })
    topo.push({ x: W, txt: t(`sem cota ${duracao(fim - j.acabaEm!)}`, `no quota ${duracao(fim - j.acabaEm!)}`), cor: '#c98a84', ancora: 'end', prioridade: 2 })
  } else if (modo === 'ok') topo.push({ x: W * fr(agora) + 6, txt: t('a cota dura até o reset', 'quota lasts until reset'), cor: '#8fdcff', ancora: 'start', prioridade: 1 })
  else if (modo === 'esgotado') topo.push({ x: W, txt: t(`sem cota até o reset, ${duracao(fim - agora)}`, `no quota until reset, ${duracao(fim - agora)}`), cor: '#c98a84', ancora: 'end', prioridade: 1 })
  const base: Marca[] = [
    { x: 0, txt: hhmm(new Date(ini)), cor: '#9d9c9e', ancora: 'start', prioridade: 4 },
    { x: W * fr(agora), txt: t(`agora ${hhmm(new Date(agora))}`, `now ${hhmm(new Date(agora))}`), cor: AGORA, ancora: 'middle', prioridade: 1 },
    { x: W, txt: `reset ${hhmm(new Date(fim))}`, cor: '#9d9c9e', ancora: 'end', prioridade: 3 },
  ]
  if (modo === 'risco') base.push({ x: W * fr(j.acabaEm!), txt: t(`acaba ${hhmm(new Date(j.acabaEm!))}`, `ends ${hhmm(new Date(j.acabaEm!))}`), cor: AMBAR, ancora: 'middle', prioridade: 2 })
  const apoio = esgotado ? t(`esgotado · volta às ${hhmm(new Date(fim))}`, `used up · back at ${hhmm(new Date(fim))}`)
    : risco ? t(`${duracao(fim - j.acabaEm!)} antes do reset`, `${duracao(fim - j.acabaEm!)} before reset`)
    : j.temAmostra ? t(`no ritmo atual, sobram ${j.sobraNoReset}% no reset`, `at this pace, ${j.sobraNoReset}% left at reset`)
    : t(`sem previsão ainda · faltam ${duracao(fim - agora)} para o reset`, `no forecast yet · ${duracao(fim - agora)} to reset`)
  return { svg: tempoSvg(W, fr(agora), risco ? fr(j.acabaEm!) : undefined, modo, topo, base), apoio, destaque: risco ? t(`acaba às ${hhmm(new Date(j.acabaEm!))}`, `ends at ${hhmm(new Date(j.acabaEm!))}`) : undefined }
}

/** A linha do tempo da semana: horários em dia e hora cheia. */
export function faixaSemana(j: Janela | undefined, agora: number, W: number): { svg: string; apoio: string; destaque?: string } | undefined {
  if (!j?.reset) return undefined
  const fim = new Date(j.reset).getTime(), ini = fim - SEMANA, fr = (t: number) => (t - ini) / SEMANA
  const esgotado = j.pct >= 100, risco = !esgotado && !!j.acabaEm && j.acabaEm < fim
  const modo = esgotado ? 'esgotado' : !j.temAmostra ? 'sem-amostra' : risco ? 'risco' : 'ok'
  const topo: Marca[] = largTexto(t(`passou ${duracao(agora - ini)}`, `${duracao(agora - ini)} elapsed`)) + 8 < W * fr(agora) ? [{ x: 0, txt: t(`passou ${duracao(agora - ini)}`, `${duracao(agora - ini)} elapsed`), cor: '#9d9c9e', ancora: 'start', prioridade: 3 }] : []
  if (modo === 'risco') {
    topo.push({ x: W * fr(agora) + 6, txt: t(`cota dura mais ${duracao(j.acabaEm! - agora)}`, `quota lasts ${duracao(j.acabaEm! - agora)} more`), cor: AMBAR, ancora: 'start', prioridade: 1 })
    topo.push({ x: W, txt: t(`sem cota ${duracao(fim - j.acabaEm!)}`, `no quota ${duracao(fim - j.acabaEm!)}`), cor: '#c98a84', ancora: 'end', prioridade: 2 })
  } else if (modo === 'ok') topo.push({ x: W * fr(agora) + 6, txt: t('a cota dura até o reset', 'quota lasts until reset'), cor: '#8fdcff', ancora: 'start', prioridade: 1 })
  else if (modo === 'esgotado') topo.push({ x: W, txt: t(`sem cota até o reset, ${duracao(fim - agora)}`, `no quota until reset, ${duracao(fim - agora)}`), cor: '#c98a84', ancora: 'end', prioridade: 1 })
  const base: Marca[] = [
    { x: 0, txt: diaHora(new Date(ini)), cor: '#9d9c9e', ancora: 'start', prioridade: 4 },
    { x: W * fr(agora), txt: t(`agora, ${diaHora(new Date(agora))}`, `now, ${diaHora(new Date(agora))}`), cor: AGORA, ancora: 'middle', prioridade: 1 },
    { x: W, txt: `reset ${diaHora(new Date(fim))}`, cor: '#9d9c9e', ancora: 'end', prioridade: 3 },
  ]
  if (modo === 'risco') base.push({ x: W * fr(j.acabaEm!), txt: t(`acaba ${diaHora(new Date(j.acabaEm!))}`, `ends ${diaHora(new Date(j.acabaEm!))}`), cor: AMBAR, ancora: 'middle', prioridade: 2 })
  const apoio = esgotado ? t(`esgotado · volta ${diaHora(new Date(fim))}`, `used up · back ${diaHora(new Date(fim))}`)
    : risco ? t(`${duracao(fim - j.acabaEm!)} antes do reset`, `${duracao(fim - j.acabaEm!)} before reset`)
    : j.temAmostra ? t(`no ritmo atual, sobram ${j.sobraNoReset}% no reset`, `at this pace, ${j.sobraNoReset}% left at reset`)
    : t(`sem previsão ainda · faltam ${duracao(fim - agora)} para o reset`, `no forecast yet · ${duracao(fim - agora)} to reset`)
  return { svg: tempoSvg(W, fr(agora), risco ? fr(j.acabaEm!) : undefined, modo, topo, base), apoio, destaque: risco ? t(`acaba ${diaHora(new Date(j.acabaEm!))}`, `ends ${diaHora(new Date(j.acabaEm!))}`) : undefined }
}

/** Espaço vertical exato em pt (o Box do app mede em células), com o filete de 1 pt #333234 no meio, se pedido. */
export function espaco(W: number, h: number, filete = false, yFilete?: number): string {
  const meio = yFilete ?? Math.floor(h / 2)
  // Um SVG vazio não é desenhado pelo app: o fundo vai pintado na cor da barra.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}"><rect width="${W}" height="${h}" fill="#252425"/>${filete ? `<rect y="${meio}" width="${W}" height="1" fill="#333234"/>` : ''}</svg>`
}

/** Fase do PROGRESSO.md: posição do primeiro item não feito da lista "## Fases" ("7 de 9 · Modo expandido"). */
const comeca = (nome: string) => new RegExp(`^${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i')
export function faseDe(texto: string, sx: Secoes): string | undefined {
  const sec = texto.split(/^## /m).find(b => comeca(sx.fases).test(b))
  if (!sec) {
    // PROGRESSO no modelo novo (sem lista de fases): a primeira linha de "## Estado", curta.
    const est = texto.split(/^## /m).find(b => comeca(sx.estado).test(b))
    const l = est?.split('\n').slice(1).map(x => x.trim().replace(/^[-*]\s+/, '').replace(/\*\*|`/g, '')).find(Boolean)
    if (!l) return undefined
    const f = (l.split(/(?<=[.;:])\s/)[0] ?? l).replace(/[.;:]$/, '')
    return f.length > 36 ? f.slice(0, 34).replace(/[\s,]+\S*$/, '') + '…' : f
  }
  const itens = [...sec.matchAll(/^- \[( |x)\] (.+)$/gm)]
  if (!itens.length) return undefined
  const i = itens.findIndex(m => m[1] === ' ')
  if (i < 0) return t(`${itens.length} de ${itens.length} · tudo feito`, `${itens.length} of ${itens.length} · all done`)
  const nome = (itens[i]?.[2] ?? '').replace(/^\d+\.\s*/, '').replace(/\s*\(.*\)\s*$/, '').trim()
  return t(`${i + 1} de ${itens.length} · ${nome}`, `${i + 1} of ${itens.length} · ${nome}`)
}

/** Primeira frase de "## Próximo passo" do PROGRESSO.md, sem marcação. */
export function proximoDe(texto: string, sx: Secoes): string | undefined {
  const sec = texto.split(/^## /m).find(b => comeca(sx.proximo).test(b))
  if (!sec) return undefined
  // Pula rótulos ("**Agora (fase 7):**") e pega o primeiro passo de verdade (item de lista ou frase).
  const limpar = (l: string) => l.replace(/^(\d+\.|[-*])\s+/, '').replace(/\*\*|`|_/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()
  const linhas = sec.split('\n').slice(1).map(l => l.trim()).filter(l => l && !l.startsWith('#'))
  for (const bruta of linhas) {
    if (/^0\.\s/.test(bruta)) continue
    let l = limpar(bruta)
    const rotulo = l.match(/^[^:]{1,40}:\s*(.*)$/)
    if (rotulo) l = (rotulo[1] ?? '').trim()
    if (!l) continue
    const frase = (l.split(/(?<=[.;])\s/)[0] ?? l).replace(/[.;:]$/, '')
    return frase.length > 160 ? frase.slice(0, 158).replace(/[\s,]+\S*$/, '') + '…' : frase
  }
  return undefined
}
/** Linha "Conectores: …" do topo do PROGRESSO.md. */
export function conectoresDe(texto: string): string | undefined {
  return texto.match(/^Conectores:\s*(.+)$/m)?.[1]?.trim()
}
/** Tempo relativo curto para a lista de avisos: "agora", "12 min", "2 h", "ontem", "3 d". */
export function haQuanto(ms: number): string {
  const min = Math.round(ms / 60e3)
  if (min < 1) return t('agora', 'now')
  if (min < 60) return `${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? t('ontem', 'yesterday') : `${d} d`
}

/** Nome do projeto: o título "# PROGRESSO: nome" (ou "# Progress: nome", com o nome do arquivo do perfil), senão nada. */
export function nomeDe(texto: string, arquivo = 'PROGRESSO.md'): string | undefined {
  const base = arquivo.replace(/\.[^.]+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return texto.match(new RegExp(`^#\\s*(?:progresso|progress|${base})\\s*[:·-]\\s*(.+)$`, 'im'))?.[1]?.trim()
}
/** Primeira data dd/mm que aparece no PROGRESSO.md (o primeiro registro do projeto). */
export function desdeDe(texto: string): string | undefined {
  const ds = [...texto.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)].map(m => ({ d: +m[1]!, mo: +m[2]! })).filter(x => x.d <= 31 && x.mo <= 12)
  if (!ds.length) return undefined
  ds.sort((a, b) => a.mo - b.mo || a.d - b.d)
  return `${String(ds[0]!.d).padStart(2, '0')}/${String(ds[0]!.mo).padStart(2, '0')}`
}
/** Primeira linha de "## Estado", sem marcação (o que está acontecendo no projeto). */
export function estadoDe(texto: string, sx: Secoes): string | undefined {
  const est = texto.split(/^## /m).find(b => comeca(sx.estado).test(b))
  return est?.split('\n').slice(1).map(x => x.trim().replace(/^[-*]\s+/, '').replace(/\*\*|`/g, '')).find(Boolean)
}
/** Primeira linha do PROGRESSO (Kit: … | Roteiro: … | Caminho: …) como pares. */
export function cabecalhoDe(texto: string): [string, string][] {
  const l = texto.split('\n')[0] ?? ''
  if (!/kit\s*:/i.test(l)) return []
  return l.split('|').map(p => p.split(':').map(x => x.trim())).filter(p => p.length >= 2 && p[0] && p[1]).map(p => [p[0]!, p.slice(1).join(':')] as [string, string])
}
/** Itens de uma seção "## Nome" (bullets), sem marcação. */
export function itensDe(texto: string, secao: string): string[] {
  const b = texto.split(/^## /m).find(x => comeca(secao).test(x))
  return (b?.split('\n').slice(1) ?? []).filter(l => /^\s*[-*]\s+/.test(l)).map(l => l.replace(/^\s*[-*]\s+/, '').replace(/\*\*|`/g, '').trim())
}
