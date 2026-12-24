// MixPresenter 1.1.0 (módulo 2.2.0): licença no estado, mixer de áudio, modo/vista, remotos do LiveRemote e retorno.
// Leitura do estado, comandos contra um MixPresenter 1.1.0 falso e compatibilidade com apps antigos.
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {
	textoDb,
	volumeDb,
	niveis,
	paramsAudio,
	licencaDoEstado,
	remotoEm,
	itensDaLista,
	comandoDoItem,
	comandoDesconhecido,
	fonteAudio,
	Conexao,
	SONDA_LICENCA,
} from '../src/estado.js'
import { criar, acao, feedback, ESTADO, ESTADO_11 } from './ajuda.mjs'

const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
async function ate(cond, ms = 3000) {
	const fim = Date.now() + ms
	while (!cond()) {
		if (Date.now() > fim) throw new Error('tempo esgotado')
		await dormir(10)
	}
}

// ---------------------------------------------------------------- funções puras
test('Áudio: volume do fader em dB, níveis do medidor e parâmetros', () => {
	assert.equal(textoDb(100), '0.0 dB')
	assert.equal(textoDb(50), '-6.0 dB')
	assert.equal(textoDb(125), '+1.9 dB')
	assert.equal(textoDb(0), '-∞ dB')
	assert.equal(textoDb(undefined), '')
	assert.equal(volumeDb(0), -Infinity)
	assert.deepEqual(niveis({ db: [-12.26, -80] }), [-12.5, -60])
	assert.deepEqual(niveis({ db: [-3.1, 2] }), [-3, 0])
	assert.deepEqual(niveis({ db: -20 }), [-20, -20], 'mono')
	assert.deepEqual(niveis(null), [-60, -60])
	assert.deepEqual(paramsAudio({ acao: 'mute', mute: '1' }), { mute: '1' })
	assert.deepEqual(paramsAudio({ acao: 'mute', mute: 'x' }), { mute: 'toggle' })
	assert.deepEqual(paramsAudio({}), { mute: 'toggle' }, 'vazio = alternar')
	assert.deepEqual(paramsAudio({ acao: 'vol', vol: 140 }), { vol: 125 })
	assert.deepEqual(paramsAudio({ acao: 'd', d: -5 }), { d: -5 })
	assert.equal(fonteAudio(ESTADO_11, { by: 'key', key: 'mic1' })?.name, 'Mic 1')
	assert.equal(fonteAudio(ESTADO_11, { by: 'n', n: 2 })?.key, 'C:/v/abertura.mp4')
	assert.equal(fonteAudio(ESTADO, { by: 'n', n: 1 }), null, 'app antigo: sem áudio')
})

test('Licença no estado, remotos, linhas novas e "comando desconhecido"', () => {
	assert.deepEqual(licencaDoEstado(ESTADO_11), { liberada: true, trial: true, teste: false, dias: 3 })
	assert.deepEqual(licencaDoEstado({ licenca: { liberada: false } }), {
		liberada: false,
		trial: false,
		teste: false,
		dias: null,
	})
	assert.equal(licencaDoEstado(ESTADO), null, 'app antigo: sem o campo')
	assert.equal(remotoEm(ESTADO_11, 'programa')?.id, 'r1')
	assert.equal(remotoEm(ESTADO_11, 'preview')?.id, 'r3')
	assert.equal(remotoEm(ESTADO, 'programa'), null)
	assert.deepEqual(
		itensDaLista(ESTADO_11, 'audio').map((i) => [i.n, i.nome, i.estado, i.mute]),
		[
			[1, 'Mic 1', 'no_ar', false],
			[2, 'Vinheta abertura', '', true],
		],
	)
	assert.deepEqual(
		itensDaLista(ESTADO_11, 'remotos').map((i) => [i.nome, i.estado]),
		[
			['Dra. Ana', 'no_ar'],
			['Bruno', ''],
			['Carla', 'preview'],
		],
	)
	const semLista = { ...structuredClone(ESTADO_11), lists: { ...ESTADO_11.lists, remotos: undefined } }
	assert.equal(itensDaLista(semLista, 'remotos').length, 3, 'sem lists.remotos usa remotos[]')
	assert.deepEqual(itensDaLista(ESTADO, 'audio'), [])
	assert.deepEqual(comandoDoItem('audio', { n: 1, key: 'mic1' }, 'preview'), [
		'audio/src',
		{ key: 'mic1', mute: 'toggle' },
	])
	assert.deepEqual(comandoDoItem('remotos', { n: 1, key: 'lr:r1' }, 'program'), ['program', { key: 'lr:r1' }])
	assert.deepEqual(comandoDoItem('remotos', { n: 1, key: 'lr:r1' }, 'preview'), ['preview', { key: 'lr:r1' }])
	assert.equal(comandoDoItem('remotos', { n: 2, key: '' }, 'preview'), null, 'remoto sem sinal não manda nada')
	assert.equal(comandoDesconhecido({ status: 404, erro: 'comando desconhecido' }), true)
	assert.equal(comandoDesconhecido({ status: 404, erro: 'item não existe' }), false)
	assert.equal(comandoDesconhecido({ status: 400, erro: 'comando desconhecido' }), false)
})

