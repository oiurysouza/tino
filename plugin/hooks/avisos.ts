import type { Acao, Humor, Janela, Leitura } from '../types'
import { ehPt, t } from './idioma'
import { fluxo } from './perfil'

// Catálogo de avisos do Tino (fase 5). Texto: copy.md, seção 2. Regras: plano, "Primeiros avisos".
// Cada regra olha a leitura atual e diz se está ligada; o motor em register.tsx dispara só na subida
// (de desligada para ligada) e respeita um intervalo por regra, para o mesmo aviso não repetir.

export const HORA = 3600e3
export const CINCO = 5 * HORA
export const SEMANA = 7 * 24 * HORA
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
export const diaHora = (d: Date) => (ehPt() ? `${DIAS[d.getDay()]} ${d.getHours()}h` : `${DAYS[d.getDay()]} ${d.getHours()}h`)
export const mil = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString(ehPt() ? 'pt-BR' : 'en-US', { maximumFractionDigits: 1 })} M` : ehPt() ? `${Math.round(n / 1000)} mil` : `${Math.round(n / 1000)}k`)
/** Duração para ler de relance: "42 min", "1 h 30", "2 d 4 h". */
export function duracao(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60e3))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60), m = min % 60
  if (h < 24) return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
  const d = Math.floor(h / 24), hr = h % 24
  return hr ? `${d} d ${hr} h` : `${d} d`
}
export const passado = (reset: string | undefined, dur: number, agora: number) =>
  reset ? Math.max(0, Math.min(100, (agora - (new Date(reset).getTime() - dur)) / dur * 100)) : undefined

export type Estado = 'normal' | 'risco' | 'esgotado'
export const estado = (j?: Janela): Estado => !j ? 'normal' : j.pct >= 100 ? 'esgotado' : j.acabaEm ? 'risco' : 'normal'

export type Candidato = {
  regra: string
  nome: string
  titulo: string
  apoio: string
  botao: string
  acao: Acao
  humor: Humor
  /** Gravidade: o mais grave ocupa a barra; os outros vão direto para Avisos anteriores. */
  peso: number
  /** Intervalo mínimo entre dois disparos da mesma regra. */
  intervalo: number
}

/** As regras ligadas agora, da leitura real. */
export function regras(m: Leitura | null, agora: number, inicio: number, limiarCtx = 70): Candidato[] {
  if (!m) return []
  const out: Candidato[] = []
  const ctx = m.ctxPct ?? 0
  const c = m.cinco, w = m.semana

  if (c && estado(c) === 'esgotado' && c.reset) {
    const volta = new Date(c.reset)
    out.push({
      regra: 'cinco-esgotado', nome: t('Limite esgotado', 'Limit reached'), peso: 5, humor: 'alarmado', intervalo: CINCO,
      titulo: t('As 5 horas acabaram.', 'The 5-hour limit is used up.'),
      apoio: t(`O limite volta às ${hhmm(volta)}, em ${duracao(volta.getTime() - agora)}.`, `It resets at ${hhmm(volta)}, in ${duracao(volta.getTime() - agora)}.`),
      botao: t('Ver painel', 'Open panel'), acao: 'painel',
    })
  }
  if (w && estado(w) === 'esgotado' && w.reset) {
    const volta = new Date(w.reset)
    out.push({
      regra: 'semana-esgotada', nome: t('Limite esgotado', 'Limit reached'), peso: 5, humor: 'alarmado', intervalo: 24 * HORA,
      titulo: t('A semana acabou.', 'The weekly limit is used up.'),
      apoio: t(`O limite volta ${diaHora(volta)}, em ${duracao(volta.getTime() - agora)}.`, `It resets ${diaHora(volta)}, in ${duracao(volta.getTime() - agora)}.`),
      botao: t('Ver painel', 'Open panel'), acao: 'painel',
    })
  }
  if (ctx >= 85) {
    out.push({
      regra: 'ctx-85', nome: t('Contexto em 85%', 'Context at 85%'), peso: 4, humor: 'alarmado', intervalo: HORA,
      titulo: t(`Contexto em ${ctx}%. O app vai compactar sozinho.`, `Context at ${ctx}%. The app will compact on its own.`),
      apoio: t('Compacte agora e escolha o que fica no resumo.', 'Compact now and choose what stays in the summary.'),
      botao: t('Compactar', 'Compact'), acao: 'compactar',
    })
  } else if (ctx >= limiarCtx) {
    out.push({
      regra: 'ctx-70', nome: t(`Contexto em ${limiarCtx}%`, `Context at ${limiarCtx}%`), peso: 3, humor: 'preocupado', intervalo: HORA,
      titulo: t(`Contexto em ${ctx}%: ${mil(m.ctxTokens ?? 0)} de ${mil(m.ctxJanela ?? 0)}.`, `Context at ${ctx}%: ${mil(m.ctxTokens ?? 0)} of ${mil(m.ctxJanela ?? 0)}.`),
      apoio: t('Compacte antes dos 85% para escolher o que fica.', 'Compact before 85% to choose what stays.'),
      botao: t('Compactar', 'Compact'), acao: 'compactar',
    })
  }
  if (c && estado(c) === 'risco' && c.acabaEm) {
    out.push({
      regra: 'cinco-risco', nome: t('5 horas acima do ritmo', '5 hours above pace'), peso: 2, humor: 'atento', intervalo: HORA,
      titulo: t(`No ritmo atual, as 5 horas acabam às ${hhmm(new Date(c.acabaEm))}, antes do reset.`, `At this pace, the 5 hours run out at ${hhmm(new Date(c.acabaEm))}, before the reset.`),
      apoio: t('Com esforço médio, a mesma tarefa gasta menos.', 'On medium effort, the same task uses less.'),
      botao: t('Baixar esforço', 'Lower effort'), acao: 'esforco',
    })
  }
  if (w && estado(w) === 'risco' && w.acabaEm) {
    const ritmo = Math.round(passado(w.reset, SEMANA, agora) ?? 0)
    out.push({
      regra: 'semana-risco', nome: t('Semana acima do ritmo', 'Week above pace'), peso: 2, humor: 'atento', intervalo: 12 * HORA,
      titulo: t(`No ritmo atual, a semana acaba ${diaHora(new Date(w.acabaEm))}, antes do reset.`, `At this pace, the week runs out ${diaHora(new Date(w.acabaEm))}, before the reset.`),
      apoio: t(`Você usou ${Math.round(w.pct)}%; o ritmo pedia ${ritmo}%.`, `You used ${Math.round(w.pct)}%; the pace called for ${ritmo}%.`),
      botao: t('Ver semana', 'See week'), acao: 'painel',
    })
  }
  // Sessão longa: 3 h ou mais e metade do contexto usada. Com frase de continuidade no perfil, o botão copia a frase;
  // sem ela, sugere compactar.
  if (inicio && agora - inicio >= 3 * HORA && ctx >= 50) {
    const f = fluxo()
    const frase = f?.fraseContinuidade
    out.push({
      regra: 'sessao-longa', nome: t('Sessão longa', 'Long session'), peso: 1, humor: 'atento', intervalo: 6 * HORA,
      titulo: t(`Estamos há ${duracao(agora - inicio).replace(/ (\d+)$/, ' $1 min')} nesta sessão, com ${ctx}% de contexto.`, `We've been in this session for ${duracao(agora - inicio).replace(/ (\d+)$/, ' $1 min')}, with ${ctx}% context.`),
      apoio: frase ? t(`Um chat novo pelo ${f!.arquivoProgresso} gasta menos.`, `A new chat from ${f!.arquivoProgresso} uses less.`) : t('Um chat novo gasta menos.', 'A new chat uses less.'),
      botao: frase ? t('Copiar frase', 'Copy phrase') : t('Compactar', 'Compact'), acao: frase ? 'copiar' : 'compactar',
    })
  }
  return out
}

