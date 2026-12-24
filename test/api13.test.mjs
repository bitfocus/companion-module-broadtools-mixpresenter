// Módulo 2.6.0 (MixPresenter 1.3.0 / 1.3.1): Proteus (backup, lâmpadas, slots, comandos) e NDI das janelas,
// pela instância do módulo (ações, feedbacks, variáveis, presets e "App sem o recurso").
import test from 'node:test'
import assert from 'node:assert/strict'
import { criar, acao, feedback, ESTADO, ESTADO_12, ESTADO_131 } from './ajuda.mjs'

test('1.3.1: ações do Proteus e do NDI mandam os comandos certos', async () => {
	const m = criar({}, { estado: ESTADO_131 })
	const casos = [
		['proteus_backup', { acao: 'assumir' }, ['proteus/backup', { acao: 'assumir' }]],
		['proteus_backup', { acao: 'voltar' }, ['proteus/backup', { acao: 'voltar' }]],
		['proteus_cmd', { cmd: 'preto', item: 1, numero: 1 }, ['proteus', { cmd: 'preto' }]],
		['proteus_cmd', { cmd: 'take', item: 4, numero: 1 }, ['proteus', { cmd: 'take', lista: 'apresentacao', item: 4 }]],
		['proteus_cmd', { cmd: 'slide_ir', item: 1, numero: 8 }, ['proteus', { cmd: 'slide_ir', numero: 8 }]],
		['proteus_cmd', { cmd: 'operador_mostrar' }, ['proteus', { cmd: 'operador_mostrar' }]],
		['proteus_slot', { n: 2 }, ['proteus', { cmd: 'take', lista: 'apresentacao', item: 2 }]],
		['ndi', { bus: 'preview', on: '1' }, ['ndi', { bus: 'preview', on: '1' }]],
		['ndi', { bus: 'retorno', on: 'toggle' }, ['ndi', { bus: 'retorno', on: 'toggle' }]],
		// a linha Apresentações continua igual: no modo Proteus são os slots do Proteus
		['lista_item', { lista: 'apresentacoes', n: 3, destino: 'padrao' }, ['list/go', { list: 'apresentacoes', n: 3 }]],
	]
	for (const [id, o, esperado] of casos) {
		m.reg.enviados = []
		await acao(m, id, o)
		assert.deepEqual(m.reg.enviados[0], esperado, id)
	}
	m.reg.enviados = []
	await acao(m, 'proteus_cmd', { cmd: '  ' })
	assert.deepEqual(m.reg.enviados, [], 'sem comando: nada enviado')
})

test('1.3.1: feedbacks do Proteus e do NDI', () => {
	const m = criar({}, { estado: ESTADO_131 })
	assert.equal(feedback(m, 'proteus_conectado', {}), true)
	assert.equal(feedback(m, 'proteus_desconectado', {}), false)
	assert.equal(feedback(m, 'proteus_principal_ok', {}), true)
	assert.equal(feedback(m, 'proteus_backup_fase_e', { fase: 'seguindo' }), true)
	assert.equal(feedback(m, 'proteus_slot_no_ar', { n: 1 }), true)
	assert.equal(feedback(m, 'proteus_slot_standby', { n: 2 }), true)
	assert.equal(feedback(m, 'proteus_video_tocando', {}), true)
	assert.equal(feedback(m, 'janela_ndi', { bus: 'pgm' }), true)
	assert.equal(feedback(m, 'janela_ndi', { bus: 'preview' }), false)
	// a linha Apresentações mostra os slots do Proteus (vermelho = no ar, âmbar = standby)
	assert.equal(feedback(m, 'lista_no_ar', { lista: 'apresentacoes', n: 1 }), true)
	assert.equal(feedback(m, 'lista_preview', { lista: 'apresentacoes', n: 2 }), true)
	const e = structuredClone(ESTADO_131)
	Object.assign(e.proteus, { principalOk: false, usandoBackup: true, backupFase: 'assumiu', ativoNome: 'PROTEUS-B' })
	m.receberEstado(e)
	assert.equal(feedback(m, 'proteus_principal_fora', {}), true)
	assert.equal(feedback(m, 'proteus_usando_backup', {}), true)
	assert.equal(m.reg.values.proteus_comando, 'PROTEUS-B')
	assert.equal(m.reg.values.proteus_usando_backup, 'Sim')
})