// ---------------------------------------------------------------- MixPresenter falso (1.1.0 ou antigo)
async function appFalso({ versao = '1.1.0', estado = ESTADO_11 } = {}) {
	const app = { versao, pedidos: [], estado: structuredClone(estado), lrConectado: true }
	const servidor = http.createServer((req, res) => {
		const u = new URL(req.url, 'http://x')
		const q = Object.fromEntries(u.searchParams)
		app.pedidos.push({ caminho: u.pathname, q })
		const json = (st, o) => {
			res.writeHead(st, { 'content-type': 'application/json' })
			res.end(JSON.stringify(o))
		}
		const c = u.pathname
		if (c === '/api/state') return json(200, app.estado)
		if (app.estado.licenca?.liberada === false) return json(403, { ok: false, erro: 'licenca' })
		const novo = app.versao === '1.1.0'
		if (c === '/api/take') return json(200, { ok: true })
		if (novo && c === '/api/audio/out') {
			const o = app.estado.audio.outs.find((x) => x.id === q.bus)
			if (!o) return json(400, { ok: false, erro: 'bus inválido' })
			if (q.vol != null) o.vol = Number(q.vol)
			if (q.d != null) o.vol = Math.max(0, Math.min(125, o.vol + Number(q.d)))
			if (q.mute != null) o.mute = q.mute === 'toggle' || q.mute === '' ? !o.mute : q.mute === '1'
			return json(200, { ok: true, vol: o.vol, mute: o.mute })
		}
		if (novo && c === '/api/audio/src') {
			const l = app.estado.audio.srcs
			const s = q.key != null ? l.find((x) => x.key === q.key) : l[Number(q.n) - 1]
			if (!s) return json(400, { ok: false, erro: 'fonte não está tocando' })
			if (q.d != null) s.vol = Math.max(0, Math.min(125, s.vol + Number(q.d)))
			if (q.mute != null) s.mute = q.mute === 'toggle' ? !s.mute : q.mute === '1'
			return json(200, { ok: true, vol: s.vol, mute: s.mute })
		}
		if (novo && ['/api/mode', '/api/view', '/api/return', '/api/preview', '/api/program'].includes(c))
			return json(200, { ok: true })
		if (novo && c.startsWith('/api/lr/')) {
			if (!app.lrConectado) return json(409, { ok: false, erro: 'LiveRemote desconectado' })
			return json(200, { ok: true, enviado: true })
		}
		return json(404, { ok: false, erro: 'comando desconhecido' })
	})
	await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
	app.porta = servidor.address().port
	app.fechar = () => new Promise((r) => (servidor.closeAllConnections(), servidor.close(r)))
	// leituras do módulo (estado, canal de eventos da 1.2.0, lista de atalhos) não são comandos
	const leitura = (c) => ['/api/state', '/api/events', '/api/hotkeys'].includes(c)
	app.ultimo = () => app.pedidos.filter((p) => !leitura(p.caminho)).at(-1)
	app.comandos = () => app.pedidos.filter((p) => !leitura(p.caminho)).length
	return app
}

/** Instância do módulo ligada de verdade (Conexao HTTP) ao app falso. */
async function ligar(t, app, config = {}) {
	const m = criar({ host: '127.0.0.1', port: app.porta, ...config }, { estado: null })
	m.conectar()
	t.after(() => (m.conexao.parar(), app.fechar()))
	await ate(() => m.estado?.version === app.estado.version)
	return m
}

