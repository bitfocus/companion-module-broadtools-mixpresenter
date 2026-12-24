// Módulo 2.7.0 (MixPresenter 1.4.4): Recarregar a apresentação web (ação, variável, feedback e preset).
import test from 'node:test'
import assert from 'node:assert/strict'
import { criar, acao, feedback, ESTADO_12 } from './ajuda.mjs'
import { versaoDoComando } from '../src/estado.js'

const comPres = (pres) => ({ ...ESTADO_12, pres: { ...ESTADO_12.pres, ...pres } })

test('1.4.4: Recarregar manda apresentacao_recarregar', async () => {
	const m = criar({}, { estado: comPres({ tipo: 'web', recarregavel: true, recarregando: false }) })
	m.reg.enviados = []
	await acao(m, 'pres_recarregar', {})
	assert.equal(m.reg.enviados.length, 1)
	assert.equal(m.reg.enviados[0][0], 'apresentacao_recarregar')
})

test('1.4.4: variável e feedback de recarregando', () => {
	const m = criar({}, { estado: comPres({ tipo: 'web', recarregavel: true, recarregando: true }) })
	assert.equal(m.reg.values.pres_recarregando, 'Sim')
	assert.equal(feedback(m, 'pres_recarregando', {}), true)
	const m2 = criar({}, { estado: comPres({ tipo: 'web', recarregavel: true, recarregando: false }) })
	assert.equal(m2.reg.values.pres_recarregando, 'Não')
	assert.equal(feedback(m2, 'pres_recarregando', {}), false)
	// app antigo (sem o campo): variável vazia, feedback apagado
	const m3 = criar({}, { estado: ESTADO_12 })
	assert.equal(m3.reg.values.pres_recarregando, '')
	assert.equal(feedback(m3, 'pres_recarregando', {}), false)
})

test('1.4.4: preset Recarregar na seção de apresentação', () => {
	const m = criar({}, { estado: comPres({ tipo: 'web', recarregavel: true }) })
	const p = m.reg.presets.presets.pres_recarregar
	assert.ok(p, 'preset existe')
	const passos = JSON.stringify(p.steps)
	assert.ok(passos.includes('pres_recarregar'), 'o botão chama a ação')
	assert.ok(JSON.stringify(p.feedbacks).includes('pres_recarregando'), 'âmbar enquanto recarrega')
})

test('1.4.4: Recarregar num app antigo pede a 1.4.4', async () => {
	assert.equal(versaoDoComando('apresentacao_recarregar'), '1.4.4')
	assert.equal(versaoDoComando('pres/reload'), '1.4.4')
	assert.equal(versaoDoComando('pres/next'), '1.1.0', 'os outros comandos não mudam')
	const m = criar({}, { estado: ESTADO_12 })
	m.conexao.comando = async () => ({ ok: false, erro: 'comando desconhecido', status: 404 })
	await acao(m, 'pres_recarregar', {})
	assert.deepEqual(m.reg.logs.at(-1), [
		'warn',
		'O MixPresenter não conhece o comando apresentacao_recarregar: atualize o MixPresenter para a versão 1.4.4 ou mais nova',
	])
	assert.equal(m.reg.values.ultimo_erro, 'Atualize o MixPresenter (1.4.4)')
})

test('1.4.4: recarregando, o app recusa o slide com 409 e o motivo', async () => {
	const m = criar({}, { estado: comPres({ tipo: 'web', recarregavel: true, recarregando: true }) })
	m.conexao.comando = async () => ({ ok: false, erro: 'recarregando a apresentação', status: 409 })
	await acao(m, 'slide_next', {})
	assert.deepEqual(m.reg.logs.at(-1), ['warn', 'MixPresenter recusou pres/next: recarregando a apresentação'])
	assert.equal(m.reg.values.ultimo_erro, 'recarregando a apresentação')
})