test('1.3.1: variáveis do Proteus e NDI das janelas', () => {
	const m = criar({}, { estado: ESTADO_131 })
	const v = m.reg.values
	assert.equal(v.output_pgm_ndi, 'Sim')
	assert.equal(v.output_preview_ndi, 'Não')
	assert.equal(v.proteus_conexao, 'Conectado')
	assert.equal(v.proteus_principal, 'PROTEUS-A')
	assert.equal(v.proteus_video_restante, '-01:23')
	assert.equal(v.proteus_slot_2, 'Roadmap 2027')
	assert.equal(v.apresentacao_1, 'Keynote CEO', 'apresentacao_N = slots do Proteus (lists.apresentacoes)')
	for (const k of ['proteus_ligado', 'proteus_slot_12', 'output_retorno_ndi', 'proteus_troca_auto'])
		assert.ok(m.reg.variables[k], k)
	// app 1.2: tudo vazio
	const velho = criar({}, { estado: ESTADO_12 })
	for (const k of ['output_pgm_ndi', 'proteus_ligado', 'proteus_conexao', 'proteus_slot_1', 'proteus_video_restante'])
		assert.equal(velho.reg.values[k], '', k)
})

test('1.3.1: o restante do vídeo do Proteus só atualiza a variável (sem conferir todos os feedbacks)', () => {
	// sem pedidos de tela esperando (o pisca do pedido é conferido a cada estado)
	const base = { ...structuredClone(ESTADO_131), pedidos: [] }
	const m = criar({}, { estado: base })
	const antes = m.reg.checados
	const e = structuredClone(base)
	e.proteus.video.restante = 82
	m.receberEstado(e)
	assert.equal(m.reg.checados, antes)
	assert.equal(m.reg.values.proteus_video_restante, '-01:22')
	const p = structuredClone(e)
	p.proteus.video.estado = 'pausado'
	m.receberEstado(p)
	assert.equal(m.reg.checados, antes + 1)
	assert.equal(feedback(m, 'proteus_video_pausado', {}), true)
})

test('"App sem o recurso": Proteus (1.3) e NDI / backup (1.3.1)', () => {
	const ausente = (m, recurso) => feedback(m, 'api_ausente', { recurso })
	const novo = criar({}, { estado: ESTADO_131 })
	for (const r of ['proteus', 'proteus131', 'ndi']) assert.equal(ausente(novo, r), false, r)
	const e130 = structuredClone(ESTADO_131)
	e130.version = '1.3.0'
	e130.outputs = e130.outputs.map(({ ndi, ...x }) => x)
	e130.proteus = { ligado: false, escolhido: '', backup: '', ativo: '', usandoBackup: false, conectado: false }
	const m130 = criar({}, { estado: e130 })
	assert.equal(ausente(m130, 'proteus'), false)
	assert.equal(ausente(m130, 'proteus131'), true)
	assert.equal(ausente(m130, 'ndi'), true)
	assert.equal(feedback(m130, 'proteus_desligado', {}), true)
	const m12 = criar({}, { estado: ESTADO_12 })
	for (const r of ['proteus', 'proteus131', 'ndi']) assert.equal(ausente(m12, r), true, r)
	assert.equal(feedback(m12, 'proteus_desligado', {}), false, 'app sem Proteus: "Requer 1.3", não "desligado"')
	const m10 = criar({}, { estado: ESTADO })
	assert.equal(ausente(m10, 'proteus'), true)
})

test('1.3.1: comando novo num app antigo pede a versão certa', async () => {
	const m = criar({}, { estado: ESTADO_12 })
	m.conexao.comando = async () => ({ ok: false, erro: 'comando desconhecido', status: 404 })
	await acao(m, 'proteus_backup', { acao: 'assumir' })
	assert.deepEqual(m.reg.logs.at(-1), [
		'warn',
		'O MixPresenter não conhece o comando proteus/backup: atualize o MixPresenter para a versão 1.3.1 ou mais nova',
	])
	assert.equal(m.reg.values.ultimo_erro, 'Atualize o MixPresenter (1.3.1)')
	await acao(m, 'proteus_cmd', { cmd: 'preto' })
	assert.match(m.reg.logs.at(-1)[1], /versão 1\.3\.0 ou mais nova$/)
	await acao(m, 'led', { by: 'n', n: 1, on: 'toggle' })
	assert.match(m.reg.logs.at(-1)[1], /versão 1\.2\.0 ou mais nova$/)
	const en = criar({ idioma: 'en' }, { estado: ESTADO_12 })
	en.conexao.comando = m.conexao.comando
	await acao(en, 'ndi', { bus: 'pgm', on: 'toggle' })
	assert.equal(
		en.reg.logs.at(-1)[1],
		'MixPresenter does not know the command ndi: update MixPresenter to version 1.3.1 or newer',
	)
})

