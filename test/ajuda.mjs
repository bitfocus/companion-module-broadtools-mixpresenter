// Instância do módulo sem o Companion (guarda o que o módulo registraria), para os testes.
import Instancia from '../main.js'

export const ESTADO = {
	app: 'MixPresenter',
	version: '1.0.9',
	program: { key: 'cam1', name: 'Câmera 1' },
	preview: { key: 'apresentacao:', name: 'Apresentação' },
	freeze: false,
	fade: true,
	fadeMs: 500,
	clickTake: false,
	sources: [
		{ n: 1, key: 'apresentacao:', name: 'Apresentação', group: 'Cenas', state: 'pvw' },
		{ n: 2, key: 'cam1', name: 'Câmera 1', group: 'Captura', state: 'pgm' },
		{ n: 3, key: 'C:/v/abertura.mp4', name: 'Vinheta abertura', group: 'Vídeos', state: '' },
	],
	timer: { text: '12:34', running: true, active: true, level: 0, cue: 'Dra. Ana' },
	pres: { active: true, name: 'Painel saúde', slide: 3, total: 24 },
	meet: false,
	black: false,
	kv: false,
	lists: {
		cenas: [
			{ n: 1, key: 'apresentacao:', name: 'Apresentação', state: 'pvw' },
			{ n: 2, key: 'cam1', name: 'Câmera 1', state: 'pgm' },
		],
		imagens: [],
		videos: [{ n: 1, key: 'C:/v/abertura.mp4', name: 'Vinheta abertura', state: '' }],
		capturas: [{ n: 1, key: 'cam1', name: 'Câmera 1', state: 'pgm' }],
		composicoes: [],
		web: [],
		playlists: [],
		apresentacoes: [
			{ n: 1, key: 'C:/p/abertura.pptx', name: 'Abertura CEO', state: '' },
			{ n: 2, key: 'C:/p/saude.pdf', name: 'Painel saúde', state: 'ativa' },
		],
	},
	roteiro: {
		blocks: [
			{ n: 1, name: 'Abertura', hour: '09:00', first: 1, count: 2 },
			{ n: 2, name: 'Painel 1', hour: '10:30', first: 3, count: 1 },
		],
		items: [
			{ n: 1, block: 1, key: 'C:/v/abertura.mp4', name: 'Vinheta abertura', state: '' },
			{ n: 2, block: 1, key: 'cam1', name: 'Câmera 1', state: 'air' },
			{ n: 3, block: 2, key: 'apresentacao:', name: 'Apresentação', state: 'next' },
		],
		air: 2,
		next: 3,
		airName: 'Câmera 1',
		nextName: 'Apresentação',
		block: 1,
		blockName: 'Abertura',
	},
	video: { name: '', playing: false, pos: 0, dur: 0, remain: 0 },
	nova: ['LED palco'],
}

/** Estado do MixPresenter 1.1.0: licença, áudio, modo/vista, LiveRemote (remotos, grupos, pedidos) e retorno. */
export const ESTADO_11 = {
	...structuredClone(ESTADO),
	version: '1.1.0',
	licenca: { liberada: true, trial: true, teste: false, diasRestantes: 3 },
	audio: {
		outs: [
			{ id: 'pgm', name: 'PGM', vol: 100, mute: false, visible: true, db: [-12.26, -15.1] },
			{ id: 'preview', name: 'Preview', vol: 50, mute: true, visible: true, db: [-60, -60] },
			{ id: 'remotos', name: 'Remotos', vol: 125, mute: false, visible: true, db: [-80, -2] },
			{ id: 'busremotos', name: 'Bus Remotos', vol: 0, mute: false, visible: false, db: [-60, -60] },
		],
		srcs: [
			{ n: 1, key: 'mic1', name: 'Mic 1', vol: 100, mute: false, state: 'pgm', db: [-20, -21] },
			{ n: 2, key: 'C:/v/abertura.mp4', name: 'Vinheta abertura', vol: 80, mute: true, state: '', db: [-60, -60] },
		],
	},
	mode: 'aovivo',
	view: 'roteiro',
	remotos: [
		{
			n: 1,
			id: 'r1',
			nome: 'Dra. Ana',
			grupo: 'g1',
			conectado: true,
			chegando: true,
			key: 'lr:r1',
			state: 'pgm',
			telaKey: 'lr:r1:tela',
			telaState: '',
		},
		{ n: 2, id: 'r2', nome: 'Bruno', grupo: 'g1', conectado: true, chegando: false, key: '', state: '', telaKey: '' },
		{ n: 3, id: 'r3', nome: 'Carla', grupo: 'g2', conectado: false, chegando: false, key: 'lr:r3', state: 'pvw' },
	],
	grupos: [
		{
			id: 'g1',
			nome: 'Painel 1',
			membros: ['r1', 'r2'],
			telaCom: 'r1',
			telaComNome: 'Dra. Ana',
			key: 'lr:g1',
			state: '',
		},
		{ id: 'g2', nome: 'Painel 2', membros: ['r3'], telaCom: '', telaComNome: '', key: 'lr:g2', state: '' },
	],
	pedidos: [{ grupo: 'g1', de: 'r2', nome: 'Bruno' }],
	liveremote: { conectado: true, mixminus: false },
	retorno: { mode: 'auto', efetivo: 'apresentador', timer: true },
}
ESTADO_11.lists = {
	...ESTADO_11.lists,
	remotos: [
		{ n: 1, key: 'lr:r1', name: 'Dra. Ana', state: 'pgm' },
		{ n: 2, key: '', name: 'Bruno', state: '' },
		{ n: 3, key: 'lr:r3', name: 'Carla', state: 'pvw' },
	],
}