test('Conexao: licença vem do estado (1.1.0) sem sonda; comando que passa não "adivinha" licença', async (t) => {
	const app = await appFalso({ estado: { ...ESTADO_11, licenca: { liberada: false, trial: false, teste: false } } })
	const lic = []
	const c = new Conexao({ aoEstado: () => {}, aoStatus: () => {}, aoLicenca: (l) => lic.push(l) })
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => lic.length === 1)
	assert.deepEqual(lic, [false])
	assert.equal(c.licencaNoEstado, true)
	await dormir(60)
	assert.ok(!app.pedidos.some((p) => p.caminho === `/api/${SONDA_LICENCA}`), 'sem sonda com a licença no estado')
	app.estado.licenca = { liberada: true, trial: true, teste: false, diasRestantes: 2 }
	await ate(() => lic.length === 2)
	assert.deepEqual(lic, [false, true])
})

test('Módulo: variáveis, status e feedbacks novos com o estado da 1.1.0', () => {
	const m = criar({}, { estado: ESTADO_11 })
	const v = m.reg.values
	assert.equal(v.licenca, 'Trial')
	assert.equal(v.licenca_tipo, 'Trial')
	assert.equal(v.licenca_dias, 3)
	assert.equal(v.licenca_dias_texto, '3 dias')
	assert.deepEqual(m.reg.status.at(-1), ['ok', 'Trial: 3 dias'])
	assert.equal(v.audio_pgm_db, '0.0 dB')
	assert.equal(v.audio_pgm_volume, '0.0 dB')
	assert.equal(v.audio_pgm_vol, 100)
	assert.equal(v.audio_pgm_nivel_l, -12.5)
	assert.equal(v.audio_pgm_nivel, '-12 dB')
	assert.equal(v.audio_preview_mute, 'Sim')
	assert.equal(v.audio_preview_pct, '50%')
	assert.equal(v.audio_remotos_nivel_l, -60, 'piso de -60 dB')
	assert.equal(v.audio_remotos_nivel_r, -2)
	assert.equal(v.audio_busremotos_db, '-∞ dB')
	assert.equal(v.audio_total, 2)
	assert.equal(v.audio_b1, 'Mic 1')
	assert.equal(v.modo, 'Ao vivo')
	assert.equal(v.vista, 'Roteiro')
	assert.equal(v.retorno_modo, 'Automático')
	assert.equal(v.retorno_efetivo, 'Apresentador')
	assert.equal(v.retorno_timer, 'Sim')
	assert.equal(v.lr_conexao, 'Conectado')
	assert.equal(v.lr_mixminus, 'Desligado')
	assert.equal(v.remotos_total, 3)
	assert.equal(v.remotos_conectados, 2)
	assert.equal(v.remotos_resumo, '2/3 conectados')
	assert.equal(v.remotos_b3, 'Carla')
	assert.equal(v.remoto_no_ar, 'Dra. Ana')
	assert.equal(v.remoto_no_ar_grupo, 'Painel 1')
	assert.equal(v.remoto_preview, 'Carla')
	assert.equal(v.tela_com, 'Dra. Ana')
	assert.equal(v.pedidos_total, 1)
	assert.equal(v.pedido_nome, 'Bruno')
	assert.equal(v.pedido_grupo, 'Painel 1')
	// volume em %
	const pct = criar({ volume_em: 'pct' }, { estado: ESTADO_11 })
	assert.equal(pct.reg.values.audio_pgm_volume, '100%')
	// feedbacks (as linhas de áudio e de remotos com 3 posições na página 1)
	for (const b of [1, 2, 3]) {
		m.linhas.registrar(`a${b}`, 'audio', '1', b)
		m.linhas.registrar(`r${b}`, 'remotos', '1', b)
	}
	assert.equal(feedback(m, 'ao_vivo', {}), true)
	assert.equal(feedback(m, 'vista_e', { v: 'roteiro' }), true)
	assert.equal(feedback(m, 'modo_e', { m: 'montagem' }), false)
	assert.equal(feedback(m, 'audio_out_mudo', { bus: 'preview' }), true)
	assert.equal(feedback(m, 'audio_out_mudo', { bus: 'pgm' }), false)
	assert.equal(feedback(m, 'audio_src_mudo', { by: 'key', key: 'C:/v/abertura.mp4' }), true)
	assert.equal(feedback(m, 'audio_linha_mudo', { botao: 2, pagina: '1' }), true)
	assert.equal(feedback(m, 'audio_linha_valor', { botao: 1, pagina: '1', campo: 'nivel_l' }), -20)
	assert.equal(feedback(m, 'audio_out_valor', { bus: 'preview', campo: 'volume' }), '-6.0 dB')
	assert.equal(feedback(m, 'retorno_modo', { mode: 'auto' }), true)
	assert.equal(feedback(m, 'retorno_efetivo', { mode: 'apresentador' }), true)
	assert.equal(feedback(m, 'retorno_timer', {}), true)
	assert.equal(feedback(m, 'pedido_pendente', {}), true)
	assert.equal(feedback(m, 'lr_desconectado', {}), false)
	assert.equal(feedback(m, 'remoto_tem', { onde: 'programa' }), true)
	assert.equal(feedback(m, 'remoto_estado', { id: 'r3', estado: 'pvw' }), true)
	assert.equal(feedback(m, 'remoto_estado', { id: 'r3', estado: 'offline' }), true)
	assert.equal(feedback(m, 'tela_liberada', { alvo: 'programa' }), true)
	assert.equal(feedback(m, 'tela_liberada', { alvo: 'grupo', grupo: 'g2' }), false)
	assert.equal(feedback(m, 'remoto_linha_offline', { botao: 2, pagina: '1' }), true, 'Bruno: conectado sem sinal')
	assert.equal(feedback(m, 'remoto_linha_offline', { botao: 1, pagina: '1' }), false)
	assert.equal(feedback(m, 'remoto_linha_info', { botao: 1, pagina: '1', campo: 'status' }), 'no ar')
	assert.equal(feedback(m, 'remoto_linha_info', { botao: 2, pagina: '1', campo: 'status' }), 'aguardando')
	assert.equal(feedback(m, 'licenca_trial', {}), true)
	assert.equal(feedback(m, 'licenca_expirando', { dias: 7 }), true)
	assert.equal(feedback(m, 'licenca_expirando', { dias: 2 }), false)
	for (const r of ['audio', 'remotos', 'modo', 'retorno', 'licenca'])
		assert.equal(feedback(m, 'api_ausente', { recurso: r }), false, r)
	// licença bloqueada no estado vira aviso (mesmo sem 403)
	m.receberEstado({ ...structuredClone(ESTADO_11), licenca: { liberada: false } })
	assert.equal(m.reg.status.at(-1)[0], 'unknown_warning')
	assert.equal(m.reg.values.licenca, 'Sem licença')
	assert.equal(feedback(m, 'sem_licenca', {}), true)
	// LiveRemote desconectado
	m.receberEstado({ ...structuredClone(ESTADO_11), liveremote: { conectado: false, mixminus: true } })
	assert.equal(feedback(m, 'lr_desconectado', {}), true)
	assert.equal(feedback(m, 'lr_mixminus', {}), true)
	assert.equal(m.reg.values.lr_conexao, 'Desconectado')
})

