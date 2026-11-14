import type { EngineInterface } from 'claude-code'

import type { Idioma } from './idioma'
import { deCodigo, setIdioma } from './idioma'

// Perfil: o que o Tino aprendeu sobre o setup de quem instalou (skill tino-aprender, comando /tino aprender).
// Fica em <pasta do Claude>/tino/perfil.json. Sem perfil, o Tino roda no modo universal: limites, contexto,
// humores e painel funcionam; os avisos de fluxo (arquivo de progresso, revisor) ficam desligados.
// Formato documentado em docs/perfil.md. Nunca guarda conteúdo de projeto: só nomes de arquivo, títulos e agentes.

export type Secoes = { estado: string; fases: string; proximo: string; decisoes: string; correcoes: string }
export type Fluxo = {
  /** Arquivo de progresso na pasta do projeto, como "PROGRESSO.md" ou "PROGRESS.md". */
  arquivoProgresso: string
  /** Títulos das seções (## Título) que o Tino lê no arquivo de progresso. Basta o começo do título. */
  secoes: Secoes
  /** Frase que o usuário cola num chat novo para continuar, se houver. */
  fraseContinuidade?: string
  /** Subagente que revisa uma peça antes da entrega, se houver. */
  agenteRevisor?: string
  /** Ferramenta que entrega uma peça ao usuário; sem revisor recente, o Tino avisa. */
  ferramentaEntrega?: string
  /** Palavras (expressões regulares) que marcam aprovação e correção nas mensagens do usuário. */
  palavrasAprovacao: string[]
  palavrasCorrecao: string[]
}
export type Perfil = {
  versao: 1
  idioma: Idioma
  /** Pastas que não são projeto (temporárias do app), como expressões regulares. */
  pastasIgnoradas: string[]
  fluxo: Fluxo | null
  atualizadoEm?: string
}

export const SECOES_PT: Secoes = { estado: 'Estado', fases: 'Fases', proximo: 'Próximo passo', decisoes: 'Decisões', correcoes: 'Correções' }
export const SECOES_EN: Secoes = { estado: 'Status', fases: 'Phases', proximo: 'Next step', decisoes: 'Decisions', correcoes: 'Corrections' }
export const APROVA_PT = ['aprovad[oa]s?', 'pode seguir', 'segue', 'seguir', 'ok, segue']
export const CORRIGE_PT = ['errad[oa]s?', 'corrij', 'corrig', 'n[aã]o (est[aá]|ficou|funciona|abre|fecha)', 'problemas?', 'reprov', 'desalinhad', 'quebrad']
export const APROVA_EN = ['approved?', 'looks good', 'lgtm', 'go ahead', 'ship it']
export const CORRIGE_EN = ['wrong', 'fix', 'broken', "doesn'?t (work|open|close)", 'not (right|working)', 'misaligned', 'rejected?']
const PASTAS_APP = ['/scratch-workspaces/', '/\\.claude/spares/']

export const universal = (idioma: Idioma): Perfil => ({ versao: 1, idioma, pastasIgnoradas: PASTAS_APP, fluxo: null })

let perfil: Perfil = universal('pt-BR')
let pastaClaude = ''
let home = ''
export const atual = () => perfil
export const fluxo = () => perfil.fluxo
/** Pasta de configuração do Claude (CLAUDE_CONFIG_DIR ou ~/.claude). */
export const claudeDir = () => pastaClaude
export const homeDir = () => home

const rx = (lista: string[]) => {
  try { return lista.length ? new RegExp(`\\b(${lista.join('|')})`, 'i') : null } catch { return null }
}
export const aprova = () => rx(perfil.fluxo?.palavrasAprovacao ?? [])
export const corrige = () => rx(perfil.fluxo?.palavrasCorrecao ?? [])
export const ignorada = (pasta: string) => perfil.pastasIgnoradas.some(p => { try { return new RegExp(p).test(pasta) } catch { return false } })

// Data do perfil lido por último: no fim de cada turno, se o arquivo mudou (a skill tino-aprender acabou de gravar),
// o Tino relê sozinho, sem reiniciar a sessão.
let lidoEm = 0
export async function recarregarSeMudou($: EngineInterface): Promise<boolean> {
  if (!pastaClaude) return false
  try {
    const m = (await $.fs.stat(`${pastaClaude}/tino/perfil.json`)).mtimeMs
    if (m === lidoEm) return false
  } catch { return false }
  await carregar($)
  return true
}

/** Lê o perfil. Chamado no início de cada sessão e por /tino recarregar. Um perfil com erro cai no universal. */
export async function carregar($: EngineInterface): Promise<{ achou: boolean }> {
  home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE')) ?? ''
  pastaClaude = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? (home ? `${home}/.claude` : '')
  const sistema = deCodigo((await $.env.get('LANG')) ?? (await $.env.get('LC_ALL')))
  let achou = false
  let p = universal(sistema)
  if (pastaClaude) {
    try {
      try { lidoEm = (await $.fs.stat(`${pastaClaude}/tino/perfil.json`)).mtimeMs } catch { lidoEm = 0 }
      const bruto = JSON.parse(await $.fs.read(`${pastaClaude}/tino/perfil.json`) as string) as Partial<Perfil>
      achou = true
      const idioma: Idioma = bruto.idioma === 'en' || bruto.idioma === 'pt-BR' ? bruto.idioma : sistema
      const pt = idioma === 'pt-BR'
      const f = bruto.fluxo
      p = {
        versao: 1,
        idioma,
        pastasIgnoradas: Array.isArray(bruto.pastasIgnoradas) ? bruto.pastasIgnoradas : PASTAS_APP,
        atualizadoEm: bruto.atualizadoEm,
        fluxo: f && typeof f.arquivoProgresso === 'string' && f.arquivoProgresso ? {
          arquivoProgresso: f.arquivoProgresso,
          secoes: { ...(pt ? SECOES_PT : SECOES_EN), ...(f.secoes ?? {}) },
          fraseContinuidade: f.fraseContinuidade || undefined,
          agenteRevisor: f.agenteRevisor || undefined,
          ferramentaEntrega: f.ferramentaEntrega || (f.agenteRevisor ? 'SendUserFile' : undefined),
          palavrasAprovacao: Array.isArray(f.palavrasAprovacao) ? f.palavrasAprovacao : pt ? APROVA_PT : APROVA_EN,
          palavrasCorrecao: Array.isArray(f.palavrasCorrecao) ? f.palavrasCorrecao : pt ? CORRIGE_PT : CORRIGE_EN,
        } : null,
      }
    } catch { /* sem perfil ou perfil com erro: modo universal */ }
  }
  perfil = p
  setIdioma(p.idioma)
  return { achou }
}
