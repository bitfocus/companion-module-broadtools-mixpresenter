// O módulo sem o Companion: status, respostas dos comandos, ações novas, variáveis e compatibilidade com a 2.0.
import test from 'node:test'
import assert from 'node:assert/strict'
import { criar, acao, feedback, ESTADO } from './ajuda.mjs'
import { iconesFaltando, FAMILIAS, ESTADOS } from '../src/visual.js'

test('Status: conexão, PIN, licença (aviso) e volta ao normal', () => {
	const m = criar({})
	const ultimo = () => m.reg.status.at(-1)
	m.conexao.conectado = null
	m.atualizarStatus()
	assert.equal(ultimo()[0], 'connecting')
	m.conexao.conectado = 'ok'
	m.atualizarStatus()
	assert.deepEqual(ultimo(), ['ok', null])
	m.conexao.licenca = false
	m.atualizarStatus()
	assert.deepEqual(ultimo(), ['unknown_warning', 'MixPresenter sem licença: comandos bloqueados'])
	const n = m.reg.status.length
	m.atualizarStatus()
	assert.equal(m.reg.status.length, n, 'status repetido não é mandado de novo')
	m.conexao.conectado = 'pin'
	m.atualizarStatus()
	assert.deepEqual(ultimo(), ['authentication_failure', 'Senha (PIN) errada'])
	m.conexao.conectado = 'falha'
	m.atualizarStatus()
	assert.equal(ultimo()[0], 'connection_failure')
	m.conexao.conectado = 'ok'
	m.conexao.licenca = true
	m.atualizarStatus()
	assert.deepEqual(ultimo(), ['ok', null])
})

test('Comandos: erro do app vai para o log e para a variável ultimo_erro; acerto limpa', async () => {
	const m = criar({})
	let resposta = { ok: false, erro: 'sem apresentação ativa', status: 409 }
	m.conexao.comando = async () => resposta
	await acao(m, 'slide_next', {})
	assert.deepEqual(m.reg.logs.at(-1), ['warn', 'MixPresenter recusou pres/next: sem apresentação ativa'])
	assert.equal(m.reg.values.ultimo_erro, 'sem apresentação ativa')
	resposta = { ok: false, erro: 'licenca', status: 403 }
	await acao(m, 'take', {})
	assert.equal(m.reg.logs.at(-1)[0], 'debug', 'sem licença: o aviso fica no status, não enche o log')
	assert.equal(m.reg.values.ultimo_erro, 'Sem licença')
	resposta = { ok: false, erro: 'sem conexão', status: 0 }
	await acao(m, 'cut', {})
	assert.deepEqual(m.reg.logs.at(-1), ['warn', 'Sem conexão: comando cut não enviado'])
	resposta = { ok: true, status: 200 }
	await acao(m, 'take', {})
	assert.equal(m.reg.values.ultimo_erro, '')
})

test('Ações da 2.0 mandam os mesmos comandos', async () => {
	const m = criar({})
	const casos = [
		['take', {}, ['take', {}]],
		['preview', { by: 'n', n: 3 }, ['preview', { n: 3 }]],
		['program', { by: 'key', key: 'cam1' }, ['program', { key: 'cam1' }]],
		['fonte', { by: 'n', n: 2, destino: 'padrao' }, ['preview', { n: 2 }]],
		['lista_item', { lista: 'videos', n: 1, destino: 'program' }, ['list/go', { list: 'videos', n: 1, to: 'program' }]],
		['lista_item', { lista: 'cenas', n: 7, destino: 'preview' }, ['list/go', { list: 'cenas', n: 7, to: 'preview' }]],
		['pres_activate', { n: 2 }, ['pres/activate', { n: 2 }]],
		['slide_go', { slide: 5 }, ['pres/go', { slide: 5 }]],
		['transition', { on: 'alternar', ms: 0 }, ['fade', { on: 0 }]],
		['transition', { on: '1', ms: 750 }, ['fade', { on: '1', ms: 750 }]],
		['timer_load', { min: 2, sec: 30 }, ['timer/load', { min: 2, sec: 30 }]],
		['rot_item', { idx: 3, destino: 'program' }, ['rot/air', { idx: 3 }]],
		['meet', { mode: 'pvw' }, ['meet', { on: 1, key: 'apresentacao:' }]],
		['nova', { proc: '', preset: 2 }, ['nova', { proc: '', preset: 2 }]],
	]
	for (const [id, o, esperado] of casos) {
		m.reg.enviados = []
		await acao(m, id, o)
		assert.deepEqual(m.reg.enviados[0], esperado, id)
	}
})

