import { expect, test } from 'claude-code/testing'

// Confere que cada controle do painel é um botão que responde: abas, seletor 5 horas | Semana e ações,
// no modo universal (sem perfil) e com um perfil de fluxo completo.
const PANE = {
  plugin: 'tino', component: 'Pane', requestId: 'tino-painel',
  props: { title: 'Tino', isFocused: false, bodyColumns: 64, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
} as const

const PERFIL = JSON.stringify({
  versao: 1, idioma: 'pt-BR', pastasIgnoradas: [],
  fluxo: { arquivoProgresso: 'PROGRESSO.md', fraseContinuidade: 'Continue pelo PROGRESSO.md', agenteRevisor: 'revisor-visual' },
})
const PROGRESSO = '# PROGRESSO: Teste\n\n## Estado\n- Fase de teste.\n\n## Próximo passo\n1. Conferir o painel.\n\n## Decisões\n- 13/11: uma decisão.\n\n## Correções\n- 13/11: uma correção.\n'

// Monta o mundo do teste: variáveis de ambiente e os arquivos que existem.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mundo(on: any, env: Record<string, string>, arquivos: Record<string, string>) {
  on('command.register', () => ({ value: { command: 'tino' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: Date.parse('2026-11-13T14:10:00-03:00') }))
  on('clock.every', () => ({ value: undefined }))
  on('session.usage', () => ({ value: { startedAt: Date.parse('2026-11-13T12:00:00-03:00'), context: { percent: 45, tokens: 446000, window: 1000000 }, rateLimits: [] } }))
  on('agent.list', () => ({ value: [] }))
  on('env.get', (_: unknown, e: { name: string }) => ({ value: env[e.name] }))
  on('fs.read', (_: unknown, e: { path: string }) => {
    const achado = Object.entries(arquivos).find(([k]) => e.path === k || e.path.endsWith(`/${k}`))
    if (!achado) throw new Error('sem arquivo')
    return { value: achado[1] }
  })
  on('fs.list', () => { throw new Error('sem pasta') })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
}

test('as abas trocam o conteúdo do painel (com perfil)', async ($, on) => {
  mundo(on, { HOME: '/home/ana', LANG: 'pt_BR.UTF-8' }, { '/home/ana/.claude/tino/perfil.json': PERFIL, 'PROGRESSO.md': PROGRESSO })
  await $.session.start({ cwd: '/home/ana/projeto', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // Cada aba: o botão existe e, apertado, mostra o que só aquela aba tem.
  await ui.press({ key: 'b-aba-ajustes' })
  expect(await ui.find({ key: 'aj-avisosLimites' })).toBeTruthy()
  expect(await ui.find({ key: 'aj-avisosFluxo' })).toBeTruthy()
  expect(await ui.find({ key: 'b-t-5h' })).toBeFalsy()
  // Ajuste liga e desliga: o botão troca de primário para secundário.
  await ui.press({ key: 'aj-avisosLimites' })
  expect(JSON.stringify(await ui.find({ key: 'aj-avisosLimites' }))).toContain('Desligado')
  await ui.press({ key: 'aj-avisosLimites' })
  expect(JSON.stringify(await ui.find({ key: 'aj-avisosLimites' }))).toContain('Ligado')
  await ui.press({ key: 'b-aba-limites' })
  expect(await ui.find({ key: 'aj-avisosLimites' })).toBeFalsy()
  await ui.press({ key: 'b-aba-projeto' })
  await ui.press({ key: 'b-aba-avisos' })
  expect(await ui.find({ key: 'aj-avisosLimites' })).toBeFalsy()
  await ui.press({ key: 'b-aba-agora' })
  expect(await ui.find({ key: 'b-t-5h' })).toBeTruthy()
  // Seletor 5 horas | Semana: o lado apertado vira o primário.
  await ui.press({ key: 'b-t-sem' })
  expect(JSON.stringify(await ui.find({ key: 'b-t-sem' }))).toContain('primary')
  await ui.press({ key: 'b-t-5h' })
  expect(JSON.stringify(await ui.find({ key: 'b-t-5h' }))).toContain('primary')
  // Ações: só na aba Projeto; as de fluxo aparecem porque o perfil tem arquivo, revisor e frase.
  expect(await ui.find({ key: 'ac-compactar' })).toBeFalsy()
  await ui.press({ key: 'b-aba-projeto' })
  expect(await ui.find({ key: 'ac-compactar' })).toBeTruthy()
  expect(await ui.find({ key: 'ac-copiar' })).toBeTruthy()
  expect(await ui.find({ key: 'ac-revisor' })).toBeTruthy()
  expect(await ui.find({ key: 'ac-fechar' })).toBeTruthy()
  expect(JSON.stringify(await ui.find({ key: 'ac-compactar' }))).toContain('Compactar')
  await ui.unmount()
})

test('sem perfil: modo universal, em inglês, sem nada do fluxo', async ($, on) => {
  mundo(on, { HOME: '/home/sam', LANG: 'en_US.UTF-8' }, { 'PROGRESSO.md': PROGRESSO })
  await $.session.start({ cwd: '/home/sam/app', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'b-aba-ajustes' })
  expect(await ui.find({ key: 'aj-avisosLimites' })).toBeTruthy()
  expect(await ui.find({ key: 'aj-avisosFluxo' })).toBeFalsy()
  expect(JSON.stringify(await ui.find({ key: 'aj-avisosLimites' }))).toContain('On')
  await ui.press({ key: 'b-aba-projeto' })
  expect(JSON.stringify(await ui.find({ key: 'ac-compactar' }))).toContain('Compact')
  expect(await ui.find({ key: 'ac-copiar' })).toBeFalsy()
  expect(await ui.find({ key: 'ac-revisor' })).toBeFalsy()
  expect(await ui.find({ key: 'ac-fechar' })).toBeFalsy()
  await ui.unmount()
})

// Perfil gerado pela skill tino-aprender para um usuário fictício em inglês (não publicado).
const PERFIL_EN = "{\n  \"versao\": 1,\n  \"idioma\": \"en\",\n  \"pastasIgnoradas\": [\"/scratch-workspaces/\", \"/\\\\.claude/spares/\"],\n  \"fluxo\": {\n    \"arquivoProgresso\": \"PROGRESS.md\",\n    \"secoes\": { \"estado\": \"Status\", \"fases\": \"Milestones\", \"proximo\": \"Next step\", \"decisoes\": \"Decisions\", \"correcoes\": \"Feedback\" },\n    \"fraseContinuidade\": \"Pick up from PROGRESS.md\",\n    \"agenteRevisor\": \"code-reviewer\"\n  },\n  \"atualizadoEm\": \"2026-11-13\"\n}\n"
const PROGRESS = "# Progress: shop-app\n\n## Status\n- Building.\n\n## Milestones\n- [x] Setup\n- [ ] Launch\n\n## Next step\n1. Ship the cart.\n\n## Decisions\n- 2026-11-10: use Postgres.\n\n## Feedback\n- 2026-11-12: buttons too big.\n"

test('perfil em inglês com outro fluxo: PROGRESS.md, Milestones, Feedback, code-reviewer', async ($, on) => {
  mundo(on, { HOME: '/home/sam', LANG: 'pt_BR.UTF-8' }, { '/home/sam/.claude/tino/perfil.json': PERFIL_EN, 'PROGRESS.md': PROGRESS })
  await $.session.start({ cwd: '/home/sam/work/shop-app', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // O idioma vem do perfil, não do sistema (LANG em português).
  await ui.press({ key: 'b-aba-ajustes' })
  const fluxo = JSON.stringify(await ui.find({ key: 'aj-avisosFluxo' }))
  expect(fluxo).toBeTruthy()
  await ui.press({ key: 'b-aba-projeto' })
  expect(JSON.stringify(await ui.find({ key: 'ac-copiar' }))).toContain('Copy phrase')
  expect(JSON.stringify(await ui.find({ key: 'ac-revisor' }))).toContain('Run reviewer')
  expect(JSON.stringify(await ui.find({ key: 'ac-fechar' }))).toContain('Close phase')
  await ui.unmount()
})
