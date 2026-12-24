// MixPresenter 1.2.0 (módulo 2.3.0): canal de eventos (SSE) com volta ao polling, contagem do trial, LED, saídas,
// janelas, NovaStar, playlist, vídeo (loop, fim, IN/OUT), camadas, KV, fora de proporção, slides ocultos, meetKey,
// cues, passador do LiveRemote e atalhos. Comandos contra um MixPresenter 1.2.0 falso e compatibilidade com apps antigos.
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {
	LeitorSSE,
	mesclarTempo,
	contagemLicenca,
	versaoAoMenos,
	versaoDoComando,
	lerCamada,
	tempoMarca,
	listaAtalhos,
	itensDaLista,
	comandoDoItem,
	Conexao,
} from '../src/estado.js'
import { criar, acao, feedback, ESTADO, ESTADO_11, ESTADO_12 } from './ajuda.mjs'

const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
async function ate(cond, ms = 4000) {
	const fim = Date.now() + ms
	while (!cond()) {
		if (Date.now() > fim) throw new Error('tempo esgotado')
		await dormir(10)
	}
}

// ---------------------------------------------------------------- funções puras
test('SSE: leitor de eventos (pedaços quebrados, várias linhas de data, comentários, CRLF)', () => {
	const ev = []
	const l = new LeitorSSE((nome, dados) => ev.push([nome, dados]))
	l.empurrar(': ping\n\nevent: sta')
	l.empurrar('te\ndata: {"a":1}\n\n')
	l.empurrar('event: tempo\r\ndata: {"b":\r\ndata: 2}\r\n\r\n')
	l.empurrar('data: sem nome\n\nevent: incompleto\ndata: x')
	assert.deepEqual(ev, [
		['state', '{"a":1}'],
		['tempo', '{"b":\n2}'],
		['message', 'sem nome'],
	])
})

test('Funções da 1.2.0: versão, contagem do trial, tempo, camadas, IN/OUT, atalhos e linhas novas', () => {
	assert.equal(versaoAoMenos({ version: '1.2.0' }, '1.2.0'), true)
	assert.equal(versaoAoMenos({ version: '1.10.1' }, '1.2.0'), true)
	assert.equal(versaoAoMenos({ version: '1.1.9' }, '1.2.0'), false)
	assert.equal(versaoAoMenos({ version: '' }, '1.2.0'), false)
	assert.equal(versaoDoComando('led'), '1.2.0')
	assert.equal(versaoDoComando('playlist/next'), '1.2.0')
	assert.equal(versaoDoComando('lr/passador'), '1.2.0')
	assert.equal(versaoDoComando('lr/aviso'), '1.1.0')
	assert.equal(versaoDoComando('mode'), '1.1.0')
	assert.equal(contagemLicenca(ESTADO_12), 2530)
	assert.equal(contagemLicenca({ licenca: { minutosRestantes: 3 } }), 180)
	assert.equal(contagemLicenca(ESTADO_11), null)
	assert.deepEqual(lerCamada('2@comp:pip@x'), { n: 2, key: 'comp:pip@x' })
	assert.equal(lerCamada('comp'), null)
	assert.equal(tempoMarca(2.5), '00:02.5')
	assert.equal(tempoMarca(95), '01:35.0')
	assert.equal(tempoMarca(null), '')
	assert.deepEqual(listaAtalhos({ hotkeys: [{ id: 'grid', label: 'Ver todos os slides' }, { id: '' }, 'web'] }), [
		{ id: 'grid', label: 'Ver todos os slides' },
		{ id: 'web', label: 'web' },
	])
	assert.deepEqual(listaAtalhos([{ id: 'x', nome: 'X' }]), [{ id: 'x', label: 'X' }])
	assert.deepEqual(listaAtalhos(null), [])
	// mescla do evento "tempo": só vídeo, cronômetro e medidores; o resto do estado fica
	const e = structuredClone(ESTADO_12)
	mesclarTempo(e, {
		video: { pos: 50, remain: 50 },
		timer: { text: '05:00', remainMs: 300000 },
		audio: {
			outs: [{ id: 'pgm', db: [-3, -4] }],
			srcs: [
				{ key: 'mic1', db: [-10, -11] },
				{ key: 'x', db: [0, 0] },
			],
		},
	})
	assert.equal(e.video.pos, 50)
	assert.equal(e.video.loop, true, 'campos do vídeo que não vieram ficam')
	assert.equal(e.timer.text, '05:00')
	assert.equal(e.timer.cueN, 2)
	assert.deepEqual(e.audio.outs[0].db, [-3, -4])
	assert.equal(e.audio.outs[0].vol, 100)
	assert.deepEqual(e.audio.srcs[0].db, [-10, -11])
	assert.equal(e.program.key, 'cam1')
	// linhas novas
	assert.deepEqual(
		itensDaLista(ESTADO_12, 'led').map((i) => [i.n, i.nome, i.estado]),
		[
			[1, 'Central', 'ativa'],
			[2, 'Lateral E', ''],
			[3, 'Lateral D', 'ativa'],
		],
	)
	assert.deepEqual(
		itensDaLista(ESTADO_12, 'kvs').map((i) => [i.nome, i.estado]),
		[
			['KV evento', 'ativa'],
			['KV patrocinador', ''],
		],
	)
	assert.deepEqual(
		itensDaLista(ESTADO_12, 'cues').map((i) => [i.n, i.nome, i.estado]),
		[
			[1, 'Abertura', ''],
			[2, 'Dra. Ana', 'ativa'],
			[3, 'Encerramento', ''],
		],
	)
	assert.deepEqual(itensDaLista(ESTADO_11, 'led'), [])
	assert.deepEqual(comandoDoItem('led', { n: 2 }, 'preview'), ['led', { n: 2, on: 'toggle' }])
	assert.deepEqual(comandoDoItem('kvs', { n: 2, key: 'C:/i/kv2.png' }, 'preview'), ['kv/set', { key: 'C:/i/kv2.png' }])
	assert.deepEqual(comandoDoItem('cues', { n: 3 }, 'program'), ['timer/cue', { n: 3 }])
})