test('Novas ações: item pelo nome, apresentação da lista, vídeo antes do fim, reconectar', async () => {
	const m = criar({})
	await acao(m, 'lista_item', { lista: 'apresentacoes', by: 'nome', nome: 'painel saúde', destino: 'padrao' })
	assert.deepEqual(m.reg.enviados.at(-1), ['list/go', { list: 'apresentacoes', n: 2 }])
	await acao(m, 'lista_item', { lista: 'roteiro', by: 'nome', nome: 'Vinheta abertura', destino: 'program' })
	assert.deepEqual(m.reg.enviados.at(-1), ['rot/air', { idx: 1 }])
	const n = m.reg.enviados.length
	await acao(m, 'lista_item', { lista: 'videos', by: 'nome', nome: 'não existe', destino: 'preview' })
	assert.equal(m.reg.enviados.length, n, 'nome que não existe não manda nada')
	assert.equal(m.reg.logs.at(-1)[0], 'warn')
	await acao(m, 'pres_activate', { by: 'key', n: 1, key: 'C:/p/saude.pdf' })
	assert.deepEqual(m.reg.enviados.at(-1), ['pres/activate', { key: 'C:/p/saude.pdf' }])
	await acao(m, 'video_goto', { modo: 'fim', seg: 10 })
	assert.equal(m.reg.enviados.length, n + 1, 'sem vídeo no ar não manda nada')
	m.receberEstado({
		...structuredClone(ESTADO),
		video: { name: 'Vinheta', playing: true, pos: 12, dur: 60, remain: 48 },
	})
	await acao(m, 'video_goto', { modo: 'fim', seg: 10 })
	assert.deepEqual(m.reg.enviados.at(-1), ['video/seek', { d: 38 }])
	let reconectou = 0
	m.conectar = () => reconectou++
	await acao(m, 'reconectar', {})
	assert.equal(reconectou, 1)
})

test('Feedbacks novos e os da 2.0 com a opção nova "Escolher por"', () => {
	const m = criar({})
	assert.equal(feedback(m, 'pres_preview', {}), true)
	assert.equal(feedback(m, 'pres_no_ar', {}), false)
	assert.equal(feedback(m, 'lista_no_ar', { lista: 'cenas', n: 2 }), true, 'sem "by" (botões da 2.0) = posição')
	assert.equal(feedback(m, 'lista_preview', { lista: 'apresentacoes', by: 'nome', nome: 'Painel saúde' }), true)
	assert.equal(feedback(m, 'lista_vazio', { lista: 'imagens', n: 1 }), true)
	assert.equal(feedback(m, 'sem_licenca', {}), false)
	m.conexao.licenca = false
	assert.equal(feedback(m, 'sem_licenca', {}), true)
	assert.equal(feedback(m, 'clique_app_programa', {}), false)
})

test('Variáveis: novas e só as que mudaram vão para o Companion', () => {
	const m = criar({})
	const v = m.reg.values
	assert.equal(v.licenca, 'OK')
	assert.equal(v.pres_estado, 'no Preview')
	assert.equal(v.rot_blocos_total, 2)
	assert.equal(v.rot_bloco_itens, 2)
	assert.equal(v.fontes_total, 3)
	assert.equal(v.clique_app, 'Preview')
	assert.equal(v.estilo, 'faixa', 'padrão do MixPresenter: Faixa')
	let mandadas = []
	m.setVariableValues = (x) => mandadas.push(x)
	m.receberEstado(structuredClone(ESTADO))
	assert.deepEqual(mandadas, [], 'estado igual não manda nada')
	m.receberEstado({ ...structuredClone(ESTADO), timer: { ...ESTADO.timer, text: '12:33' } })
	assert.deepEqual(mandadas, [{ timer: '12:33' }])
})

test('Feedbacks de tempo só são conferidos quando vídeo/cronômetro mudam', () => {
	const m = criar({})
	const antes = m.reg.checados
	m.receberEstado(structuredClone(ESTADO))
	assert.equal(m.reg.checados, antes)
	m.receberEstado({ ...structuredClone(ESTADO), timer: { ...ESTADO.timer, text: '12:33' } })
	assert.equal(m.reg.checados, antes + 1)
})