test('Módulo: app antigo (sem os campos novos) esconde os recursos e mantém as variáveis da 2.1', () => {
	const m = criar({})
	for (const r of ['audio', 'remotos', 'modo', 'retorno', 'licenca'])
		assert.equal(feedback(m, 'api_ausente', { recurso: r }), true, r)
	const v = m.reg.values
	assert.equal(v.licenca, 'OK', '2.1: licença pela resposta dos comandos')
	assert.equal(v.licenca_dias, '')
	assert.equal(v.audio_pgm_volume, '')
	assert.equal(v.audio_pgm_nivel_l, -60, 'medidor no piso (a barra fica vazia)')
	assert.equal(v.modo, '')
	assert.equal(v.remotos_total, 0)
	assert.equal(v.lr_conexao, '')
	assert.equal(feedback(m, 'audio_out_mudo', { bus: 'pgm' }), false)
	assert.equal(feedback(m, 'lr_desconectado', {}), false)
	assert.equal(feedback(m, 'ao_vivo', {}), false)
	// desconectado: api_ausente não acende (quem manda é o "sem conexão")
	const d = criar({}, { estado: null })
	assert.equal(feedback(d, 'api_ausente', { recurso: 'audio' }), false)
})

test('Módulo: medidor muda só os feedbacks de nível; pedido pendente pisca a cada leitura', () => {
	const m = criar({}, { estado: ESTADO_11 })
	const checados = []
	m.checkFeedbacks = (...ids) => checados.push(ids)
	let todos = 0
	m.checkAllFeedbacks = () => todos++
	const e = structuredClone(ESTADO_11)
	e.pedidos = []
	m.receberEstado(e)
	assert.equal(todos, 1, 'pedido saiu: muda o estado')
	checados.length = 0
	const e2 = structuredClone(e)
	e2.audio.outs[0].db = [-6, -7]
	m.receberEstado(e2)
	assert.equal(todos, 1, 'nível não recalcula tudo')
	assert.deepEqual(checados, [['audio_out_valor', 'audio_src_valor', 'audio_linha_valor']])
	assert.equal(m.reg.values.audio_pgm_nivel_l, -6)
	checados.length = 0
	m.receberEstado(structuredClone(ESTADO_11))
	m.receberEstado(structuredClone(ESTADO_11))
	assert.ok(checados.at(-1).includes('pedido_piscando'))
})