// ---------------------------------------------------------------- módulo com o estado da 1.2.0
test('Módulo: variáveis da 1.2.0', () => {
	const m = criar({}, { estado: ESTADO_12 })
	const v = m.reg.values
	assert.equal(v.licenca_min, 43)
	assert.equal(v.licenca_seg, 2530)
	assert.equal(v.licenca_tempo, '42 min')
	assert.deepEqual(m.reg.status.at(-1), ['ok', 'Trial: 42 min'])
	assert.equal(v.led_ligados, '2/3')
	assert.equal(v.led_total, 3)
	assert.equal(v.led_b2, 'Lateral E')
	assert.equal(v.saidas_total, 2)
	assert.equal(v.saida_1, 'NDI PGM')
	assert.equal(v.saida_1_on, 'Ligada')
	assert.equal(v.saida_2_on, 'Desligada')
	assert.equal(v.saida_3, '')
	assert.equal(v.output_pgm, 'Ligada')
	assert.equal(v.output_pgm_tela, 'Projetor')
	assert.equal(v.output_preview, 'Desligada')
	assert.equal(v.timerout, 'Ligada')
	assert.equal(v.timerout_tela, 'Monitor principal')
	assert.equal(v.nova_status, 'Preset 3')
	assert.equal(v.nova_online, 'Online')
	assert.equal(v.playlist_nome, 'Abertura')
	assert.equal(v.playlist_item, 'Vinheta 2')
	assert.equal(v.playlist_posicao, '2/5')
	assert.equal(v.playlist_tocando, 'Sim')
	assert.equal(v.playlist_loop, 'Desligado')
	assert.equal(v.video_loop, 'Ligado')
	assert.equal(v.video_fim, 'Próximo do roteiro')
	assert.equal(v.video_in, '00:02.5')
	assert.equal(v.video_out, '', 'outSet false = sem OUT')
	assert.equal(v.kv_nome, 'KV evento')
	assert.equal(v.fit_pgm, 'Tarjas')
	assert.equal(v.fit_preview, 'Desfocado')
	assert.equal(v.pres_tipo, 'PDF')
	assert.equal(v.pres_proximo, 5)
	assert.equal(v.pres_oculto, 'Sim')
	assert.equal(v.pres_ocultos, 2)
	assert.equal(v.meet_mostra, 'Programa')
	assert.equal(v.timer_modo, 'regressivo')
	assert.equal(v.timer_cue_n, 2)
	assert.equal(v.timer_cues_total, 3)
	assert.equal(v.cues_b3, 'Encerramento')
	assert.equal(v.kvs_b1, 'KV evento')
	assert.equal(v.passador_regra, 'Com a câmera no PGM')
	assert.equal(v.passador_app, 'PowerPoint')
	assert.equal(v.passador_bloqueado, 'Não')
	// composição no Programa
	const c = criar(
		{},
		{ estado: { ...structuredClone(ESTADO_12), program: { key: 'comp:pip', name: 'PIP palestrante' } } },
	)
	assert.equal(c.reg.values.comp_pgm, 'PIP palestrante')
	assert.equal(c.reg.values.comp_camada_1, 'Câmera 1')
	assert.equal(c.reg.values.comp_camada_2, 'Slides')
	assert.equal(c.reg.values.comp_camada_3, '')
	// English
	const en = criar({ idioma: 'en' }, { estado: ESTADO_12 })
	assert.equal(en.reg.values.fit_pgm, 'Letterbox')
	assert.equal(en.reg.values.video_fim, 'Next rundown item')
	assert.equal(en.reg.values.timer_modo, 'countdown')
	assert.deepEqual(en.reg.status.at(-1), ['ok', 'Trial: 42 min'])
})