/**
 * Estado do MixPresenter 1.2.0: contagem do trial, LED, saídas, janelas, cronômetro em tela, NovaStar, playlist,
 * vídeo (loop, fim, IN/OUT), composições com camadas, KV, fora de proporção, slides ocultos, meetKey, cues e passador.
 */
export const ESTADO_12 = (() => {
	const e = structuredClone(ESTADO_11)
	e.version = '1.2.0'
	e.licenca = {
		liberada: true,
		trial: true,
		teste: false,
		diasRestantes: 0,
		minutosRestantes: 42,
		segundosRestantes: 2530,
	}
	e.led = [
		{ n: 1, name: 'Central', on: true, type: 'tela' },
		{ n: 2, name: 'Lateral E', on: false, type: 'tela' },
		{ n: 3, name: 'Lateral D', on: true, type: 'ndi' },
	]
	e.saidas = [
		{ n: 1, name: 'NDI PGM', on: true },
		{ n: 2, name: 'DeckLink 1', on: false },
	]
	e.screens = [
		{ n: 1, name: 'Monitor principal' },
		{ n: 2, name: 'Projetor' },
	]
	e.outputs = [
		{ bus: 'pgm', on: true, screen: 2 },
		{ bus: 'preview', on: false, screen: '' },
		{ bus: 'retorno', on: false, screen: 1 },
	]
	e.timerout = { on: true, screen: 1, ndi: false }
	e.novaStatus = [{ name: 'LED palco', online: true, preset: 3, pending: false, erro: '' }]
	e.lists.imagens = [
		{ n: 1, key: 'C:/i/kv.png', name: 'KV evento', state: '' },
		{ n: 2, key: 'C:/i/kv2.png', name: 'KV patrocinador', state: '' },
	]
	e.lists.playlists = [{ n: 1, key: 'pl:abertura', name: 'Abertura', state: 'pgm' }]
	e.lists.composicoes = [{ n: 1, key: 'comp:pip', name: 'PIP palestrante', state: '' }]
	e.playlist = {
		key: 'pl:abertura',
		name: 'Abertura',
		item: 2,
		itemName: 'Vinheta 2',
		total: 5,
		playing: true,
		loop: false,
	}
	e.video = {
		name: 'Vinheta 2',
		playing: true,
		pos: 12,
		dur: 100,
		remain: 88,
		key: 'C:/v/v2.mp4',
		loop: true,
		end: 'next',
		endKey: '',
		endName: '',
		in: 2.5,
		out: 95,
		inSet: true,
		outSet: false,
	}
	e.comps = [
		{
			key: 'comp:pip',
			name: 'PIP palestrante',
			layers: [
				{ n: 1, key: 'cam1', name: 'Câmera 1', visible: true },
				{ n: 2, key: 'apresentacao:', name: 'Slides', visible: false },
			],
		},
	]
	e.kvKey = 'C:/i/kv.png'
	e.kvName = 'KV evento'
	e.fit = { pgm: 'tarjas', preview: 'desfocado' }
	e.pres = { ...e.pres, tipo: 'pdf', next: 5, hidden: [3, 4], slideHidden: true }
	e.meet = true
	e.meetKey = ''
	e.timer = {
		...e.timer,
		mode: 'regressivo',
		remainMs: 754000,
		cues: [
			{ n: 1, name: 'Abertura' },
			{ n: 2, name: 'Dra. Ana' },
			{ n: 3, name: 'Encerramento' },
		],
		cueN: 2,
	}
	e.remotos[0].passador = { app: 'PowerPoint', modo: 'slides', regra: 'pgm', bloqueado: false, motivo: '' }
	e.remotos[1].passador = {
		app: 'PDF',
		modo: 'slides',
		regra: 'travado',
		bloqueado: true,
		motivo: 'travado pelo operador',
	}
	e.grupos[0].passador = { modo: 'slides', regra: 'sempre' }
	return e
})()

