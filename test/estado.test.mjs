// Funções puras da leitura do estado e a Conexao contra um MixPresenter falso (servidor HTTP local).
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {
	mmss,
	restante,
	itensDaLista,
	indiceDoNoAr,
	destinoDe,
	comandoDoItem,
	urlComando,
	itemPorNome,
	deslocamentoVideo,
	lerResposta,
	Conexao,
	SONDA_LICENCA,
} from '../src/estado.js'
import { ESTADO } from './ajuda.mjs'

const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
async function ate(cond, ms = 3000) {
	const fim = Date.now() + ms
	while (!cond()) {
		if (Date.now() > fim) throw new Error('tempo esgotado')
		await dormir(10)
	}
}

test('mmss e restante', () => {
	assert.equal(mmss(0), '00:00')
	assert.equal(mmss(83.9), '01:23')
	assert.equal(mmss(3723), '1:02:03')
	assert.equal(mmss('x'), '00:00')
	assert.equal(restante(82.1), '-01:23')
	assert.equal(restante(-5), '-00:00')
})

test('itensDaLista: roteiro, blocos e listas', () => {
	const ro = itensDaLista(ESTADO, 'roteiro')
	assert.deepEqual(
		ro.map((i) => i.estado),
		['', 'no_ar', 'seguinte'],
	)
	const bl = itensDaLista(ESTADO, 'blocos')
	assert.deepEqual(
		bl.map((b) => [b.n, b.estado, b.hora]),
		[
			[1, 'no_ar', '09:00'],
			[2, 'seguinte', '10:30'],
		],
	)
	assert.deepEqual(
		itensDaLista(ESTADO, 'apresentacoes').map((i) => i.estado),
		['', 'ativa'],
	)
	assert.deepEqual(itensDaLista(null, 'cenas'), [])
	assert.deepEqual(itensDaLista(ESTADO, 'nao_existe'), [])
	assert.equal(indiceDoNoAr(ro), 1)
	assert.equal(indiceDoNoAr(itensDaLista(ESTADO, 'apresentacoes')), 1)
	assert.equal(indiceDoNoAr([{ estado: '' }]), -1)
})

test('destinoDe e comandoDoItem', () => {
	assert.equal(destinoDe('padrao', { clique: 'program' }), 'program')
	assert.equal(destinoDe('padrao', {}), 'preview')
	assert.equal(destinoDe('program', {}), 'program')
	assert.deepEqual(comandoDoItem('roteiro', { n: 3 }, 'program'), ['rot/air', { idx: 3 }])
	assert.deepEqual(comandoDoItem('roteiro', { n: 3 }, 'preview'), ['rot/cue', { idx: 3 }])
	assert.deepEqual(comandoDoItem('blocos', { n: 2 }, 'program'), ['rot/block', { n: 2 }])
	assert.deepEqual(comandoDoItem('apresentacoes', { n: 2 }, 'program'), ['list/go', { list: 'apresentacoes', n: 2 }])
	assert.deepEqual(comandoDoItem('videos', { n: 1 }, 'program'), ['list/go', { list: 'videos', n: 1, to: 'program' }])
	assert.equal(comandoDoItem('videos', null, 'program'), null)
})

test('urlComando: parâmetros vazios vão, nulos não; PIN no fim', () => {
	assert.equal(urlComando('http://h:1', 'meet', { on: 1, key: '' }), 'http://h:1/api/meet?on=1&key=')
	assert.equal(urlComando('http://h:1', 'take', { x: null, y: undefined }), 'http://h:1/api/take')
	assert.equal(
		urlComando('http://h:1', 'preview', { key: 'C:/a b.mp4' }, '12'),
		'http://h:1/api/preview?key=C%3A%2Fa+b.mp4&pin=12',
	)
})

test('itemPorNome: sem diferenciar maiúsculas e espaços', () => {
	const itens = itensDaLista(ESTADO, 'apresentacoes')
	assert.equal(itemPorNome(itens, '  painel SAÚDE ')?.n, 2)
	assert.equal(itemPorNome(itens, 'outra'), null)
	assert.equal(itemPorNome(itens, ''), null)
})

test('deslocamentoVideo: ponto absoluto vira pulo relativo', () => {
	const v = { pos: 30, dur: 120 }
	assert.equal(deslocamentoVideo(v, 'fim', 10), 80)
	assert.equal(deslocamentoVideo(v, 'inicio', 5), -25)
	assert.equal(deslocamentoVideo(v, 'inicio', 999), 90)
	assert.equal(deslocamentoVideo(v, 'fim', 999), -30)
	assert.equal(deslocamentoVideo({ pos: 0, dur: 0 }, 'fim', 10), null)
	assert.equal(deslocamentoVideo(null, 'fim', 10), null)
})