test('Módulo: feedbacks da 1.2.0 (e o meet com meetKey)', () => {
	const m = criar(
		{},
		{ estado: { ...structuredClone(ESTADO_12), program: { key: 'comp:pip', name: 'PIP palestrante' } } },
	)
	assert.equal(feedback(m, 'led_ligado', { by: 'n', n: 1 }), true)
	assert.equal(feedback(m, 'led_ligado', { by: 'nome', nome: 'lateral e' }), false)
	assert.equal(feedback(m, 'led_ligado', { by: 'nome', nome: 'Lateral D' }), true)
	assert.equal(feedback(m, 'saida_ligada', { by: 'n', n: 1 }), true)
	assert.equal(feedback(m, 'saida_vazia', { by: 'n', n: 3 }), true)
	assert.equal(feedback(m, 'janela_ligada', { bus: 'pgm' }), true)
	assert.equal(feedback(m, 'janela_ligada', { bus: 'retorno' }), false)
	assert.equal(feedback(m, 'timerout_ligada', {}), true)
	assert.equal(feedback(m, 'nova_preset', { proc: '', preset: 3 }), true)
	assert.equal(feedback(m, 'nova_preset', { proc: 'LED palco', preset: 2 }), false)
	assert.equal(feedback(m, 'nova_offline', { proc: '' }), false)
	assert.equal(feedback(m, 'playlist_tocando', {}), true)
	assert.equal(feedback(m, 'playlist_loop', {}), false)
	assert.equal(feedback(m, 'video_loop', {}), true)
	assert.equal(feedback(m, 'video_fim_e', { do: 'next' }), true)
	assert.equal(feedback(m, 'video_fim_e', { do: 'black' }), false)
	assert.equal(feedback(m, 'video_in_marcado', {}), true)
	assert.equal(feedback(m, 'video_out_marcado', {}), false)
	assert.equal(feedback(m, 'comp_camada_visivel', { alvo: 'programa', n: 1 }), true)
	assert.equal(feedback(m, 'comp_camada_visivel', { alvo: 'programa', n: 2 }), false)
	assert.equal(feedback(m, 'comp_camada_visivel', { alvo: 'lista', camada: '1@comp:pip' }), true)
	assert.equal(feedback(m, 'comp_sem_camada', { alvo: 'programa', n: 3 }), true)
	assert.equal(feedback(m, 'comp_sem_camada', { alvo: 'preview', n: 1 }), true, 'sem composição no Preview')
	assert.equal(feedback(m, 'kv_e', { by: 'key', key: 'C:/i/kv.png' }), true)
	assert.equal(feedback(m, 'kv_e', { by: 'n', n: 2 }), false)
	assert.equal(feedback(m, 'fit_e', { bus: 'preview', mode: 'desfocado' }), true)
	assert.equal(feedback(m, 'fit_e', { bus: 'pgm', mode: 'desfocado' }), false)
	assert.equal(feedback(m, 'pres_oculto', {}), true)
	assert.equal(feedback(m, 'timer_cue_e', { n: 2 }), true)
	assert.equal(feedback(m, 'passador_regra', { alvo: 'programa', regra: 'pgm' }), true)
	assert.equal(feedback(m, 'passador_travado', { alvo: 'remoto', id: 'r2' }), true)
	assert.equal(feedback(m, 'passador_bloqueado', { alvo: 'remoto', id: 'r2' }), true)
	assert.equal(feedback(m, 'passador_regra', { alvo: 'grupo', grupo: 'g1', regra: 'sempre' }), true)
	assert.equal(feedback(m, 'licenca_acabando', { minutos: 60 }), true)
	assert.equal(feedback(m, 'licenca_acabando', { minutos: 10 }), false)
	// meet: sem a opção nova = como na 2.2 (só a câmera ligada); com meetKey mostra o que a câmera mostra
	assert.equal(feedback(m, 'meet', {}), true)
	assert.equal(feedback(m, 'meet', { mostra: 'programa' }), true)
	assert.equal(feedback(m, 'meet', { mostra: 'preview' }), false)
	m.receberEstado({ ...structuredClone(ESTADO_12), meetKey: 'cam1' })
	assert.equal(feedback(m, 'meet', { mostra: 'programa' }), false)
	assert.equal(feedback(m, 'meet', { mostra: 'fonte', by: 'key', key: 'cam1' }), true)
	assert.equal(feedback(m, 'meet', { mostra: 'fonte', by: 'n', n: 2 }), true)
	assert.equal(m.reg.values.meet_mostra, 'Câmera 1')
	for (const r of [
		'led',
		'saidas',
		'janelas',
		'nova',
		'playlist',
		'video',
		'comps',
		'kv',
		'fit',
		'pres',
		'meet',
		'cues',
		'passador',
	])
		assert.equal(feedback(m, 'api_ausente', { recurso: r }), false, r)
})