/** Objeto proteus do MixPresenter 1.3.1 (modo Proteus ligado, usando o principal, backup seguindo). */
export const PROTEUS_131 = {
	ligado: true,
	escolhido: '192.168.0.20:5600',
	backup: '192.168.0.21:5600',
	ativo: '192.168.0.20:5600',
	usandoBackup: false,
	conectado: true,
	slide: '3/12',
	apresentacao: 'Keynote CEO',
	video: { estado: 'tocando', nome: 'Teaser', restante: 83 },
	principalOk: true,
	backupOk: true,
	temBackup: true,
	backupFase: 'seguindo',
	trocaAutomatica: true,
	principalNome: 'PROTEUS-A',
	backupNome: 'PROTEUS-B',
	ativoNome: 'PROTEUS-A',
	slots: [
		{ n: 1, nome: 'Keynote CEO', estado: 'no_ar', ausente: false },
		{ n: 2, nome: 'Roadmap 2027', estado: 'standby', ausente: false },
		{ n: 4, nome: 'Q&A', estado: '', ausente: true },
	],
}

/** Estado do MixPresenter 1.3.1: modo Proteus (backup, lâmpadas, slots na linha Apresentações) e NDI das janelas. */
export const ESTADO_131 = (() => {
	const e = structuredClone(ESTADO_12)
	e.version = '1.3.1'
	e.outputs = [
		{ bus: 'pgm', on: true, screen: 2, ndi: true },
		{ bus: 'preview', on: false, screen: '', ndi: false },
		{ bus: 'retorno', on: false, screen: 1, ndi: false },
	]
	e.proteus = structuredClone(PROTEUS_131)
	e.lists.apresentacoes = [
		{ n: 1, key: 'proteus:apresentacao:1', name: 'Keynote CEO', state: 'pgm' },
		{ n: 2, key: 'proteus:apresentacao:2', name: 'Roadmap 2027', state: 'pvw' },
		{ n: 3, key: 'proteus:apresentacao:4', name: 'Q&A', state: '' },
	]
	e.pres = {
		active: true,
		name: 'Keynote CEO',
		slide: 3,
		total: 12,
		proteus: true,
		origem: 'proteus',
		proteusDisponivel: true,
	}
	return e
})()

/** Cria a instância com a configuração e (opcional) o estado e a conexão falsa. */
export function criar(config = {}, { estado = ESTADO, conexao } = {}) {
	const m = Object.create(Instancia.prototype)
	Object.defineProperty(m, 'label', { value: 'MixPresenter' })
	m.config = config
	m.estado = null
	m.chaveEstado = ''
	m.chaveEscolhas = null
	m.chaveTempo = ''
	m.valores = {}
	m.statusAtual = ''
	m.ultimoErro = ''
	m.reg = { logs: [], status: [], values: {}, enviados: [], checados: 0 }
	m.conexao = conexao || {
		conectado: 'ok',
		licenca: true,
		comando: async (caminho, params) => {
			m.reg.enviados.push([caminho, params])
			return { ok: true, status: 200 }
		},
		parar() {},
	}
	m.setActionDefinitions = (d) => (m.reg.actions = d)
	m.setFeedbackDefinitions = (d) => (m.reg.feedbacks = d)
	m.setVariableDefinitions = (d) => (m.reg.variables = d)
	m.setPresetDefinitions = (secoes, presets) => (m.reg.presets = { secoes, presets })
	m.setVariableValues = (v) => Object.assign(m.reg.values, v)
	m.checkFeedbacks = () => m.reg.checados++
	m.checkAllFeedbacks = () => m.reg.checados++
	m.updateStatus = (s, msg) => m.reg.status.push([s, msg])
	m.log = (n, t) => m.reg.logs.push([n, t])
	m.iniciarLinhas()
	m.definirTudo()
	if (estado) m.receberEstado(structuredClone(estado))
	return m
}

/** Roda a ação como o Companion faria. */
export function acao(m, id, options) {
	return m.reg.actions[id].callback({ options }, {})
}
export function feedback(m, id, options) {
	return m.reg.feedbacks[id].callback({ id: 'fb1', options }, {})
}