test('Comandos novos contra um MixPresenter 1.1.0 falso', async (t) => {
	const app = await appFalso()
	const m = await ligar(t, app)
	const ultimo = () => {
		const p = app.ultimo()
		return [p.caminho.replace('/api/', ''), p.q]
	}
	// áudio: saída, fonte e linha; a resposta {vol, mute} aparece na hora nas variáveis
	await acao(m, 'audio_out', { bus: 'pgm', acao: 'd', d: 5 })
	assert.deepEqual(ultimo(), ['audio/out', { bus: 'pgm', d: '5' }])
	assert.equal(m.reg.values.audio_pgm_vol, 105)
	await acao(m, 'audio_out', { bus: 'preview', acao: 'mute', mute: 'toggle' })
	assert.deepEqual(ultimo(), ['audio/out', { bus: 'preview', mute: 'toggle' }])
	assert.equal(m.reg.values.audio_preview_mute, 'Não')
	await acao(m, 'audio_out', { bus: 'remotos', acao: 'vol', vol: 80 })
	assert.deepEqual(ultimo(), ['audio/out', { bus: 'remotos', vol: '80' }])
	await acao(m, 'audio_src', { by: 'key', key: 'mic1', acao: 'mute', mute: '1' })
	assert.deepEqual(ultimo(), ['audio/src', { key: 'mic1', mute: '1' }])
	await acao(m, 'audio_src', { by: 'n', n: 2, acao: 'd', d: -10 })
	assert.deepEqual(ultimo(), ['audio/src', { n: '2', d: '-10' }])
	await acao(m, 'audio_linha', { botao: 2, pagina: '1', acao: 'mute', mute: 'toggle' })
	assert.deepEqual(ultimo(), ['audio/src', { key: 'C:/v/abertura.mp4', mute: 'toggle' }])
	// modo, vista e retorno
	await acao(m, 'modo', { m: 'toggle' })
	assert.deepEqual(ultimo(), ['mode', { m: 'toggle' }])
	await acao(m, 'vista', { v: 'painel' })
	assert.deepEqual(ultimo(), ['view', { v: 'painel' }])
	await acao(m, 'retorno', { mode: 'programa', timer: '' })
	assert.deepEqual(ultimo(), ['return', { mode: 'programa' }])
	await acao(m, 'retorno', { mode: '', timer: 'toggle' })
	assert.deepEqual(ultimo(), ['return', { timer: 'toggle' }])
	// LiveRemote
	await acao(m, 'lr_aviso', { alvo: 'programa', msg: '30s' })
	assert.deepEqual(ultimo(), ['lr/aviso', { id: 'r1', texto: '30 s' }])
	await acao(m, 'lr_aviso', { alvo: 'programa', msg: 'encerrar' })
	assert.deepEqual(ultimo(), ['lr/aviso', { id: 'r1', texto: 'Encerrar' }])
	await acao(m, 'lr_aviso', { alvo: 'grupo', grupo: 'g2', msg: 'texto', texto: ' Olhe o chat ' })
	assert.deepEqual(ultimo(), ['lr/aviso', { grupo: 'g2', texto: 'Olhe o chat' }])
	await acao(m, 'lr_aviso', { alvo: 'remoto', id: 'r2', msg: '1min' })
	assert.deepEqual(ultimo(), ['lr/aviso', { id: 'r2', texto: '1 min' }])
	await acao(m, 'lr_tela', { acao: 'liberar', alvo: 'preview' })
	assert.deepEqual(ultimo(), ['lr/tela', { grupo: 'g2', acao: 'liberar', para: 'r3' }])
	await acao(m, 'lr_tela', { acao: 'recolher', alvo: 'programa' })
	assert.deepEqual(ultimo(), ['lr/tela', { grupo: 'g1', acao: 'recolher' }])
	await acao(m, 'lr_pedido', { acao: 'aprovar', qual: 'primeiro' })
	assert.deepEqual(ultimo(), ['lr/pedido', { acao: 'aprovar' }])
	await acao(m, 'lr_pedido', { acao: 'recusar', qual: 'especifico', grupo: 'g1', de: 'r2' })
	assert.deepEqual(ultimo(), ['lr/pedido', { acao: 'recusar', grupo: 'g1', de: 'r2' }])
	await acao(m, 'lr_mixminus', { on: '1' })
	assert.deepEqual(ultimo(), ['lr/mixminus', { on: '1' }])
	// remotos: câmera pelas rotas de sempre (ação e linha rotativa)
	await acao(m, 'remoto', { id: 'r3', fonte: 'camera', destino: 'program' })
	assert.deepEqual(ultimo(), ['program', { key: 'lr:r3' }])
	await acao(m, 'remoto', { id: 'r1', fonte: 'tela', destino: 'preview' })
	assert.deepEqual(ultimo(), ['preview', { key: 'lr:r1:tela' }])
	await acao(m, 'linha_take', { lista: 'remotos', botao: 1, pagina: '1', destino: 'padrao' })
	assert.deepEqual(ultimo(), ['preview', { key: 'lr:r1' }])
	const comandos = () => app.comandos()
	const n = comandos()
	await acao(m, 'remoto', { id: 'r2', fonte: 'camera', destino: 'preview' })
	assert.equal(comandos(), n, 'remoto sem sinal: nada enviado')
	assert.match(m.reg.logs.at(-1)[1], /Bruno/)
	// LiveRemote desconectado: 409 vai para o log e para ultimo_erro
	app.lrConectado = false
	await acao(m, 'lr_aviso', { alvo: 'programa', msg: '2min' })
	assert.equal(m.reg.values.ultimo_erro, 'LiveRemote desconectado')
	assert.match(m.reg.logs.at(-1)[1], /LiveRemote desconectado/)
	await acao(m, 'take', {})
	assert.equal(m.reg.values.ultimo_erro, '')
})