test('Módulo: contagem do trial atualiza só o feedback dela e o status (sem recalcular tudo)', () => {
	const m = criar({}, { estado: ESTADO_12 })
	const checados = []
	m.checkFeedbacks = (...ids) => checados.push(ids)
	let todos = 0
	m.checkAllFeedbacks = () => todos++
	const e = structuredClone(ESTADO_12)
	e.licenca.segundosRestantes = 59
	e.licenca.minutosRestantes = 0
	m.receberEstado(e)
	assert.equal(todos, 0)
	assert.ok(checados.some((l) => l.includes('licenca_acabando')))
	assert.equal(m.reg.values.licenca_tempo, '0:59')
	assert.deepEqual(m.reg.status.at(-1), ['ok', 'Trial: 0:59'])
	// IN/OUT e loop do vídeo mudam o estado (recalcula tudo); a posição do vídeo não
	const e2 = structuredClone(e)
	e2.video.pos = 30
	m.receberEstado(e2)
	assert.equal(todos, 0)
	e2.video = { ...e2.video, loop: false }
	m.receberEstado(structuredClone(e2))
	assert.equal(todos, 1)
})

test('App 1.1.0 (sem os campos da 1.2.0): teclas novas "Requer 1.2", variáveis vazias', () => {
	const m = criar({}, { estado: ESTADO_11 })
	for (const r of [
		'led',
		'saidas',
		'janelas',
		'nova',
		'playlist',
		'video',
		'comps',
		'kv',
		'fit',
		'pres',
		'meet',
		'cues',
		'passador',
		'atalhos',
	])
		assert.equal(feedback(m, 'api_ausente', { recurso: r }), true, r)
	const v = m.reg.values
	for (const k of [
		'licenca_min',
		'led_ligados',
		'saida_1',
		'output_pgm',
		'timerout',
		'nova_status',
		'playlist_nome',
		'kv_nome',
		'fit_pgm',
		'pres_tipo',
		'meet_mostra',
		'timer_modo',
		'passador_regra',
		'atalhos_total',
	])
		assert.equal(v[k], '', k)
	assert.equal(v.licenca_tempo, '3 dias', 'sem contagem: os dias da 1.1.0')
	assert.equal(feedback(m, 'meet', {}), false)
	// 1.2.0 com campos vazios (sem playlist no ar etc.): a versão basta para não esconder
	const n = criar({}, { estado: { ...structuredClone(ESTADO_11), version: '1.2.0' } })
	assert.equal(feedback(n, 'api_ausente', { recurso: 'playlist' }), false)
	assert.equal(feedback(n, 'api_ausente', { recurso: 'atalhos' }), false)
})