/** Leituras inventadas para `/tino testar <regra>`: cada uma liga uma regra só, com os números do copy.md. */
export function exemplo(regra: string, agora: number): { m: Leitura; inicio: number } | undefined {
  const em = (ms: number) => new Date(agora + ms).toISOString()
  const base: Leitura = { ctxPct: 25, ctxTokens: 252e3, ctxJanela: 1e6 }
  const calmo: Janela = { pct: 32, reset: em(3.9 * HORA), sobraNoReset: 32, temAmostra: true }
  switch (regra) {
    case 'cinco-risco': return { inicio: agora, m: { ...base, cinco: { pct: 79, reset: em(3.4 * HORA), acabaEm: agora + 1.9 * HORA, temAmostra: true } } }
    case 'semana-risco': return { inicio: agora, m: { ...base, cinco: calmo, semana: { pct: 31, reset: em(5.2 * 24 * HORA), acabaEm: agora + 3.8 * 24 * HORA, temAmostra: true } } }
    case 'ctx-70': return { inicio: agora, m: { ...base, ctxPct: 70, ctxTokens: 700e3, cinco: calmo } }
    case 'ctx-85': return { inicio: agora, m: { ...base, ctxPct: 85, ctxTokens: 850e3, cinco: calmo } }
    case 'cinco-esgotado': return { inicio: agora, m: { ...base, cinco: { pct: 100, reset: em(1.33 * HORA), temAmostra: true } } }
    case 'semana-esgotada': return { inicio: agora, m: { ...base, semana: { pct: 100, reset: em(52 * HORA), temAmostra: true } } }
    case 'sessao-longa': return { inicio: agora - 3.67 * HORA, m: { ...base, ctxPct: 61, ctxTokens: 610e3, cinco: calmo } }
  }
  return undefined
}
export const REGRAS = ['cinco-risco', 'semana-risco', 'ctx-70', 'ctx-85', 'cinco-esgotado', 'semana-esgotada', 'sessao-longa']

