import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Ajustes, Amostra, Aviso, Esforco, Fluxo, Humor, Janela, Leitura, NaTela, Sessao, Stack, Vivo } from '../types'
import { CINCO, HORA, REGRAS, REGRAS_FLUXO, SEMANA, fluxoCandidato, diaHora, duracao, estado, exemplo, hhmm, mil, passado, regras } from './avisos'
import type { Candidato, Estado } from './avisos'
import { blocoAneis, blocoLinhaTempo, blocoProximaAtividade, blocoQuatro, blocoQuemRegistro, blocoTopoV7 } from './painel'
import { blocoChaves, blocoLista } from './painel'
import { blocoAtividade, blocoChats, blocoGrafico, blocoPilulas, blocoProjetoTopo, blocoQuem, blocoTarefa, blocoTiles } from './painel'
import { blocoDuo, blocoVazio, blocoMetricas, blocoProjeto, blocoResposta, blocoTempo, seloAoVivo } from './painel'
import { abasSvg, barra as barraD, C as CD, cartao as cartaoD, chips, corta, filas, larg, txt } from './dash'
import { cabecalhoDe, desdeDe, estadoDe, itensDe, nomeDe } from './expandida'
import { ALTURA_TEMPO, conectoresDe, espaco, faixaCinco, faixaSemana, faseDe, haQuanto, proximoDe } from './expandida'
import { ehPt, n as plural, t } from './idioma'
import { aprova, atual as perfilAtual, carregar, claudeDir, corrige, fluxo as fluxoPerfil, homeDir, ignorada, recarregarSeMudou } from './perfil'

// Barra do Tino. Fonte da verdade visual: docs/DESIGN.md.
// Fase 4 (aprovada): compacta de uma linha. Tino 44 pt · três blocos iguais (Contexto, 5 horas, Semana)
// com filete entre eles · expandir e painel. Cada bloco: nome com o reset + número; régua + previsão.
// Fase 5: avisos. O mais grave ocupa a barra por 8 s (Tino no humor do aviso, título, apoio, relógio,
// Dispensar e a ação); depois volta à compacta e fica no selo como não lido. Clique no Tino reabre.
const medida = atom({ plugin: 'tino', key: 'medida' } as const, null as Leitura | null)
const aberto = atom({ plugin: 'tino', key: 'aberto' } as const, false)
const avisos = atom({ plugin: 'tino', key: 'avisos' } as const, [] as Aviso[])
const naTela = atom({ plugin: 'tino', key: 'naTela' } as const, null as NaTela)
const ativos = atom({ plugin: 'tino', key: 'ativos' } as const, [] as string[])
const inicio = atom({ plugin: 'tino', key: 'inicio' } as const, 0)
const esforco = atom({ plugin: 'tino', key: 'esforco' } as const, null as Esforco)
const stack = atom({ plugin: 'tino', key: 'stack' } as const, { fase: null, proximo: null, conectores: null, subagentes: 0 } as Stack)
const silencio = atom({ plugin: 'tino', key: 'silencio' } as const, false)
const aba = atom({ plugin: 'tino', key: 'aba' } as const, 'agora')
const cwdAtom = atom({ plugin: 'tino', key: 'cwd' } as const, '')
const AJ0: Ajustes = { avisosLimites: true, avisosContexto: true, avisosFluxo: true, avisosSessao: true, tempoAviso: 8, limiarCtx: 70, animacao: true }
const ajustes = atom({ plugin: 'tino', key: 'ajustes' } as const, AJ0)
const abaTempo = atom({ plugin: 'tino', key: 'abaTempo' } as const, 0)
const sessao = atom({ plugin: 'tino', key: 'sessao' } as const, { turnoInicio: 0, duracoes: [], respostas: 0, ferramentas: {}, ultimaFerramenta: '', skills: [], ultimaSkill: '', conectores: [], modelo: '', esforco: '', marcas: [] } as Sessao)
const lista = atom({ plugin: 'tino', key: 'lista' } as const, false)
const vivo = atom({ plugin: 'tino', key: 'vivo' } as const, { ultimoTurno: 0, felizAte: 0, tique: 0 } as Vivo)
const fluxo = atom({ plugin: 'tino', key: 'fluxo' } as const, { aprovacao: 0, correcao: 0, revisor: 0 } as Fluxo)

const PAINEL = 'tino-painel'
const BARRA = '#252425'
const TRILHO = '#3b3a3b'
const FILETE = '#333234'
const TEXTO = '#ececec'
const ATENCAO = '#f2b84b'
const CRITICO = '#d93b30'
const AZUL: [string, string] = ['#8fdcff', '#1a6fe6']
const AMBAR: [string, string] = ['#f7d08a', '#f2b84b']
const DURACAO_AVISO = 8