test('Presets da 1.2.0: seções, ids, os dois estilos e "Requer 1.2"', () => {
	const m = criar({})
	const { secoes, presets: P } = m.reg.presets
	const ids = secoes.map((s) => s.id)
	for (const s of [
		'modo_led',
		'modo_kv',
		'modo_cues',
		'telas',
		'playlist',
		'video_fim',
		'composicoes_camadas',
		'fora_de_proporcao',
		'apresentacao_ocultos',
		'cronometro_tempo',
		'passador',
		'atalhos',
	])
		assert.ok(ids.includes(s), s)
	const novos = [
		'led_menu',
		'led_botao',
		'kvs_menu',
		'kvs_botao',
		'cues_menu',
		'cues_botao',
		'janela_pgm',
		'janela_preview',
		'janela_retorno',
		'timerout',
		'saida_1',
		'saida_4',
		'led_ligados',
		'playlist_play_pause',
		'playlist_anterior',
		'playlist_proximo',
		'playlist_loop',
		'playlist',
		'video_loop',
		'video_fim_nada',
		'video_fim_next',
		'video_fim_black',
		'video_fim_kv',
		'video_fim_cena',
		'video_in',
		'video_out',
		'video_inout_limpar',
		'comp_pgm',
		'comp_camada_1',
		'comp_camada_6',
		'kv_nome',
		'fit_pgm_tarjas',
		'fit_preview_bg',
		'pres_ocultar',
		'pres_proximo_visivel',
		'timer_mais1',
		'timer_menos1',
		'timer_modo',
		'nova_status',
		'passador_sempre',
		'passador_slot',
		'passador_pgm',
		'passador_travado',
		'passador_tela',
		'passador',
		'atalho',
	]
	for (const id of novos) {
		assert.ok(P[id], id)
		// teclas de função leem o estilo (Faixa/Bloco); mostradores são escuros nos dois estilos
		const fundo = P[id].elements.find((e) => e.id === 'fundo').color
		assert.ok(fundo.isExpression === true || fundo === 0x111316, `${id}: Faixa/Bloco`)
		const aus = P[id].feedbacks.find((f) => f.feedbackId === 'api_ausente')
		assert.ok(aus, `${id}: apaga em app antigo`)
		assert.ok(
			aus.styleOverrides.some((o) => o.elementProperty === 'text' && o.override.value === 'Requer 1.2'),
			`${id}: "Requer 1.2"`,
		)
	}
	// travado acende vermelho; as outras regras âmbar
	const regra = (id) => P[id].feedbacks.find((f) => f.feedbackId === 'passador_regra')
	assert.ok(
		regra('passador_travado').styleOverrides.some((o) => o.elementId === 'fundo' && o.override.value === 0xc8201f),
	)
	assert.ok(
		regra('passador_sempre').styleOverrides.some((o) => o.elementId === 'fundo' && o.override.value === 0xf2b21b),
	)
	// NovaStar e reunião (ids da 2.1) ganham os estados novos sem "Requer 1.2" (funcionam com qualquer app)
	assert.ok(P.nova_3.feedbacks.some((f) => f.feedbackId === 'nova_preset' && f.options.preset === 3))
	assert.ok(!P.nova_3.feedbacks.some((f) => f.feedbackId === 'api_ausente'))
	assert.ok(P.meet_programa.feedbacks.some((f) => f.feedbackId === 'meet' && f.options.mostra === 'programa'))
	// licença: tempo do trial
	assert.ok(JSON.stringify(P.licenca.elements).includes('licenca_tempo'))
	// English
	const en = criar({ idioma: 'en' })
	const aus = en.reg.presets.presets.video_loop.feedbacks.find((f) => f.feedbackId === 'api_ausente')
	assert.ok(aus.styleOverrides.some((o) => o.elementProperty === 'text' && o.override.value === 'Needs 1.2'))
})

test('Atalhos: a lista de /api/hotkeys vira as escolhas da ação (e muda quando a lista muda)', async () => {
	const m = criar({}, { estado: ESTADO_12 })
	let lista = [
		{ id: 'grid', label: 'Ver todos os slides' },
		{ id: 'webedit', label: 'Editar a página web' },
	]
	m.conexao.ler = async (c) => (c === 'hotkeys' ? { status: 200, json: { hotkeys: lista } } : { status: 404 })
	await m.buscarAtalhos()
	const op = () => m.reg.actions.atalho.options[0]
	assert.deepEqual(
		op().choices.map((c) => c.id),
		['grid', 'webedit'],
	)
	assert.equal(m.reg.values.atalhos_total, 2)
	lista = [{ id: 'grid', label: 'Ver todos os slides' }]
	await m.buscarAtalhos()
	assert.deepEqual(
		op().choices.map((c) => c.id),
		['grid'],
	)
	await acao(m, 'atalho', { id: 'grid' })
	assert.deepEqual(m.reg.enviados.at(-1), ['hotkey', { id: 'grid' }])
	// app antigo: 404 = sem atalhos
	m.conexao.ler = async () => ({ status: 404, json: { ok: false, erro: 'comando desconhecido' } })
	await m.buscarAtalhos()
	assert.equal(op().choices[0].id, '')
})