test('App antigo: comando novo responde 404 "comando desconhecido" e o log pede a 1.1.0', async (t) => {
	const app = await appFalso({ versao: '1.0.9', estado: ESTADO })
	const m = await ligar(t, app)
	assert.equal(feedback(m, 'api_ausente', { recurso: 'audio' }), true)
	await acao(m, 'modo', { m: 'aovivo' })
	assert.deepEqual(m.reg.logs.at(-1), [
		'warn',
		'O MixPresenter não conhece o comando mode: atualize o MixPresenter para a versão 1.1.0 ou mais nova',
	])
	assert.equal(m.reg.values.ultimo_erro, 'Atualize o MixPresenter (1.1.0)')
	assert.equal(m.conexao.licenca, true, '404 com licença: comandos liberados')
	const en = criar({ idioma: 'en' })
	en.conexao.comando = async () => ({ ok: false, erro: 'comando desconhecido', status: 404 })
	await acao(en, 'lr_mixminus', { on: 'toggle' })
	assert.match(en.reg.logs.at(-1)[1], /update MixPresenter to version 1\.1\.0 or newer/)
})

test('Presets novos: seções, medidor, giro do Stream Deck+ e os dois estilos', () => {
	const m = criar({})
	const { secoes, presets: P } = m.reg.presets
	const ids = secoes.map((s) => s.id)
	for (const s of ['audio', 'modo_audio', 'modo_remotos', 'remotos', 'modo', 'retorno']) assert.ok(ids.includes(s), s)
	for (const id of [
		'audio_pgm_mudo',
		'audio_pgm_mais',
		'audio_pgm_menos',
		'audio_pgm_nivel',
		'audio_busremotos_mudo',
		'audio_menu',
		'audio_botao',
		'audio_mais',
		'audio_menos',
		'remotos_menu',
		'remotos_botao',
		'remotos_pvw',
		'remotos_pgm',
		'lr_status',
		'lr_no_ar',
		'lr_pedido_aprovar',
		'lr_pedido_recusar',
		'lr_aviso_30s',
		'lr_aviso_encerrar',
		'lr_aviso_texto',
		'lr_tela_liberar',
		'lr_tela_recolher',
		'lr_mixminus',
		'modo_aovivo',
		'modo_montagem',
		'vista_toggle',
		'vista_painel',
		'vista_roteiro',
		'retorno_auto',
		'retorno_cronometro',
		'retorno_timer',
		'retorno',
		'licenca',
	])
		assert.ok(P[id], id)
	// medidor: duas barras de -60 a 0 dB nas cores do app, ligadas às variáveis da saída
	const mudo = P.audio_pgm_mudo
	const barras = mudo.elements.filter((e) => e.type === 'gauge')
	assert.deepEqual(
		barras.map((b) => b.value.value),
		['$(MixPresenter:audio_pgm_nivel_l)', '$(MixPresenter:audio_pgm_nivel_r)'],
	)
	assert.deepEqual(
		barras[0].stops.map((s) => s.value),
		[-60, -12, -3],
	)
	assert.deepEqual(
		P.audio_botao.elements.filter((e) => e.type === 'gauge').map((b) => b.value.value),
		['$(local:nivel_l)', '$(local:nivel_r)'],
	)
	// Stream Deck+: girar = volume (d), apertar = mudo
	assert.deepEqual(mudo.steps[0].down[0].options, { bus: 'pgm', acao: 'mute', mute: 'toggle', vol: 100, d: 0 })
	assert.equal(mudo.steps[0].rotate_left[0].options.d, -2)
	assert.equal(mudo.steps[0].rotate_right[0].options.d, 2)
	assert.equal(P.audio_botao.steps[0].rotate_right[0].actionId, 'audio_linha')
	// mudo: vermelho com o ícone de alto-falante cortado
	const fbMudo = mudo.feedbacks.find((f) => f.feedbackId === 'audio_out_mudo')
	assert.ok(fbMudo.styleOverrides.some((o) => o.elementProperty === 'base64Image'))
	// estilos: as camadas leem a variável estilo (Faixa e Bloco)
	for (const id of ['audio_pgm_mudo', 'lr_pedido_aprovar', 'modo_aovivo', 'retorno_auto'])
		assert.equal(P[id].elements.find((e) => e.id === 'fundo').color.isExpression, true, id)
	// app antigo: as teclas novas apagam com "Requer 1.1"
	const aus = P.lr_aviso_30s.feedbacks.find((f) => f.feedbackId === 'api_ausente')
	assert.equal(aus.options.recurso, 'remotos')
	assert.ok(aus.styleOverrides.some((o) => o.elementProperty === 'text' && o.override.value === 'Requer 1.1'))
	// linhas: as teclas da linha de remotos e de áudio registram a posição
	assert.ok(P.remotos_botao.localVariables.some((l) => l.feedbackId === 'remoto_linha_info'))
	assert.ok(P.audio_mais.localVariables.some((l) => l.feedbackId === 'audio_linha_valor'))
})

test('English com o estado da 1.1.0: avisos no idioma da conexão, status e variáveis', async () => {
	const m = criar({ idioma: 'en' }, { estado: ESTADO_11 })
	assert.deepEqual(m.reg.status.at(-1), ['ok', 'Trial: 3 days'])
	const v = m.reg.values
	assert.equal(v.modo, 'Live')
	assert.equal(v.vista, 'Rundown')
	assert.equal(v.retorno_efetivo, 'Presenter')
	assert.equal(v.remotos_resumo, '2/3 connected')
	assert.equal(v.audio_preview_mute, 'Yes')
	await acao(m, 'lr_aviso', { alvo: 'programa', msg: 'encerrar' })
	assert.deepEqual(m.reg.enviados.at(-1), ['lr/aviso', { id: 'r1', texto: 'Wrap up' }])
})