// ---------- Tino (mesmo desenho de protótipo tino-humores, aprovado) ----------
const HUMOR: Record<Humor, { tampa?: number; incl?: number; pupila?: [number, number, number]; fechado?: boolean; boca: string }> = {
  tranquilo: { tampa: .5, incl: 0, pupila: [5, 4, 7], boca: 'sorriso' },
  atento: { tampa: .12, incl: 0, pupila: [0, -1, 8], boca: 'reta' },
  preocupado: { tampa: .36, incl: 12, pupila: [0, 5, 5.5], boca: 'onda' },
  alarmado: { tampa: 0, incl: 0, pupila: [0, 0, 4], boca: 'o' },
  feliz: { fechado: true, boca: 'riso' },
  trabalhando: { tampa: .3, incl: 0, pupila: [-6, 8, 7], boca: 'inclinada' },
  sonolento: { tampa: .86, incl: 0, pupila: [2, 9, 7], boca: 'pequena' },
  entediado: { tampa: .52, incl: 0, pupila: [-7, 3, 6], boca: 'reta' },
  dormindo: { fechado: true, boca: 'pequena' },
}
const PT = '#0b0e14'
const BOCA: Record<string, string> = {
  sorriso: `<path d="M50 96q7 5 15 -1" fill="none" stroke="${PT}" stroke-width="3.6" stroke-linecap="round"/>`,
  riso: `<path d="M44 92q13 12 26 0" fill="none" stroke="${PT}" stroke-width="4" stroke-linecap="round"/>`,
  reta: `<path d="M50 97h14" stroke="${PT}" stroke-width="3.6" stroke-linecap="round"/>`,
  onda: `<path d="M46 99q5.5 -5 11 0t11 0" fill="none" stroke="${PT}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  o: `<ellipse cx="57" cy="98" rx="4.6" ry="5.8" fill="none" stroke="${PT}" stroke-width="3.4"/>`,
  inclinada: `<path d="M50 98L64 95" stroke="${PT}" stroke-width="3.6" stroke-linecap="round"/>`,
  pequena: `<path d="M52 97q5 2.4 10 0" fill="none" stroke="${PT}" stroke-width="3.4" stroke-linecap="round"/>`,
}
// Desenhado em 44 × 44 pt (o ícone ocupa a caixa toda; o selo fica dentro dela, sobre o canto do céu).
// Vivo (correção do autor, 13/11): o corpo respira de leve, os olhos piscam raro (a cada 6 s) e, quando o humor muda,
// o desenho novo nasce de olho fechado e abre em 180 ms (a piscada da troca, DESIGN.md, Motion). `olhando` é o Tino
// quando o mouse passa por cima: olhos bem abertos, pupila grande no centro e sorriso. Tudo para com "reduzir movimento".
const VIVO_CSS = `<style>
/* Correção do autor (13/11): movimento natural, sem saltos. Regras:
   - as animações contínuas ficam nos grupos internos (.salto, .inclina, .corpo, .pup) e nunca são desligadas;
   - o hover só muda grupos externos sem animação (.h-ergue, .h-inclina, .h-pup), sempre por transição;
   - a piscada lenta de troca de humor só roda quando o humor muda (.entra). */
.salto,.h-ergue,.corpo{transform-origin:60px 120px}
.inclina,.h-inclina{transform-origin:60px 112px}
.pup,.h-pup{transform-box:fill-box;transform-origin:center}
.inclina{animation:inclina 16s cubic-bezier(.45,0,.55,1) infinite}
.corpo{animation:respira 4.8s cubic-bezier(.45,0,.55,1) infinite}
.lid{transform:translateY(-31px);animation:pisca 11s 2s infinite}
.entra .lid{animation:abre .42s cubic-bezier(.33,1,.68,1) both,pisca 11s 2.4s infinite}
.entra .boca-in{animation:aparece .45s cubic-bezier(.33,1,.68,1) both}
@keyframes respira{0%,100%{transform:scale(1,1) translateY(0)}50%{transform:scale(1.012,.99) translateY(.8px)}}
@keyframes inclina{0%,40%,100%{transform:rotate(0)}52%,62%{transform:rotate(-2.5deg)}74%,84%{transform:rotate(2deg)}}
@keyframes olha{0%,30%,100%{transform:translate(0,0)}38%,52%{transform:translate(-3.5px,0)}60%,72%{transform:translate(3px,-.5px)}80%{transform:translate(0,0)}}
@keyframes abre{0%,25%{transform:translateY(0)}100%{transform:translateY(-31px)}}
@keyframes pisca{0%,44%,48%,90%,100%{transform:translateY(-31px)}46%{transform:translateY(0)}92%,93%{transform:translateY(0)}95%{transform:translateY(-31px)}97%{transform:translateY(0)}}
@keyframes confere{0%,35%,100%{transform:translate(0,0)}45%,62%{transform:translate(2.5px,2.5px)}72%{transform:translate(0,0)}}
@keyframes espiaRapida{0%,70%,100%{transform:translate(0,0)}74%,80%{transform:translate(3px,1px)}84%{transform:translate(0,0)}}
@keyframes vaga{0%,100%{transform:translate(-2px,1px)}50%{transform:translate(2.5px,1.5px)}}
@keyframes deriva{0%,100%{transform:translate(0,1px)}50%{transform:translate(1.5px,2px)}}
@keyframes olhaA{0%,30%,100%{transform:translate(0,0)}38%,52%{transform:translate(-3.5px,0)}60%,72%{transform:translate(3px,-.5px)}80%{transform:translate(0,0)}}
@keyframes olhaB{0%,25%,100%{transform:translate(0,0)}33%,45%{transform:translate(2px,-3px)}55%,66%{transform:translate(-2.5px,1px)}75%{transform:translate(0,0)}}
@keyframes olhaC{0%,40%,100%{transform:translate(0,0)}46%,64%{transform:translate(4px,.5px)}70%{transform:translate(0,0)}82%,88%{transform:translate(-2px,-1.5px)}94%{transform:translate(0,0)}}
.semi{animation:semi 23s cubic-bezier(.45,0,.55,1) infinite}
@keyframes semi{0%,78%,100%{transform:translateY(0)}83%,90%{transform:translateY(3px)}}
.espia{animation:espia 29s cubic-bezier(.45,0,.55,1) infinite;transform-origin:60px 112px}
@keyframes espia{0%,82%,100%{transform:translate(0,0) rotate(0)}86%,93%{transform:translate(1.5px,0) rotate(3deg)}}
.h-dormindo .semi,.h-dormindo .espia,.h-alarmado .espia,.h-alarmado .semi,.h-feliz .semi{animation:none}
.h-entediado .pup{animation-duration:14s !important}.h-sonolento .pup{animation-duration:16s !important}
@keyframes aparece{from{opacity:0}to{opacity:1}}
.h-trabalhando .corpo{animation-duration:3s}
@keyframes le{0%,100%{transform:translate(-2px,1.5px)}50%{transform:translate(2.5px,1.5px)}}
.h-entediado .inclina{animation-duration:22s}
.h-entediado .corpo{animation:suspiro 7s cubic-bezier(.45,0,.55,1) infinite}
@keyframes suspiro{0%,70%,100%{transform:scale(1,1)}82%{transform:scale(1.02,.975) translateY(1.5px)}}
.h-dormindo .inclina{animation:none}
.h-dormindo .corpo{animation-duration:6.5s}
.zz text{animation:zz 4s cubic-bezier(.33,1,.68,1) infinite;opacity:0}
.zz .z2{animation-delay:2s}
@keyframes zz{0%{opacity:0;transform:translate(0,4px)}30%{opacity:.85}100%{opacity:0;transform:translate(4px,-8px)}}
.h-feliz .salto{animation:pulinho 3.2s cubic-bezier(.33,1,.68,1) infinite}
@keyframes pulinho{0%,70%,100%{transform:translateY(0)}80%{transform:translateY(-3px)}90%{transform:translateY(0)}}
.h-alarmado .corpo{animation-duration:2.2s}
/* Hover: ergue um pouco, inclina, abre os olhos, pupila maior e sorriso, tudo por transição de 350 ms. */
.h-ergue,.h-inclina,.h-pup,.tampa,.boca,.boca-h{transition:transform .35s cubic-bezier(.33,1,.68,1),opacity .3s cubic-bezier(.33,1,.68,1)}
.boca-h{opacity:0}
svg:hover .h-ergue{transform:translateY(-2px)}
svg:hover .h-inclina{transform:rotate(-3deg)}
svg:hover .h-pup{transform:scale(1.12)}
svg:hover .tampa{transform:translateY(-14px)}
svg:hover .boca{opacity:0}
svg:hover .boca-h{opacity:1}
@media (prefers-reduced-motion:reduce){.salto,.inclina,.corpo,.lid,.pup,.boca-in,.zz text{animation:none}.h-ergue,.h-inclina,.h-pup,.tampa,.boca,.boca-h{transition:none}}
</style>`
// Ajuste 'Animação do Tino', lido a cada desenho (ver os ui.render).
let animar = true
// Último humor desenhado por lugar: a entrada (piscada lenta) só roda quando o humor muda, não a cada redesenho.
const ultimoHumor: Record<string, string> = {}
// Cor da nuvem por humor (topo, meio, base do degradê). A troca entre cores é animada a partir da cor anterior.
const COR: Record<string, [string, string, string]> = {
  tranquilo: ['#00baf3', '#00a9f5', '#008ff7'],
  atento: ['#4fd2ff', '#22baf6', '#0a9cf0'],
  trabalhando: ['#3cb6ff', '#2392f5', '#1a6fe6'],
  feliz: ['#4fdcb4', '#25c296', '#10a57e'],
  preocupado: ['#ffcf6a', '#f7b24a', '#ee942c'],
  alarmado: ['#ff8a78', '#f2604f', '#dd4236'],
  entediado: ['#8fb4cc', '#7298b3', '#587d99'],
  sonolento: ['#6f8fc8', '#5674b0', '#3c5893'],
  dormindo: ['#6283c0', '#4a67a6', '#33508f'],
}
// Variação: a cada troca de humor o Tino sorteia um jeito de olhar e fases diferentes para cada gesto,
// e os gestos têm durações que não se dividem entre si, então a combinação quase nunca se repete.
type Jeito = { olhar: 'olhaA' | 'olhaB' | 'olhaC'; f1: number; f2: number; f3: number; f4: number }
const jeito: Record<string, Jeito> = {}
const sorteia = (): Jeito => ({ olhar: (['olhaA', 'olhaB', 'olhaC'] as const)[Math.floor(Math.random() * 3)]!, f1: Math.random() * 11, f2: Math.random() * 17, f3: Math.random() * 23, f4: Math.random() * 29 })
// Olhar por humor: o jeito sorteado só vale para quem está à vontade (tranquilo); os outros olham com intenção.
const olharDe = (humor: string, j: Jeito) =>
  humor === 'trabalhando' ? 'le' : humor === 'atento' ? 'olhaC' : humor === 'preocupado' ? 'confere' : humor === 'alarmado' ? 'espiaRapida'
  : humor === 'entediado' ? 'vaga' : humor === 'sonolento' ? 'deriva' : humor === 'dormindo' || humor === 'feliz' ? 'none' : j.olhar
export function tinoSvg(humor: Humor, selo: number, olhando = false, lugar = 'barra'): string {
  const anterior = ultimoHumor[lugar]
  const entra = anterior !== undefined && anterior !== humor
  ultimoHumor[lugar] = humor
  if (entra || !jeito[lugar]) jeito[lugar] = sorteia()
  const j = jeito[lugar]!
  const cor = COR[humor] ?? COR.tranquilo!, corAntes = entra ? (COR[anterior!] ?? cor) : cor
  // Degradê da nuvem: com troca de humor, cada parada anima da cor anterior para a nova (600 ms, SMIL).
  const parada = (off: string, i: 0 | 1 | 2) => `<stop offset="${off}" stop-color="${cor[i]}">${entra && animar ? `<animate attributeName="stop-color" from="${corAntes[i]}" to="${cor[i]}" dur=".6s" fill="freeze" calcMode="spline" keySplines=".33 1 .68 1" keyTimes="0;1"/>` : ''}</stop>`
  const varCss = animar ? `<style>.pup{animation:${olharDe(humor, j)} ${10 + (j.f1 % 3)}s cubic-bezier(.45,0,.55,1) -${j.f1.toFixed(1)}s infinite}.inclina{animation-delay:-${j.f2.toFixed(1)}s}.lid{animation-delay:${(2 + j.f1 % 4).toFixed(1)}s}.semi{animation-delay:-${j.f3.toFixed(1)}s}.espia{animation-delay:-${j.f4.toFixed(1)}s}</style>` : ''
  const h = olhando ? { tampa: .06, incl: 0, pupila: [0, 1, 8.6] as [number, number, number], boca: 'riso' } : HUMOR[humor]
  const R = 14.5, olhos = [{ cx: 49, cy: 71 }, { cx: 77, cy: 69 }]
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="44" height="44" class="h-${olhando ? 'olhando' : humor}${entra ? ' entra' : ''}">${animar ? VIVO_CSS : ''}${varCss}<defs>
<linearGradient id="c" gradientUnits="userSpaceOnUse" x1="0" y1="26" x2="0" y2="120">${parada('0', 0)}${parada('.55', 1)}${parada('1', 2)}</linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a3b"/><stop offset="1" stop-color="#222122"/></linearGradient>
<clipPath id="q"><rect width="120" height="120" rx="28"/></clipPath>
${olhos.map((o, i) => `<clipPath id="o${i}"><circle cx="${o.cx}" cy="${o.cy}" r="${R}"/></clipPath>`).join('')}
</defs><g clip-path="url(#q)"><rect width="120" height="120" fill="url(#f)"/><g class="h-ergue"><g class="salto"><g class="h-inclina"><g class="inclina"><g class="espia"><g class="corpo">
<g fill="url(#c)"><circle cx="20" cy="62" r="24"/><circle cx="62" cy="52" r="26"/><circle cx="102" cy="60" r="23"/><circle cx="-6" cy="72" r="20"/><circle cx="126" cy="70" r="20"/><rect x="-18" y="60" width="156" height="84"/></g>`
  olhos.forEach((o, i) => {
    if (h.fechado && humor === 'dormindo') { s += `<path d="M${o.cx - 12} ${o.cy}q12 9 24 0" fill="none" stroke="${PT}" stroke-width="4.2" stroke-linecap="round"/>`; return }
    if (h.fechado) { s += `<path d="M${o.cx - 12} ${o.cy + 4}q12 -15 24 0" fill="none" stroke="${PT}" stroke-width="4.2" stroke-linecap="round"/>`; return }
    const [dx, dy, pr] = h.pupila!, px = o.cx + dx, py = o.cy + dy, topo = o.cy - R, ly = topo + 2 * R * h.tampa!
    const k = (i === 0 ? 1 : -1) * h.incl! * .5, yE = ly + k, yD = ly - k
    s += `<g clip-path="url(#o${i})"><circle cx="${o.cx}" cy="${o.cy}" r="${h.tampa! >= .8 ? R - 1.2 : R}" fill="#fcfdff"/><g class="h-pup"><g class="pup"><circle cx="${px}" cy="${py}" r="${pr}" fill="${PT}"/><circle cx="${px - pr * .35}" cy="${py - pr * .4}" r="2.2" fill="#fff"/></g></g>`
    if (h.tampa! > 0) s += `<g class="tampa"><g class="semi"><path d="M${o.cx - R - 1} ${topo - 1}H${o.cx + R + 1}V${yD}L${o.cx - R - 1} ${yE}Z" fill="url(#c)"/><line x1="${o.cx - R - 1}" y1="${yE}" x2="${o.cx + R + 1}" y2="${yD}" stroke="${PT}" stroke-width="3.4"/></g></g>`
    // Pálpebra da piscada: cobre o olho inteiro quando desce (a mesma cor da nuvem, com a linha preta embaixo).
    s += `<g class="lid"><rect x="${o.cx - R - 1}" y="${topo - 2}" width="${2 * R + 2}" height="${2 * R + 2}" fill="url(#c)"/><line x1="${o.cx - R - 1}" y1="${topo + 2 * R - 1.7}" x2="${o.cx + R + 1}" y2="${topo + 2 * R - 1.7}" stroke="${PT}" stroke-width="3.4"/></g>`
    if (h.tampa! >= .8) { const w = Math.sqrt(R * R - (ly - o.cy) ** 2); s += `</g><path d="M${o.cx - w} ${ly}A${R} ${R} 0 0 0 ${o.cx + w} ${ly}" fill="none" stroke="${PT}" stroke-width="3.4" stroke-linecap="round"/>` }
    else s += `</g><circle cx="${o.cx}" cy="${o.cy}" r="${R}" fill="none" stroke="${PT}" stroke-width="3.4"/>`
  })
  if (humor === 'dormindo') s += `<g class="zz" font-family="-apple-system, system-ui, sans-serif" font-weight="700" fill="#fcfdff"><text x="88" y="40" font-size="20">z</text><text x="100" y="24" font-size="14" class="z2">z</text></g>`
  s += `<g class="boca-in"><g class="boca">${BOCA[h.boca]}</g><g class="boca-h">${BOCA.riso}</g></g>` + `</g></g></g></g></g></g></g><rect x=".75" y=".75" width="118.5" height="118.5" rx="27.25" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="1.5"/>`
  // Selo: 18 pt de diâmetro com o anel (escala 120 u / 44 pt), anel de 2,5 pt na cor da barra, número em 12 pt semibold.
  if (selo > 0) s += `<circle cx="95.5" cy="24.5" r="21.1" fill="${CRITICO}" stroke="${BARRA}" stroke-width="6.8"/><text x="95.5" y="35.6" text-anchor="middle" font-family="-apple-system, system-ui, sans-serif" font-size="32.7" font-weight="600" fill="#fff">${selo > 9 ? '9+' : selo}</text>`
  return s + '</svg>'
}