// ---------------------------------------------------------------- MixPresenter 1.2.0 falso (HTTP + SSE)
async function appFalso({ versao = '1.2.0', estado = ESTADO_12, sse = versao === '1.2.0', pin = '' } = {}) {
	const app = { versao, sse, pedidos: [], estado: structuredClone(estado), canais: [], aberturas: 0, pinsSse: [] }
	const servidor = http.createServer((req, res) => {
		const u = new URL(req.url, 'http://x')
		const q = Object.fromEntries(u.searchParams)
		app.pedidos.push({ caminho: u.pathname, q })
		const json = (st, o) => {
			res.writeHead(st, { 'content-type': 'application/json' })
			res.end(JSON.stringify(o))
		}
		const c = u.pathname
		const pinOk = !pin || q.pin === pin || req.headers['x-pin'] === pin
		if (!pinOk) return json(401, { ok: false, erro: 'pin' })
		if (c === '/api/state') return json(200, app.estado)
		if (c === '/api/events') {
			if (!app.sse) return json(404, { ok: false, erro: 'comando desconhecido' })
			app.aberturas++
			app.pinsSse.push(req.headers['x-pin'] || '')
			res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
			res.write(`event: state\ndata: ${JSON.stringify(app.estado)}\n\n`)
			app.canais.push(res)
			req.on('close', () => (app.canais = app.canais.filter((x) => x !== res)))
			return
		}
		const novo = app.versao === '1.2.0'
		if (c === '/api/take') return json(200, { ok: true })
		if (novo && c === '/api/hotkeys') return json(200, [{ id: 'grid', label: 'Ver todos os slides' }])
		if (novo && c === '/api/lr/passador') {
			if (q.regra === 'tela') return json(409, { ok: false, erro: 'LiveRemote Host 1.0.3 necessário' })
			return json(200, { ok: true })
		}
		if (
			novo &&
			[
				'/api/led',
				'/api/saida',
				'/api/output',
				'/api/timerout',
				'/api/nova',
				'/api/playlist/toggle',
				'/api/playlist/next',
				'/api/playlist/prev',
				'/api/playlist/loop',
				'/api/video/loop',
				'/api/video/end',
				'/api/video/inout',
				'/api/comp/layer',
				'/api/kv/set',
				'/api/fit',
				'/api/pres/hide',
				'/api/timer/cue',
				'/api/timer/add',
				'/api/hotkey',
			].includes(c)
		)
			return json(200, { ok: true })
		return json(404, { ok: false, erro: 'comando desconhecido' })
	})
	await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
	app.porta = servidor.address().port
	app.emitir = (nome, o) => {
		for (const r of app.canais) r.write(`event: ${nome}\ndata: ${JSON.stringify(o)}\n\n`)
	}
	app.derrubar = () => {
		for (const r of app.canais) r.end()
		app.canais = []
	}
	app.fechar = () => new Promise((r) => (servidor.closeAllConnections(), servidor.close(r)))
	const leitura = (c) => ['/api/state', '/api/events', '/api/hotkeys'].includes(c)
	app.ultimo = () => {
		const p = app.pedidos.filter((x) => !leitura(x.caminho)).at(-1)
		return [p.caminho.replace('/api/', ''), p.q]
	}
	app.estados = () => app.pedidos.filter((p) => p.caminho === '/api/state').length
	return app
}

function conexao(app, extra = {}) {
	const ev = { estados: [], modos: [], status: [] }
	const c = new Conexao({
		aoEstado: (e) => ev.estados.push(structuredClone(e)),
		aoStatus: (st) => ev.status.push(st),
		aoModo: (m) => ev.modos.push(m),
		...extra,
	})
	return { c, ev }
}

test('SSE: estado pelo canal de eventos, "tempo" mesclado e sem polling enquanto o canal está aberto', async (t) => {
	const app = await appFalso()
	const { c, ev } = conexao(app)
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => c.modo === 'eventos')
	assert.deepEqual(ev.modos, ['eventos'])
	assert.equal(ev.status[0], 'ok')
	const antes = app.estados()
	app.emitir('tempo', {
		video: { pos: 50, remain: 50 },
		timer: { text: '05:00' },
		audio: { outs: [{ id: 'pgm', db: [-3, -4] }], srcs: [] },
	})
	await ate(() => ev.estados.at(-1).timer.text === '05:00')
	const e = ev.estados.at(-1)
	assert.equal(e.video.pos, 50)
	assert.equal(e.video.loop, true)
	assert.deepEqual(e.audio.outs[0].db, [-3, -4])
	assert.equal(e.program.key, 'cam1', 'o resto do estado vem do último "state"')
	app.estado.playlist.item = 3
	app.emitir('state', app.estado)
	await ate(() => ev.estados.at(-1).playlist.item === 3)
	await dormir(300)
	assert.ok(app.estados() - antes <= 1, `sem polling com o canal aberto (${app.estados() - antes})`)
	// comandos continuam por HTTP
	assert.equal((await c.comando('take')).ok, true)
	await dormir(100)
	assert.ok(app.estados() - antes <= 1, 'comando não volta a fazer polling')
})

test('SSE: canal caído volta ao polling e reabre com espera crescente; silêncio também derruba', async (t) => {
	const app = await appFalso()
	const { c, ev } = conexao(app, { esperaEventos: [150, 1000], silencio: 400 })
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => c.modo === 'eventos')
	const t0 = Date.now()
	app.derrubar()
	await ate(() => c.modo === 'polling')
	const n = app.estados()
	await ate(() => app.estados() > n, 2000)
	assert.equal(c.conectado, 'ok', 'o polling mantém a conexão')
	await ate(() => c.modo === 'eventos' && app.aberturas === 2)
	assert.ok(Date.now() - t0 >= 140, 'espera antes de reabrir')
	assert.deepEqual(ev.modos, ['eventos', 'polling', 'eventos'])
	// app parou de mandar (nem "tempo"): depois de `silencio` ms o polling assume
	await ate(() => c.modo === 'polling', 2000)
	assert.equal(c.falhasEventos, 1, 'segunda queda: a espera dobra (300 ms)')
	await ate(() => app.aberturas === 3, 3000)
})