// ---------- Avisos do fluxo do usuário (copy.md, seção 2, itens 6, 7 e 10) ----------
// Só existem com um fluxo no perfil: o motor em register.tsx olha o que o usuário escreveu, quando o arquivo de
// progresso mudou e se o agente revisor rodou. Sem revisor no perfil, o aviso do revisor não existe.
const minutos = (ms: number) => duracao(ms).replace(/^(\d+) h (\d+)$/, '$1 h $2 min')
export function fluxoCandidato(regra: string, desde: number): Candidato | undefined {
  const f = fluxo()
  if (!f) return undefined
  const arq = f.arquivoProgresso
  if (regra === 'fase-sem-registro') return {
    regra, nome: t('Fase sem atualizar', 'Phase not updated'), peso: 3, humor: 'atento', intervalo: HORA / 2,
    titulo: t(`Você aprovou uma etapa, mas o ${arq} não mudou.`, `You approved a step, but ${arq} didn't change.`),
    apoio: t(`Última gravação há ${minutos(desde)}.`, `Last saved ${minutos(desde)} ago.`),
    botao: t('Atualizar', 'Update'), acao: 'atualizar',
  }
  if (regra === 'correcao-sem-registro') return {
    regra, nome: t('Correção sem registro', 'Correction not logged'), peso: 3, humor: 'atento', intervalo: HORA / 2,
    titulo: t(`Vi uma correção sua há ${minutos(desde)} sem registro em ${f.secoes.correcoes}.`, `I saw a correction of yours ${minutos(desde)} ago, not logged in ${f.secoes.correcoes}.`),
    apoio: t('Anote o quê, por quê e em que peça.', 'Write down what, why and where.'),
    botao: t('Registrar', 'Log it'), acao: 'registrar',
  }
  if (regra === 'revisor-nao-rodou' && f.agenteRevisor) return {
    regra, nome: t('Revisor não rodou', 'Reviewer not run'), peso: 3, humor: 'atento', intervalo: 3 * HORA,
    titulo: t(`Não vi o ${f.agenteRevisor} rodar antes desta peça.`, `I didn't see ${f.agenteRevisor} run before this piece.`),
    apoio: t('Rode antes de me mostrar a peça.', 'Run it before showing me the piece.'),
    botao: t('Rodar revisor', 'Run reviewer'), acao: 'revisor',
  }
  return undefined
}
export const REGRAS_FLUXO = ['fase-sem-registro', 'correcao-sem-registro', 'revisor-nao-rodou']