test('lerResposta: ok, erro do app, licença, PIN e corpo vazio', async () => {
	const r = (status, corpo) => new Response(corpo == null ? '' : JSON.stringify(corpo), { status })
	assert.deepEqual(await lerResposta(r(200, { ok: true })), { ok: true, erro: '', status: 200 })
	assert.deepEqual(await lerResposta(r(400, { ok: false, erro: 'item não existe' })), {
		ok: false,
		erro: 'item não existe',
		status: 400,
	})
	assert.equal(
		(await lerResposta(r(409, { ok: false, erro: 'sem apresentação ativa' }))).erro,
		'sem apresentação ativa',
	)
	assert.equal((await lerResposta(r(403, { ok: false, erro: 'licenca' }))).erro, 'licenca')
	assert.equal((await lerResposta(r(401, null))).erro, 'pin')
	assert.equal((await lerResposta(r(429, null))).erro, 'pin') // 2.5.0: bloqueado por PIN errado
	assert.equal((await lerResposta(r(500, null))).erro, 'HTTP 500')
	assert.equal((await lerResposta(r(200, null))).ok, true)
})

/** MixPresenter falso: /api/state, comandos, PIN, licença e "ocupado". */
async function appFalso({ pin = '', licenca = true, atraso = 0, bloqueado = false } = {}) {
	const app = {
		pin,
		licenca,
		atraso,
		bloqueado,
		pedidos: [],
		emAndamento: 0,
		maxSimultaneos: 0,
		ocupado: 0,
		estado: structuredClone(ESTADO),
	}
	const servidor = http.createServer(async (req, res) => {
		const u = new URL(req.url, 'http://x')
		app.pedidos.push({ caminho: u.pathname, q: Object.fromEntries(u.searchParams), t: Date.now() })
		app.emAndamento++
		app.maxSimultaneos = Math.max(app.maxSimultaneos, app.emAndamento)
		if (app.atraso) await dormir(app.atraso)
		app.emAndamento--
		const json = (st, o) => {
			res.writeHead(st, { 'content-type': 'application/json' })
			res.end(JSON.stringify(o))
		}
		if (app.bloqueado) return json(429, { ok: false, erro: 'pin', bloqueadoMs: 30000 })
		if (app.pin && u.searchParams.get('pin') !== app.pin) return json(401, { ok: false, erro: 'pin' })
		if (u.pathname === '/api/state') {
			if (app.ocupado > 0) {
				app.ocupado--
				return json(503, { ok: false, erro: 'ocupado' })
			}
			return json(200, app.estado)
		}
		if (!app.licenca) return json(403, { ok: false, erro: 'licenca' })
		if (u.pathname === '/api/take') return json(200, { ok: true })
		if (u.pathname === '/api/list/go') return json(400, { ok: false, erro: 'item não existe' })
		return json(404, { ok: false, erro: 'comando desconhecido' })
	})
	await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
	app.porta = servidor.address().port
	app.fechar = () => new Promise((r) => (servidor.closeAllConnections(), servidor.close(r)))
	return app
}

function conexao(extra = {}) {
	const ev = { estados: 0, status: [], licenca: [] }
	const c = new Conexao({
		aoEstado: () => ev.estados++,
		aoStatus: (st, erro) => ev.status.push([st, erro]),
		aoLicenca: (l) => ev.licenca.push(l),
		...extra,
	})
	return { c, ev }
}

test('Conexao: conecta, recebe o estado e manda comandos', async (t) => {
	const app = await appFalso()
	const { c, ev } = conexao()
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.estados >= 2)
	assert.deepEqual(ev.status[0], ['ok', undefined])
	await ate(() => ev.licenca.length === 1)
	assert.deepEqual(ev.licenca, [true])
	assert.ok(app.pedidos.some((p) => p.caminho === `/api/${SONDA_LICENCA}`))
	const ok = await c.comando('take')
	assert.equal(ok.ok, true)
	const erro = await c.comando('list/go', { list: 'cenas', n: 9 })
	assert.deepEqual([erro.ok, erro.erro, erro.status], [false, 'item não existe', 400])
	assert.equal(c.licenca, true)
})

test('Conexao: sem licença vira aviso e volta sozinha quando a licença chega', async (t) => {
	const app = await appFalso({ licenca: false })
	const { c, ev } = conexao({ sondaBloqueada: 50 })
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.licenca.length === 1)
	assert.deepEqual(ev.licenca, [false])
	const r = await c.comando('take')
	assert.deepEqual([r.ok, r.erro, r.status], [false, 'licenca', 403])
	assert.equal(c.conectado, 'ok', 'sem licença continua conectado (o estado é lido)')
	app.licenca = true
	await ate(() => ev.licenca.length === 2)
	assert.deepEqual(ev.licenca, [false, true])
})