test('SSE: app antigo (404 em /api/events) fica no polling sem insistir', async (t) => {
	const app = await appFalso({ versao: '1.1.0', estado: ESTADO_11 })
	const { c, ev } = conexao(app)
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.estados.length >= 5)
	await dormir(300)
	assert.equal(c.modo, 'polling')
	assert.equal(c.semEventos, true)
	assert.equal(app.pedidos.filter((p) => p.caminho === '/api/events').length, 1)
	assert.deepEqual(ev.modos, [])
})

test('SSE: PIN vai no canal (pin= e X-Pin); PIN errado = "pin"', async (t) => {
	const app = await appFalso({ pin: '1234' })
	const a = conexao(app)
	const b = conexao(app)
	t.after(() => (a.c.parar(), b.c.parar(), app.fechar()))
	a.c.conectar('127.0.0.1', app.porta, '1234')
	await ate(() => a.c.modo === 'eventos')
	assert.deepEqual(app.pinsSse, ['1234'])
	assert.ok(app.pedidos.some((p) => p.caminho === '/api/events' && p.q.pin === '1234'))
	b.c.conectar('127.0.0.1', app.porta, '999')
	await ate(() => b.ev.status.includes('pin'))
	assert.equal(b.c.modo, 'polling')
})

test('Módulo ligado a um MixPresenter 1.2.0 falso: canal de eventos, atalhos e comandos novos', async (t) => {
	const app = await appFalso()
	const m = criar({ host: '127.0.0.1', port: app.porta }, { estado: null })
	m.conectar()
	t.after(() => (m.conexao.parar(), app.fechar()))
	await ate(() => m.conexao?.modo === 'eventos' && m.atalhos.length === 1)
	assert.equal(m.reg.values.transporte, 'Eventos')
	assert.ok(m.reg.logs.some((l) => /canal de eventos/.test(l[1])))
	assert.deepEqual(
		m.reg.actions.atalho.options[0].choices.map((c) => c.id),
		['grid'],
	)
	// tempo pelo canal chega nas variáveis
	app.emitir('tempo', { video: { pos: 61, remain: 39 }, timer: { text: '04:59' } })
	await ate(() => m.reg.values.timer === '04:59')
	assert.equal(m.reg.values.video_decorrido, '01:01')
	const casos = [
		[
			['led', { by: 'n', n: 2, on: 'toggle' }],
			['led', { n: '2', on: 'toggle' }],
		],
		[
			['led', { by: 'nome', nome: 'Lateral E', on: '1' }],
			['led', { name: 'Lateral E', on: '1' }],
		],
		[
			['saida', { by: 'n', n: 1, on: '0' }],
			['saida', { n: '1', on: '0' }],
		],
		[
			['janela', { bus: 'retorno', on: '1', screen: '2' }],
			['output', { bus: 'retorno', on: '1', screen: '2' }],
		],
		[
			['janela', { bus: 'pgm', on: 'toggle', screen: '' }],
			['output', { bus: 'pgm', on: 'toggle' }],
		],
		[
			['timerout', { on: '1', screen: '1', ndi: '1' }],
			['timerout', { on: '1', screen: '1', ndi: '1' }],
		],
		[
			['nova', { proc: '', preset: 4 }],
			['nova', { proc: '', preset: '4' }],
		],
		[
			['playlist', { cmd: 'next', qual: 'noar' }],
			['playlist/next', {}],
		],
		[
			['playlist', { cmd: 'toggle', qual: 'key', key: 'pl:abertura' }],
			['playlist/toggle', { key: 'pl:abertura' }],
		],
		[
			['playlist_loop', { on: 'toggle' }],
			['playlist/loop', { on: 'toggle' }],
		],
		[
			['video_loop', { on: '0' }],
			['video/loop', { on: '0' }],
		],
		[
			['video_fim', { do: 'black', key: '' }],
			['video/end', { do: 'black' }],
		],
		[
			['video_fim', { do: 'cena', key: 'cam1' }],
			['video/end', { do: 'cena', key: 'cam1' }],
		],
		[
			['video_inout', { in: 'here', out: '' }],
			['video/inout', { in: 'here' }],
		],
		[
			['video_inout', { in: 'clear', out: 'seg', out_seg: 90.5 }],
			['video/inout', { in: 'clear', out: '90.5' }],
		],
		[
			['comp_camada', { alvo: 'lista', camada: '2@comp:pip', visible: 'toggle' }],
			['comp/layer', { key: 'comp:pip', layer: '2', visible: 'toggle' }],
		],
		[
			['kv_set', { by: 'key', key: 'C:/i/kv2.png' }],
			['kv/set', { key: 'C:/i/kv2.png' }],
		],
		[
			['kv_set', { by: 'n', n: 2 }],
			['kv/set', { n: '2' }],
		],
		[
			['fit', { bus: 'preview', mode: 'kv' }],
			['fit', { bus: 'preview', mode: 'kv' }],
		],
		[
			['pres_ocultar', { on: 'toggle', qual: 'atual' }],
			['pres/hide', { on: 'toggle' }],
		],
		[
			['pres_ocultar', { on: '1', qual: 'n', slide: 7 }],
			['pres/hide', { on: '1', slide: '7' }],
		],
		[
			['timer_cue', { n: '3' }],
			['timer/cue', { n: '3' }],
		],
		[
			['timer_add', { sec: -60 }],
			['timer/add', { sec: '-60' }],
		],
		[
			['lr_passador', { alvo: 'programa', regra: 'travado' }],
			['lr/passador', { id: 'r1', regra: 'travado' }],
		],
		[
			['lr_passador', { alvo: 'grupo', grupo: 'g2', regra: 'slot' }],
			['lr/passador', { grupo: 'g2', regra: 'slot' }],
		],
		[
			['linha_take', { lista: 'led', botao: 1, pagina: '*', destino: 'padrao' }],
			['led', { n: '1', on: 'toggle' }],
		],
		[
			['linha_take', { lista: 'cues', botao: 3, pagina: '*', destino: 'padrao' }],
			['timer/cue', { n: '3' }],
		],
	]
	for (const [[id, o], esperado] of casos) {
		const r = await acao(m, id, o)
		assert.equal(r?.ok, true, `${id}: ${JSON.stringify(r)}`)
		assert.deepEqual(app.ultimo(), esperado, id)
	}
	// camada da composição no Programa: sem composição no ar, nada é enviado
	const n = app.pedidos.length
	assert.equal(await acao(m, 'comp_camada', { alvo: 'programa', n: 1, visible: 'toggle' }), null)
	assert.ok(!app.pedidos.slice(n).some((p) => p.caminho === '/api/comp/layer'))
	// passador: o texto de erro do app vai para o log e para ultimo_erro
	await acao(m, 'lr_passador', { alvo: 'programa', regra: 'tela' })
	assert.equal(m.reg.values.ultimo_erro, 'LiveRemote Host 1.0.3 necessário')
	assert.match(m.reg.logs.at(-1)[1], /LiveRemote Host 1\.0\.3 necessário/)
})

