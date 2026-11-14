export type Amostra = { t: number; pct: number }
export type Janela = { pct: number; reset?: string; acabaEm?: number; sobraNoReset?: number; temAmostra: boolean }
export type Leitura = { ctxPct?: number; ctxTokens?: number; ctxJanela?: number; cinco?: Janela; semana?: Janela }

export type Humor = 'tranquilo' | 'atento' | 'preocupado' | 'alarmado' | 'feliz' | 'trabalhando' | 'sonolento' | 'entediado' | 'dormindo'
export type Acao = 'esforco' | 'painel' | 'compactar' | 'copiar' | 'atualizar' | 'registrar' | 'revisor'
/** Um aviso do Tino: o texto vem de copy.md (seção 2). */
export type Aviso = {
  id: string
  regra: string
  nome: string
  titulo: string
  apoio: string
  botao: string
  acao: Acao
  humor: Humor
  peso: number
  t: number
  lido: boolean
}
/** O aviso que ocupa a barra agora: some sozinho em 8 s (tick vai de 0 a 8). */
export type NaTela = { id: string; tick: number } | null
export type Stack = { fase: string | null; proximo: string | null; conectores: string | null; subagentes: number; nome?: string | null; trabalho?: string | null; desde?: string | null; estado?: string | null; chats?: { t: number; kb: number }[]; pasta?: string; branch?: string | null; commits?: { t: number; msg: string }[]; commitsT?: number[]; cab?: [string, string][]; decisoes?: string[]; correcoes?: string[] }
/** Marcas do fluxo: quando o usuário aprovou ou corrigiu algo e quando o revisor rodou (ms; 0 = nunca). */
export type Fluxo = { aprovacao: number; correcao: number; revisor: number }
/** Vida do Tino: fim do último turno (para o sono), até quando fica feliz depois de um reset, e um tique por minuto para redesenhar. */
export type Vivo = { ultimoTurno: number; felizAte: number; tique: number }
/** O que roda na sessão, para a aba "Agora" do painel. */
export type Sessao = {
  turnoInicio: number
  duracoes: number[]
  respostas: number
  ferramentas: Record<string, number>
  ultimaFerramenta: string
  skills: string[]
  ultimaSkill: string
  conectores: string[]
  modelo: string
  esforco: string
  marcas: number[]
  pedido?: string
  pedidoEm?: number
}
/** Ajustes do painel (aba Ajustes). */
export type Ajustes = { avisosLimites: boolean; avisosContexto: boolean; avisosFluxo: boolean; avisosSessao: boolean; tempoAviso: number; limiarCtx: number; animacao: boolean }
export type Esforco = { nivel: 'medium'; ate: number } | null

declare module 'claude-code' {
  interface PluginState {
    tino: {
      medida: Leitura | null
      aberto: boolean
      avisos: Aviso[]
      naTela: NaTela
      ativos: string[]
      inicio: number
      esforco: Esforco
      stack: Stack
      silencio: boolean
      fluxo: Fluxo
      lista: boolean
      aba: string
      abaTempo: number
      ajustes: Ajustes
      cwd: string
      sessao: Sessao
      vivo: Vivo
    }
  }
}