// ---------- Régua (A): traço 3 × 8 pt, passo 6 pt; haste branca = tempo já passado ----------
export function regua(pct: number, larg: number, cor: [string, string], tempo?: number): string {
  const passo = 6, n = Math.floor((larg + 3) / passo), cheios = Math.round(n * Math.min(100, pct) / 100)
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${larg}" height="12" viewBox="0 0 ${larg} 12"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="${larg}"><stop offset="0" stop-color="${cor[0]}"/><stop offset="1" stop-color="${cor[1]}"/></linearGradient></defs>`
  for (let i = 0; i < n; i++) s += `<rect x="${i * passo}" y="2" width="3" height="8" rx="1.5" fill="${i < cheios ? 'url(#g)' : TRILHO}"/>`
  if (tempo !== undefined) {
    // A haste fica sempre entre dois traços.
    const i = Math.max(1, Math.min(n - 1, Math.round(n * tempo / 100))), x = i * passo - 1.5
    s += `<rect x="${x - .75}" y="0" width="1.5" height="12" rx=".75" fill="${TEXTO}"/>`
  }
  return s + '</svg>'
}
// Relógio do aviso: 8 traços que apagam um por segundo, da direita para a esquerda.
// Acesos na cor do estado do aviso (cinza claro, âmbar no risco, vermelho só no esgotado); apagados em #4a494b (2:1 sobre a barra).
export function relogio(apagados: number, cor: string): string {
  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="45" height="8" viewBox="0 0 45 8">'
  for (let i = 0; i < 8; i++) s += `<rect x="${i * 6}" y="0" width="3" height="8" rx="1.5" fill="${i < 8 - apagados ? cor : '#4a494b'}"/>`
  return s + '</svg>'
}
export const filete = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="28" viewBox="0 0 1 28"><rect width="1" height="28" fill="${FILETE}"/></svg>`
const ICONE: Record<string, string> = {
  abrir: '<path d="M4 10l4-4 4 4"/>',
  fechar: '<path d="M4 6l4 4 4-4"/>',
  painel: '<rect x="2.5" y="3" width="11" height="10" rx="2"/><path d="M9.5 3v10"/>',
  sino: '<path d="M4 11V7.2a4 4 0 018 0V11l1 1.4H3z"/><path d="M6.6 14.2h2.8"/>',
}
// Ícone de 16 pt centrado numa área de toque de 44 pt (o Box do app mede em células; o tamanho em pt fica no SVG).
const iconeSino = (n: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="-14 -14 44 44" fill="none" stroke="${n ? '#ececec' : '#b5b5b5'}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONE.sino}${n ? `<circle cx="13" cy="2.5" r="5.5" fill="#f2b84b" stroke="#252425" stroke-width="2"/><text x="13" y="5.4" text-anchor="middle" font-size="8" font-weight="700" fill="#191919" stroke="none" font-family="-apple-system, sans-serif">${n > 9 ? '9+' : n}</text>` : ''}</svg>`
export const icone = (n: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="-14 -14 44 44" fill="none" stroke="#b5b5b5" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONE[n]}</svg>`

// ---------- Ritmo: compara com uma amostra antiga o bastante (5 horas: 15 a 90 min; semana: 6 a 48 h) ----------
async function janela($: EngineInterface, chave: string, pct: number, reset: string | undefined, agora: number, base: [number, number]): Promise<Janela> {
  const lista = ((await $.store.get(chave)) as Amostra[] | undefined) ?? []
  // Uma amostra a cada 3 min no máximo: medir() roda a cada resposta e, sem este freio, os 600 lugares enchiam em poucas
  // horas e a previsão da semana (6 a 48 h atrás) nunca achava uma amostra antiga o bastante.
  const base0 = lista.filter(a => agora - a.t < 8 * 24 * HORA && a.pct <= pct)
  const ultima = base0[base0.length - 1]
  const nova = (ultima && agora - ultima.t < 3 * 60e3 ? [...base0.slice(0, -1), { t: ultima.t, pct }] : [...base0, { t: agora, pct }]).slice(-600)
  await $.store.set(chave, nova)
  const ref = nova.find(a => agora - a.t <= base[1] && agora - a.t >= base[0])
  if (!ref || !reset) return { pct, reset, temAmostra: false }
  const taxa = Math.max(0, (pct - ref.pct) / (agora - ref.t)), fim = new Date(reset).getTime()
  if (taxa > 0) {
    const acaba = agora + (100 - pct) / taxa
    if (acaba < fim) return { pct, reset, acabaEm: acaba, temAmostra: true }
  }
  return { pct, reset, sobraNoReset: Math.max(0, Math.round(100 - (pct + taxa * (fim - agora)))), temAmostra: true }
}

async function medir($: EngineInterface) {
  const u = await $.session.usage()
  const agora = await $.clock.now()
  const lim = (kind: string) => u.rateLimits.find(l => l.kind === kind)
  const c = lim('five_hour'), w = lim('seven_day')
  const leitura: Leitura = {
    ctxPct: u.context.percent,
    ctxTokens: u.context.tokens,
    ctxJanela: u.context.window,
    cinco: c ? await janela($, 'amostras-five_hour', c.percentUsed, c.resetsAt, agora, [15 * 60e3, 90 * 60e3]) : undefined,
    semana: w ? await janela($, 'amostras-seven_day', w.percentUsed, w.resetsAt, agora, [6 * HORA, 48 * HORA]) : undefined,
  }
  const antes = await read($, medida)
  const resetou = (a?: Janela, b?: Janela) => !!a && !!b && a.pct - b.pct >= 30
  if (resetou(antes?.cinco, leitura.cinco) || resetou(antes?.semana, leitura.semana)) await update($, vivo, v => ({ ...v, felizAte: agora + 10 * 60e3 }))
  await update($, medida, () => leitura)
  await avaliar($, leitura, agora)
  // Linha "Stack agora" do expandido: fase do PROGRESSO.md (pasta da sessão) e subagentes rodando.
  let trabalho: string | null = null
  let commitsT: number[] = []
  let cab: [string, string][] = [], decisoes: string[] = [], correcoes: string[] = [], branch: string | null = null, commits: { t: number; msg: string }[] = []
  let fase: string | null = null, proximo: string | null = null, conectores: string | null = null, nome: string | null = null, desde: string | null = null, estadoP: string | null = null
  // Arquivo de progresso do perfil (PROGRESSO.md, PROGRESS.md…). Sem fluxo no perfil, o Tino não lê nenhum.
  const fp = fluxoPerfil()
  if (fp) try {
    const prog = await $.fs.read(fp.arquivoProgresso) as string
    const sx = fp.secoes
    fase = faseDe(prog, sx) ?? null; proximo = proximoDe(prog, sx) ?? null; conectores = conectoresDe(prog) ?? null
    nome = nomeDe(prog, fp.arquivoProgresso) ?? null; desde = desdeDe(prog) ?? null; estadoP = estadoDe(prog, sx) ?? null
    cab = cabecalhoDe(prog); decisoes = itensDe(prog, sx.decisoes); correcoes = itensDe(prog, sx.correcoes)
  } catch { /* sem arquivo de progresso na pasta da sessão */ }
  // Chats do projeto: as conversas que o app guarda para esta pasta (~/.claude/projects/<pasta codificada>).
  const cwd = await read($, cwdAtom)
  let chats: { t: number; kb: number }[] = []
  if (cwd) {
    // Nome do projeto como o app mostra na barra lateral: o repositório git da pasta (sobe até achar .git/config);
    // sem repositório, o nome da pasta. O título do PROGRESSO vira o "trabalho" dentro do projeto.
    trabalho = nome
    nome = null
    const partes = cwd.split('/').filter(Boolean)
    let raizRepo = 0
    for (let i = partes.length; i > 0 && !nome; i--) {
      try {
        const raiz = `/${partes.slice(0, i).join('/')}/.git`
        const cfg = await $.fs.read(`${raiz}/config`) as string
        raizRepo = i
        nome = cfg.match(/url\s*=\s*\S*?([^/:\s]+?)(?:\.git)?\s*$/m)?.[1] ?? partes[i - 1] ?? null
        try { branch = ((await $.fs.read(`${raiz}/HEAD`)) as string).match(/refs\/heads\/(.+)/)?.[1]?.trim() ?? null } catch { /* sem HEAD */ }
        try {
          const log = (await $.fs.read(`${raiz}/logs/HEAD`)) as string
          commits = log.trim().split('\n').reverse().map(l => {
            const [esq, msg] = l.split('\t')
            const ts = Number(esq?.trim().split(' ').slice(-2, -1)[0] ?? 0) * 1000
            return { t: ts, msg: (msg ?? '').replace(/^commit(?: \(\w+\))?:\s*/, '') }
          }).filter(c => c.msg && !/^(checkout|reset|pull|rebase)/.test(c.msg))
          commitsT = commits.map(c => c.t).slice(0, 300)
          commits = commits.slice(0, 4)
        } catch { /* sem histórico */ }
      } catch { /* sem .git neste nível */ }
    }
    nome = nome ?? partes.pop() ?? null
    // Chats do projeto: os de todas as pastas do repositório, da pasta do chat até a raiz (o chat pode ter sido aberto
    // numa subpasta, como uma pasta de mods). Sem repositório, só a pasta do chat.
    const pc = claudeDir()
    if (pc) {
      const pastas: string[] = []
      for (let i = partes.length; i >= Math.max(1, raizRepo || partes.length); i--) pastas.push(`/${partes.slice(0, i).join('/')}`)
      for (const pasta of pastas) {
        try {
          const lista = await $.fs.list(`${pc}/projects/${pasta.replace(/[^a-zA-Z0-9]/g, '-')}`)
          chats.push(...lista.filter(f => f.kind === 'file' && f.name.endsWith('.jsonl')).map(f => ({ t: f.mtimeMs, kb: Math.round(f.size / 1024) })))
        } catch { /* sem chats nesta pasta */ }
      }
      chats.sort((a, b) => b.t - a.t)
    }
  }
  const ag = await $.agent.list().catch(() => [])
  const subagentes = ag.filter(a => a.status === 'running' || a.status === 'pending' || a.status === 'waiting').length
  await update($, stack, () => ({ fase, proximo, conectores, subagentes, nome, trabalho, desde, estado: estadoP, chats, pasta: cwd, branch, commits, commitsT, cab, decisoes, correcoes }))
}

// ---------- Motor de avisos ----------
// Dispara só na subida da regra (de desligada para ligada) e respeita o intervalo de cada uma.
// Os horários dos disparos ficam no store (entre sessões), porque os limites são da conta.
async function avaliar($: EngineInterface, m: Leitura, agora: number) {
  const ligadas = regras(m, agora, await read($, inicio), (await read($, ajustes))?.limiarCtx ?? 70)
  const antes = await read($, ativos)
  const disparos = ((await $.store.get('disparos')) as Record<string, number> | undefined) ?? {}
  const ligadasNomes = ligadas.map(c => c.regra)
  // Aviso de limite cuja situação já passou (reset, compactação) sai da lista.
  await update($, avisos, v => v.filter(a => !REGRAS.includes(a.regra) || ligadasNomes.includes(a.regra)))
  const novos: Candidato[] = []
  for (const c of ligadas) if (!antes.includes(c.regra) && agora - (disparos[c.regra] ?? 0) >= c.intervalo && !(await dispensadaRecente($, c.regra, agora))) novos.push(c)
  await update($, ativos, () => ligadasNomes)
  if (!novos.length) return
  for (const c of novos) disparos[c.regra] = agora
  await $.store.set('disparos', disparos)
  await disparar($, novos, agora)
}

// ---------- Fluxo do usuário (do perfil): aprovação ou correção sem o arquivo de progresso mudar; entrega sem revisor ----------
async function dispararFluxo($: EngineInterface, regra: string, desde: number, agora: number) {
  const disparos = ((await $.store.get('disparos')) as Record<string, number> | undefined) ?? {}
  const c = fluxoCandidato(regra, desde)
  if (!c || agora - (disparos[regra] ?? 0) < c.intervalo || (await dispensadaRecente($, regra, agora))) return
  disparos[regra] = agora
  await $.store.set('disparos', disparos)
  await disparar($, [c], agora)
}
async function conferirFluxo($: EngineInterface) {
  const f = await read($, fluxo)
  const fp = fluxoPerfil()
  if (!fp || (!f.aprovacao && !f.correcao)) return
  let mtime: number
  try { mtime = (await $.fs.stat(fp.arquivoProgresso)).mtimeMs } catch { await update($, fluxo, v => ({ ...v, aprovacao: 0, correcao: 0 })); return }
  const agora = await $.clock.now()
  if (f.correcao && mtime < f.correcao) await dispararFluxo($, 'correcao-sem-registro', agora - f.correcao, agora)
  else if (f.aprovacao && mtime < f.aprovacao) await dispararFluxo($, 'fase-sem-registro', agora - mtime, agora)
  await update($, fluxo, v => ({ ...v, aprovacao: 0, correcao: 0 }))
}

// O mais grave ocupa a barra; os outros vão direto para Avisos anteriores (não lidos, no selo).
const tipoDe = (regra: string) => regra.startsWith('ctx') ? 'avisosContexto' : regra === 'sessao-longa' ? 'avisosSessao' : REGRAS.includes(regra) ? 'avisosLimites' : 'avisosFluxo'
async function disparar($: EngineInterface, todosNovos: Candidato[], agora: number) {
  const aj = { ...AJ0, ...(await read($, ajustes)) }
  const novos = todosNovos.filter(c => aj[tipoDe(c.regra) as 'avisosLimites'] !== false)
  if (!novos.length) return
  const lista: Aviso[] = [...novos].sort((a, b) => b.peso - a.peso).map((c, i) => ({
    id: `${c.regra}-${agora}-${i}`, regra: c.regra, nome: c.nome, titulo: c.titulo, apoio: c.apoio,
    botao: c.botao, acao: c.acao, humor: c.humor, peso: c.peso, t: agora, lido: false,
  }))
  // Com o Tino silenciado, o aviso vai direto para Avisos anteriores, já lido.
  const calado = await read($, silencio)
  const regrasNovas = lista.map(a => a.regra)
  await update($, avisos, v => [...lista.map(a => ({ ...a, lido: calado })), ...v.filter(a => !regrasNovas.includes(a.regra))].slice(0, 30))
  if (!calado && lista[0] && !(await read($, naTela))) await mostrar($, lista[0].id)
}

// O botão ◫ alterna: fecha o painel se ele já está aberto (inclusive se foi aberto por /tino ou por um aviso).
async function alternarPainel($: EngineInterface) {
  const aberto = (await $.ui.panes()).some(p => p.id === PAINEL)
  if (aberto) await $.ui.close({ id: PAINEL })
  else await abrirPainel($)
}
async function abrirPainel($: EngineInterface) {
  await update($, avisos, v => v.map(a => (a.lido ? a : { ...a, lido: true })))
  await $.ui.open({ id: PAINEL, title: 'Tino' })
}

let relogioTimer: { cancel: () => void } | undefined
async function mostrar($: EngineInterface, id: string) {
  relogioTimer?.cancel()
  await update($, naTela, () => ({ id, tick: 0 }))
  relogioTimer = $.clock.every(Math.round(((await read($, ajustes))?.tempoAviso ?? 8) * 125), async () => {
    const atual = await read($, naTela)
    if (!atual || atual.id !== id) { relogioTimer?.cancel(); return }
    const dur = (await read($, ajustes))?.tempoAviso ?? DURACAO_AVISO
    if ((atual.tick + 1) * dur / 8 >= dur) { relogioTimer?.cancel(); await update($, naTela, () => null); return }
    await update($, naTela, v => (v && v.id === id ? { ...v, tick: v.tick + 1 } : v))
  })
}
// Clique no Tino: mostra a notificação. Cada clique traz o aviso seguinte (não lidos primeiro); sem avisos, um cartão curto diz isso.
let cursorAviso = 0
async function mostrarProximo($: EngineInterface) {
  const todos = await read($, avisos)
  const ordem = [...todos.filter(a => !a.lido), ...todos.filter(a => a.lido)]
  if (!ordem.length) {
    relogioTimer?.cancel()
    await update($, naTela, () => ({ id: 'vazio', tick: 4 }))
    relogioTimer = $.clock.every(1000, async () => {
      const atual = await read($, naTela)
      if (!atual || atual.id !== 'vazio') { relogioTimer?.cancel(); return }
      if (atual.tick + 1 >= DURACAO_AVISO) { relogioTimer?.cancel(); await update($, naTela, () => null); return }
      await update($, naTela, v => (v && v.id === 'vazio' ? { ...v, tick: v.tick + 1 } : v))
    })
    return
  }
  const atual = await read($, naTela)
  const i = atual ? ordem.findIndex(a => a.id === atual.id) : -1
  cursorAviso = atual && i >= 0 ? (i + 1) % ordem.length : 0
  const alvo = ordem[cursorAviso]
  if (alvo) await mostrar($, alvo.id)
}
// Dispensar tira o aviso da lista e segura a regra: ela só volta a avisar depois de SEGURA (ou quando a situação
// acaba e começa de novo, para os limites). Correção do autor, 13/11: os avisos "sempre repetindo a mesma coisa".
const SEGURA = 6 * HORA
async function dispensarAviso($: EngineInterface, id: string) {
  const todos = await read($, avisos)
  const alvo = todos.find(a => a.id === id)
  if (alvo) {
    const disp = ((await $.store.get('dispensados')) as Record<string, number> | undefined) ?? {}
    disp[alvo.regra] = Date.now()
    await $.store.set('dispensados', disp)
  }
  await update($, avisos, v => v.filter(a => a.id !== id))
  const tela = await read($, naTela)
  if (tela?.id === id) { relogioTimer?.cancel(); await update($, naTela, () => null) }
}
async function dispensarTodos($: EngineInterface) {
  const todos = await read($, avisos)
  const disp = ((await $.store.get('dispensados')) as Record<string, number> | undefined) ?? {}
  for (const a of todos) disp[a.regra] = Date.now()
  await $.store.set('dispensados', disp)
  relogioTimer?.cancel()
  await update($, naTela, () => null)
  await update($, avisos, () => [])
}
async function dispensadaRecente($: EngineInterface, regra: string, agora: number) {
  const disp = ((await $.store.get('dispensados')) as Record<string, number> | undefined) ?? {}
  return agora - (disp[regra] ?? 0) < SEGURA
}
async function fecharAviso($: EngineInterface, id: string) {
  relogioTimer?.cancel()
  await update($, avisos, v => v.map(a => (a.id === id ? { ...a, lido: true } : a)))
  await update($, naTela, () => null)
}

// Pedidos que os botões mandam ao Claude, montados com o arquivo, as seções e o revisor do perfil.
function pedidoDe(acao: Aviso['acao'] | 'fechar'): string | undefined {
  const f = fluxoPerfil()
  if (!f) return undefined
  const arq = f.arquivoProgresso, sx = f.secoes
  if (acao === 'atualizar') return t(`Atualize o ${arq}: marque a etapa que aprovei e deixe o próximo passo exato.`, `Update ${arq}: mark the step I approved and write the exact next step.`)
  if (acao === 'registrar') return t(`Anote a minha última correção em ${sx.correcoes} do ${arq}: o quê, por quê e em que peça.`, `Log my last correction under ${sx.correcoes} in ${arq}: what, why and where.`)
  if (acao === 'fechar') return t(`Feche a fase atual no ${arq}: marque o que foi feito e deixe o próximo passo exato.`, `Close the current phase in ${arq}: mark what was done and write the exact next step.`)
  if (acao === 'revisor' && f.agenteRevisor) return t(`Rode o ${f.agenteRevisor} na peça atual antes de me mostrar.`, `Run ${f.agenteRevisor} on the current piece before showing it to me.`)
  return undefined
}
async function agir($: EngineInterface, a: Aviso, surface: string) {
  await fecharAviso($, a.id)
  if (a.acao === 'painel') { await abrirPainel($); return }
  if (a.acao === 'copiar') {
    const frase = fluxoPerfil()?.fraseContinuidade
    if (!frase) return
    const r = await $.ui.copy({ text: frase, surface: surface as never })
    $.ui.toast(r.isCopied ? t(`frase copiada: ${frase}`, `phrase copied: ${frase}`) : t('não consegui copiar a frase.', "couldn't copy the phrase."))
    return
  }
  if (a.acao === 'compactar') {
    const antes = (await read($, medida))?.ctxPct
    const r = await $.session.compact()
    if ('skip' in r && r.skip) { $.ui.toast(t('não deu para compactar agora. Tento de novo no fim do turno.', "couldn't compact now. I'll try again at the end of the turn.")); return }
    await medir($)
    const depois = (await read($, medida))?.ctxPct
    $.ui.toast(antes !== undefined && depois !== undefined ? t(`contexto compactado: de ${antes}% para ${depois}%.`, `context compacted: from ${antes}% to ${depois}%.`) : t('contexto compactado.', 'context compacted.'))
    return
  }
  const pedido = pedidoDe(a.acao)
  if (pedido) { await $.prompt.submit({ text: pedido }); return }
  if (a.acao === 'esforco') {
    const reset = (await read($, medida))?.cinco?.reset
    const agora = await $.clock.now()
    const ate = reset ? new Date(reset).getTime() : agora + CINCO
    await update($, esforco, () => ({ nivel: 'medium', ate }))
    $.ui.toast(t(`esforço médio até o reset das ${hhmm(new Date(ate))}.`, `medium effort until the ${hhmm(new Date(ate))} reset.`))
  }
}

// ---------- Leitura para a barra ----------
function previsao(j: Janela | undefined, semana: boolean): string {
  if (!j) return t('sem dados', 'no data')
  const quando = (x: number) => (semana ? diaHora(new Date(x)) : hhmm(new Date(x)))
  if (j.pct >= 100) return t(`esgotado até ${j.reset ? quando(new Date(j.reset).getTime()) : '–'}`, `used up until ${j.reset ? quando(new Date(j.reset).getTime()) : '–'}`)
  if (!j.temAmostra) return t('sem previsão ainda', 'no forecast yet')
  if (j.acabaEm) return t(`dura até ${quando(j.acabaEm)}`, `lasts until ${quando(j.acabaEm)}`)
  return t(`sobram ${j.sobraNoReset}% no reset`, `${j.sobraNoReset}% left at reset`)
}
// Humor do Tino. Risco grave manda; depois o que ele está fazendo (trabalhando), os alertas, a alegria de um reset
// e o sono depois de 10 min parado. Sem nada disso, tranquilo.
// Humor do Tino, do mais forte ao mais fraco (correção do autor, 13/11: o humor tem de condizer com o que acontece):
// alarmado (esgotado ou contexto em 85%) > trabalhando (o Claude responde) > dormindo (10 min parado) > entediado (3 min)
// > feliz (1 min depois de uma resposta, ou depois de um reset) > preocupado (contexto) > atento (ritmo) > tranquilo.
function humorDe(m: Leitura | null, v?: Vivo, trabalhando = false, agora = 0): Humor {
  // Correção do autor (13/11): o humor precisa fazer sentido. Alarme só quando o limite acabou de fato;
  // contexto alto ou limite acabando em menos de 30 min é preocupação, não pânico.
  const ctx = m?.ctxPct ?? 0
  if (m && (estado(m.cinco) === 'esgotado' || estado(m.semana) === 'esgotado')) return 'alarmado'
  if (trabalhando) return 'trabalhando'
  const parado = v?.ultimoTurno && agora ? agora - v.ultimoTurno : 0
  if (parado > 10 * 60e3) return 'dormindo'
  if (parado > 3 * 60e3) return 'entediado'
  if (v && agora && agora < v.felizAte) return 'feliz'
  if (!m) return 'tranquilo'
  const acabaLogo = (j?: Janela) => !!j?.acabaEm && agora > 0 && j.acabaEm - agora < 30 * 60e3
  if (ctx >= 70 || acabaLogo(m.cinco) || acabaLogo(m.semana)) return 'preocupado'
  if (estado(m.cinco) === 'risco' || estado(m.semana) === 'risco') return 'atento'
  return 'tranquilo'
}
// Teste de desenvolvimento: dev/teste.json põe um aviso de exemplo parado na barra, para fotografar.
// {"regra":"cinco-risco","tick":3} mostra; {"limpar":true} limpa. Sem o arquivo, nada acontece.
let ultimoTeste = ''
async function lerTeste($: EngineInterface) {
  let txt = ''
  try { txt = await $.fs.read(`${$.plugin.root}/dev/teste.json`) as string } catch { return }
  if (txt === ultimoTeste) return
  ultimoTeste = txt
  let tt: { regra?: string; tick?: number; limpar?: boolean; extras?: string[]; aberto?: boolean; painel?: boolean }
  try { tt = JSON.parse(txt) } catch { return }
  if (tt.aberto !== undefined) { await update($, aberto, () => !!tt.aberto); return }
  if (tt.painel !== undefined) { if (tt.painel) await $.ui.open({ id: PAINEL, title: 'Tino' }); else await $.ui.close({ id: PAINEL }); return }
  relogioTimer?.cancel()
  await update($, naTela, () => null)
  if (tt.limpar) { await update($, avisos, () => []); return }
  const agora = await $.clock.now()
  for (const r of tt.extras ?? []) {
    const ex = exemplo(r, agora)
    if (ex) await update($, avisos, v => [...regras(ex.m, agora, ex.inicio).filter(x => x.regra === r).map((c, i) => ({ ...c, id: `${r}-${agora}-x${i}`, t: agora, lido: false })), ...v])
  }
  if (!tt.regra) return
  const ex = exemplo(tt.regra, agora)
  const c = REGRAS_FLUXO.includes(tt.regra) ? fluxoCandidato(tt.regra, 42 * 60e3) : ex ? regras(ex.m, agora, ex.inicio).find(x => x.regra === tt.regra) : undefined
  if (!c) return
  const id = `${c.regra}-${agora}-teste`
  await update($, avisos, v => [{ id, regra: c.regra, nome: c.nome, titulo: c.titulo, apoio: c.apoio, botao: c.botao, acao: c.acao, humor: c.humor, peso: c.peso, t: agora, lido: false }, ...v])
  await update($, naTela, () => ({ id, tick: tt.tick ?? 3 }))
}

// Calibração da largura: pt por coluna do app (medida no print da barra) e o gap "md" entre Tino, blocos e botões.
const PT_POR_COLUNA = 8.4
const GAP = 16
let colunasGravadas = -1
async function registrarColunas($: EngineInterface, n: number, onde = 'barra') {
  if (onde === 'barra' && n === colunasGravadas) return
  if (onde === 'barra') colunasGravadas = n
  if (!$.plugin.root.includes('/dev-mods/')) return
  try { await $.fs.write(`${$.plugin.root}/dev/colunas-${onde}.txt`, String(n)) } catch { /* só para calibrar */ }
}

// Sem perfil, o Tino lembra uma vez de rodar /tino aprender; com perfil de mais de 30 dias, lembra de novo (uma vez por mês).
async function lembrarPerfil($: EngineInterface, achou: boolean) {
  const agora = Date.now()
  const ultimo = ((await $.store.get('lembrete-perfil')) as number | undefined) ?? 0
  if (agora - ultimo < 30 * 24 * HORA) return
  const em = perfilAtual().atualizadoEm ? Date.parse(perfilAtual().atualizadoEm!) : NaN
  if (achou && !(agora - em > 30 * 24 * HORA)) return
  await $.store.set('lembrete-perfil', agora)
  $.ui.toast(achou
    ? t('Tino: faz mais de um mês que aprendi o seu setup. /tino aprender atualiza.', "Tino: it's been over a month since I learned your setup. /tino learn updates it.")
    : t('Tino: rode /tino aprender para eu conhecer o seu setup.', 'Tino: run /tino learn so I can get to know your setup.'), { timeoutMs: 8000 })
}

const NIVEL: Record<string, number> = { low: 0, medium: 1, high: 2, xhigh: 3, max: 4 }

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const { achou } = await carregar($)
    await $.command.register({ name: 'tino', description: t('Abre o painel do Tino (aprender: reconfigura pelo seu setup; testar <aviso>: aviso de exemplo)', "Opens Tino's panel (learn: reconfigures from your setup; test <alert>: sample alert)") })
    void lembrarPerfil($, achou)
    // Um reload cancela o relógio: o aviso que estava na tela volta para o selo.
    await update($, naTela, () => null)
    if (!(await read($, inicio))) await update($, inicio, () => Date.now())
    if ((e as { cwd?: string }).cwd) await update($, cwdAtom, () => String((e as { cwd?: string }).cwd))
    void medir($)
    // Um tique por minuto redesenha a barra: a haste do tempo anda e o Tino pega no sono depois de 10 min parado.
    $.clock.every(60e3, () => { void update($, vivo, v => ({ ...v, tique: v.tique + 1 })) })
    // O teste por arquivo só roda na pasta de desenvolvimento (dev-mods), nunca no mod instalado.
    if ($.plugin.root.includes('/dev-mods/')) $.clock.every(1000, () => { void lerTeste($) })
    return next(e)
  })
  on('session.measure', async ($, e, next) => { void medir($); return next(e) })
  // Coleta para a aba "Agora": início e duração de cada resposta, ferramentas, skills e conectores usados.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await update($, sessao, v => ({ ...v, turnoInicio: Date.now() }))
    return next(e)
  })
  on('tool.call', async ($, e, next) => {
    const nome = (e as { tool: string }).tool
    if (/^mcp__ccd_/.test(nome)) return next(e) // ferramentas internas do app (wrap_up, update_plan…) não contam
    const skill = nome === 'Skill' ? String((e as unknown as { skill?: string }).skill ?? '') : ''
    const mcp = nome.startsWith('mcp__') ? nome.split('__')[1] ?? '' : ''
    const conector = mcp && !/^[0-9a-f-]{20,}$/.test(mcp) ? mcp.replace(/^claude[-_]ai[-_]/, '') : mcp ? 'conector externo' : ''
    const curto = nome.startsWith('mcp__') ? (nome.split('__')[2] ?? nome) : nome
    await update($, sessao, v => ({
      ...v,
      ferramentas: { ...v.ferramentas, [curto]: (v.ferramentas[curto] ?? 0) + 1 },
      ultimaFerramenta: curto,
      marcas: [...(v.marcas ?? []), Date.now()].slice(-600),
      ultimaSkill: skill || v.ultimaSkill,
      skills: skill && !v.skills.includes(skill) ? [...v.skills, skill] : v.skills,
      conectores: conector && !v.conectores.includes(conector) ? [...v.conectores, conector] : v.conectores,
    }))
    const fp = fluxoPerfil()
    if (!fp?.agenteRevisor || !fp.ferramentaEntrega || nome !== fp.ferramentaEntrega) return next(e)
    // Peça entregue ao usuário sem o agente revisor do perfil ter rodado na última hora.
    const r = await next(e)
    if (Date.now() - (await read($, fluxo)).revisor > HORA) await dispararFluxo($, 'revisor-nao-rodou', 0, Date.now())
    return r
  })
  on('turn.complete', async ($, e, next) => { void recarregarSeMudou($).then(mudou => { if (mudou) $.ui.toast(t('Tino: perfil atualizado.', 'Tino: profile updated.')) }); void medir($); void conferirFluxo($); void update($, vivo, v => ({ ...v, ultimoTurno: Date.now(), felizAte: Math.max(v.felizAte, Date.now() + 60e3) })); void update($, sessao, v => (v.turnoInicio ? { ...v, turnoInicio: 0, respostas: v.respostas + 1, duracoes: [...v.duracoes, Date.now() - v.turnoInicio].slice(-20) } : v)); return next(e) })
  // O que o usuário escreve: aprovação ou correção marcam a hora; o fim do turno confere se o PROGRESSO.md mudou depois.
  on('prompt.submit', async ($, e, next) => {
    if (e.origin.kind === 'composer') {
      const agora = Date.now()
      // Avisos internos do app (<system-reminder>…) não são pedido do usuário: saem antes de guardar a tarefa.
      const limpo = e.text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').replace(/\s+/g, ' ').trim()
      if (limpo && !limpo.startsWith('<')) await update($, sessao, v => ({ ...v, pedido: limpo.slice(0, 240), pedidoEm: agora }))
      const rc = corrige(), ra = aprova()
      if (rc?.test(limpo)) await update($, fluxo, v => ({ ...v, correcao: agora }))
      else if (ra?.test(limpo)) await update($, fluxo, v => ({ ...v, aprovacao: agora }))
    }
    return next(e)
  })
  on('agent.spawn', async ($, e, next) => {
    const rev = fluxoPerfil()?.agenteRevisor
    if (rev && (e.subagentType === rev || e.subagentType?.endsWith(`:${rev}`))) await update($, fluxo, v => ({ ...v, revisor: Date.now() }))
    return next(e)
  })

  // "Baixar esforço": até o reset das 5 horas, as respostas do Claude saem em esforço médio.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      const ef = typeof e.effort === 'string' ? e.effort : ''
      const atual = await read($, sessao)
      if (atual.modelo !== e.model || atual.esforco !== ef) await update($, sessao, v => ({ ...v, modelo: e.model, esforco: ef }))
    }
    const es = e.agentId === undefined && typeof e.effort === 'string' ? await read($, esforco) : null
    if (es && Date.now() >= es.ate) await update($, esforco, () => null)
    const baixa = es && Date.now() < es.ate && (NIVEL[e.effort as string] ?? 0) > (NIVEL[es.nivel] ?? 0)
    return yield* next(baixa ? { ...e, effort: es.nivel } : e)
  })

  on('command.run', { command: 'tino' }, async ($, e) => {
    const [sub, arg] = e.args.trim().split(/\s+/)
    if (sub === 'aprender' || sub === 'learn') {
      await $.prompt.submit({ text: t('Use a skill tino-aprender para reconfigurar o Tino pelo meu setup atual.', 'Use the tino-aprender skill to reconfigure Tino from my current setup.') })
      return { text: t('Tino vai reler o seu setup.', 'Tino will re-read your setup.') }
    }
    if (sub === 'recarregar' || sub === 'reload') {
      const { achou } = await carregar($)
      void medir($)
      return { text: achou ? t('Perfil do Tino recarregado.', "Tino's profile reloaded.") : t('Sem perfil: o Tino segue no modo universal. Rode /tino aprender.', 'No profile: Tino stays in universal mode. Run /tino learn.') }
    }
    if (sub === 'testar' || sub === 'test') {
      const agora = await $.clock.now()
      const ex = arg ? exemplo(arg, agora) : undefined
      const fc = arg && REGRAS_FLUXO.includes(arg) ? fluxoCandidato(arg, 42 * 60e3) : undefined
      if (!ex && !fc) return { text: t(`Avisos de teste: ${[...REGRAS, ...REGRAS_FLUXO].join(', ')}.`, `Test alerts: ${[...REGRAS, ...REGRAS_FLUXO].join(', ')}.`) }
      const c = fc ? [fc] : regras(ex!.m, agora, ex!.inicio).filter(x => x.regra === arg)
      relogioTimer?.cancel()
      await update($, naTela, () => null)
      await disparar($, c, agora)
      return { text: t(`Aviso de teste na barra: ${arg}.`, `Test alert on the bar: ${arg}.`) }
    }
    if (sub === 'limpar' || sub === 'clear') {
      relogioTimer?.cancel()
      await update($, naTela, () => null)
      await update($, avisos, () => [])
      return { text: t('Avisos do Tino limpos.', "Tino's alerts cleared.") }
    }
    await abrirPainel($)
    return { text: t('Painel do Tino aberto.', "Tino's panel opened.") }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    animar = (await read($, ajustes))?.animacao !== false
    const m = await read($, medida)
    const isAberto = await read($, aberto)
    const lista_ = await read($, avisos)
    const tela = await read($, naTela)
    const agora = await $.clock.now()
    const { Box, Text, Button } = $.ui.resolve(e)
    const naoLidos = lista_.filter(a => !a.lido)

    if (e.surface !== 'desktop') {
      const linha = m ? t(`Contexto ${m.ctxPct ?? '–'}% · 5 horas ${m.cinco?.pct ?? '–'}% · Semana ${m.semana?.pct ?? '–'}%`, `Context ${m.ctxPct ?? '–'}% · 5 hours ${m.cinco?.pct ?? '–'}% · Week ${m.semana?.pct ?? '–'}%`) : t('Tino: lendo o uso', 'Tino: reading usage')
      return <Text dimColor>{linha}</Text>
    }
    const { Svg } = $.ui.resolve(e)
    const sobre = (k: string, rotulo: string, onPress: () => void) => (
      // O botão nativo tem tamanho próprio: centrado sobre o ícone, o destaque do hover fica em volta dele, não no canto.
      <Box position="absolute" top={0} left={0} right={0} bottom={0} alignItems="center" justifyContent="center">
        <Button key={k} plain label=" " onPress={onPress} />
      </Box>
    )

    // ---------- Aviso: grade 44 | 1fr | auto, o texto começa no x do rótulo da compacta ----------
    if (tela?.id === 'vazio') {
      return (
        <Box flexDirection="row" alignItems="center" gap="md" paddingX="xs" paddingY={0}>
          <Box flexShrink={0}><Svg source={tinoSvg('feliz', 0, false, 'vazio')} alt={t('Tino, feliz', 'Tino, happy')} width={44} height={44} isInteractive /></Box>
          <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} gap={0}>
            <Text size="footnote">{t('Nenhum aviso por enquanto.', 'No alerts for now.')}</Text>
            <Text size="caption" dimColor>{t('Eu apareço aqui quando um limite ou uma etapa pedir atenção.', 'I show up here when a limit or a step needs attention.')}</Text>
          </Box>
          <Box flexShrink={0}><Svg source={relogio(tela.tick, '#b5b5b5')} alt={t('some em instantes', 'disappears shortly')} width={45} height={8} /></Box>
        </Box>
      )
    }
    const aviso = tela ? lista_.find(a => a.id === tela.id) : undefined
    if (aviso && tela) {
      const total = lista_.length
      return (
        <Box flexDirection="row" alignItems="center" gap="md" paddingX="xs" paddingY={0}>
          <Box key="tino-aviso" position="relative" flexShrink={0}>
            <Svg source={tinoSvg(aviso.humor, 0, false, 'aviso')} alt={`Tino, ${aviso.humor}`} width={44} height={44} isInteractive />
            {total > 1 ? sobre('b-tino-prox', t('Mostrar o próximo aviso', 'Show the next alert'), () => { void mostrarProximo($) }) : null}
          </Box>
          <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} gap={0}>
            <Text size="footnote">{aviso.titulo}</Text>
            <Text size="caption" dimColor>{aviso.apoio}</Text>
          </Box>
          <Box flexDirection="row" alignItems="center" gap="md" flexShrink={0}>
            <Svg source={relogio(tela.tick, aviso.peso >= 5 ? CRITICO : ['fase-sem-registro', 'correcao-sem-registro', 'revisor-nao-rodou', 'sessao-longa'].includes(aviso.regra) ? '#b5b5b5' : ATENCAO)} alt={t('o aviso some em instantes', 'the alert disappears shortly')} width={45} height={8} />
            <Box flexDirection="row" alignItems="center" gap="xs">
              <Button key="dispensar" variant="secondary" onPress={() => {
                void dispensarAviso($, aviso.id).then(() => $.ui.toast(t('aviso dispensado.', 'alert dismissed.')))
              }}>{t('Dispensar', 'Dismiss')}</Button>
              <Button key="agir" variant="primary" onPress={p => { void agir($, aviso, p.surface) }}>{aviso.botao}</Button>
            </Box>
          </Box>
        </Box>
      )
    }

    // ---------- Compacta (fase 4, aprovada) ----------
    const vida = await read($, vivo)
    const humor = humorDe(m, vida, e.props.isWorking, agora)
    // A régua ocupa o que sobra do bloco ao lado da previsão (antes eram 52 pt fixos e o resto ficava vazio).
    // Largura do bloco = (área dos blocos − 2 filetes − 4 vãos de 8 pt) / 3; a previsão mede ~6,2 pt por caractere.
    const areaBlocos = Math.max(240, Math.floor(e.props.bodyColumns * PT_POR_COLUNA) - 44 - 88 - 2 * GAP)
    const largBloco = (areaBlocos - 2 - 32) / 3
    // Mesma largura nos três blocos: a calculada para a previsão mais longa.
    const prevMax = Math.max(previsao(m?.cinco, false).length, previsao(m?.semana, true).length, m?.ctxTokens ? mil(m.ctxTokens).length : 10)
    const rw = Math.max(52, Math.min(120, Math.floor((largBloco - prevMax * 6.2 - 14) / 6) * 6 - 3))
    const bloco = (chave: string, nome: string, pct: number | undefined, prev: string, est: Estado, tempo?: number) => {
      const cor = est === 'esgotado' ? CRITICO : est === 'risco' ? ATENCAO : undefined
      return (
        <Box key={chave} flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} gap={0}>
          <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
            <Text size="caption" dimColor>{nome}</Text>
            <Text size="heading" weight="regular" tabular color={cor}>{pct === undefined ? '–' : `${pct}%`}</Text>
          </Box>
          <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
            <Svg source={regua(pct ?? 0, rw, est === 'normal' ? AZUL : AMBAR, tempo)} alt={t(`${nome}: ${pct ?? 0}% usado`, `${nome}: ${pct ?? 0}% used`)} width={rw} height={12} />
            <Text size="caption" dimColor={!cor} color={cor} tabular>{prev}</Text>
          </Box>
        </Box>
      )
    }
    const resetCinco = m?.cinco?.reset ? t(`5 horas · reset ${hhmm(new Date(m.cinco.reset))}`, `5 hours · reset ${hhmm(new Date(m.cinco.reset))}`) : t('5 horas', '5 hours')
    const resetSemana = m?.semana?.reset ? t(`Semana · reset ${diaHora(new Date(m.semana.reset))}`, `Week · reset ${diaHora(new Date(m.semana.reset))}`) : t('Semana', 'Week')
    const divisor = (k: string) => <Box key={k} flexShrink={0}><Svg source={filete} alt={t('divisória', 'divider')} width={1} height={28} /></Box>
    const acao = (k: string, nome: string, rotulo: string, onPress: () => void) => (
      <Box key={k} position="relative" flexShrink={0}>
        <Svg source={icone(nome)} alt={rotulo} width={44} height={44} />
        {sobre(`b-${k}`, rotulo, onPress)}
      </Box>
    )
    const rotuloTino = t('Mostrar os avisos do Tino', "Show Tino's alerts")

    const linha = (
      <Box key="compacta" flexDirection="row" alignItems="center" gap="md" paddingX="xs" paddingY={0}>
        <Box key="tino" position="relative" flexShrink={0}>
          <Svg source={tinoSvg(humor, naoLidos.length)} alt={naoLidos.length ? `Tino, ${humor}, ${plural(naoLidos.length, 'aviso', 'avisos', 'alert', 'alerts')}` : t(`Tino, ${humor}, nenhum aviso`, `Tino, ${humor}, no alerts`)} width={44} height={44} isInteractive />
          {/* Clique no Tino mostra a notificação (pedido do autor). */}
          {sobre('b-tino', rotuloTino, () => { void mostrarProximo($) })}
        </Box>
        <Box flexDirection="row" alignItems="center" flexGrow={1} minWidth={0} gap="sm">
          {bloco('ctx', t('Contexto', 'Context'), m?.ctxPct, m?.ctxTokens ? mil(m.ctxTokens) : t('lendo uso', 'reading'), (m?.ctxPct ?? 0) >= 85 ? 'esgotado' : (m?.ctxPct ?? 0) >= 70 ? 'risco' : 'normal')}
          {divisor('d1')}
          {bloco('cinco', resetCinco, m?.cinco?.pct, previsao(m?.cinco, false), estado(m?.cinco), passado(m?.cinco?.reset, CINCO, agora))}
          {divisor('d2')}
          {bloco('semana', resetSemana, m?.semana?.pct, previsao(m?.semana, true), estado(m?.semana), passado(m?.semana?.reset, SEMANA, agora))}
        </Box>
        <Box flexDirection="row" alignItems="center" gap={0} flexShrink={0}>
          {acao('expandir', isAberto ? 'fechar' : 'abrir', isAberto ? t('Recolher barra do Tino', "Collapse Tino's bar") : t('Expandir barra do Tino', "Expand Tino's bar"), () => { void update($, aberto, v => !v) })}
          {acao('painel', 'painel', t('Abrir ou fechar o painel do Tino', "Open or close Tino's panel"), () => { void alternarPainel($) })}
        </Box>
      </Box>
    )
    if (!isAberto) return linha

    // ---------- Expandida (fase 6): a compacta mais três faixas, no x do primeiro bloco e antes dos botões ----------
    // A largura em pt sai das colunas do app (o Box mede em células): a área dos blocos é a barra menos o Tino e os botões.
    const W = Math.max(240, Math.floor(e.props.bodyColumns * PT_POR_COLUNA) - 44 - 88 - 2 * GAP)
    void registrarColunas($, e.props.bodyColumns)
    const fc = faixaCinco(m?.cinco, agora, W), fs = faixaSemana(m?.semana, agora, W)
    const lado = (k: string, w: number) => <Box key={k} flexShrink={0}><Svg source={espaco(w, 1)} alt={t('espaço', 'space')} width={w} height={1} /></Box>
    const faixa = (k: string, titulo: string, f: { svg: string; apoio: string; destaque?: string } | undefined) => (
      <Box key={k} flexDirection="row" alignItems="flex-start" gap="md" paddingX="xs" paddingY={0}>
        {lado(`${k}-l`, 44)}
        <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} gap={0}>
          <Svg source={espaco(W, 13, true)} alt={t('divisória', 'divider')} width={W} height={13} />
          <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
            <Text size="footnote">{titulo}</Text>
            <Box flexDirection="row" alignItems="center" gap={0}>
              {f?.destaque ? <Text size="caption" color={ATENCAO} tabular>{`${f.destaque}\u00a0`}</Text> : null}
              <Text size="caption" dimColor tabular>{f?.destaque ? `·\u00a0${f.apoio}` : (f?.apoio ?? t('sem dados', 'no data'))}</Text>
            </Box>
          </Box>
          <Svg source={espaco(W, 4)} alt={t('espaço', 'space')} width={W} height={4} />
          {f ? <Svg source={f.svg} alt={`${titulo}: ${f.apoio}`} width={W} height={ALTURA_TEMPO} /> : null}
        </Box>
        {lado(`${k}-r`, 88)}
      </Box>
    )
    return (
      <Box flexDirection="column" gap={0}>
        {linha}
        {faixa('f5', t('5 horas', '5 hours'), fc)}
        {faixa('fs', t('Semana', 'Week'), fs)}
      </Box>
    )
  })

  // ---------- Painel lateral, direção v2 (protótipo dashboard-v2, aprovada em 13/11) ----------
  // Os blocos são SVG (hooks/painel.ts). Por cima de cada área clicável vai um botão nativo invisível, largo como o segmento.
  on('ui.render', { component: 'Pane', requestId: PAINEL }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const m = await read($, medida)
    if (e.surface !== 'desktop') return <Text dimColor>{m ? t(`Contexto ${m.ctxPct ?? '–'}% · 5 horas ${m.cinco?.pct ?? '–'}% · Semana ${m.semana?.pct ?? '–'}%`, `Context ${m.ctxPct ?? '–'}% · 5 hours ${m.cinco?.pct ?? '–'}% · Week ${m.semana?.pct ?? '–'}%`) : t('Tino: lendo o uso', 'Tino: reading usage')}</Text>
    const { Svg } = $.ui.resolve(e)
    const st = await read($, stack)
    const ss = await read($, sessao)
    const todos = await read($, avisos)
    const tela = await read($, naTela)
    const calado = await read($, silencio)
    const abaAtual = await read($, aba)
    const aj: Ajustes = { ...AJ0, ...(await read($, ajustes)) }
    animar = aj.animacao
    const tAba = (await read($, abaTempo)) === 1 ? 1 : 0
    const amostras5 = ((await $.store.get('amostras-five_hour')) as Amostra[] | undefined) ?? []
    const amostrasS = ((await $.store.get('amostras-seven_day')) as Amostra[] | undefined) ?? []
    const vida = await read($, vivo)
    const agora = await $.clock.now()
    const u = await $.session.usage().catch(() => undefined)
    const ag = await $.agent.list().catch(() => [])
    void registrarColunas($, e.props.bodyColumns, 'pane')
    const W = Math.max(300, Math.floor(e.props.bodyColumns * 8.6) + 5)
    const trabalhando = !!ss.turnoInicio
    const humor = humorDe(m, vida, trabalhando, agora)
    const ctx = m?.ctxPct ?? 0
    const est5 = estado(m?.cinco), estS = estado(m?.semana)
    const tempo = (ms: number) => (ms < 60e3 ? `${Math.max(1, Math.round(ms / 1000))} s` : duracao(ms).replace(/^(\d+) h (\d+)$/, '$1 h $2 min'))
    const ESF: Record<string, string> = ehPt() ? { low: 'baixo', medium: 'médio', high: 'alto', xhigh: 'muito alto', max: 'máximo' } : { low: 'low', medium: 'medium', high: 'high', xhigh: 'extra high', max: 'max' }
    // A frase segue o humor (o que o Tino está sentindo agora), com o motivo.
    const parado = vida.ultimoTurno ? haQuanto(agora - vida.ultimoTurno) : ''
    const linhaHumor =
      humor === 'alarmado' ? (est5 === 'esgotado' ? t('Alarmado: 5 horas esgotadas.', 'Alarmed: 5 hours used up.') : t('Alarmado: semana esgotada.', 'Alarmed: week used up.'))
      : humor === 'trabalhando' ? t('Trabalhando: o Claude está respondendo.', 'Working: Claude is responding.')
      : humor === 'dormindo' ? t(`Dormindo: nada acontece há ${parado}.`, `Sleeping: nothing for ${parado}.`)
      : humor === 'entediado' ? t(`Entediado: parado há ${parado}.`, `Bored: idle for ${parado}.`)
      : humor === 'feliz' ? t('Feliz: resposta entregue.', 'Happy: response delivered.')
      : humor === 'preocupado' ? (ctx >= 70 ? t(`Preocupado: contexto em ${ctx}%${ctx >= 85 ? ', vale compactar' : ''}.`, `Worried: context at ${ctx}%${ctx >= 85 ? ', worth compacting' : ''}.`) : t('Preocupado: um limite acaba em menos de 30 min.', 'Worried: a limit runs out in under 30 min.'))
      : humor === 'atento' ? (est5 === 'risco' && estS === 'risco' ? t('Atento: 5 horas e semana acima do ritmo.', 'Alert: 5 hours and week above pace.') : est5 === 'risco' ? t('Atento: 5 horas acima do ritmo.', 'Alert: 5 hours above pace.') : t('Atento: semana acima do ritmo.', 'Alert: week above pace.'))
      : t('Tranquilo: nada acima do ritmo.', 'Calm: nothing above pace.')
    const ctxEst: Estado = ctx >= 85 ? 'esgotado' : ctx >= 70 ? 'risco' : 'normal'
    const corEst = (es: Estado) => (es === 'esgotado' ? CD.critico : es === 'risco' ? CD.ambar : CD.azul)
    const prev = (j: Janela | undefined, semana: boolean) => !j ? t('sem dados', 'no data') : j.pct >= 100 ? t('esgotado', 'used up') : j.acabaEm ? t(`acaba ${semana ? diaHora(new Date(j.acabaEm)) : 'às ' + hhmm(new Date(j.acabaEm))}`, `ends ${semana ? diaHora(new Date(j.acabaEm)) : 'at ' + hhmm(new Date(j.acabaEm))}`) : j.temAmostra ? t(`sobram ${j.sobraNoReset}% no reset`, `${j.sobraNoReset}% left at reset`) : t('sem previsão ainda', 'no forecast yet')
    const bloco = (k: string, b: { svg: string; h: number }, alt: string) => <Svg key={k} source={b.svg} alt={alt} width={W} height={b.h} />
    const vao = (k: string, alto: number) => <Svg key={k} source={espaco(W, alto).replace('#252425', CD.fundo)} alt={t('espaço', 'space')} width={W} height={alto} />
    // ---------- Cabeçalho e abas ----------
    const naoLidos = todos.filter(a => !a.lido && a.id !== tela?.id).length
    const ABAS = [['agora', t('Agora', 'Now')], ['limites', t('Limites', 'Limits')], ['projeto', t('Projeto', 'Project')], ['avisos', t('Avisos', 'Alerts')], ['ajustes', t('Ajustes', 'Settings')]] as const
    const iAba = Math.max(0, ABAS.findIndex(([id]) => id === abaAtual))
    const rotSelo = trabalhando ? t('ao vivo', 'live') : humor === 'dormindo' ? t('dormindo', 'sleeping') : humor === 'entediado' ? t('parado', 'idle') : t('em espera', 'standing by')
    const selo = seloAoVivo(rotSelo, trabalhando ? CD.azul : CD.cinza)
    const cab = (
      <Box key="cab" flexDirection="row" alignItems="center" gap="sm">
        <Svg source={tinoSvg(humor, 0, false, 'painel').replace('width="44" height="44"', 'width="56" height="56"')} alt={`Tino, ${humor}`} width={56} height={56} isInteractive />
        <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} gap={0}>
          {/* O app já escreve "Tino" no título do painel: aqui o título é o humor e embaixo vai o motivo. */}
          <Text size="heading" weight="regular">{linhaHumor.split(': ')[0]}</Text>
          <Text size="caption" dimColor>{(linhaHumor.split(': ')[1] ?? '').replace(/^./, c => c.toUpperCase())}</Text>
        </Box>
        <Svg source={selo.svg} alt={rotSelo} width={larg(rotSelo, 12) + 34} height={28} />
      </Box>
    )
    // Abas: botões nativos com o nome visível (o clique e o realce são do próprio botão); o SVG só desenha o trilho e o segmento ativo.
    // Abas: só o trilho é desenhado. O realce é o do próprio botão do app (no último clicado e sob o mouse):
    // uma forma só, sem pílula desenhada por baixo (correção do autor, 13/11). A aba ativa tem o texto claro; as outras, apagado.
    const trilhoAbas = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="44" viewBox="0 0 ${W} 44"><rect width="${W}" height="44" rx="22" fill="${CD.cartao}"/></svg>`
    const abas = (
      <Box key="abas" position="relative">
        <Svg source={trilhoAbas} alt={t(`Abas, aberta: ${ABAS[iAba]![1]}`, `Tabs, open: ${ABAS[iAba]![1]}`)} width={W} height={44} />
        <Box position="absolute" top={0} left={0} right={0} bottom={0} flexDirection="row" alignItems="center">
          {ABAS.map(([id, nome], i) => (
            <Box key={`aba-${id}`} flexGrow={1} width={0} flexShrink={1} alignItems="center" justifyContent="center">
              <Button key={`b-aba-${id}`} plain dimColor={i !== iAba} label={id === 'avisos' && naoLidos ? `${nome} · ${naoLidos}` : nome} onPress={() => { void update($, aba, () => id) }} />
            </Box>
          ))}
        </Box>
      </Box>
    )

    // ---------- Blocos ----------
    const media = ss.duracoes.length ? ss.duracoes.reduce((x, y) => x + y, 0) / ss.duracoes.length : 0
    const decorrido = trabalhando ? agora - ss.turnoInicio : 0
    const modelo = ss.modelo ? `${ss.modelo.replace(/^claude-/, '').replace(/-(\d+)-(\d+)$/, ' $1.$2').replace(/^./, c => c.toUpperCase())}${ss.esforco ? ` · ${ESF[ss.esforco] ?? ss.esforco}` : ''}` : ''
    const chipsAg: [string, string][] = []
    if (ss.ultimaSkill) chipsAg.push(['Skill', ss.ultimaSkill])
    if (ss.ultimaFerramenta) chipsAg.push([t('Ferramenta', 'Tool'), ss.ultimaFerramenta])
    if (modelo) chipsAg.push([t('Modelo', 'Model'), modelo])
    const bResposta = blocoResposta(W, trabalhando
      ? { rotulo: t('Resposta atual', 'Current response'), titulo: tempo(decorrido), sub: media ? (decorrido < media ? t(`pela média da sessão (${tempo(media)}), faltam uns ${tempo(media - decorrido)}`, `by the session average (${tempo(media)}), about ${tempo(media - decorrido)} to go`) : t(`já passou da média da sessão (${tempo(media)})`, `past the session average (${tempo(media)})`)) : t('primeira resposta da sessão: ainda sem média', 'first response of the session: no average yet'), frac: media ? decorrido / media : undefined, chips: chipsAg }
      : { rotulo: ss.respostas ? t('Parado há', 'Idle for') : t('Sessão', 'Session'), titulo: ss.respostas ? tempo(agora - (vida.ultimoTurno || agora)) : t('Esperando o primeiro pedido', 'Waiting for the first request'), sub: media ? t(`as respostas desta sessão levam ${tempo(media)} em média`, `responses this session take ${tempo(media)} on average`) : t('a média aparece depois da primeira resposta', 'the average shows up after the first response'), chips: chipsAg })
    const bMetricas = blocoMetricas(W, [
      { nome: t('Contexto', 'Context'), valor: m?.ctxPct === undefined ? '–' : `${m.ctxPct}%`, frac: ctx / 100, cor: corEst(ctxEst), apoio: m?.ctxTokens ? t(`${mil(m.ctxTokens)} de ${mil(m.ctxJanela ?? 1e6)}`, `${mil(m.ctxTokens)} of ${mil(m.ctxJanela ?? 1e6)}`) : t('sem dados', 'no data'), risco: ctxEst !== 'normal' },
      { nome: t('5 horas', '5 hours'), valor: m?.cinco ? `${m.cinco.pct}%` : '–', frac: (m?.cinco?.pct ?? 0) / 100, cor: corEst(est5), apoio: prev(m?.cinco, false), risco: est5 !== 'normal' },
      { nome: t('Semana', 'Week'), valor: m?.semana ? `${m.semana.pct}%` : '–', frac: (m?.semana?.pct ?? 0) / 100, cor: corEst(estS), apoio: prev(m?.semana, true), risco: estS !== 'normal' },
    ])
    const WL = W - 36
    const fx = tAba === 1 ? faixaSemana(m?.semana, agora, WL) : faixaCinco(m?.cinco, agora, WL)
    const riscoT = tAba === 1 ? estS === 'risco' : est5 === 'risco'
    const bTempo = blocoTempo(W, fx?.svg, ALTURA_TEMPO, riscoT ? '' : (fx?.apoio ?? t('sem dados', 'no data')))
    const tempoBloco = (
      <Box key="tempo" flexDirection="column" gap={0}>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
          <Text size="footnote">{t('Até quando dura', 'How long it lasts')}</Text>
          <Box flexDirection="row" gap="xs">
            <Button key="b-t-5h" variant={tAba === 0 ? 'primary' : 'secondary'} onPress={() => { void update($, abaTempo, () => 0) }}>{t('5 horas', '5 hours')}</Button>
            <Button key="b-t-sem" variant={tAba === 1 ? 'primary' : 'secondary'} onPress={() => { void update($, abaTempo, () => 1) }}>{t('Semana', 'Week')}</Button>
          </Box>
        </Box>
        {vao('t-g', 8)}
        <Svg source={bTempo.svg} alt={t(`Até quando dura: ${tAba ? 'semana' : '5 horas'}`, `How long it lasts: ${tAba ? 'week' : '5 hours'}`)} width={W} height={bTempo.h} />
      </Box>
    )
    const hora = (ss.marcas ?? []).filter(t => agora - t < HORA)
    const barras = Array.from({ length: 12 }, (_, i) => hora.filter(t => Math.floor((agora - t) / (5 * 60e3)) === 11 - i).length)
    const top = Object.entries(ss.ferramentas).sort((a, b) => b[1] - a[1]).slice(0, 3) as [string, number][]
    const subs = ag.slice(-3).reverse().map(a => {
      const rodando = a.status === 'running' || a.status === 'pending' || a.status === 'waiting'
      return { nome: a.name ?? a.type, estado: rodando ? t('rodando', 'running') : a.status === 'failed' ? t('falhou', 'failed') : t('terminou', 'done'), rodando }
    })
    const bDuo = blocoDuo(W, subs, hora.length, barras, top)
    const faseM = st.fase?.match(/^(\d+) (?:de|of) (\d+) · (.+)$/)
    const bProjeto = blocoProjeto(W, {
      nome: faseM ? faseM[3]! : (st.fase ?? (st.proximo ? t('Sem lista de fases', 'No phase list') : t(`Sem ${(fluxoPerfil()?.arquivoProgresso ?? t('arquivo de progresso', 'progress file'))} nesta pasta`, `No ${(fluxoPerfil()?.arquivoProgresso ?? t('arquivo de progresso', 'progress file'))} in this folder`))),
      fase: faseM ? [Number(faseM[1]), Number(faseM[2])] : undefined,
      linhas: [[t('Próxima etapa', 'Next step'), st.proximo ?? t('nenhuma registrada', 'none logged')], [t('Sessão', 'Session'), `${u?.startedAt ? tempo(agora - u.startedAt) : '–'} · ${plural(ss.respostas, 'resposta', 'respostas', 'response', 'responses')}`], [t('Skills usadas', 'Skills used'), ss.skills.length ? ss.skills.slice(-3).join(' · ') : t('nenhuma', 'none')], [t('Conectores usados', 'Connectors used'), ss.conectores.length ? ss.conectores.join(' · ') : t('nenhum', 'none')]],
    })
    // Ações da aba Projeto. As de fluxo só aparecem com o que o perfil tem: arquivo de progresso, revisor, frase.
    const fp = fluxoPerfil()
    const temProjeto = !!(st.trabalho || st.fase || st.proximo)
    const fazer = (acao: Aviso['acao']) => () => { void agir($, { id: '', regra: '', nome: '', titulo: '', apoio: '', botao: '', acao, humor: 'tranquilo', peso: 0, t: 0, lido: true }, e.surface) }
    const pedir = (acao: Aviso['acao'] | 'fechar') => () => { const p = pedidoDe(acao); if (p) void $.prompt.submit({ text: p }) }
    const ACOES: [string, string, () => void][] = [['compactar', t('Compactar', 'Compact'), fazer('compactar')]]
    if (fp && temProjeto) ACOES.push(['fechar', t('Fechar fase', 'Close phase'), pedir('fechar')])
    if (fp?.agenteRevisor && temProjeto) ACOES.push(['revisor', t('Rodar revisor', 'Run reviewer'), pedir('revisor')])
    if (fp?.fraseContinuidade) ACOES.push(['copiar', t('Copiar frase', 'Copy phrase'), fazer('copiar')])
    if (est5 === 'risco' || estS === 'risco') ACOES.push(['esforco', t('Baixar esforço', 'Lower effort'), fazer('esforco')])
    const acoes = (
      <Box key="acoes" flexDirection="row" gap="xs" flexWrap="wrap">
        {ACOES.map(([id, nome, f]) => <Button key={`ac-${id}`} variant="secondary" onPress={() => f()}>{nome}</Button>)}
      </Box>
    )

    // Avisos e Ajustes: filas com botão nativo visível.
    const fila = (k: string, esquerda: JSX.Element, direita: JSX.Element) => (
      <Box key={k} flexDirection="column" gap={0}>
        <Svg source={espaco(W, 17, true, 8).replace('#252425', CD.fundo).replace('#333234', CD.filete)} alt={t('divisória', 'divider')} width={W} height={17} />
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md">{esquerda}{direita}</Box>
      </Box>
    )
    const lista = todos.filter(a => a.id !== tela?.id).slice(0, 8)

    let corpo: (JSX.Element | null)[]
    if (abaAtual === 'limites') {
      const grafico = (k: string, nome: string, j: Janela | undefined, dur: number, es: Estado, amostras: Amostra[], semana: boolean) => {
        if (!j?.reset) return bloco(k, blocoVazio(W, nome, t('Sem leitura deste limite ainda.', 'No reading for this limit yet.')), nome)
        const fim = new Date(j.reset).getTime(), ini = fim - dur
        const decorrido = agora - ini
        const ritmo = j.pct / Math.max(1 / 60, decorrido / HORA)
        const quando = (x: number) => (semana ? diaHora(new Date(x)) : hhmm(new Date(x)))
        const ult: [string, string] = j.pct >= 100 ? [t('Situação', 'Status'), t('esgotado', 'used up')] : j.acabaEm ? [t('Acaba', 'Ends'), quando(j.acabaEm)] : j.temAmostra ? [t('Sobra no reset', 'Left at reset'), `${j.sobraNoReset}%`] : [t('Previsão', 'Forecast'), t('medindo', 'measuring')]
        return bloco(k, blocoGrafico(W, {
          titulo: nome, valor: `${j.pct}%`, corValor: es === 'normal' ? CD.texto : corEst(es), ini, fim, agora, amostras, acabaEm: j.acabaEm, cor: es === 'normal' ? CD.azul : corEst(es),
          rotIni: quando(ini), rotFim: `reset ${quando(fim)}`,
          prever: j.temAmostra,
          // Nos primeiros 20 min da janela o ritmo é ruído (10% em 3 min viraria "163% por hora").
          rodape: [[t('Ritmo', 'Pace'), decorrido < 20 * 60e3 ? t('medindo', 'measuring') : semana ? t(`${(ritmo * 24).toFixed(1).replace('.', ',')}% por dia`, `${(ritmo * 24).toFixed(1)}% per day`) : t(`${ritmo.toFixed(1).replace('.', ',')}% por hora`, `${ritmo.toFixed(1)}% per hour`)], [t('Reset em', 'Resets in'), duracao(fim - agora)], ult],
        }), nome)
      }
      corpo = [bloco('mt', bMetricas, t('Limites', 'Limits')), vao('g1', 10), grafico('g5', t('5 horas', '5 hours'), m?.cinco, CINCO, est5, amostras5, false), vao('g2', 10), grafico('gs', t('Semana', 'Week'), m?.semana, SEMANA, estS, amostrasS, true)]
    }
    else if (abaAtual === 'projeto') {
      const sessaoMs = u?.startedAt ? agora - u.startedAt : 0
      const chats = st.chats ?? []
      const tarefa = ss.pedido ? blocoTarefa(W, {
        pedido: ss.pedido,
        rodando: trabalhando,
        status: trabalhando ? t(`rodando há ${tempo(agora - (ss.turnoInicio || agora))}`, `running for ${tempo(agora - (ss.turnoInicio || agora))}`) : t(`pronta há ${tempo(agora - (vida.ultimoTurno || agora))}`, `done ${tempo(agora - (vida.ultimoTurno || agora))} ago`),
        frac: trabalhando && media ? Math.min(1, (agora - ss.turnoInicio) / media) : undefined,
      }) : blocoVazio(W, t('Tarefa em andamento', 'Current task'), t('Nenhum pedido nesta sessão ainda.', 'No request this session yet.'))
      // Dashboard de bater o olho (mock protótipo dashboard-projeto, aprovado em 13/11). Textos curtos, sem corte.
      const dicaCurta = est5 === 'risco' && m?.cinco?.acabaEm ? { texto: t(`5 horas acabam às ${hhmm(new Date(m.cinco.acabaEm))}`, `5 hours run out at ${hhmm(new Date(m.cinco.acabaEm))}`), urgente: true }
        : ctx >= aj.limiarCtx ? { texto: t(`Contexto em ${ctx}%: compacte`, `Context at ${ctx}%: compact`), urgente: true }
        : ctx >= 50 ? { texto: t(`Contexto em ${ctx}%`, `Context at ${ctx}%`), urgente: false }
        : naoLidos ? { texto: t(`${plural(naoLidos, 'aviso', 'avisos', 'alert', 'alerts')} na aba Avisos`, `${plural(naoLidos, 'aviso', 'avisos', 'alert', 'alerts')} in the Alerts tab`), urgente: false } : undefined
      const faseN = faseM ? [Number(faseM[1]), Number(faseM[2])] as [number, number] : undefined
      const avulso = ignorada(st.pasta ?? '')
      const titulo = faseM ? faseM[3]! : (st.trabalho ?? (avulso ? t('Sem projeto', 'No project') : st.nome) ?? t('Projeto', 'Project'))
      const apoioTopo = faseN ? t(`fase ${faseN[0]} de ${faseN[1]}`, `phase ${faseN[0]} of ${faseN[1]}`) : st.trabalho ? t(`${(st.decisoes?.length ?? 0)} decisões · ${(st.correcoes?.length ?? 0)} correções registradas`, `${(st.decisoes?.length ?? 0)} decisions · ${(st.correcoes?.length ?? 0)} corrections logged`) : fluxoPerfil() ? t(`sem ${fluxoPerfil()!.arquivoProgresso} nesta pasta`, `no ${fluxoPerfil()!.arquivoProgresso} in this folder`) : t('sem arquivo de progresso', 'no progress file')
      const sobre = avulso ? (st.trabalho ? t('Projeto', 'Project') : t('Chat avulso', 'Loose chat')) : (st.nome ?? t('Projeto', 'Project'))
      // Só a primeira ideia de cada registro: corta no primeiro ' | ', ';', ':' ou parêntese, sem aspas.
      const limpa = (x?: string) => { const t = (x ?? '').replace(/^(\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2}):?\s*\|?\s*/, '').split(/ \| |;|\. /)[0]!.replace(/["“”]/g, '').trim(); return t.length > 110 ? t.slice(0, 108).replace(/\s+\S*$/, '') + '…' : t }
      // Data do registro: "13/11" ou "2026-11-13" (vira 13/11 em português, 11/13 em inglês).
      const dataDe = (x?: string) => { const iso = x?.match(/^\d{4}-(\d{2})-(\d{2})/); return iso ? (ehPt() ? `${iso[2]}/${iso[1]}` : `${iso[1]}/${iso[2]}`) : x?.match(/^\d{1,2}\/\d{1,2}/)?.[0] ?? '–' }
      const casa = homeDir()
      const pastaCurta = avulso ? t('pasta temporária do app', 'app temp folder') : (casa && (st.pasta ?? '').startsWith(casa) ? '~' + (st.pasta ?? '').slice(casa.length) : (st.pasta ?? '')).replace(/^(~\/[^/]+)\/(.+)\/([^/]+\/[^/]+)$/, '$1/…/$3')
      const rodape = [pastaCurta, st.branch ? `branch ${st.branch}` : '', ...(st.cab ?? []).filter(([k]) => /kit|caminho/i.test(k)).map(([k, v]) => `${k.toLowerCase()} ${v.split(' ')[0]}`)].filter(Boolean).join(' · ')
      const semProjeto = !st.trabalho && !st.fase && !st.proximo
      corpo = semProjeto ? [
        bloco('tp', blocoTopoV7(W, { sobre, titulo, apoio: apoioTopo, fase: faseN }), t('Projeto', 'Project')), vao('v1', 10),
        bloco('tf', tarefa, t('Agora', 'Now')), vao('v2', 10),
        bloco('an', blocoAneis(W, [
          { nome: t('Contexto', 'Context'), valor: `${ctx}%`, frac: ctx / 100, cor: corEst(ctxEst), corValor: ctxEst === 'normal' ? undefined : corEst(ctxEst) },
          { nome: t('5 horas', '5 hours'), valor: m?.cinco ? `${m.cinco.pct}%` : '–', frac: (m?.cinco?.pct ?? 0) / 100, cor: corEst(est5), corValor: est5 === 'normal' ? undefined : corEst(est5) },
          { nome: t('Sessão', 'Session'), valor: sessaoMs ? (sessaoMs < 60e3 ? tempo(sessaoMs) : duracao(sessaoMs)) : '–', frac: Math.min(1, sessaoMs / (5 * HORA)), cor: CD.cinza },
        ]), t('Contexto, 5 horas e sessão', 'Context, 5 hours and session')), vao('v3', 10),
        bloco('sv', fluxoPerfil() ? blocoVazio(W, t('Fase, decisões e correções', 'Phase, decisions and corrections'), t(`Abra o chat na pasta do projeto, com ${fluxoPerfil()!.arquivoProgresso}, para o Tino mostrar essas informações.`, `Open the chat in the project folder, with ${fluxoPerfil()!.arquivoProgresso}, for Tino to show this.`)) : blocoVazio(W, t('Fase, decisões e correções', 'Phase, decisions and corrections'), t('Rode /tino aprender para o Tino achar o arquivo de progresso dos seus projetos.', "Run /tino learn so Tino can find your projects' progress file.")), t('Sem projeto', 'No project')), vao('v4', 10),
        <Text key="rod" size="caption" dimColor>{rodape}</Text>,
      ] : [
        bloco('tp', blocoTopoV7(W, { sobre, titulo, apoio: apoioTopo, fase: faseN }), t('Projeto', 'Project')), vao('v1', 10),
        bloco('tf', tarefa, t('Agora', 'Now')), vao('v2', 10),
        bloco('an', blocoAneis(W, [
          { nome: t('Contexto', 'Context'), valor: `${ctx}%`, frac: ctx / 100, cor: corEst(ctxEst), corValor: ctxEst === 'normal' ? undefined : corEst(ctxEst) },
          { nome: t('5 horas', '5 hours'), valor: m?.cinco ? `${m.cinco.pct}%` : '–', frac: (m?.cinco?.pct ?? 0) / 100, cor: corEst(est5), corValor: est5 === 'normal' ? undefined : corEst(est5) },
          { nome: t('Sessão', 'Session'), valor: sessaoMs ? (sessaoMs < 60e3 ? tempo(sessaoMs) : duracao(sessaoMs)) : '–', frac: Math.min(1, sessaoMs / (5 * HORA)), cor: CD.cinza },
        ]), t('Contexto, 5 horas e sessão', 'Context, 5 hours and session')), vao('v3', 10),
        bloco('pa', blocoProximaAtividade(W, limpa(st.proximo ?? undefined) || t('nenhuma registrada', 'none logged'), dicaCurta, hora.length, barras), t('Próxima etapa e atividade', 'Next step and activity')), vao('v4', 10),
        bloco('q4', blocoQuatro(W, [
          { nome: 'Chats', valor: String(chats.length), sub: chats[0] ? t(`último ${haQuanto(agora - chats[0].t)}`, `last ${haQuanto(agora - chats[0].t)}`) : '–' },
          { nome: 'Commits', valor: String(st.commitsT?.length ?? 0), sub: st.commits?.[0] ? t(`último ${haQuanto(agora - st.commits[0].t)}`, `last ${haQuanto(agora - st.commits[0].t)}`) : t('sem repositório', 'no repository') },
          { nome: t('Decisões', 'Decisions'), valor: String(st.decisoes?.length ?? 0), sub: t(`última ${dataDe(st.decisoes?.[0])}`, `last ${dataDe(st.decisoes?.[0])}`), cor: CD.azulClaro },
          { nome: t('Correções', 'Corrections'), valor: String(st.correcoes?.length ?? 0), sub: t(`última ${dataDe(st.correcoes?.[0])}`, `last ${dataDe(st.correcoes?.[0])}`), cor: CD.ambar },
        ]), t('Números do projeto', 'Project numbers')), vao('v5', 10),
        bloco('qr', blocoQuemRegistro(W, subs, ss.skills.slice(-3), limpa(st.correcoes?.[0]) || t('nenhuma registrada', 'none logged'), limpa(st.decisoes?.[(st.decisoes?.length ?? 1) - 1]) || t('nenhuma registrada', 'none logged')), t('Quem trabalha e registro', 'Who works and log')), vao('v6', 10),
        vao('v7', 4),
        <Text key="rod" size="caption" dimColor>{rodape}</Text>,
      ]
    }
    else if (abaAtual === 'avisos') corpo = lista.length ? lista.map(a => fila(`av-${a.id}`,
      <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} minWidth={0} gap={0}>
        <Text size="footnote" color={a.lido ? undefined : ATENCAO}>{a.nome}</Text>
        <Text size="caption" dimColor>{`${haQuanto(agora - a.t)} · ${a.titulo}`}</Text>
      </Box>,
      <Box flexDirection="row" gap="xs">
        <Button key={`avd-${a.id}`} variant="secondary" onPress={() => { void dispensarAviso($, a.id) }}>{t('Dispensar', 'Dismiss')}</Button>
        <Button key={`ava-${a.id}`} variant="secondary" onPress={p => { void agir($, a, p.surface) }}>{a.botao}</Button>
      </Box>)).concat(lista.length > 1 ? [vao('av-g', 14), <Box key="av-todos" flexDirection="row"><Button key="av-todos-b" variant="secondary" onPress={() => { void dispensarTodos($) }}>{t('Dispensar todos', 'Dismiss all')}</Button></Box>] : []) : [bloco('av-v', blocoVazio(W, t('Nenhum aviso por enquanto', 'No alerts for now'), fluxoPerfil() ? t('O Tino avisa aqui quando um limite apertar, o contexto encher ou uma etapa ficar sem registro.', 'Tino alerts here when a limit gets tight, the context fills up or a step goes unlogged.') : t('O Tino avisa aqui quando um limite apertar ou o contexto encher.', 'Tino alerts here when a limit gets tight or the context fills up.')), t('Nenhum aviso', 'No alerts'))]
    else if (abaAtual === 'ajustes') {
      const muda = (f: (v: Ajustes) => Ajustes) => { void update($, ajustes, v => f({ ...AJ0, ...v })) }
      const rot = (nome: string, apoio: string) => <Box flexDirection="column" flexGrow={1} flexShrink={1} width={0} gap={0}><Text size="footnote">{nome}</Text><Text size="caption" dimColor>{apoio}</Text></Box>
      const liga = (k: string, nome: string, apoio: string, campo: 'avisosLimites' | 'avisosContexto' | 'avisosFluxo' | 'avisosSessao' | 'animacao') =>
        fila(k, rot(nome, apoio), <Button key={`aj-${campo}`} variant={aj[campo] ? 'primary' : 'secondary'} onPress={() => muda(v => ({ ...v, [campo]: !v[campo] }))}>{aj[campo] ? t('Ligado', 'On') : t('Desligado', 'Off')}</Button>)
      const escolhe = (k: string, nome: string, apoio: string, valor: string, onPress: () => void) =>
        fila(k, rot(nome, apoio), <Button key={`aj-${k}`} variant="secondary" onPress={onPress}>{valor}</Button>)
      // Opções à vista: o botão da vez fica em destaque e cada um vale por si (antes um botão só girava entre os valores).
      const opcoes = (k: string, nome: string, apoio: string, lista: number[], atual: number, sufixo: string, grava: (v: Ajustes, n: number) => Ajustes) =>
        fila(k, rot(nome, apoio), <Box flexDirection="row" gap="xs">{lista.map(n => <Button key={`aj-${k}-${n}`} variant={n === atual ? 'primary' : 'secondary'} onPress={() => muda(v => grava(v, n))}>{`${n}${sufixo}`}</Button>)}</Box>)
      corpo = [
        <Text key="aj-t1" size="caption" color="#a0a0a0">{t('Avisos', 'Alerts')}</Text>,
        liga('aj-l', t('Limites de uso', 'Usage limits'), t('5 horas e semana acima do ritmo ou esgotados', '5 hours and week above pace or used up'), 'avisosLimites'),
        liga('aj-c', t('Contexto', 'Context'), t('quando a conversa enche', 'when the conversation fills up'), 'avisosContexto'),
        ...(fluxoPerfil() ? [liga('aj-f', t('Fluxo de trabalho', 'Workflow'), fluxoPerfil()!.agenteRevisor ? t(`${fluxoPerfil()!.arquivoProgresso} sem atualizar, correção sem registro, revisor`, `${fluxoPerfil()!.arquivoProgresso} not updated, unlogged correction, reviewer`) : t(`${fluxoPerfil()!.arquivoProgresso} sem atualizar, correção sem registro`, `${fluxoPerfil()!.arquivoProgresso} not updated, unlogged correction`), 'avisosFluxo')] : []),
        liga('aj-s', t('Sessão longa', 'Long session'), t('sugere um chat novo', 'suggests a new chat'), 'avisosSessao'),
        opcoes('tempo', t('Tempo do aviso na barra', 'Alert time on the bar'), t('quanto o cartão fica antes de voltar à barra', 'how long the card stays before the bar returns'), [5, 8, 12], aj.tempoAviso, ' s', (v, q) => ({ ...v, tempoAviso: q })),
        opcoes('ctx', t('Avisar contexto a partir de', 'Context alert from'), t('o segundo aviso vem sempre em 85%', 'the second alert always comes at 85%'), [60, 70, 80], aj.limiarCtx, '%', (v, q) => ({ ...v, limiarCtx: q })),
        escolhe('disp', t('Avisos dispensados', 'Dismissed alerts'), t('ficam calados por 6 h depois de dispensados', 'stay quiet for 6 h after dismissal'), t('Liberar agora', 'Release now'), () => { void $.store.set('dispensados', {}).then(() => $.ui.toast(t('avisos liberados.', 'alerts released.'))) }),
        vao('aj-g', 18),
        <Text key="aj-t2" size="caption" color="#a0a0a0">Tino</Text>,
        liga('aj-a', t('Animação', 'Animation'), t('respirar, piscar, olhar, inclinar e pular', 'breathe, blink, look, tilt and hop'), 'animacao'),
      ]
    }
    else corpo = [
      bloco('re', bResposta, t('Resposta atual', 'Current response')), vao('g1', 10),
      bloco('me', bMetricas, t('Limites', 'Limits')), vao('g2', 10),
      tempoBloco, vao('g3', 10),
      bloco('du', bDuo, t('Subagentes e atividade', 'Subagents and activity')), vao('g4', 10),
      bloco('pj', bProjeto, t('Projeto', 'Project')),
    ]
    return (
      <Box flexDirection="column" gap={0} paddingX="sm" paddingY="sm">
        {cab}
        {vao('v1', 18)}
        {abas}
        {vao('v2', 12)}
        {corpo}
        {/* As ações ficam só na aba Projeto (pedido do autor, 13/11). */}
        {abaAtual === 'projeto' ? vao('v3', 16) : null}
        {abaAtual === 'projeto' ? acoes : null}
      </Box>
    )
  })
}