test('Conexao: um comando que passa limpa o aviso de licença na hora', async (t) => {
	const app = await appFalso({ licenca: false })
	const { c, ev } = conexao({ sondaBloqueada: 60000 })
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.licenca.length === 1)
	app.licenca = true
	assert.equal((await c.comando('take')).ok, true)
	assert.deepEqual(ev.licenca, [false, true])
})

test('Conexao: bloqueado por PIN errado (429) = "pin", e conecta quando o bloqueio acaba', async (t) => {
	const app = await appFalso({ bloqueado: true })
	const { c, ev } = conexao()
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.status.length === 1)
	assert.deepEqual(ev.status[0], ['pin', 'HTTP 429'])
	app.bloqueado = false
	await ate(() => ev.estados >= 1, 8000) // tenta de novo em 5 s
	assert.equal(ev.status.at(-1)[0], 'ok')
})

test('Conexao: PIN errado = "pin"; com o PIN certo conecta', async (t) => {
	const app = await appFalso({ pin: '1234' })
	const a = conexao()
	const b = conexao()
	t.after(() => (a.c.parar(), b.c.parar(), app.fechar()))
	a.c.conectar('127.0.0.1', app.porta, '999')
	await ate(() => a.ev.status.length === 1)
	assert.deepEqual(a.ev.status[0], ['pin', 'HTTP 401'])
	assert.equal((await a.c.comando('take')).erro, 'sem conexão')
	b.c.conectar('127.0.0.1', app.porta, ' 1234 ')
	await ate(() => b.ev.estados >= 1)
	assert.equal(b.ev.status[0][0], 'ok')
})

test('Conexao: sem app espera mais a cada tentativa (0,5 s, 1 s, 2 s…)', async (t) => {
	const app = await appFalso()
	const porta = app.porta
	await app.fechar()
	const tentativas = []
	const { c, ev } = conexao({
		espera: [40, 160],
		buscar: (...a) => (tentativas.push(Date.now()), fetch(...a)),
	})
	t.after(() => c.parar())
	c.conectar('127.0.0.1', porta, '')
	await ate(() => tentativas.length >= 5, 4000)
	c.parar()
	assert.equal(ev.status.length, 1, 'a queda é avisada uma vez só')
	assert.equal(ev.status[0][0], 'falha')
	const intervalos = tentativas.slice(1).map((x, i) => x - tentativas[i])
	assert.ok(intervalos[0] >= 35 && intervalos[0] < 120, `1º intervalo ${intervalos[0]}`)
	assert.ok(intervalos[1] >= 75, `2º intervalo ${intervalos[1]}`)
	assert.ok(intervalos[3] >= 150, `4º intervalo ${intervalos[3]}`)
	assert.equal(c.esperaSemConexao(), 160)
})

test('Conexao: app ocupado por um instante não derruba; parado de vez, derruba', async (t) => {
	const app = await appFalso()
	const { c, ev } = conexao({ intervalo: 20, tolerancia: 300 })
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.estados >= 2)
	app.ocupado = 2
	await ate(() => app.ocupado === 0)
	await dormir(60)
	assert.deepEqual(
		ev.status.map((s) => s[0]),
		['ok'],
	)
	app.ocupado = 1000
	await ate(() => ev.status.length === 2, 3000)
	assert.equal(ev.status[1][0], 'falha')
	app.ocupado = 0
	await ate(() => ev.status.length === 3, 4000)
	assert.equal(ev.status[2][0], 'ok')
})

test('Conexao: nunca dois pedidos de estado ao mesmo tempo (app lento)', async (t) => {
	const app = await appFalso({ atraso: 80 })
	const { c, ev } = conexao({ intervalo: 5, sondaLivre: 60000 })
	t.after(() => (c.parar(), app.fechar()))
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.estados >= 3)
	// comandos no meio do polling também não fazem o polling se atropelar
	await Promise.all([c.comando('take'), c.comando('take')])
	await ate(() => ev.estados >= 5)
	const estado = app.pedidos.filter((p) => p.caminho === '/api/state')
	for (let i = 1; i < estado.length; i++)
		assert.ok(estado[i].t - estado[i - 1].t >= 70, 'pedido de estado antes da resposta do anterior')
})

test('Conexao: parar() para tudo (sem pedidos depois)', async (t) => {
	const app = await appFalso()
	const { c, ev } = conexao()
	t.after(() => app.fechar())
	c.conectar('127.0.0.1', app.porta, '')
	await ate(() => ev.estados >= 1)
	c.parar()
	await dormir(30)
	const n = app.pedidos.length
	await dormir(300)
	assert.equal(app.pedidos.length, n)
	assert.equal((await c.comando('take')).erro, 'sem conexão')
})
