// Idioma / Language: em English nenhum texto do módulo sai em português; em Português (ou sem a opção,
// instalações antigas) tudo continua como era. Os ids de ações, feedbacks, variáveis e presets não mudam.
import test from 'node:test'
import assert from 'node:assert/strict'
import { criar, ESTADO, ESTADO_11, ESTADO_12, ESTADO_131 } from './ajuda.mjs'

// Dados do app (nomes de fontes, listas e itens): não são traduzidos.
const DADOS = [
	'Idioma / Language',
	'Português',
	'Câmera 1',
	'Apresentação:',
	'apresentacao:',
	'Painel saúde',
	'Vinheta abertura',
	'Abertura CEO',
	'Dra. Ana',
	'1. Apresentação',
	'(Cenas)',
	'(Vídeos)',
	'(Captura)',
	'Bruno',
	'Carla',
	'Mic 1',
	'Painel 1',
	'Painel 2',
	'1. Mic 1',
	'2. Vinheta abertura',
	// 1.2.0
	'Lateral E',
	'Lateral D',
	'Monitor principal',
	'Projetor',
	'PIP palestrante',
	'Câmera 1',
	'KV evento',
	'KV patrocinador',
	'Vinheta 2',
	'Abertura',
	'Encerramento',
	'Central',
	// 1.3.1 (Proteus)
	'Keynote CEO',
	'Roadmap 2027',
	'PROTEUS-A',
	'PROTEUS-B',
	'Teaser',
]
const PT =
	/[ãõçáéíóúâêôàÃÕÇÁÉÍÓÚÂÊÔ]|\b(de|da|dos|das|para|com|sem|ao|em|um|uma|ligar|desligar|ligado|tecla|linha|painel|nome|nível|página|toque|ativar|fonte|cena|cenas|roteiro|bloco|itens|vídeo|cronômetro|reunião|anterior|próximo|tempo|segundos|minutos|licença|erro|fora)\b/i

function textos(defs) {
	const out = []
	const andar = (v, k) => {
		if (typeof v === 'string') {
			if (['name', 'label', 'text', 'tooltip', 'description', 'headline'].includes(k)) out.push(v)
		} else if (Array.isArray(v)) v.forEach((x) => andar(x, k))
		else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) andar(vv, kk)
	}
	andar(defs)
	return out
}
function semPortugues(lista) {
	const ruins = []
	for (const s0 of lista) {
		let s = s0
		for (const u of DADOS) s = s.split(u).join('')
		if (!s.startsWith('$(') && PT.test(s)) ruins.push(s0)
	}
	return [...new Set(ruins)]
}

for (const [nome, estado] of [
	['1.0.9', ESTADO],
	['1.1.0', ESTADO_11],
	['1.2.0', ESTADO_12],
	['1.3.1', ESTADO_131],
])
	test(`English (app ${nome}): ações, feedbacks, variáveis, presets e config sem português`, () => {
		englishSemPortugues(estado)
	})

function englishSemPortugues(estado) {
	const m = criar({ idioma: 'en' }, { estado })
	const valores = Object.entries(m.reg.values)
		.filter(
			([k]) =>
				!/^(estilo$|src_|cena_|bloco_|apresentacao_|program|preview|pres$|rot_no_ar$|rot_seguinte$|rot_bloco$|timer_cue|video_nome|nova|.*_b\d+$|.*_menu$|roteiro_titulo|remoto_no_ar|remoto_preview|tela_com|pedido_|audio_.*_nome$)/.test(
					k,
				),
		)
		.map(([, v]) => String(v))
	const lista = [
		...textos([m.reg.actions, m.reg.feedbacks, m.reg.variables, m.reg.presets, m.getConfigFields()]),
		...valores,
	]
	assert.deepEqual(semPortugues(lista), [])
}

test('English: mensagens de status e de log', async () => {
	const m = criar({ idioma: 'en' })
	m.conexao.licenca = false
	m.atualizarStatus()
	assert.deepEqual(m.reg.status.at(-1), ['unknown_warning', 'MixPresenter without a license: commands blocked'])
	m.conexao.comando = async () => ({ ok: false, erro: 'item não existe', status: 400 })
	await m.enviar('list/go', { list: 'cenas', n: 9 })
	assert.match(m.reg.logs.at(-1)[1], /^MixPresenter refused list\/go: item não existe$/)
})

test('Idioma: sem a opção = português; ids e passos iguais nos dois idiomas', () => {
	const antigo = criar({})
	const pt = criar({ idioma: 'pt' })
	const en = criar({ idioma: 'en' })
	const json = (r) => JSON.stringify({ ...r, logs: [] }, (k, v) => (typeof v === 'function' ? 'fn' : v))
	assert.equal(json(antigo.reg), json(pt.reg))
	for (const k of ['actions', 'feedbacks', 'variables'])
		assert.deepEqual(Object.keys(en.reg[k]), Object.keys(pt.reg[k]), k)
	assert.deepEqual(Object.keys(en.reg.presets.presets), Object.keys(pt.reg.presets.presets))
	const passos = (P) =>
		Object.values(P).map((p) => JSON.stringify([p.steps, p.feedbacks.map((f) => [f.feedbackId, f.options])]))
	assert.deepEqual(passos(en.reg.presets.presets), passos(pt.reg.presets.presets))
	const opcoes = (A) =>
		Object.values(A).map((a) => a.options.map((o) => [o.id, o.type, o.default, (o.choices || []).map((c) => c.id)]))
	assert.deepEqual(opcoes(en.reg.actions), opcoes(pt.reg.actions))
	assert.deepEqual(opcoes(en.reg.feedbacks), opcoes(pt.reg.feedbacks))
	assert.equal(pt.getConfigFields()[0].id, 'idioma')
})

test('Todo texto em português passado para t() tem tradução', async () => {
	const fs = await import('node:fs')
	const { temTraducao } = await import('../src/i18n.js')
	const faltam = []
	for (const f of ['main.js', 'src/presets.js', 'src/visual.js', 'src/linhas.js', 'src/proteus.js']) {
		const src = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
		for (const m of src.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) {
			const s = m[1].replace(/\\'/g, "'")
			if (PT.test(s) && !temTraducao(s)) faltam.push(`${f}: ${s}`)
		}
	}
	assert.deepEqual([...new Set(faltam)], [])
})
