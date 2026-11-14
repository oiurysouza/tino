// Idioma do Tino. Cada texto visível é escrito no lugar como t('português', 'english'):
// fica fácil de ler e conferir lado a lado, e o idioma vem do perfil (ou do sistema, sem perfil).
export type Idioma = 'pt-BR' | 'en'

let atual: Idioma = 'pt-BR'
export const setIdioma = (i: Idioma) => { atual = i }
export const idioma = (): Idioma => atual
export const ehPt = () => atual === 'pt-BR'
export const t = (pt: string, en: string) => (atual === 'pt-BR' ? pt : en)
/** Singular ou plural no idioma atual: n(3, 'aviso', 'avisos', 'alert', 'alerts') → "3 avisos". */
export const n = (q: number, pt1: string, ptN: string, en1: string, enN: string) =>
  `${q} ${q === 1 ? t(pt1, en1) : t(ptN, enN)}`
/** Idioma a partir de um código do sistema ("pt_BR.UTF-8", "en-US"): português ou inglês. */
export const deCodigo = (s?: string): Idioma => (/^pt/i.test(s ?? '') ? 'pt-BR' : 'en')