test('Presets: todos os ícones existem, cores das famílias distintas, estados legíveis', () => {
	const m = criar({})
	assert.deepEqual(iconesFaltando(), [])
	const fundos = Object.entries(FAMILIAS).map(([, f]) => f.fill.toUpperCase())
	assert.equal(new Set(fundos).size, fundos.length, 'cada família tem a sua cor')
	const estados = Object.values(ESTADOS).map((e) => e.bg.toUpperCase())
	for (const f of fundos) assert.ok(!estados.includes(f), `família com a cor de um estado: ${f}`)
	// contraste do texto sobre o fundo (WCAG) >= 4.5 em todas as famílias e estados de tecla
	const lum = (h) => {
		const c = [1, 3, 5]
			.map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
			.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
		return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
	}
	const contraste = (a, b) => {
		const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
		return (x + 0.05) / (y + 0.05)
	}
	for (const [id, f] of Object.entries(FAMILIAS))
		assert.ok(
			contraste(f.fill, f.text || '#FFFFFF') >= 4.5,
			`${id}: ${contraste(f.fill, f.text || '#FFFFFF').toFixed(2)}`,
		)
	// estados: iguais em todos os apps BroadTools; texto grande em negrito (WCAG 3:1)
	for (const [id, e] of Object.entries(ESTADOS))
		if (!['sem_app', 'vazio'].includes(id)) assert.ok(contraste(e.bg, e.fg) >= 3, id)
	for (const p of Object.values(m.reg.presets.presets))
		for (const f of p.feedbacks) assert.ok(m.reg.feedbacks[f.feedbackId], `${p.name}: feedback ${f.feedbackId}`)
	for (const p of Object.values(m.reg.presets.presets))
		for (const s of p.steps)
			for (const a of s.down) assert.ok(m.reg.actions[a.actionId], `${p.name}: ação ${a.actionId}`)
})

test('Estilos Faixa e Bloco: opção na configuração, variável estilo e camadas por expressão', async () => {
	const m = criar({})
	const campo = m.getConfigFields().find((f) => f.id === 'estilo')
	assert.equal(campo.default, 'faixa')
	assert.deepEqual(
		campo.choices.map((c) => c.id),
		['faixa', 'bloco'],
	)
	const b = criar({ estilo: 'bloco' })
	assert.equal(b.reg.values.estilo, 'bloco')
	// trocar o estilo só muda a variável: os presets são os mesmos e leem $(conexão:estilo)
	await m.configUpdated({ estilo: 'bloco' })
	assert.equal(m.reg.values.estilo, 'bloco')
	assert.deepEqual(JSON.stringify(m.reg.presets), JSON.stringify(b.reg.presets))
	const take = m.reg.presets.presets.take
	const fundo = take.elements.find((e) => e.id === 'fundo')
	assert.equal(fundo.color.isExpression, true)
	assert.match(fundo.color.value, /^\$\(MixPresenter:estilo\) != 'bloco' \? \d+ : \d+$/)
	const ids = take.elements.map((e) => e.id)
	for (const id of ['fundo', 'faixa', 'icone_b', 'icone_f', 'icone_e', 'icone_d', 'topo', 'rotulo', 'sub'])
		assert.ok(ids.includes(id), id)
	// estado aceso: tecla inteira pintada e faixa escondida, nos dois estilos
	const aceso = take.feedbacks.find((f) => f.feedbackId === 'tem_preview').styleOverrides
	assert.ok(aceso.some((o) => o.elementId === 'faixa' && o.elementProperty === 'enabled' && o.override.value === false))
	assert.ok(
		aceso.some((o) => o.elementId === 'icone_d' && o.override.value === true),
		'âmbar usa o ícone escuro',
	)
})

test('Faixa: faixa, ícone e rótulo de cima na cor da família legíveis no grafite', () => {
	const lum = (h) => {
		const c = [1, 3, 5]
			.map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
			.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
		return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
	}
	const contraste = (a, b) => {
		const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
		return (x + 0.05) / (y + 0.05)
	}
	for (const [id, f] of Object.entries(FAMILIAS))
		assert.ok(contraste(f.accent, '#17191D') >= 4.5, `${id}: ${contraste(f.accent, '#17191D').toFixed(2)}`)
})