test('App antigo: comando da 1.2.0 responde 404 e o log pede a 1.2.0 (os da 1.1.0 continuam pedindo a 1.1.0)', async (t) => {
	const app = await appFalso({ versao: '1.1.0', estado: ESTADO_11 })
	const m = criar({ host: '127.0.0.1', port: app.porta }, { estado: null })
	m.conectar()
	t.after(() => (m.conexao.parar(), app.fechar()))
	await ate(() => m.estado?.version === '1.1.0')
	assert.equal(m.reg.values.transporte, 'Polling')
	await acao(m, 'video_loop', { on: 'toggle' })
	assert.deepEqual(m.reg.logs.at(-1), [
		'warn',
		'O MixPresenter não conhece o comando video/loop: atualize o MixPresenter para a versão 1.2.0 ou mais nova',
	])
	assert.equal(m.reg.values.ultimo_erro, 'Atualize o MixPresenter (1.2.0)')
	const en = criar({ idioma: 'en' })
	en.conexao.comando = async () => ({ ok: false, erro: 'comando desconhecido', status: 404 })
	await acao(en, 'fit', { bus: 'pgm', mode: 'kv' })
	assert.match(en.reg.logs.at(-1)[1], /update MixPresenter to version 1\.2\.0 or newer/)
	assert.equal(en.reg.values.ultimo_erro, 'Update MixPresenter (1.2.0)')
	await acao(en, 'lr_mixminus', { on: 'toggle' })
	assert.match(en.reg.logs.at(-1)[1], /version 1\.1\.0 or newer/)
	// e o estado antigo continua funcionando com os presets novos apagados
	assert.equal(feedback(m, 'api_ausente', { recurso: 'video' }), true)
	assert.equal(feedback(criar({}, { estado: ESTADO }), 'api_ausente', { recurso: 'led' }), true)
})