test('Presets do Proteus e do NDI: ações, feedbacks e textos', () => {
	const m = criar({}, { estado: ESTADO_131 })
	const P = m.reg.presets.presets
	const secao = m.reg.presets.secoes.find((s) => s.id === 'proteus')
	assert.ok(secao, 'seção Proteus')
	const ids = secao.definitions[0].presets
	for (const id of [
		'proteus_status',
		'proteus_principal',
		'proteus_backup_status',
		'proteus_assumir',
		'proteus_voltar',
		'proteus_slot_1',
		'proteus_slot_12',
		'proteus_slide_anterior',
		'proteus_slide',
		'proteus_slide_proximo',
		'proteus_preto',
		'proteus_tirar',
		'proteus_video_play_pause',
		'proteus_video_restante',
	])
		assert.ok(ids.includes(id), id)
	assert.deepEqual(P.proteus_assumir.steps[0].down, [{ actionId: 'proteus_backup', options: { acao: 'assumir' } }])
	assert.deepEqual(P.proteus_slot_3.steps[0].down, [{ actionId: 'proteus_slot', options: { n: 3 } }])
	assert.ok(P.proteus_slot_3.feedbacks.some((f) => f.feedbackId === 'proteus_slot_no_ar' && f.options.n === 3))
	const texto = P.proteus_slot_3.elements.find((x) => x.id === 'rotulo').text
	assert.equal(texto, '$(MixPresenter:proteus_slot_3)')
	assert.ok(P.proteus_assumir.feedbacks.some((f) => f.feedbackId === 'proteus_usando_backup'))
	const req = P.proteus_slot_1.feedbacks.find(
		(f) => f.feedbackId === 'api_ausente' && f.options.recurso === 'proteus131',
	)
	assert.ok(req.styleOverrides.some((o) => o.elementId === 'rotulo' && o.override.value === 'Requer 1.3.1'))
	for (const bus of ['pgm', 'preview', 'retorno']) {
		assert.deepEqual(P[`ndi_${bus}`].steps[0].down, [{ actionId: 'ndi', options: { bus, on: 'toggle' } }])
		assert.ok(P[`ndi_${bus}`].feedbacks.some((f) => f.feedbackId === 'janela_ndi' && f.options.bus === bus))
	}
})

test('2.6.1: entrada Apresentação Mix | Proteus (ação, feedbacks, variável, presets)', async () => {
	const m = criar({}, { estado: ESTADO_131 })
	for (const [o, esperado] of [
		['toggle', 'toggle'],
		['mix', 'mix'],
		['proteus', 'proteus'],
		[undefined, 'toggle'],
	]) {
		m.reg.enviados = []
		await acao(m, 'pres_origem', { o })
		assert.deepEqual(m.reg.enviados[0], ['pres/origem', { o: esperado }], String(o))
	}
	assert.equal(feedback(m, 'pres_origem_proteus', {}), true)
	assert.equal(feedback(m, 'pres_origem_mix', {}), false)
	assert.equal(feedback(m, 'pres_origem_indisponivel', {}), false)
	assert.equal(m.reg.values.pres_origem, 'Proteus')
	assert.equal(feedback(m, 'api_ausente', { recurso: 'origem' }), false)
	const e = structuredClone(ESTADO_131)
	e.pres.origem = 'mix'
	m.receberEstado(e)
	assert.equal(feedback(m, 'pres_origem_mix', {}), true)
	assert.equal(feedback(m, 'pres_origem_proteus', {}), false)
	assert.equal(m.reg.values.pres_origem, 'Mix')
	e.pres.proteusDisponivel = false
	m.receberEstado(structuredClone(e))
	assert.equal(feedback(m, 'pres_origem_mix', {}), false)
	assert.equal(feedback(m, 'pres_origem_indisponivel', {}), true)
	// app sem o seletor: "Requer 1.3.1" e variável vazia
	const m12 = criar({}, { estado: ESTADO_12 })
	assert.equal(feedback(m12, 'api_ausente', { recurso: 'origem' }), true)
	assert.equal(feedback(m12, 'pres_origem_indisponivel', {}), false)
	assert.equal(m12.reg.values.pres_origem, '')
	// presets na seção Proteus
	const P = m.reg.presets.presets
	const ids = m.reg.presets.secoes.find((s) => s.id === 'proteus').definitions[0].presets
	for (const id of ['pres_origem', 'pres_origem_mix', 'pres_origem_proteus']) assert.ok(ids.includes(id), id)
	assert.deepEqual(P.pres_origem.steps[0].down, [{ actionId: 'pres_origem', options: { o: 'toggle' } }])
	assert.deepEqual(P.pres_origem_mix.steps[0].down, [{ actionId: 'pres_origem', options: { o: 'mix' } }])
	assert.deepEqual(P.pres_origem_proteus.steps[0].down, [{ actionId: 'pres_origem', options: { o: 'proteus' } }])
	for (const fb of ['pres_origem_mix', 'pres_origem_proteus', 'pres_origem_indisponivel'])
		assert.ok(
			P.pres_origem.feedbacks.some((f) => f.feedbackId === fb),
			fb,
		)
	const req = P.pres_origem.feedbacks.find((f) => f.feedbackId === 'api_ausente' && f.options.recurso === 'origem')
	assert.ok(req.styleOverrides.some((o) => o.elementId === 'rotulo' && o.override.value === 'Requer 1.3.1'))
	assert.equal(P.pres_origem.elements.find((x) => x.id === 'rotulo').text, '$(MixPresenter:pres_origem)')
})
