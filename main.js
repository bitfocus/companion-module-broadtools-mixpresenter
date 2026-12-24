import { InstanceBase, InstanceStatus, combineRgb } from '@companion-module/base'
import { Linhas, paginaDe, campoPagina, upgradePagina, MAX_BOTOES } from './src/linhas.js'
import { montarPresets, LISTAS, AVISOS } from './src/presets.js'
import { tradutor, idioma } from './src/i18n.js'
import { ESTILOS, ESTILO_PADRAO, estiloDe } from './src/visual.js'
import {
	Conexao,
	PORTA,
	mmss,
	restante,
	itensDaLista,
	indiceDoNoAr,
	destinoDe,
	comandoDoItem,
	itemPorNome,
	deslocamentoVideo,
	BUSES,
	RETORNOS,
	textoDb,
	niveis,
	saidaAudio,
	fonteAudio,
	paramsAudio,
	licencaDoEstado,
	remotoEm,
	remotoPorId,
	grupoPorId,
	comandoDesconhecido,
	versaoAoMenos,
	versaoDoComando,
	JANELAS,
	FITS,
	FINS,
	REGRAS,
	contagemLicenca,
	ligado,
	itemLigavel,
	paramLigavel,
	janela,
	saidaTimer,
	statusNova,
	composicao,
	camada,
	lerCamada,
	tempoMarca,
	listaAtalhos,
	VERSAO_RECURSO,
} from './src/estado.js'
import {
	N_SLOTS,
	FASES,
	PROTEUS_CMDS,
	proteusDe,
	temProteus131,
	temNdi,
	condicaoProteus,
	ndiDaJanela,
	variaveisProteus,
	paramsProteus,
	acaoBackup,
	temOrigem,
	paramOrigem,
	condicaoOrigem,
	variavelOrigem,
} from './src/proteus.js'

const N_FONTES = 40
const N_CENAS = 20
const N_BLOCOS = 12
const N_PRES = 12
const N_SAIDAS = 8
const N_CAMADAS = 8
const IDS_LISTAS = LISTAS.map((l) => l.id)
const ACOES_LINHA = ['linha_take', 'linha_pagina']
const FB_LINHA = [
	'linha_no_ar',
	'linha_standby',
	'linha_terminando',
	'linha_vazio',
	'linha_varias_paginas',
	'linha_nome',
	'linha_menu',
]
// feedbacks que registram a posição na linha rotativa (null = a lista vem na opção "lista")
const FB_REGISTRAM = {
	linha_no_ar: null,
	linha_standby: null,
	linha_terminando: null,
	linha_vazio: null,
	linha_nome: null,
	audio_linha_mudo: 'audio',
	audio_linha_valor: 'audio',
	remoto_linha_offline: 'remotos',
	remoto_linha_info: 'remotos',
}
// feedbacks que dependem da contagem do trial (muda a cada segundo)
const FB_LICENCA = ['licenca_acabando']
// feedbacks que dependem só do medidor de áudio (o nível muda a cada leitura do estado)
const FB_NIVEL = ['audio_out_valor', 'audio_src_valor', 'audio_linha_valor']
const FB_TEMPO = [
	'video_terminando',
	'video_tocando',
	'video_pausado',
	'video_no_ar',
	'linha_terminando',
	'timer_running',
	'timer_pausado',
	'timer_alert',
	'timer_over',
]

const PRETO = combineRgb(0, 0, 0)
const BRANCO = combineRgb(255, 255, 255)
const VERMELHO = combineRgb(200, 32, 31)
const VERDE = combineRgb(24, 128, 74)
const AMARELO = combineRgb(242, 178, 27)
const LARANJA = combineRgb(226, 96, 31)
const GRAFITE = combineRgb(36, 39, 43)
const APAGADO = combineRgb(90, 90, 90)
const MARROM = combineRgb(107, 80, 16)
/** Campos que o MixPresenter 1.1.0 manda em /api/state (ausentes = app antigo: recurso escondido). */
const v12 = (e) => versaoAoMenos(e, '1.2.0')
const tem = (e, k) => !!e && typeof e === 'object' && k in e
const RECURSOS = {
	audio: (e) => !!e?.audio && typeof e.audio === 'object',
	remotos: (e) => Array.isArray(e?.remotos),
	modo: (e) => e?.mode != null,
	retorno: (e) => !!e?.retorno && typeof e.retorno === 'object',
	licenca: (e) => !!licencaDoEstado(e),
	// MixPresenter 1.2.0 (o campo no estado ou a versão: um campo vazio/null não esconde o recurso)
	led: (e) => Array.isArray(e?.led) || v12(e),
	saidas: (e) => Array.isArray(e?.saidas) || v12(e),
	janelas: (e) => Array.isArray(e?.outputs) || tem(e, 'timerout') || v12(e),
	nova: (e) => Array.isArray(e?.novaStatus) || v12(e),
	playlist: (e) => tem(e, 'playlist') || v12(e),
	video: (e) => tem(e?.video, 'loop') || tem(e?.video, 'end') || v12(e),
	comps: (e) => Array.isArray(e?.comps) || v12(e),
	kv: (e) => tem(e, 'kvKey') || v12(e),
	fit: (e) => (!!e?.fit && typeof e.fit === 'object') || v12(e),
	pres: (e) => tem(e?.pres, 'hidden') || tem(e?.pres, 'tipo') || tem(e?.pres, 'next') || v12(e),
	meet: (e) => tem(e, 'meetKey') || v12(e),
	cues: (e) => Array.isArray(e?.timer?.cues) || tem(e?.timer, 'cueN') || v12(e),
	passador: (e) =>
		(e?.remotos || []).some((r) => tem(r, 'passador')) || (e?.grupos || []).some((g) => tem(g, 'passador')) || v12(e),
	atalhos: (e) => v12(e),
	// MixPresenter 1.3.0: objeto proteus no estado; 1.3.1: lâmpadas/backup/slots do Proteus e outputs[].ndi
	proteus: (e) => !!proteusDe(e),
	proteus131: (e) => temProteus131(e),
	ndi: (e) => temNdi(e),
	// 2.6.1: seletor Mix | Proteus da entrada Apresentação (pres.origem, 1.3.1)
	origem: (e) => temOrigem(e),
}

export default class MixPresenterInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.estado = null
		this.conexao = null
		this.chaveEstado = ''
		this.chaveEscolhas = null
		this.chaveTempo = ''
		this.valores = {}
		this.statusAtual = ''
		this.ultimoErro = ''
		this.atalhos = []
		this.chaveLicenca = null
		this.iniciarLinhas()
	}

	iniciarLinhas() {
		this.linhas = new Linhas({
			listas: IDS_LISTAS,
			contar: (l) => this.itensDe(l).length,
			aoMudar: () => this.atualizar(),
		})
	}

	async init(config) {
		this.config = config
		this.definirTudo()
		this.conectar()
	}

	async destroy() {
		this.conexao?.parar()
		this.linhas?.parar()
	}

	async configUpdated(config) {
		const antes = this.config || {}
		this.config = config
		if (idioma(antes) !== idioma(config)) this.definirTudo()
		if (antes.host !== config.host || antes.port !== config.port || antes.pin !== config.pin) this.conectar()
		this.atualizarVariaveis()
		this.checkAllFeedbacks()
	}

	t(s, p) {
		return tradutor(this.config)(s, p)
	}

	getConfigFields() {
		const t = tradutor(this.config)
		return [
			{
				type: 'dropdown',
				id: 'idioma',
				label: 'Idioma / Language',
				width: 6,
				default: 'pt',
				choices: [
					{ id: 'pt', label: 'Português' },
					{ id: 'en', label: 'English' },
				],
			},
			{
				type: 'static-text',
				id: 'info',
				width: 12,
				label: 'BroadTools MixPresenter',
				value: t(
					'Use o IP do computador onde o MixPresenter está rodando (127.0.0.1 se for o mesmo). No app: Arquivo › Controle pela rede (ligado, porta padrão 31880).',
				),
			},
			{ type: 'textinput', id: 'host', label: 'IP', width: 6, default: '127.0.0.1' },
			{ type: 'number', id: 'port', label: t('Porta'), width: 3, default: PORTA, min: 1, max: 65535 },
			{
				type: 'textinput',
				id: 'pin',
				label: t('Senha (PIN)'),
				width: 3,
				default: '',
				tooltip: t('Só se o app tiver senha e o Companion estiver em outro computador.'),
			},
			{
				type: 'dropdown',
				id: 'estilo',
				label: t('Estilo dos botões'),
				width: 6,
				default: ESTILO_PADRAO,
				choices: ESTILOS.map((e) => ({ ...e, label: t(e.label) })),
				tooltip: t(
					'Vale para todos os botões feitos com os presets do módulo, inclusive os que já estão na Stream Deck.',
				),
			},
			{
				type: 'dropdown',
				id: 'clique',
				label: t('Clique na fonte manda para'),
				width: 6,
				default: 'preview',
				choices: [
					{ id: 'preview', label: 'Preview' },
					{ id: 'program', label: t('Programa (direto ao ar)') },
				],
				tooltip: t(
					'Vale para as teclas de cena, fonte e item do roteiro que seguem a configuração. As versões PVW e PGM ignoram esta opção.',
				),
			},
			{
				type: 'dropdown',
				id: 'volume_em',
				label: t('Volume do áudio nas teclas'),
				width: 6,
				default: 'db',
				choices: [
					{ id: 'db', label: 'dB (0 dB = 100)' },
					{ id: 'pct', label: '% (0 a 125)' },
				],
				tooltip: t('MixPresenter 1.1.0 ou mais novo: como o volume aparece nas teclas de áudio.'),
			},
		]
	}

	conectar() {
		this.conexao?.parar()
		const host = (this.config?.host || '127.0.0.1').trim()
		const porta = Number(this.config?.port) || PORTA
		this.statusAtual = ''
		this.setStatus(InstanceStatus.Connecting)
		this.conexao = new Conexao({
			aoEstado: (e) => this.receberEstado(e),
			aoStatus: (st, erro) => {
				if (st === 'ok') {
					this.log('info', this.t('Conectado ao MixPresenter em {host}:{port}', { host, port: porta }))
					this.buscarAtalhos()
				} else {
					this.estado = null
					if (st === 'pin') this.log('warn', this.t('Senha (PIN) errada'))
					if (erro) this.log('debug', `HTTP: ${erro}`)
					this.atualizar()
				}
				this.atualizarStatus()
			},
			aoLicenca: (liberada) => {
				if (liberada) {
					this.log('info', this.t('MixPresenter com licença: comandos liberados'))
					this.buscarAtalhos()
				} else
					this.log(
						'warn',
						this.t('MixPresenter sem licença: os comandos estão bloqueados (só a leitura do estado funciona)'),
					)
				this.atualizarStatus()
				this.atualizar()
			},
			aoModo: (modo) => {
				if (modo === 'eventos')
					this.log('info', this.t('Estado pelo canal de eventos do MixPresenter (1.2.0): tally sem polling'))
				else this.log('debug', this.t('Estado por polling de /api/state'))
				this.setVariableValues({ transporte: this.textoTransporte() })
			},
		})
		this.conexao.conectar(host, porta, this.config?.pin)
	}

	/** Status da conexão no Companion: conexão, PIN e licença (comandos bloqueados = aviso). */
	atualizarStatus() {
		const c = this.conexao
		if (!c || c.conectado === null) return this.setStatus(InstanceStatus.Connecting)
		if (c.conectado === 'pin') return this.setStatus(InstanceStatus.AuthenticationFailure, this.t('Senha (PIN) errada'))
		if (c.conectado !== 'ok')
			return this.setStatus(InstanceStatus.ConnectionFailure, this.t('Sem conexão com o MixPresenter'))
		const l = this.licenca()
		if (l?.liberada === false || c.licenca === false)
			return this.setStatus(InstanceStatus.UnknownWarning, this.t('MixPresenter sem licença: comandos bloqueados'))
		const seg = contagemLicenca(this.estado)
		if (l && (l.trial || l.teste) && seg != null)
			return this.setStatus(
				InstanceStatus.Ok,
				this.t(l.trial ? 'Trial: {dias}' : 'Teste: {dias}', { dias: this.textoMinutos(seg) }),
			)
		if (l && (l.trial || l.teste) && l.dias != null)
			return this.setStatus(
				InstanceStatus.Ok,
				this.t(l.trial ? 'Trial: {dias}' : 'Teste: {dias}', { dias: this.textoDias(l.dias) }),
			)
		this.setStatus(InstanceStatus.Ok)
	}

	setStatus(status, msg) {
		const chave = `${status}|${msg || ''}`
		if (chave === this.statusAtual) return
		this.statusAtual = chave
		this.updateStatus(status, msg || null)
	}

	receberEstado(e) {
		this.estado = e
		this.linhas.ajustar()
		// escolhas das ações (fontes, processadoras, fontes de áudio, remotos, grupos) só mudam quando a lista muda
		const escolhas = JSON.stringify([
			(e.sources || []).map((s) => [s.key, s.name, s.group]),
			e.nova || [],
			(e.audio?.srcs || []).map((s) => [s.key, s.name]),
			(e.remotos || []).map((r) => [r.id, r.nome, r.grupo]),
			(e.grupos || []).map((g) => [g.id, g.nome]),
			(e.lists?.apresentacoes || []).map((a) => [a.key, a.name]),
			// 1.2.0
			(e.led || []).map((x) => [x.n, x.name]),
			(e.saidas || []).map((x) => [x.n, x.name]),
			(e.screens || []).map((x) => (typeof x === 'object' ? [x.n, x.name] : x)),
			(e.comps || []).map((c) => [c.key, c.name, (c.layers || []).map((l) => [l.n, l.name])]),
			(e.lists?.imagens || []).map((x) => [x.key, x.name]),
			(e.lists?.cenas || []).map((x) => [x.key, x.name]),
			(e.lists?.playlists || []).map((x) => [x.key, x.name]),
			(e.timer?.cues || []).map((x) => [x.n, x.name]),
		])
		if (escolhas !== this.chaveEscolhas) {
			this.chaveEscolhas = escolhas
			this.definirAcoes()
			this.definirFeedbacks()
		}
		// só recalcula todos os feedbacks quando algo além dos tempos e dos medidores mudou
		// (o vídeo, o cronômetro, os medidores e a contagem do trial mudam a cada leitura: ficam de fora)
		const { video, timer, audio, licenca, proteus, ...resto } = e
		// 2.6.0: o restante do vídeo do Proteus muda a cada segundo e nenhum feedback usa (só a variável)
		if (proteus !== undefined)
			resto.proteus =
				proteus && typeof proteus === 'object' && proteus.video && typeof proteus.video === 'object'
					? { ...proteus, video: { ...proteus.video, restante: null } }
					: proteus
		const semNivel = (l) => (l || []).map(({ db, ...x }) => x)
		const { pos, remain, playing, dur, ...videoFixo } = video || {}
		const { text, remainMs, running, level, ...timerFixo } = timer || {}
		const { minutosRestantes, segundosRestantes, ...licencaFixa } =
			licenca && typeof licenca === 'object' ? licenca : {}
		const chave = JSON.stringify([
			resto,
			audio ? [semNivel(audio.outs), semNivel(audio.srcs)] : null,
			video ? { ...videoFixo, dur: dur > 0 } : null,
			timer ? timerFixo : null,
			licenca ? licencaFixa : null,
		])
		const chaveTempo = JSON.stringify([video, timer])
		const contagem = contagemLicenca(e)
		const chaveNivel = audio ? JSON.stringify([...(audio.outs || []), ...(audio.srcs || [])].map(niveis)) : ''
		this.atualizarVariaveis()
		if (chave !== this.chaveEstado) {
			this.chaveEstado = chave
			this.chaveTempo = chaveTempo
			this.chaveNivel = chaveNivel
			this.chaveLicenca = contagem
			this.checkAllFeedbacks()
			this.atualizarStatus()
		} else {
			const fbs = []
			if (chaveTempo !== this.chaveTempo) fbs.push(...FB_TEMPO)
			if (chaveNivel !== this.chaveNivel) fbs.push(...FB_NIVEL)
			if (e.pedidos?.length) fbs.push('pedido_piscando')
			if (contagem !== this.chaveLicenca) {
				fbs.push(...FB_LICENCA)
				this.atualizarStatus()
			}
			this.chaveTempo = chaveTempo
			this.chaveNivel = chaveNivel
			this.chaveLicenca = contagem
			if (fbs.length) this.checkFeedbacks(...fbs)
		}
	}

	atualizar() {
		this.atualizarVariaveis()
		this.checkAllFeedbacks()
	}

	async enviar(caminho, params = {}) {
		const r = (await this.conexao?.comando(caminho, params)) || { ok: false, erro: 'sem conexão', status: 0 }
		if (r.ok) {
			if (this.ultimoErro) this.marcarErro('')
			return r
		}
		const velho = comandoDesconhecido(r)
		const versao = versaoDoComando(caminho)
		const de12 = versao === '1.2.0'
		// de13: a mensagem com a versão no texto (1.3.0, 1.3.1 e, no módulo 2.7.0, a 1.4.4 do Recarregar)
		const de13 = versao === '1.3.0' || versao === '1.3.1' || versao === '1.4.4'
		if (r.erro === 'sem conexão') this.log('warn', this.t('Sem conexão: comando {cmd} não enviado', { cmd: caminho }))
		else if (velho)
			this.log(
				'warn',
				de13
					? this.t(
							'O MixPresenter não conhece o comando {cmd}: atualize o MixPresenter para a versão {versao} ou mais nova',
							{ cmd: caminho, versao },
						)
					: de12
						? this.t(
								'O MixPresenter não conhece o comando {cmd}: atualize o MixPresenter para a versão 1.2.0 ou mais nova',
								{ cmd: caminho },
							)
						: this.t(
								'O MixPresenter não conhece o comando {cmd}: atualize o MixPresenter para a versão 1.1.0 ou mais nova',
								{ cmd: caminho },
							),
			)
		else if (r.status === 403 && r.erro === 'licenca')
			this.log('debug', this.t('Comando {cmd} bloqueado: MixPresenter sem licença', { cmd: caminho }))
		else if (r.status === 401) this.log('warn', this.t('Comando {cmd} recusado: senha (PIN) errada', { cmd: caminho }))
		else
			this.log(
				'warn',
				this.t('MixPresenter recusou {cmd}: {erro}', { cmd: caminho, erro: r.erro || `HTTP ${r.status}` }),
			)
		this.marcarErro(
			r.status === 403
				? this.t('Sem licença')
				: r.status === 401
					? 'PIN'
					: velho
						? de13
							? this.t('Atualize o MixPresenter ({versao})', { versao })
							: this.t(de12 ? 'Atualize o MixPresenter (1.2.0)' : 'Atualize o MixPresenter (1.1.0)')
						: r.erro || caminho,
		)
		return r
	}

	/** Último erro de comando (variável ultimo_erro); vazio quando um comando volta a dar certo. */
	marcarErro(texto) {
		this.ultimoErro = texto
		this.setVariableValues({ ultimo_erro: texto })
		this.valores.ultimo_erro = texto
	}

	// ---------------------------------------------------------------- listas e itens
	itensDe(lista) {
		return itensDaLista(this.estado, lista)
	}
	pg(o) {
		return paginaDe(o?.pagina)
	}
	itemDoBotao(lista, botao, pg = this.linhas.principal(lista)) {
		const i = this.linhas.indiceDoBotao(lista, pg, botao)
		return i < 0 ? null : this.itensDe(lista)[i] || null
	}
	tomar(lista, item, destino) {
		const c = comandoDoItem(lista, item, destinoDe(destino, this.config))
		return c ? this.enviar(c[0], c[1]) : null
	}
	tituloLista(lista) {
		const L = LISTAS.find((l) => l.id === lista)
		if (!L) return ''
		if (lista === 'roteiro') return this.estado?.roteiro?.blockName || this.t('Roteiro')
		if (lista === 'blocos') return this.t('Blocos')
		return this.t(L.nome)
	}
	parteMenu(lista, parte, pg) {
		if (!IDS_LISTAS.includes(lista)) return ''
		if (parte === 'titulo') return this.tituloLista(lista)
		if (parte === 'pagina') return this.linhas.textoPagina(lista, pg)
		return `${this.tituloLista(lista)} ${this.linhas.textoPagina(lista, pg)}`
	}
	videoNoAr() {
		const v = this.estado?.video
		return !!v && Number(v.dur) > 0
	}
	terminando(seg = 10) {
		const v = this.estado?.video
		return this.videoNoAr() && !!v.playing && Number(v.remain) <= seg
	}
	/** Estado da entrada "Apresentação" (cena da apresentação ativa): 'pgm', 'pvw' ou ''. */
	estadoPres() {
		return (this.estado?.sources || []).find((s) => s.key === 'apresentacao:')?.state || ''
	}
	/** Item de uma lista pela opção "Escolher por" (posição N ou nome). */
	itemDaLista(o) {
		const itens = this.itensDe(o?.lista)
		if (o?.by === 'nome') return itemPorNome(itens, o.nome)
		return itens.find((x) => x.n === Number(o?.n)) || null
	}
	fonte(o) {
		const l = this.estado?.sources || []
		if (o?.by === 'key') return l.find((x) => x.key === o.key) || null
		return l[(Number(o?.n) || 0) - 1] || null
	}
	paramFonte(o) {
		return o?.by === 'key' ? { key: o.key || '' } : { n: Number(o?.n) || 1 }
	}

	// ---------------------------------------------------------------- MixPresenter 1.1.0
	/** Licença: do estado (1.1.0+) ou, em apps antigos, da resposta 403 dos comandos. null = ainda não sabe. */
	licenca() {
		const l = licencaDoEstado(this.estado)
		if (l) return l
		const c = this.conexao?.licenca
		return c == null ? null : { liberada: c !== false, trial: false, teste: false, dias: null }
	}
	semLicenca() {
		return !!this.estado && this.licenca()?.liberada === false
	}
	textoDias(n) {
		return Number(n) === 1 ? this.t('1 dia') : this.t('{n} dias', { n })
	}
	tem(recurso) {
		if (recurso === 'atalhos' && this.atalhos.length) return true
		return !!RECURSOS[recurso]?.(this.estado)
	}
	/** Tempo do trial: "42 min" (ou "0:59" no último minuto). */
	textoMinutos(seg) {
		const s = Math.max(0, Math.floor(Number(seg) || 0))
		if (s < 60) return `0:${String(s).padStart(2, '0')}`
		const m = Math.floor(s / 60)
		if (m < 120) return `${m} min`
		return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`
	}
	textoTransporte() {
		const c = this.conexao
		if (!c || c.conectado !== 'ok') return ''
		return c.modo === 'eventos' ? this.t('Eventos') : 'Polling'
	}
	/** Lista dos atalhos do teclado do app (/api/hotkeys, 1.2.0+): vira as escolhas da ação "Atalho do app". */
	async buscarAtalhos() {
		if (typeof this.conexao?.ler !== 'function') return
		const r = await this.conexao.ler('hotkeys')
		if (!r || r.status === 0) return
		const l = r.status === 200 ? listaAtalhos(r.json) : []
		if (JSON.stringify(l) === JSON.stringify(this.atalhos)) return
		this.atalhos = l
		this.definirAcoes()
		this.atualizarVariaveis()
	}
	// ---------------------------------------------------------------- MixPresenter 1.2.0
	/** Recorte de LED / saída pela opção "Escolher por" (posição N ou nome). */
	led(o) {
		return itemLigavel(this.estado?.led, o)
	}
	saida(o) {
		return itemLigavel(this.estado?.saidas, o)
	}
	/** Composição do alvo: a que está no Programa, no Preview ou uma da lista. */
	compDoAlvo(o) {
		const e = this.estado
		if (o?.alvo === 'lista') {
			const c = lerCamada(o.camada)
			return c ? composicao(e, c.key) : null
		}
		const key = o?.alvo === 'preview' ? e?.preview?.key : e?.program?.key
		return key ? composicao(e, key) : null
	}
	/** Camada do alvo: { comp, n } (a camada pode ainda não estar no estado). */
	camadaDoAlvo(o) {
		if (o?.alvo === 'lista') {
			const c = lerCamada(o.camada)
			return c ? { comp: composicao(this.estado, c.key), key: c.key, n: c.n } : null
		}
		const comp = this.compDoAlvo(o)
		return comp ? { comp, key: comp.key, n: Number(o?.n) || 1 } : null
	}
	/** Passador do remoto (ou do grupo) do alvo das ações do LiveRemote. */
	passadorDoAlvo(o) {
		if (o?.alvo === 'grupo') return grupoPorId(this.estado, o.grupo)?.passador || null
		return this.remotoDoAlvo(o)?.passador || null
	}
	nomeFim(id) {
		const F = FINS.find((x) => x.id === id)
		return F ? this.t(F.nome) : id || ''
	}
	nomeFit(id) {
		const F = FITS.find((x) => x.id === id)
		return F ? this.t(F.nome) : id || ''
	}
	nomeRegra(id) {
		const R = REGRAS.find((x) => x.id === id)
		return R ? this.t(R.nome) : id || ''
	}
	/** Nome de uma tela (screens[]) pelo número. */
	nomeTela(n) {
		if (n == null || n === '') return ''
		const l = Array.isArray(this.estado?.screens) ? this.estado.screens : []
		const s = l.find((x) => (typeof x === 'object' ? String(x.n) === String(n) : false))
		return s?.name || this.t('Tela {n}', { n })
	}
	/** Volume como a configuração pede: "-6.0 dB" ou "50%". */
	textoVolume(vol) {
		if (vol == null || vol === '') return ''
		return this.config?.volume_em === 'pct' ? `${Math.round(Number(vol))}%` : textoDb(vol)
	}
	/** Campo de uma faixa de áudio (saída ou fonte) para variáveis e feedbacks de valor. */
	campoAudio(f, campo) {
		const [l, r] = niveis(f)
		switch (campo) {
			case 'nivel_l':
				return l
			case 'nivel_r':
				return r
			case 'nivel':
				return f ? `${Math.round(Math.max(l, r))} dB` : ''
			case 'vol':
				return f?.vol ?? ''
			case 'db':
				return f ? textoDb(f.vol) : ''
			case 'pct':
				return f?.vol != null ? `${Math.round(Number(f.vol))}%` : ''
			case 'nome':
				return f?.name || ''
			case 'mute':
				return f ? this.t(f.mute ? 'Sim' : 'Não') : ''
			default:
				return f ? this.textoVolume(f.vol) : ''
		}
	}
	fonteAudioDaLinha(o) {
		const it = this.itemDoBotao('audio', o?.botao, this.pg(o))
		if (!it) return null
		return (this.estado?.audio?.srcs || []).find((s) => (it.key ? s.key === it.key : s.n === it.n)) || null
	}
	/** Resposta {ok, vol, mute} de /api/audio: aplica na hora (o estado seguinte confirma). */
	aplicarAudio(faixa, r) {
		if (!faixa || !r?.ok) return
		if (r.vol != null) faixa.vol = r.vol
		if (r.mute != null) faixa.mute = !!r.mute
		this.atualizar()
	}
	textoAlvo(alvo) {
		return alvo === 'preview'
			? 'no Preview'
			: alvo === 'remoto'
				? 'escolhido'
				: alvo === 'grupo'
					? 'escolhido'
					: 'no Programa'
	}
	nomeGrupo(id) {
		return grupoPorId(this.estado, id)?.nome || (id != null ? String(id) : '')
	}
	/** Remoto do alvo das ações do LiveRemote: o que está no Programa, no Preview ou um escolhido. */
	remotoDoAlvo(o) {
		if (o?.alvo === 'remoto') return remotoPorId(this.estado, o.id)
		return remotoEm(this.estado, o?.alvo === 'preview' ? 'preview' : 'programa')
	}
	grupoDoAlvo(o) {
		if (o?.alvo === 'grupo') return o.grupo != null && o.grupo !== '' ? String(o.grupo) : ''
		const r = this.remotoDoAlvo(o)
		return r?.grupo != null ? String(r.grupo) : ''
	}
	/** Status de um remoto: no ar / Preview / conectado / aguardando / sem sinal. */
	statusRemoto(r) {
		if (!r) return ''
		if (r.state === 'pgm' || r.telaState === 'pgm') return this.t('no ar')
		if (r.state === 'pvw' || r.telaState === 'pvw') return 'Preview'
		if (r.chegando) return this.t('conectado')
		if (r.conectado) return this.t('aguardando')
		return this.t('sem sinal')
	}
	remotoDaLinha(o) {
		const it = this.itemDoBotao('remotos', o?.botao, this.pg(o))
		if (!it) return null
		const l = this.estado?.remotos || []
		return (
			l.find((r) => r.n === it.n && (!it.key || !r.key || r.key === it.key)) ||
			l.find((r) => it.key && r.key === it.key) ||
			null
		)
	}
	lrDesconectado() {
		const lr = this.estado?.liveremote
		return !!lr && typeof lr === 'object' && lr.conectado === false
	}

	// ---------------------------------------------------------------- variáveis
	definirVariaveis() {
		const t = tradutor(this.config)
		const d = {}
		const add = (id, nome, p) => (d[id] = { name: t(nome, p) })
		add('conexao', 'Conexão (OK / Desconectado)')
		add('licenca', 'Licença do app (OK / Sem licença)')
		add('ultimo_erro', 'Último erro de comando (vazio quando o comando seguinte dá certo)')
		add('clique_app', 'No app: clique na fonte manda para (Preview / Programa)')
		add('fontes_total', 'Quantidade de fontes do Painel')
		add('pres_estado', 'Apresentação: no Programa / no Preview / fora')
		add('estilo', 'Estilo dos botões (faixa / bloco)')
		add('versao', 'Versão do app')
		add('clique', 'Clique na fonte manda para (Preview / Programa)')
		add('program', 'No Programa (nome)')
		add('program_key', 'No Programa (chave)')
		add('preview', 'No Preview (nome)')
		add('preview_key', 'No Preview (chave)')
		add('transicao', 'Transição do TAKE (Fade / Corte)')
		add('fade_ms', 'Tempo do fade ("500 ms")')
		add('black', 'BLACK no ar (Sim/Não)')
		add('kv', 'KV no ar (Sim/Não)')
		add('freeze', 'FREEZE ligado (Sim/Não)')
		add('timer', 'Cronômetro')
		add('timer_cue', 'Cronômetro: cue atual')
		add('timer_estado', 'Cronômetro: rodando / pausado / parado')
		add('timer_nivel', 'Cronômetro: nível (normal / alerta / estouro)')
		add('pres', 'Apresentação ativa (nome)')
		add('slide', 'Slide (n/total)')
		add('slide_n', 'Slide atual')
		add('slide_total', 'Total de slides')
		add('rot_no_ar', 'Roteiro: NO AR (nome)')
		add('rot_no_ar_n', 'Roteiro: NO AR (posição)')
		add('rot_seguinte', 'Roteiro: A SEGUIR (nome)')
		add('rot_seguinte_n', 'Roteiro: A SEGUIR (posição)')
		add('rot_posicao', 'Roteiro: posição do NO AR ("3/12")')
		add('rot_total', 'Roteiro: quantidade de itens')
		add('rot_bloco', 'Roteiro: bloco atual (nome)')
		add('rot_bloco_n', 'Roteiro: bloco atual (número)')
		add('rot_bloco_hora', 'Roteiro: bloco atual (hora)')
		add('rot_bloco_rotulo', 'Roteiro: "BLOCO 2"')
		add('rot_blocos_total', 'Roteiro: quantidade de blocos')
		add('rot_bloco_itens', 'Roteiro: itens do bloco atual')
		add('video_nome', 'Vídeo no ar (nome)')
		add('video_decorrido', 'Vídeo no ar: tempo decorrido')
		add('video_restante', 'Vídeo no ar: tempo restante')
		add('video_total', 'Vídeo no ar: tempo total')
		add('video_decorrido_seg', 'Vídeo no ar: decorrido em segundos')
		add('video_restante_seg', 'Vídeo no ar: restante em segundos')
		add('video_total_seg', 'Vídeo no ar: total em segundos')
		add('meet', 'Câmera da reunião (Ligada/Desligada)')
		add('nova', 'Processadoras NovaStar cadastradas')
		// MixPresenter 1.1.0
		add('licenca_tipo', 'Licença: Licenciado / Trial / Teste / Sem licença')
		add('licenca_dias', 'Licença: dias restantes (vazio se não expira)')
		add('licenca_dias_texto', 'Licença: dias restantes ("3 dias")')
		for (const B of BUSES) {
			const bus = t(B.nome)
			add(`audio_${B.id}_nome`, 'Áudio {bus}: nome da saída', { bus })
			add(`audio_${B.id}_vol`, 'Áudio {bus}: volume (0 a 125, 100 = 0 dB)', { bus })
			add(`audio_${B.id}_db`, 'Áudio {bus}: volume em dB ("-6.0 dB")', { bus })
			add(`audio_${B.id}_pct`, 'Áudio {bus}: volume em % ("80%")', { bus })
			add(`audio_${B.id}_volume`, 'Áudio {bus}: volume como na configuração (dB ou %)', { bus })
			add(`audio_${B.id}_mute`, 'Áudio {bus}: mudo (Sim/Não)', { bus })
			add(`audio_${B.id}_nivel_l`, 'Áudio {bus}: nível L em dBFS (-60 a 0)', { bus })
			add(`audio_${B.id}_nivel_r`, 'Áudio {bus}: nível R em dBFS (-60 a 0)', { bus })
			add(`audio_${B.id}_nivel`, 'Áudio {bus}: nível de pico ("-12 dB")', { bus })
		}
		add('modo', 'Modo do app (Montagem / Ao vivo)')
		add('vista', 'Vista do Ao vivo (Painel / Roteiro)')
		add('retorno_modo', 'Retorno: modo escolhido')
		add('retorno_efetivo', 'Retorno: modo efetivo (o que o Automático está mostrando)')
		add('retorno_timer', 'Retorno: cronômetro no canto (Sim/Não)')
		add('lr_conexao', 'LiveRemote: Conectado / Desconectado')
		add('lr_mixminus', 'LiveRemote: mix-minus dos remotos (Ligado/Desligado)')
		add('remotos_conectados', 'Remotos conectados')
		add('remotos_resumo', 'Remotos: "3/5 conectados"')
		add('grupos_total', 'Grupos do LiveRemote')
		add('remoto_no_ar', 'Remoto no Programa (nome)')
		add('remoto_no_ar_grupo', 'Remoto no Programa (grupo)')
		add('remoto_preview', 'Remoto no Preview (nome)')
		add('tela_com', 'Tela liberada para (grupo do remoto no ar)')
		add('pedidos_total', 'Pedidos de tela esperando')
		add('pedido_nome', 'Pedido de tela: quem pediu (o primeiro)')
		add('pedido_grupo', 'Pedido de tela: grupo (o primeiro)')
		// MixPresenter 1.2.0
		add('transporte', 'Leitura do estado: Eventos (1.2.0) / Polling')
		add('licenca_min', 'Licença: minutos restantes do trial (vazio sem contagem)')
		add('licenca_seg', 'Licença: segundos restantes do trial (vazio sem contagem)')
		add('licenca_tempo', 'Licença: tempo restante ("42 min", "0:59" ou "3 dias")')
		add('led_ligados', 'Recortes de LED ligados ("3/4")')
		add('saidas_total', 'Saídas de vídeo do app')
		for (let i = 1; i <= N_SAIDAS; i++) {
			add(`saida_${i}`, 'Saída {n} (nome)', { n: i })
			add(`saida_${i}_on`, 'Saída {n}: Ligada/Desligada', { n: i })
		}
		for (const J of JANELAS) {
			const bus = t(J.nome)
			add(`output_${J.id}`, 'Janela de saída {bus}: Ligada/Desligada', { bus })
			add(`output_${J.id}_tela`, 'Janela de saída {bus}: tela', { bus })
		}
		add('timerout', 'Saída do cronômetro: Ligada/Desligada')
		add('timerout_tela', 'Saída do cronômetro: tela')
		add('timerout_ndi', 'Saída do cronômetro: NDI (Sim/Não)')
		add('nova_status', 'NovaStar (1ª processadora): "Preset 3", "Offline", "Enviando…"')
		add('nova_preset', 'NovaStar (1ª processadora): último preset aceso')
		add('nova_online', 'NovaStar (1ª processadora): Online/Offline')
		add('nova_erro', 'NovaStar (1ª processadora): último erro')
		add('playlist_nome', 'Playlist no ar (nome)')
		add('playlist_item', 'Playlist no ar: item atual (nome)')
		add('playlist_item_n', 'Playlist no ar: posição do item atual')
		add('playlist_total', 'Playlist no ar: quantidade de itens')
		add('playlist_posicao', 'Playlist no ar: "2/5"')
		add('playlist_tocando', 'Playlist no ar: tocando (Sim/Não)')
		add('playlist_loop', 'Playlist no ar: loop (Ligado/Desligado)')
		add('video_loop', 'Vídeo no ar: loop (Ligado/Desligado)')
		add('video_fim', 'Vídeo no ar: o que acontece no fim')
		add('video_fim_cena', 'Vídeo no ar: cena do fim (nome)')
		add('video_in', 'Vídeo no ar: ponto IN ("00:12.5", vazio sem marca)')
		add('video_out', 'Vídeo no ar: ponto OUT ("01:40.0", vazio sem marca)')
		add('kv_nome', 'KV escolhido (nome)')
		add('kv_key', 'KV escolhido (chave)')
		add('fit_pgm', 'Fora de proporção no Programa')
		add('fit_preview', 'Fora de proporção no Preview')
		add('pres_tipo', 'Apresentação ativa: tipo (PDF, PPT, Web…)')
		add('pres_proximo', 'Apresentação ativa: próximo slide visível')
		add('pres_oculto', 'Apresentação ativa: slide atual oculto (Sim/Não)')
		add('pres_ocultos', 'Apresentação ativa: quantidade de slides ocultos')
		// 2.7.0 (MixPresenter 1.4.4): Recarregar a apresentação web
		add('pres_recarregando', 'Apresentação ativa: recarregando a página web (Sim/Não)')
		add('meet_mostra', 'Câmera da reunião mostra (Programa ou a fonte)')
		add('timer_modo', 'Cronômetro: modo')
		add('timer_cue_n', 'Cronômetro: número do cue atual')
		add('timer_cues_total', 'Cronômetro: quantidade de cues')
		add('comp_pgm', 'Composição no Programa (nome)')
		for (let i = 1; i <= N_CAMADAS; i++) add(`comp_camada_${i}`, 'Composição no Programa: camada {n} (nome)', { n: i })
		add('passador_regra', 'Passador do remoto no ar: regra')
		add('passador_modo', 'Passador do remoto no ar: modo')
		add('passador_app', 'Passador do remoto no ar: app (PowerPoint, PDF…)')
		add('passador_bloqueado', 'Passador do remoto no ar: bloqueado agora (Sim/Não)')
		add('passador_motivo', 'Passador do remoto no ar: por que está bloqueado')
		add('atalhos_total', 'Atalhos do teclado do app disponíveis')
		// MixPresenter 1.3.0 / 1.3.1 (módulo 2.6.0): NDI das janelas de saída e modo Proteus
		for (const J of JANELAS) add(`output_${J.id}_ndi`, 'Janela de saída {bus}: NDI (Sim/Não)', { bus: t(J.nome) })
		add('proteus_ligado', 'Proteus: modo Proteus ligado (Sim/Não)')
		add('proteus_conexao', 'Proteus: Conectado / Procurando / Desligado')
		add('proteus_comando', 'Proteus: quem está no comando (nome ou IP)')
		add('proteus_principal', 'Proteus: principal (nome ou IP)')
		add('proteus_backup', 'Proteus: backup (nome ou IP)')
		add('proteus_usando_backup', 'Proteus: usando o backup (Sim/Não)')
		add('proteus_principal_ok', 'Proteus: principal respondendo (Sim/Não)')
		add('proteus_backup_ok', 'Proteus: backup respondendo (Sim/Não)')
		add('proteus_backup_fase', 'Proteus: fase do backup (Procurando / Seguindo o principal / Assumiu)')
		add('proteus_troca_auto', 'Proteus: troca automática para o backup (Ligada/Desligada)')
		add('proteus_apresentacao', 'Proteus: apresentação no ar (nome)')
		add('proteus_slide', 'Proteus: slide ("3/12")')
		add('proteus_video_estado', 'Proteus: vídeo (tocando / pausado / standby…)')
		add('proteus_video_nome', 'Proteus: vídeo (nome)')
		add('proteus_video_restante', 'Proteus: vídeo, tempo restante')
		for (let i = 1; i <= N_SLOTS; i++) add(`proteus_slot_${i}`, 'Proteus: slot {n} de apresentação (nome)', { n: i })
		add('pres_origem', 'Entrada Apresentação: de onde vem (Mix / Proteus)')
		for (let i = 1; i <= N_FONTES; i++) add(`src_${i}`, 'Fonte {n} do Painel (nome)', { n: i })
		for (let i = 1; i <= N_CENAS; i++) add(`cena_${i}`, 'Cena {n} (nome)', { n: i })
		for (let i = 1; i <= N_BLOCOS; i++) add(`bloco_${i}`, 'Bloco {n} do roteiro (nome)', { n: i })
		for (let i = 1; i <= N_PRES; i++) add(`apresentacao_${i}`, 'Apresentação {n} (nome)', { n: i })
		for (const L of LISTAS) {
			const nl = t(L.nome)
			add(`${L.id}_menu`, 'Linha {lista}: texto do menu ("Cenas 1/3")', { lista: nl })
			add(`${L.id}_pagina`, 'Linha {lista}: página "1/3"', { lista: nl })
			add(`${L.id}_titulo`, 'Linha {lista}: nome curto', { lista: nl })
			add(`${L.id}_total`, 'Linha {lista}: quantidade de itens', { lista: nl })
			add(`${L.id}_botoes`, 'Linha {lista}: botões por página (automático)', { lista: nl })
			for (let b = 1; b <= MAX_BOTOES; b++) add(`${L.id}_b${b}`, 'Linha {lista}: botão {b} (nome)', { lista: nl, b })
		}
		this.setVariableDefinitions(d)
		this.valores = {}
	}

	atualizarVariaveis() {
		const e = this.estado
		const t = tradutor(this.config)
		const sn = (b) => (e ? t(b ? 'Sim' : 'Não') : '')
		const ro = e?.roteiro || {}
		const bl = (ro.blocks || []).find((b) => b.n === ro.block)
		const v = e?.video
		const temVideo = this.videoNoAr()
		const tm = e?.timer
		const m = {
			conexao: e ? 'OK' : t('Desconectado'),
			licenca: !e ? '' : this.conexao?.licenca === false ? t('Sem licença') : 'OK',
			ultimo_erro: this.ultimoErro,
			clique_app: e ? (e.clickTake ? t('Programa') : 'Preview') : '',
			fontes_total: e ? (e.sources || []).length : '',
			pres_estado: !e
				? ''
				: this.estadoPres() === 'pgm'
					? t('no Programa')
					: this.estadoPres() === 'pvw'
						? t('no Preview')
						: t('fora'),
			estilo: estiloDe(this.config),
			versao: e?.version || '',
			clique: this.config?.clique === 'program' ? t('Programa') : 'Preview',
			program: e ? e.program?.name || 'Black' : '',
			program_key: e?.program?.key || '',
			preview: e?.preview?.name || '',
			preview_key: e?.preview?.key || '',
			transicao: e ? (e.fade ? 'Fade' : t('Corte')) : '',
			fade_ms: e && e.fade ? `${e.fadeMs} ms` : '',
			black: sn(e?.black),
			kv: sn(e?.kv),
			freeze: sn(e?.freeze),
			timer: tm?.text || (e ? '--:--' : ''),
			timer_cue: tm?.cue || '',
			timer_estado: !tm ? '' : tm.running ? t('rodando') : tm.active ? t('pausado') : t('parado'),
			timer_nivel: !tm ? '' : t(['normal', 'alerta', 'estouro'][tm.level] || 'normal'),
			pres: e?.pres?.active ? e.pres.name || '' : '',
			slide: e?.pres?.active ? `${e.pres.slide}/${e.pres.total}` : e ? '--' : '',
			slide_n: e?.pres?.active ? e.pres.slide : '',
			slide_total: e?.pres?.active ? e.pres.total : '',
			rot_no_ar: ro.airName || '',
			rot_no_ar_n: ro.air || '',
			rot_seguinte: ro.nextName || '',
			rot_seguinte_n: ro.next || '',
			rot_posicao: ro.items?.length ? `${ro.air || '-'}/${ro.items.length}` : '',
			rot_total: e ? ro.items?.length || 0 : '',
			rot_bloco: ro.blockName || '',
			rot_bloco_n: ro.block || '',
			rot_bloco_hora: bl?.hour || '',
			rot_bloco_rotulo: ro.block ? t('BLOCO {n}', { n: ro.block }) : t('BLOCO'),
			rot_blocos_total: e ? (ro.blocks || []).length : '',
			rot_bloco_itens: bl ? (bl.count ?? (ro.items || []).filter((i) => i.block === bl.n).length) : '',
			video_nome: temVideo ? v.name || '' : '',
			video_decorrido: temVideo ? mmss(v.pos) : '--:--',
			video_restante: temVideo ? restante(v.remain) : '--:--',
			video_total: temVideo ? mmss(v.dur) : '--:--',
			video_decorrido_seg: temVideo ? Math.floor(v.pos) : '',
			video_restante_seg: temVideo ? Math.ceil(v.remain) : '',
			video_total_seg: temVideo ? Math.round(v.dur) : '',
			meet: e ? t(e.meet ? 'Ligada' : 'Desligada') : '',
			nova: (e?.nova || []).join(', '),
		}
		// licença (1.1.0: do estado; antes, da resposta 403)
		const l = this.licenca()
		if (e && l) {
			m.licenca = !l.liberada ? t('Sem licença') : l.trial ? 'Trial' : l.teste ? t('Teste') : 'OK'
			m.licenca_tipo = !l.liberada ? t('Sem licença') : l.trial ? 'Trial' : l.teste ? t('Teste') : t('Licenciado')
		} else m.licenca_tipo = e ? m.licenca : ''
		m.licenca_dias = l?.dias ?? ''
		m.licenca_dias_texto = l?.dias != null ? this.textoDias(l.dias) : ''
		// áudio
		for (const B of BUSES) {
			const o = saidaAudio(e, B.id)
			for (const c of ['nome', 'vol', 'db', 'pct', 'mute', 'nivel_l', 'nivel_r', 'nivel'])
				m[`audio_${B.id}_${c}`] = this.campoAudio(o, c)
			m[`audio_${B.id}_volume`] = this.campoAudio(o, 'volume')
		}
		// modo, vista e retorno
		const nomeRet = (id) => {
			const R = RETORNOS.find((x) => x.id === id)
			return R ? t(R.nome) : id || ''
		}
		m.modo = e?.mode ? t(e.mode === 'aovivo' ? 'Ao vivo' : 'Montagem') : ''
		m.vista = e?.view ? t(e.view === 'roteiro' ? 'Roteiro' : 'Painel') : ''
		m.retorno_modo = nomeRet(e?.retorno?.mode)
		m.retorno_efetivo = nomeRet(e?.retorno?.efetivo || e?.retorno?.mode)
		m.retorno_timer = e?.retorno ? sn(e.retorno.timer) : ''
		// LiveRemote
		const lr = e?.liveremote
		const rem = e?.remotos || []
		const conectados = rem.filter((r) => r.conectado).length
		m.lr_conexao = lr && typeof lr === 'object' ? t(lr.conectado ? 'Conectado' : 'Desconectado') : ''
		m.lr_mixminus = lr && typeof lr === 'object' ? t(lr.mixminus ? 'Ligado' : 'Desligado') : ''
		m.remotos_conectados = this.tem('remotos') ? conectados : ''
		m.remotos_resumo = this.tem('remotos') ? t('{c}/{n} conectados', { c: conectados, n: rem.length }) : ''
		m.grupos_total = Array.isArray(e?.grupos) ? e.grupos.length : ''
		const noAr = remotoEm(e, 'programa')
		const naPrevia = remotoEm(e, 'preview')
		m.remoto_no_ar = noAr?.nome || ''
		m.remoto_no_ar_grupo = noAr ? this.nomeGrupo(noAr.grupo) : ''
		m.remoto_preview = naPrevia?.nome || ''
		const g = noAr ? grupoPorId(e, noAr.grupo) : null
		m.tela_com = g?.telaComNome || (g?.telaCom ? remotoPorId(e, g.telaCom)?.nome || String(g.telaCom) : '')
		const ped = e?.pedidos || []
		m.pedidos_total = Array.isArray(e?.pedidos) ? ped.length : ''
		m.pedido_nome = ped[0] ? ped[0].nome || remotoPorId(e, ped[0].de)?.nome || String(ped[0].de ?? '') : ''
		m.pedido_grupo = ped[0] ? this.nomeGrupo(ped[0].grupo) : ''
		this.variaveis12(m, e, t)
		// 2.6.0: NDI das janelas (1.3.1) e Proteus (1.3.0 / 1.3.1)
		for (const J of JANELAS) {
			const ndi = ndiDaJanela(e, J.id)
			m[`output_${J.id}_ndi`] = ndi == null ? '' : sn(ndi)
		}
		Object.assign(m, variaveisProteus(e, t, N_SLOTS))
		m.pres_origem = variavelOrigem(e)
		for (let i = 1; i <= N_FONTES; i++) m[`src_${i}`] = e?.sources?.[i - 1]?.name || ''
		for (let i = 1; i <= N_CENAS; i++) m[`cena_${i}`] = e?.lists?.cenas?.[i - 1]?.name || ''
		for (let i = 1; i <= N_BLOCOS; i++) m[`bloco_${i}`] = ro.blocks?.[i - 1]?.name || ''
		for (let i = 1; i <= N_PRES; i++) m[`apresentacao_${i}`] = e?.lists?.apresentacoes?.[i - 1]?.name || ''
		for (const L of LISTAS) {
			const pg = this.linhas.principal(L.id)
			const itens = this.itensDe(L.id)
			m[`${L.id}_menu`] = this.parteMenu(L.id, 'menu', pg)
			m[`${L.id}_pagina`] = this.linhas.textoPagina(L.id, pg)
			m[`${L.id}_titulo`] = this.tituloLista(L.id)
			m[`${L.id}_total`] = itens.length
			m[`${L.id}_botoes`] = this.linhas.tamanho(L.id, pg)
			for (let b = 1; b <= MAX_BOTOES; b++) {
				const i = this.linhas.indiceDoLugar(L.id, pg, b)
				m[`${L.id}_b${b}`] = i < 0 ? '' : itens[i]?.nome || ''
			}
		}
		// só manda o que mudou (o estado chega a cada 200 ms)
		const mudou = {}
		for (const [k, x] of Object.entries(m)) if (this.valores[k] !== x) mudou[k] = this.valores[k] = x
		if (Object.keys(mudou).length) this.setVariableValues(mudou)
	}

	/** Variáveis do MixPresenter 1.2.0 (vazias com apps antigos). */
	variaveis12(m, e, t) {
		const sn = (b) => (e ? t(b ? 'Sim' : 'Não') : '')
		const lig = (b, f = false) => t(b ? (f ? 'Ligada' : 'Ligado') : f ? 'Desligada' : 'Desligado')
		m.transporte = this.textoTransporte()
		const seg = contagemLicenca(e)
		const l = this.licenca()
		m.licenca_min = seg != null ? Math.ceil(seg / 60) : ''
		m.licenca_seg = seg != null ? seg : ''
		m.licenca_tempo = seg != null ? this.textoMinutos(seg) : l?.dias != null ? this.textoDias(l.dias) : ''
		const leds = Array.isArray(e?.led) ? e.led : null
		m.led_ligados = leds ? `${leds.filter((x) => ligado(x.on)).length}/${leds.length}` : ''
		const saidas = Array.isArray(e?.saidas) ? e.saidas : null
		m.saidas_total = saidas ? saidas.length : ''
		for (let i = 1; i <= N_SAIDAS; i++) {
			const x = saidas?.[i - 1]
			m[`saida_${i}`] = x?.name || ''
			m[`saida_${i}_on`] = x ? lig(ligado(x.on), true) : ''
		}
		for (const J of JANELAS) {
			const x = janela(e, J.id)
			m[`output_${J.id}`] = x ? lig(ligado(x.on), true) : ''
			m[`output_${J.id}_tela`] = x ? this.nomeTela(x.screen) : ''
		}
		const to = saidaTimer(e)
		m.timerout = to ? lig(to.on, true) : ''
		m.timerout_tela = to ? this.nomeTela(to.screen) : ''
		m.timerout_ndi = to ? sn(to.ndi) : ''
		const nv = statusNova(e, '')
		m.nova_preset = nv?.preset ?? ''
		m.nova_online = nv ? (nv.online === false ? 'Offline' : 'Online') : ''
		m.nova_erro = nv?.erro || nv?.error || ''
		m.nova_status = !nv
			? ''
			: nv.online === false
				? 'Offline'
				: nv.pending
					? t('Enviando…')
					: nv.preset != null && nv.preset !== ''
						? `Preset ${nv.preset}`
						: ''
		const pl = e?.playlist && typeof e.playlist === 'object' ? e.playlist : null
		const temPl = !!pl && (pl.key != null || pl.name != null) && pl.key !== ''
		m.playlist_nome = temPl ? pl.name || '' : ''
		m.playlist_item = temPl ? pl.itemName || '' : ''
		m.playlist_item_n = temPl ? (pl.item ?? '') : ''
		m.playlist_total = temPl ? (pl.total ?? '') : ''
		m.playlist_posicao = temPl && pl.total ? `${pl.item ?? '-'}/${pl.total}` : ''
		m.playlist_tocando = temPl ? sn(pl.playing) : ''
		m.playlist_loop = temPl ? lig(pl.loop) : ''
		const v = e?.video
		const temVideo = this.videoNoAr()
		m.video_loop = temVideo && this.tem('video') ? lig(v.loop) : ''
		m.video_fim = temVideo && v.end != null ? this.nomeFim(v.end) : ''
		m.video_fim_cena = temVideo && v.end === 'cena' ? v.endName || v.endKey || '' : ''
		m.video_in = temVideo && this.marcado('in') ? tempoMarca(v.in) : ''
		m.video_out = temVideo && this.marcado('out') ? tempoMarca(v.out) : ''
		m.kv_key = e?.kvKey || ''
		m.kv_nome = e?.kvName || (e?.kvKey ? (e.lists?.imagens || []).find((x) => x.key === e.kvKey)?.name || '' : '')
		m.fit_pgm = e?.fit ? this.nomeFit(e.fit.pgm) : ''
		m.fit_preview = e?.fit ? this.nomeFit(e.fit.preview) : ''
		const p = e?.pres
		const ativa = !!p?.active
		m.pres_tipo = ativa && p.tipo ? String(p.tipo).toUpperCase() : ''
		m.pres_proximo =
			ativa && p.next != null && p.next !== '' && Number(p.next) > 0 ? p.next : ativa && this.tem('pres') ? '-' : ''
		m.pres_oculto = ativa && this.tem('pres') ? sn(this.slideOculto()) : ''
		m.pres_ocultos = ativa && Array.isArray(p.hidden) ? p.hidden.length : ''
		m.pres_recarregando = ativa && p.recarregando != null ? sn(!!p.recarregando) : ''
		m.meet_mostra = !e || !('meetKey' in e) ? '' : !e.meetKey ? t('Programa') : this.nomeFonte(e.meetKey)
		const tm = e?.timer
		m.timer_modo = tm?.mode ? t(String(tm.mode)) : ''
		m.timer_cue_n = tm?.cueN ?? ''
		m.timer_cues_total = Array.isArray(tm?.cues) ? tm.cues.length : ''
		const comp = e?.program?.key ? composicao(e, e.program.key) : null
		m.comp_pgm = comp ? comp.name || e.program.name || '' : ''
		for (let i = 1; i <= N_CAMADAS; i++) m[`comp_camada_${i}`] = comp ? camada(comp, i)?.name || '' : ''
		const ps = remotoEm(e, 'programa')?.passador
		m.passador_regra = ps ? this.nomeRegra(ps.regra) : ''
		m.passador_modo = ps?.modo || ''
		m.passador_app = ps?.app || ''
		m.passador_bloqueado = ps ? sn(ps.bloqueado) : ''
		m.passador_motivo = ps?.bloqueado ? ps.motivo || '' : ''
		m.atalhos_total = this.atalhos.length || (e && this.tem('atalhos') ? 0 : '')
	}
	/** Slide atual oculto (pres.slideHidden ou o slide atual em pres.hidden). */
	slideOculto() {
		const p = this.estado?.pres
		if (!p?.active) return false
		if (p.slideHidden != null) return !!p.slideHidden
		return Array.isArray(p.hidden) && p.hidden.map(Number).includes(Number(p.slide))
	}
	/** Nome de uma fonte pela chave (Painel ou listas). */
	nomeFonte(key) {
		const e = this.estado
		const s = (e?.sources || []).find((x) => x.key === key)
		if (s) return s.name || key
		for (const l of Object.values(e?.lists || {})) {
			const x = Array.isArray(l) ? l.find((y) => y.key === key) : null
			if (x) return x.name || key
		}
		return key
	}

	// ---------------------------------------------------------------- opções comuns
	opcoesFonte(t, comPrograma = false) {
		const fontes = (this.estado?.sources || []).map((s) => ({
			id: s.key,
			label: `${s.n}. ${s.name}${s.group ? ` (${s.group})` : ''}`,
		}))
		const escolhas = [...(comPrograma ? [{ id: '', label: t('(Programa)') }] : []), ...fontes]
		return [
			{
				type: 'dropdown',
				id: 'by',
				label: t('Escolher por'),
				default: 'n',
				disableAutoExpression: true,
				choices: [
					{ id: 'n', label: t('Posição no Painel') },
					{ id: 'key', label: t('Fonte da lista') },
				],
			},
			{
				type: 'number',
				id: 'n',
				label: t('Posição no Painel (1, 2, 3…)'),
				default: 1,
				min: 1,
				max: 500,
				isVisibleExpression: "$(options:by) == 'n'",
			},
			{
				type: 'dropdown',
				id: 'key',
				label: t('Fonte'),
				default: escolhas[0]?.id ?? '',
				choices: escolhas.length ? escolhas : [{ id: '', label: t('(conecte no MixPresenter para listar as fontes)') }],
				allowCustom: true,
				isVisibleExpression: "$(options:by) == 'key'",
			},
		]
	}

	/** Opções "Escolher por" de um item de lista: posição N (padrão, como na 2.0) ou nome. */
	opcoesItem(t) {
		return [
			{
				type: 'dropdown',
				id: 'by',
				label: t('Escolher por'),
				default: 'n',
				disableAutoExpression: true,
				choices: [
					{ id: 'n', label: t('Posição na lista') },
					{ id: 'nome', label: t('Nome do item') },
				],
			},
			{
				type: 'number',
				id: 'n',
				label: t('Item (1, 2, 3…)'),
				default: 1,
				min: 1,
				max: 999,
				isVisibleExpression: "$(options:by) != 'nome'",
			},
			{
				type: 'textinput',
				id: 'nome',
				label: t('Nome do item (como no app)'),
				default: '',
				useVariables: true,
				tooltip: t('Continua funcionando se a ordem da lista mudar no app.'),
				isVisibleExpression: "$(options:by) == 'nome'",
			},
		]
	}

	/** Mudo / volume / soma ao volume (ações de áudio). */
	opcoesAudio(t) {
		return [
			{
				type: 'dropdown',
				id: 'acao',
				label: t('Ação'),
				default: 'mute',
				disableAutoExpression: true,
				choices: [
					{ id: 'mute', label: t('Mudo') },
					{ id: 'vol', label: t('Volume (valor)') },
					{ id: 'd', label: t('Volume + / − (soma ao atual)') },
				],
			},
			{
				type: 'dropdown',
				id: 'mute',
				label: t('Mudo'),
				default: 'toggle',
				disableAutoExpression: true,
				choices: [
					{ id: 'toggle', label: t('Alternar') },
					{ id: '1', label: t('Ligar o mudo') },
					{ id: '0', label: t('Tirar o mudo') },
				],
				isVisibleExpression: "$(options:acao) == 'mute'",
			},
			{
				type: 'number',
				id: 'vol',
				label: t('Volume (0 a 125, 100 = 0 dB)'),
				default: 100,
				min: 0,
				max: 125,
				isVisibleExpression: "$(options:acao) == 'vol'",
			},
			{
				type: 'number',
				id: 'd',
				label: t('Somar ao volume (negativo abaixa)'),
				default: 5,
				min: -125,
				max: 125,
				isVisibleExpression: "$(options:acao) == 'd'",
			},
		]
	}

	opcoesBus(t) {
		return {
			type: 'dropdown',
			id: 'bus',
			label: t('Saída'),
			default: 'pgm',
			disableAutoExpression: true,
			choices: BUSES.map((b) => ({ id: b.id, label: t(b.nome) })),
		}
	}

	/** Fonte do painel Áudio: posição N (fontes que estão tocando) ou chave. */
	opcoesFonteAudio(t) {
		const srcs = (this.estado?.audio?.srcs || []).map((s, i) => ({ id: s.key, label: `${s.n ?? i + 1}. ${s.name}` }))
		return [
			{
				type: 'dropdown',
				id: 'by',
				label: t('Escolher por'),
				default: 'n',
				disableAutoExpression: true,
				choices: [
					{ id: 'n', label: t('Posição no painel Áudio') },
					{ id: 'key', label: t('Fonte da lista') },
				],
			},
			{
				type: 'number',
				id: 'n',
				label: t('Posição no painel Áudio (1 = a primeira que está tocando)'),
				default: 1,
				min: 1,
				max: 99,
				isVisibleExpression: "$(options:by) == 'n'",
			},
			{
				type: 'dropdown',
				id: 'key',
				label: t('Fonte'),
				default: srcs[0]?.id ?? '',
				choices: srcs.length ? srcs : [{ id: '', label: t('(nenhuma fonte tocando no painel Áudio)') }],
				allowCustom: true,
				isVisibleExpression: "$(options:by) == 'key'",
			},
		]
	}

	/** Alvo das ações do LiveRemote: remoto no Programa / no Preview / um remoto / um grupo. */
	opcoesAlvo(t, { grupo = true } = {}) {
		const remotos = (this.estado?.remotos || []).map((r) => ({
			id: String(r.id),
			label: `${r.nome || r.id}${r.grupo != null && r.grupo !== '' ? ` (${this.nomeGrupo(r.grupo)})` : ''}`,
		}))
		const grupos = (this.estado?.grupos || []).map((g) => ({ id: String(g.id), label: g.nome || String(g.id) }))
		return [
			{
				type: 'dropdown',
				id: 'alvo',
				label: t('Para'),
				default: 'programa',
				disableAutoExpression: true,
				choices: [
					{ id: 'programa', label: t('O remoto no Programa') },
					{ id: 'preview', label: t('O remoto no Preview') },
					{ id: 'remoto', label: t('Um remoto da lista') },
					...(grupo ? [{ id: 'grupo', label: t('Um grupo') }] : []),
				],
			},
			{
				type: 'dropdown',
				id: 'id',
				label: t('Remoto'),
				default: remotos[0]?.id ?? '',
				choices: remotos.length ? remotos : [{ id: '', label: t('(conecte no MixPresenter para listar os remotos)') }],
				allowCustom: true,
				isVisibleExpression: "$(options:alvo) == 'remoto'",
			},
			{
				type: 'dropdown',
				id: 'grupo',
				label: t('Grupo'),
				default: grupos[0]?.id ?? '',
				choices: grupos.length ? grupos : [{ id: '', label: t('(conecte no MixPresenter para listar os grupos)') }],
				allowCustom: true,
				isVisibleExpression: "$(options:alvo) == 'grupo'",
			},
		]
	}

	/** Liga / desliga / alterna (parâmetro on=1|0|toggle). */
	opcaoOn(t, id = 'on', { naoMudar = false, label = 'Ação' } = {}) {
		return {
			type: 'dropdown',
			id,
			label: t(label),
			default: naoMudar ? '' : 'toggle',
			disableAutoExpression: true,
			choices: [
				...(naoMudar ? [{ id: '', label: t('(não mudar)') }] : []),
				{ id: 'toggle', label: t('Alternar') },
				{ id: '1', label: t('Ligar') },
				{ id: '0', label: t('Desligar') },
			],
		}
	}
	/** Recorte de LED ou saída: posição N ou nome (lista do app, aceita texto). */
	opcoesLigavel(t, lista, vazio) {
		const nomes = (Array.isArray(lista) ? lista : []).map((x, i) => ({
			id: String(x.name ?? ''),
			label: `${x.n ?? i + 1}. ${x.name ?? ''}`,
		}))
		return [
			{
				type: 'dropdown',
				id: 'by',
				label: t('Escolher por'),
				default: 'n',
				disableAutoExpression: true,
				choices: [
					{ id: 'n', label: t('Posição na lista') },
					{ id: 'nome', label: t('Nome (da lista)') },
				],
			},
			{
				type: 'number',
				id: 'n',
				label: t('Posição (1, 2, 3…)'),
				default: 1,
				min: 1,
				max: 99,
				isVisibleExpression: "$(options:by) != 'nome'",
			},
			{
				type: 'dropdown',
				id: 'nome',
				label: t('Nome'),
				default: nomes[0]?.id ?? '',
				choices: nomes.length ? nomes : [{ id: '', label: t(vazio) }],
				allowCustom: true,
				isVisibleExpression: "$(options:by) == 'nome'",
			},
		]
	}
	/** Tela (screens[] do app) para as janelas de saída e a saída do cronômetro. */
	opcaoTela(t) {
		const telas = (Array.isArray(this.estado?.screens) ? this.estado.screens : []).map((x, i) =>
			typeof x === 'object'
				? { id: String(x.n ?? i + 1), label: `${x.n ?? i + 1}. ${x.name || t('Tela {n}', { n: x.n ?? i + 1 })}` }
				: { id: String(i + 1), label: `${i + 1}. ${x}` },
		)
		return {
			type: 'dropdown',
			id: 'screen',
			label: t('Tela'),
			default: '',
			choices: [{ id: '', label: t('(a mesma de antes)') }, ...telas],
			allowCustom: true,
			tooltip: t('Número da tela (1, 2, 3…) como no app. Vazio = a última usada.'),
		}
	}
	opcaoJanela(t) {
		return {
			type: 'dropdown',
			id: 'bus',
			label: t('Janela'),
			default: 'pgm',
			disableAutoExpression: true,
			choices: JANELAS.map((J) => ({ id: J.id, label: t(J.nome) })),
		}
	}
	opcaoBusFit(t) {
		return {
			type: 'dropdown',
			id: 'bus',
			label: t('Barramento'),
			default: 'pgm',
			disableAutoExpression: true,
			choices: [
				{ id: 'pgm', label: t('Programa') },
				{ id: 'preview', label: 'Preview' },
			],
		}
	}
	opcaoFit(t) {
		return {
			type: 'dropdown',
			id: 'mode',
			label: t('Modo'),
			default: 'tarjas',
			disableAutoExpression: true,
			choices: FITS.map((F) => ({ id: F.id, label: t(F.nome) })),
		}
	}
	opcaoFim(t) {
		return {
			type: 'dropdown',
			id: 'do',
			label: t('No fim'),
			default: 'next',
			disableAutoExpression: true,
			choices: FINS.map((F) => ({ id: F.id, label: t(F.nome) })),
		}
	}
	opcaoRegra(t) {
		return {
			type: 'dropdown',
			id: 'regra',
			label: t('Regra'),
			default: 'travado',
			disableAutoExpression: true,
			choices: REGRAS.map((R) => ({ id: R.id, label: t(R.nome) })),
		}
	}
	/** Composição: a do Programa, a do Preview (camada N) ou uma camada da lista de composições. */
	opcoesCamada(t) {
		const camadas = []
		for (const c of Array.isArray(this.estado?.comps) ? this.estado.comps : [])
			for (const l of c.layers || [])
				camadas.push({
					id: `${l.n}@${c.key}`,
					label: `${c.name || this.nomeFonte(c.key)} › ${l.n}. ${l.name || ''}`.trim(),
				})
		return [
			{
				type: 'dropdown',
				id: 'alvo',
				label: t('Composição'),
				default: 'programa',
				disableAutoExpression: true,
				choices: [
					{ id: 'programa', label: t('A que está no Programa') },
					{ id: 'preview', label: t('A que está no Preview') },
					{ id: 'lista', label: t('Uma camada da lista') },
				],
			},
			{
				type: 'number',
				id: 'n',
				label: t('Camada (1, 2, 3…)'),
				default: 1,
				min: 1,
				max: 32,
				isVisibleExpression: "$(options:alvo) != 'lista'",
			},
			{
				type: 'dropdown',
				id: 'camada',
				label: t('Camada'),
				default: camadas[0]?.id ?? '',
				choices: camadas.length
					? camadas
					: [{ id: '', label: t('(conecte no MixPresenter 1.2.0 para listar as camadas)') }],
				allowCustom: true,
				isVisibleExpression: "$(options:alvo) == 'lista'",
			},
		]
	}

	/** Ações do MixPresenter 1.2.0. */
	acoes12(t) {
		const on = this.opcaoOn(t)
		const lista = (l) =>
			(Array.isArray(l) ? l : []).map((x, i) => ({ id: x.key, label: `${x.n ?? i + 1}. ${x.name ?? ''}` }))
		const imagens = lista(this.estado?.lists?.imagens)
		const cenas = lista(this.estado?.lists?.cenas)
		const playlists = lista(this.estado?.lists?.playlists)
		const cues = (Array.isArray(this.estado?.timer?.cues) ? this.estado.timer.cues : []).map((x, i) => ({
			id: String(x.n ?? i + 1),
			label: `${x.n ?? i + 1}. ${x.name ?? x.nome ?? ''}`,
		}))
		const atalhos = this.atalhos.map((a) => ({ id: a.id, label: a.label }))
		const quando = (cond, x) => ({ ...x, isVisibleExpression: cond })
		const comTela = (o) => (o.screen !== '' && o.screen != null ? { screen: o.screen } : {})
		const marca = (ponto) => ({
			type: 'dropdown',
			id: ponto,
			label: ponto === 'in' ? 'IN' : 'OUT',
			default: '',
			disableAutoExpression: true,
			choices: [
				{ id: '', label: t('(não mudar)') },
				{ id: 'here', label: t('Marcar aqui (posição atual)') },
				{ id: 'clear', label: t('Limpar') },
				{ id: 'seg', label: t('Em segundos') },
			],
		})
		const segundos = (ponto) =>
			quando(`$(options:${ponto}) == 'seg'`, {
				type: 'number',
				id: `${ponto}_seg`,
				label: t(ponto === 'in' ? 'IN em segundos' : 'OUT em segundos'),
				default: 0,
				min: 0,
				max: 86400,
				step: 0.1,
			})
		return {
			// --- telas e LED
			led: {
				name: t('LED: recorte liga / desliga'),
				description: t('Recortes de LED do app (posição na lista ou nome). MixPresenter 1.2.0.'),
				options: [
					...this.opcoesLigavel(t, this.estado?.led, '(conecte no MixPresenter 1.2.0 para listar os recortes)'),
					on,
				],
				callback: ({ options: o }) => this.enviar('led', { ...paramLigavel(o), on: o.on || 'toggle' }),
			},
			saida: {
				name: t('Saída de vídeo: liga / desliga'),
				description: t('Saídas do app (NDI, placa, tela…), pela posição ou pelo nome. MixPresenter 1.2.0.'),
				options: [
					...this.opcoesLigavel(t, this.estado?.saidas, '(conecte no MixPresenter 1.2.0 para listar as saídas)'),
					on,
				],
				callback: ({ options: o }) => this.enviar('saida', { ...paramLigavel(o), on: o.on || 'toggle' }),
			},
			janela: {
				name: t('Janela de saída: PGM / Preview / Retorno numa tela'),
				description: t('Abre ou fecha a janela de saída do Programa, do Preview ou do Retorno. MixPresenter 1.2.0.'),
				options: [this.opcaoJanela(t), on, this.opcaoTela(t)],
				callback: ({ options: o }) =>
					this.enviar('output', { bus: o.bus || 'pgm', on: o.on || 'toggle', ...comTela(o) }),
			},
			timerout: {
				name: t('Saída do cronômetro: liga / desliga'),
				description: t('Cronômetro em tela cheia numa tela e/ou em NDI. MixPresenter 1.2.0.'),
				options: [on, this.opcaoTela(t), this.opcaoOn(t, 'ndi', { naoMudar: true, label: 'NDI' })],
				callback: ({ options: o }) =>
					this.enviar('timerout', { on: o.on || 'toggle', ...comTela(o), ...(o.ndi ? { ndi: o.ndi } : {}) }),
			},
			// --- playlist
			playlist: {
				name: t('Playlist: play / pause / próximo / anterior'),
				description: t('Sem escolher = a playlist que está no Programa. MixPresenter 1.2.0.'),
				options: [
					{
						type: 'dropdown',
						id: 'cmd',
						label: t('Comando'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: 'Play/Pause' },
							{ id: 'play', label: 'Play' },
							{ id: 'pause', label: 'Pause' },
							{ id: 'next', label: t('Próximo item') },
							{ id: 'prev', label: t('Item anterior') },
						],
					},
					{
						type: 'dropdown',
						id: 'qual',
						label: t('Playlist'),
						default: 'noar',
						disableAutoExpression: true,
						choices: [
							{ id: 'noar', label: t('A que está no Programa') },
							{ id: 'key', label: t('Uma playlist da lista') },
						],
					},
					quando("$(options:qual) == 'key'", {
						type: 'dropdown',
						id: 'key',
						label: t('Playlist'),
						default: playlists[0]?.id ?? '',
						choices: playlists.length
							? playlists
							: [{ id: '', label: t('(conecte no MixPresenter para listar as playlists)') }],
						allowCustom: true,
					}),
				],
				callback: ({ options: o }) =>
					this.enviar(
						`playlist/${['play', 'pause', 'next', 'prev'].includes(o.cmd) ? o.cmd : 'toggle'}`,
						o.qual === 'key' && o.key ? { key: o.key } : {},
					),
			},
			playlist_loop: {
				name: t('Playlist: loop'),
				options: [on],
				callback: ({ options: o }) => this.enviar('playlist/loop', { on: o.on || 'toggle' }),
			},
			// --- vídeo no ar
			video_loop: {
				name: t('Vídeo no ar: loop'),
				options: [on],
				callback: ({ options: o }) => this.enviar('video/loop', { on: o.on || 'toggle' }),
			},
			video_fim: {
				name: t('Vídeo no ar: o que acontece no fim'),
				options: [
					this.opcaoFim(t),
					quando("$(options:do) == 'cena'", {
						type: 'dropdown',
						id: 'key',
						label: t('Cena'),
						default: cenas[0]?.id ?? '',
						choices: cenas.length ? cenas : [{ id: '', label: t('(conecte no MixPresenter para listar as cenas)') }],
						allowCustom: true,
					}),
				],
				callback: ({ options: o }) =>
					this.enviar('video/end', { do: o.do || 'nada', ...(o.do === 'cena' ? { key: o.key || '' } : {}) }),
			},
			video_inout: {
				name: t('Vídeo no ar: pontos IN / OUT'),
				description: t('Marcar na posição atual, limpar ou pôr em segundos. MixPresenter 1.2.0.'),
				options: [marca('in'), segundos('in'), marca('out'), segundos('out')],
				callback: ({ options: o }) => {
					const p = {}
					for (const k of ['in', 'out'])
						if (o[k] === 'seg') p[k] = Math.max(0, Number(o[`${k}_seg`]) || 0)
						else if (o[k] === 'here' || o[k] === 'clear') p[k] = o[k]
					if (!Object.keys(p).length) return null
					return this.enviar('video/inout', p)
				},
			},
			// --- composição, KV e fora de proporção
			comp_camada: {
				name: t('Composição: mostrar / esconder uma camada'),
				description: t('Ex.: o PIP do palestrante, sem abrir o editor. MixPresenter 1.2.0.'),
				options: [...this.opcoesCamada(t), this.opcaoOn(t, 'visible', { label: 'Camada visível' })],
				callback: ({ options: o }) => {
					const c = this.camadaDoAlvo(o)
					if (!c?.key) {
						this.log(
							'warn',
							this.t('Nenhuma composição {alvo}: comando não enviado', {
								alvo: this.t(o.alvo === 'preview' ? 'no Preview' : o.alvo === 'lista' ? 'escolhido' : 'no Programa'),
							}),
						)
						return null
					}
					return this.enviar('comp/layer', { key: c.key, layer: c.n, visible: o.visible || 'toggle' })
				},
			},
			kv_set: {
				name: t('KV: escolher a imagem (sem pôr no ar)'),
				description: t('Define qual imagem é o KV. A ação KV continua pondo o KV no ar. MixPresenter 1.2.0.'),
				options: [
					{
						type: 'dropdown',
						id: 'by',
						label: t('Escolher por'),
						default: 'key',
						disableAutoExpression: true,
						choices: [
							{ id: 'key', label: t('Imagem da lista') },
							{ id: 'n', label: t('Posição na lista de imagens') },
						],
					},
					quando("$(options:by) == 'n'", {
						type: 'number',
						id: 'n',
						label: t('Posição (1, 2, 3…)'),
						default: 1,
						min: 1,
						max: 999,
					}),
					quando("$(options:by) != 'n'", {
						type: 'dropdown',
						id: 'key',
						label: t('Imagem'),
						default: imagens[0]?.id ?? '',
						choices: imagens.length
							? imagens
							: [{ id: '', label: t('(conecte no MixPresenter para listar as imagens)') }],
						allowCustom: true,
					}),
				],
				callback: ({ options: o }) =>
					this.enviar('kv/set', o.by === 'n' ? { n: Number(o.n) || 1 } : { key: o.key || '' }),
			},
			fit: {
				name: t('Fora de proporção: modo do Programa / Preview'),
				options: [this.opcaoBusFit(t), this.opcaoFit(t)],
				callback: ({ options: o }) => this.enviar('fit', { bus: o.bus || 'pgm', mode: o.mode || 'tarjas' }),
			},
			// --- apresentação
			pres_ocultar: {
				name: t('Apresentação: ocultar / mostrar slide'),
				description: t('Slide oculto é pulado no próximo/anterior. MixPresenter 1.2.0.'),
				options: [
					this.opcaoOn(t, 'on', { label: 'Oculto' }),
					{
						type: 'dropdown',
						id: 'qual',
						label: 'Slide',
						default: 'atual',
						disableAutoExpression: true,
						choices: [
							{ id: 'atual', label: t('O slide atual') },
							{ id: 'n', label: t('O slide N') },
						],
					},
					quando("$(options:qual) == 'n'", {
						type: 'number',
						id: 'slide',
						label: 'Slide',
						default: 1,
						min: 1,
						max: 9999,
					}),
				],
				callback: ({ options: o }) =>
					this.enviar('pres/hide', {
						on: o.on || 'toggle',
						...(o.qual === 'n' ? { slide: Number(o.slide) || 1 } : {}),
					}),
			},
			// --- cronômetro
			timer_cue: {
				name: t('Cronômetro: ir para o cue N'),
				options: [
					{
						type: 'dropdown',
						id: 'n',
						label: 'Cue',
						default: cues[0]?.id ?? '1',
						choices: cues.length ? cues : [{ id: '1', label: '1' }],
						allowCustom: true,
						tooltip: t('Número do cue (1, 2, 3…) ou um da lista.'),
					},
				],
				callback: ({ options: o }) => this.enviar('timer/cue', { n: Number(o.n) || 1 }),
			},
			timer_add: {
				name: t('Cronômetro: somar / tirar tempo'),
				options: [
					{ type: 'number', id: 'sec', label: t('Segundos (negativo tira)'), default: 60, min: -36000, max: 36000 },
				],
				callback: ({ options: o }) => this.enviar('timer/add', { sec: Math.round(Number(o.sec) || 0) }),
			},
			// --- passador do LiveRemote
			lr_passador: {
				name: t('LiveRemote: regra do passador do remoto'),
				description: t(
					'Libera ou trava o passador de slides do palestrante remoto (ou do grupo). Precisa do LiveRemote Host 1.0.3.',
				),
				options: [...this.opcoesAlvo(t), this.opcaoRegra(t)],
				callback: ({ options: o }) => {
					const regra = REGRAS.some((R) => R.id === o.regra) ? o.regra : 'sempre'
					if (o.alvo === 'grupo') {
						if (!o.grupo) return null
						return this.enviar('lr/passador', { grupo: o.grupo, regra })
					}
					const r = this.remotoDoAlvo(o)
					if (!r) {
						this.log(
							'warn',
							this.t('Nenhum remoto {alvo}: comando não enviado', { alvo: this.t(this.textoAlvo(o.alvo)) }),
						)
						return null
					}
					return this.enviar('lr/passador', { id: r.id, regra })
				},
			},
			// --- atalhos do teclado
			atalho: {
				name: t('Atalho do app (os mesmos da janela Atalhos do teclado)'),
				description: t('Qualquer ação que tem atalho no app. A lista vem do MixPresenter 1.2.0.'),
				options: [
					{
						type: 'dropdown',
						id: 'id',
						label: t('Atalho'),
						default: atalhos[0]?.id ?? '',
						choices: atalhos.length
							? atalhos
							: [{ id: '', label: t('(conecte no MixPresenter 1.2.0 para listar os atalhos)') }],
						allowCustom: true,
					},
				],
				callback: ({ options: o }) => {
					const id = String(o.id ?? '').trim()
					if (!id) return null
					return this.enviar('hotkey', { id })
				},
			},
		}
	}

	/** Ações do MixPresenter 1.3.0 / 1.3.1 (módulo 2.6.0): Proteus e NDI das janelas de saída. */
	acoesProteus(t) {
		const quando = (cond, x) => ({ ...x, isVisibleExpression: cond })
		const slot = (id, label) => ({ type: 'number', id, label: t(label), default: 1, min: 1, max: 999 })
		return {
			proteus_backup: {
				name: t('Proteus: backup assume / voltar ao principal'),
				description: t(
					'Backup assume agora (sem a janela de confirmação do app) ou volta ao principal. MixPresenter 1.3.1, com o backup do Proteus configurado.',
				),
				options: [
					{
						type: 'dropdown',
						id: 'acao',
						label: t('Ação'),
						default: 'assumir',
						disableAutoExpression: true,
						choices: [
							{ id: 'assumir', label: t('Backup assume agora') },
							{ id: 'voltar', label: t('Voltar ao principal') },
						],
					},
				],
				callback: ({ options: o }) => this.enviar('proteus/backup', { acao: acaoBackup(o.acao) }),
			},
			proteus_cmd: {
				name: t('Proteus: comando'),
				description: t(
					'Comando direto para o Proteus escolhido no app (a mesma API do Proteus). Aceita digitar outro comando. MixPresenter 1.3.0.',
				),
				options: [
					{
						type: 'dropdown',
						id: 'cmd',
						label: t('Comando'),
						default: 'preto',
						choices: PROTEUS_CMDS.map((C) => ({ id: C.id, label: t(C.nome) })),
						allowCustom: true,
						tooltip: t('Qualquer comando da API do Proteus (ex.: slide_proximo, play_pause, preto).'),
					},
					quando("$(options:cmd) == 'take'", slot('item', 'Slot da apresentação no Proteus (1, 2, 3…)')),
					quando("$(options:cmd) == 'slide_ir'", {
						type: 'number',
						id: 'numero',
						label: 'Slide',
						default: 1,
						min: 1,
						max: 9999,
					}),
				],
				callback: ({ options: o }) => {
					const p = paramsProteus(o)
					return p ? this.enviar('proteus', p) : null
				},
			},
			proteus_slot: {
				name: t('Proteus: pôr no ar o slot N de apresentação'),
				description: t('O slot N do Proteus vai ao ar no Proteus (take). MixPresenter 1.3.0.'),
				options: [slot('n', 'Slot da apresentação no Proteus (1, 2, 3…)')],
				callback: ({ options: o }) =>
					this.enviar('proteus', paramsProteus({ cmd: 'take', item: o.n }) || { cmd: 'take' }),
			},
			pres_origem: {
				name: t('Entrada Apresentação: Mix / Proteus'),
				description: t(
					'A entrada Apresentação mostra as apresentações abertas no próprio MixPresenter (Mix) ou a captura do Proteus no comando (Proteus). Trocar para o Proteus fecha a apresentação local. MixPresenter 1.3.1, com um Proteus escolhido no app.',
				),
				options: [
					{
						type: 'dropdown',
						id: 'o',
						label: t('Origem'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: t('Alternar') },
							{ id: 'mix', label: 'Mix' },
							{ id: 'proteus', label: 'Proteus' },
						],
					},
				],
				callback: ({ options: o }) => this.enviar('pres/origem', { o: paramOrigem(o.o) }),
			},
			ndi: {
				name: t('Janela de saída: NDI do PGM / Preview / Retorno'),
				description: t('Liga ou desliga o NDI da janela de saída. MixPresenter 1.3.1.'),
				options: [this.opcaoJanela(t), this.opcaoOn(t)],
				callback: ({ options: o }) => this.enviar('ndi', { bus: o.bus || 'pgm', on: o.on || 'toggle' }),
			},
		}
	}

	// ---------------------------------------------------------------- ações
	definirAcoes() {
		const t = tradutor(this.config)
		const simples = (id, nome, cmd, desc) => ({
			[id]: { name: t(nome), description: desc && t(desc), options: [], callback: () => this.enviar(cmd) },
		})
		const lista = {
			type: 'dropdown',
			id: 'lista',
			label: t('Lista'),
			default: 'cenas',
			disableAutoExpression: true,
			choices: LISTAS.map((l) => ({ id: l.id, label: t(l.nome) })),
		}
		const botao = {
			type: 'number',
			id: 'botao',
			label: t('Posição do botão na linha (1, 2, 3…)'),
			default: 1,
			min: 1,
			max: MAX_BOTOES,
		}
		const pagina = campoPagina(t)
		const destino = (comPadrao = true) => ({
			type: 'dropdown',
			id: 'destino',
			label: t('Mandar para'),
			default: comPadrao ? 'padrao' : 'preview',
			disableAutoExpression: true,
			choices: [
				...(comPadrao ? [{ id: 'padrao', label: t('Como na configuração (clique na fonte)') }] : []),
				{ id: 'preview', label: 'Preview' },
				{ id: 'program', label: t('Programa (direto ao ar)') },
			],
		})
		const fonte = this.opcoesFonte(t)
		const procs = (this.estado?.nova || []).map((n) => ({ id: n, label: n }))
		const apresentacoes = (this.estado?.lists?.apresentacoes || []).map((a) => ({
			id: a.key,
			label: `${a.n}. ${a.name}`,
		}))
		this.setActionDefinitions({
			// --- fontes
			fonte: {
				name: t('Fonte: mandar para o Preview ou o Programa'),
				options: [...fonte, destino()],
				callback: ({ options: o }) =>
					this.enviar(destinoDe(o.destino, this.config) === 'program' ? 'program' : 'preview', this.paramFonte(o)),
			},
			preview: {
				name: t('Fonte no Preview'),
				options: fonte,
				callback: ({ options: o }) => this.enviar('preview', this.paramFonte(o)),
			},
			program: {
				name: t('Fonte direto no Programa'),
				options: fonte,
				callback: ({ options: o }) => this.enviar('program', this.paramFonte(o)),
			},
			lista_item: {
				name: t('Lista: item N (cena, imagem, vídeo…)'),
				description: t(
					'Posição fixa na lista do app (ou o nome do item), sem linha rotativa. Apresentações: ativa a apresentação.',
				),
				options: [lista, ...this.opcoesItem(t), destino()],
				callback: ({ options: o }) => {
					const it = this.itemDaLista(o) || (o.by === 'nome' ? null : { n: Number(o.n) })
					if (!it) {
						this.log(
							'warn',
							this.t('Item "{nome}" não encontrado na lista {lista}', {
								nome: o.nome || '',
								lista: this.t(LISTAS.find((l) => l.id === o.lista)?.nome || o.lista),
							}),
						)
						return null
					}
					return this.tomar(o.lista, it, o.destino)
				},
			},
			// --- transição
			...simples('take', 'TAKE (o Preview vai ao ar com a transição)', 'take'),
			...simples('cut', 'CUT (o Preview vai ao ar com corte seco)', 'cut'),
			...simples('black', 'BLACK', 'black'),
			...simples('kv', 'KV (imagem de fundo)', 'kv'),
			freeze: {
				name: 'FREEZE',
				options: [
					{
						type: 'dropdown',
						id: 'on',
						label: t('Ação'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: t('Alternar') },
							{ id: '1', label: t('Ligar') },
							{ id: '0', label: t('Desligar') },
						],
					},
				],
				callback: ({ options: o }) => this.enviar('freeze', { on: o.on }),
			},
			transition: {
				name: t('Transição do TAKE (Fade / Corte e tempo)'),
				options: [
					{
						type: 'dropdown',
						id: 'on',
						label: t('Tipo'),
						default: '1',
						disableAutoExpression: true,
						choices: [
							{ id: '1', label: 'Fade' },
							{ id: '0', label: t('Corte') },
							{ id: 'alternar', label: t('Alternar Fade / Corte') },
							{ id: '', label: t('(não mudar)') },
						],
					},
					{ type: 'number', id: 'ms', label: t('Tempo do fade (ms, 0 = não mudar)'), default: 0, min: 0, max: 10000 },
				],
				callback: ({ options: o }) => {
					const p = {}
					if (o.on === 'alternar') p.on = this.estado?.fade ? 0 : 1
					else if (o.on !== '' && o.on != null) p.on = o.on
					if (Number(o.ms) > 0) p.ms = Number(o.ms)
					return this.enviar('fade', p)
				},
			},
			// --- roteiro
			...simples('rot_go', 'Roteiro: GO (o A SEGUIR vai ao ar)', 'rot/take'),
			...simples('rot_next', 'Roteiro: próximo A SEGUIR', 'rot/next'),
			...simples('rot_prev', 'Roteiro: A SEGUIR anterior', 'rot/prev'),
			rot_item: {
				name: t('Roteiro: item N'),
				options: [
					{
						type: 'number',
						id: 'idx',
						label: t('Item (posição na sequência, 1 = 1º do 1º bloco)'),
						default: 1,
						min: 1,
						max: 999,
					},
					destino(false),
				],
				callback: ({ options: o }) => this.enviar(o.destino === 'program' ? 'rot/air' : 'rot/cue', { idx: o.idx }),
			},
			rot_block: {
				name: t('Roteiro: bloco N (1º item no Preview)'),
				options: [{ type: 'number', id: 'n', label: t('Bloco'), default: 1, min: 1, max: 99 }],
				callback: ({ options: o }) => this.enviar('rot/block', { n: o.n }),
			},
			// --- apresentação
			...simples('slide_next', 'Próximo slide', 'pres/next'),
			...simples('slide_prev', 'Slide anterior', 'pres/prev'),
			// 2.7.0 (MixPresenter 1.4.4): recarrega a página da apresentação web no ar, no mesmo slide (com o Proteus
			// escolhido no app, quem recarrega é o Proteus: o mesmo nome do comando dele)
			...simples(
				'pres_recarregar',
				'Recarregar a apresentação web (no mesmo slide)',
				'apresentacao_recarregar',
				'Atualiza a página do Canva, Google Slides ou outra apresentação por link, sem tirar do ar: a imagem fica congelada até voltar no mesmo slide.',
			),
			// 2.4.0 (MixPresenter 1.3.0): letra das notas no modo apresentador (24 a 64 px, de 2 em 2; padrão 38)
			...simples('notas_maior', 'Modo apresentador: letra das notas maior', 'notas_maior'),
			...simples('notas_menor', 'Modo apresentador: letra das notas menor', 'notas_menor'),
			...simples('notas_padrao', 'Modo apresentador: letra das notas no padrão', 'notas_padrao'),
			slide_go: {
				name: t('Ir para o slide N'),
				options: [{ type: 'number', id: 'slide', label: 'Slide', default: 1, min: 1, max: 9999 }],
				callback: ({ options: o }) => this.enviar('pres/go', { slide: o.slide }),
			},
			pres_activate: {
				name: t('Apresentação: ativar'),
				description: t('A apresentação ativa recebe os comandos de slide. Ativar não põe no ar.'),
				options: [
					{
						type: 'dropdown',
						id: 'by',
						label: t('Escolher por'),
						default: 'n',
						disableAutoExpression: true,
						choices: [
							{ id: 'n', label: t('Posição na lista') },
							{ id: 'key', label: t('Apresentação da lista') },
						],
					},
					{
						type: 'number',
						id: 'n',
						label: t('Apresentação (1, 2, 3… na lista do app)'),
						default: 1,
						min: 1,
						max: 999,
						isVisibleExpression: "$(options:by) != 'key'",
					},
					{
						type: 'dropdown',
						id: 'key',
						label: t('Apresentação'),
						default: apresentacoes[0]?.id ?? '',
						choices: apresentacoes.length
							? apresentacoes
							: [{ id: '', label: t('(conecte no MixPresenter para listar as apresentações)') }],
						allowCustom: true,
						isVisibleExpression: "$(options:by) == 'key'",
					},
				],
				callback: ({ options: o }) => this.enviar('pres/activate', o.by === 'key' ? { key: o.key || '' } : { n: o.n }),
			},
			// --- vídeo no ar
			video: {
				name: t('Vídeo no ar: play / pause / reiniciar'),
				options: [
					{
						type: 'dropdown',
						id: 'cmd',
						label: t('Comando'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: 'Play/Pause' },
							{ id: 'play', label: 'Play' },
							{ id: 'pause', label: 'Pause' },
							{ id: 'restart', label: t('Reiniciar') },
						],
					},
				],
				callback: ({ options: o }) => this.enviar(`video/${o.cmd}`),
			},
			video_seek: {
				name: t('Vídeo no ar: pular segundos (− volta, + avança)'),
				options: [{ type: 'number', id: 'd', label: t('Segundos'), default: 10, min: -3600, max: 3600 }],
				callback: ({ options: o }) => this.enviar('video/seek', { d: o.d }),
			},
			video_goto: {
				name: t('Vídeo no ar: ir para um ponto (desde o início ou antes do fim)'),
				description: t('Ex.: 10 s antes do fim, para ensaiar a saída do vídeo.'),
				options: [
					{
						type: 'dropdown',
						id: 'modo',
						label: t('Contar'),
						default: 'fim',
						disableAutoExpression: true,
						choices: [
							{ id: 'inicio', label: t('Desde o início') },
							{ id: 'fim', label: t('Antes do fim') },
						],
					},
					{ type: 'number', id: 'seg', label: t('Segundos'), default: 10, min: 0, max: 36000 },
				],
				callback: ({ options: o }) => {
					const d = deslocamentoVideo(this.estado?.video, o.modo, o.seg)
					if (d === null) {
						this.log('warn', this.t('Nenhum vídeo no ar'))
						return null
					}
					return this.enviar('video/seek', { d })
				},
			},
			// --- cronômetro
			...simples('timer_go', 'Cronômetro: iniciar/pausar', 'timer/go'),
			...simples('timer_stop', 'Cronômetro: stop', 'timer/stop'),
			...simples('timer_next', 'Cronômetro: próximo cue', 'timer/next'),
			...simples('timer_prev', 'Cronômetro: cue anterior', 'timer/prev'),
			timer_load: {
				name: t('Cronômetro: carregar um tempo'),
				options: [
					{ type: 'number', id: 'min', label: t('Minutos'), default: 10, min: 0, max: 999 },
					{ type: 'number', id: 'sec', label: t('Segundos'), default: 0, min: 0, max: 59 },
				],
				callback: ({ options: o }) => this.enviar('timer/load', { min: o.min, sec: o.sec }),
			},
			// --- NovaStar e reunião
			nova: {
				name: t('Processadora NovaStar: chamar preset'),
				options: [
					{
						type: 'dropdown',
						id: 'proc',
						label: t('Processadora (vazio = a primeira)'),
						default: '',
						choices: [{ id: '', label: t('(a primeira)') }, ...procs],
						allowCustom: true,
					},
					{ type: 'number', id: 'preset', label: 'Preset', default: 1, min: 1, max: 128 },
				],
				callback: ({ options: o }) => this.enviar('nova', { proc: o.proc || '', preset: o.preset }),
			},
			meet: {
				name: t('Reunião: câmera e o que ela mostra'),
				options: [
					{
						type: 'dropdown',
						id: 'mode',
						label: t('Ação'),
						default: 'pgm',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: t('Ligar/desligar a câmera') },
							{ id: 'on', label: t('Ligar a câmera') },
							{ id: 'off', label: t('Desligar a câmera') },
							{ id: 'pgm', label: t('Ligar mostrando o Programa') },
							{ id: 'pvw', label: t('Ligar mostrando o que está no Preview') },
							{ id: 'src', label: t('Ligar mostrando uma fonte') },
						],
					},
					...fonte.map((x) => ({
						...x,
						isVisibleExpression: x.isVisibleExpression
							? `$(options:mode) == 'src' && ${x.isVisibleExpression}`
							: "$(options:mode) == 'src'",
					})),
				],
				callback: ({ options: o }) => {
					if (o.mode === 'off') return this.enviar('meet', { on: 0 })
					if (o.mode === 'on') return this.enviar('meet', { on: 1 })
					if (o.mode === 'toggle') return this.enviar('meet', { on: this.estado?.meet ? 0 : 1 })
					if (o.mode === 'pgm') return this.enviar('meet', { on: 1, key: '' })
					if (o.mode === 'pvw') return this.enviar('meet', { on: 1, key: this.estado?.preview?.key || '' })
					return this.enviar('meet', { on: 1, ...this.paramFonte(o) })
				},
			},
			// --- áudio (MixPresenter 1.1.0)
			audio_out: {
				name: t('Áudio: saída (mudo / volume)'),
				description: t('PGM, Preview, Remotos ou Bus Remotos do painel Áudio. Volume 100 = 0 dB.'),
				options: [this.opcoesBus(t), ...this.opcoesAudio(t)],
				callback: async ({ options: o }) => {
					const r = await this.enviar('audio/out', { bus: o.bus, ...paramsAudio(o) })
					this.aplicarAudio(saidaAudio(this.estado, o.bus), r)
					return r
				},
			},
			audio_src: {
				name: t('Áudio: fonte (mudo / volume)'),
				description: t('Uma fonte que está tocando no painel Áudio (microfone, vídeo…).'),
				options: [...this.opcoesFonteAudio(t), ...this.opcoesAudio(t)],
				callback: async ({ options: o }) => {
					const r = await this.enviar('audio/src', {
						...(o.by === 'key' ? { key: o.key || '' } : { n: Number(o.n) || 1 }),
						...paramsAudio(o),
					})
					this.aplicarAudio(fonteAudio(this.estado, o), r)
					return r
				},
			},
			audio_linha: {
				name: t('Áudio: fonte do botão N da linha (mudo / volume)'),
				description: t('Linha rotativa das fontes de áudio. Usa a página atual da linha.'),
				options: [{ ...botao }, pagina, ...this.opcoesAudio(t)],
				callback: async ({ options: o }) => {
					const it = this.itemDoBotao('audio', o.botao, this.pg(o))
					if (!it) return null
					const r = await this.enviar('audio/src', {
						...(it.key ? { key: it.key } : { n: it.n }),
						...paramsAudio(o),
					})
					this.aplicarAudio(this.fonteAudioDaLinha(o), r)
					return r
				},
			},
			// --- modo e vista
			modo: {
				name: t('Modo: Montagem / Ao vivo'),
				options: [
					{
						type: 'dropdown',
						id: 'm',
						label: t('Modo'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: t('Alternar') },
							{ id: 'aovivo', label: t('Ao vivo') },
							{ id: 'montagem', label: t('Montagem') },
						],
					},
				],
				callback: ({ options: o }) => this.enviar('mode', { m: o.m || 'toggle' }),
			},
			vista: {
				name: t('Vista do Ao vivo: Painel / Roteiro'),
				options: [
					{
						type: 'dropdown',
						id: 'v',
						label: t('Vista'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: t('Alternar') },
							{ id: 'painel', label: t('Painel') },
							{ id: 'roteiro', label: t('Roteiro') },
						],
					},
				],
				callback: ({ options: o }) => this.enviar('view', { v: o.v || 'toggle' }),
			},
			// --- retorno
			retorno: {
				name: t('Retorno: modo e cronômetro no canto'),
				description: t('O que vai no retorno dos remotos e do palco.'),
				options: [
					{
						type: 'dropdown',
						id: 'mode',
						label: t('Modo'),
						default: 'auto',
						disableAutoExpression: true,
						choices: [{ id: '', label: t('(não mudar)') }, ...RETORNOS.map((R) => ({ id: R.id, label: t(R.nome) }))],
					},
					{
						type: 'dropdown',
						id: 'timer',
						label: t('Cronômetro no canto'),
						default: '',
						disableAutoExpression: true,
						choices: [
							{ id: '', label: t('(não mudar)') },
							{ id: 'toggle', label: t('Alternar') },
							{ id: '1', label: t('Ligar') },
							{ id: '0', label: t('Desligar') },
						],
					},
				],
				callback: ({ options: o }) => {
					const p = {}
					if (o.mode) p.mode = o.mode
					if (o.timer) p.timer = o.timer
					if (!Object.keys(p).length) return null
					return this.enviar('return', p)
				},
			},
			// --- LiveRemote
			remoto: {
				name: t('Remoto: câmera (ou tela) no Preview ou no Programa'),
				description: t('Manda a fonte do palestrante remoto pelas rotas de sempre (preview/program).'),
				options: [
					...this.opcoesAlvo(t, { grupo: false })
						.filter((x) => x.id === 'id')
						.map(({ isVisibleExpression, ...x }) => x),
					{
						type: 'dropdown',
						id: 'fonte',
						label: t('Fonte'),
						default: 'camera',
						disableAutoExpression: true,
						choices: [
							{ id: 'camera', label: t('Câmera do remoto') },
							{ id: 'tela', label: t('Tela compartilhada') },
						],
					},
					destino(),
				],
				callback: ({ options: o }) => {
					const r = remotoPorId(this.estado, o.id)
					const key = o.fonte === 'tela' ? r?.telaKey : r?.key
					if (!key) {
						this.log('warn', this.t('Remoto "{nome}" sem sinal no MixPresenter', { nome: r?.nome || o.id || '' }))
						return null
					}
					return this.enviar(destinoDe(o.destino, this.config) === 'program' ? 'program' : 'preview', { key })
				},
			},
			lr_aviso: {
				name: t('LiveRemote: aviso para o remoto'),
				description: t('Mensagem que aparece para o palestrante remoto (ou para todo o grupo).'),
				options: [
					...this.opcoesAlvo(t),
					{
						type: 'dropdown',
						id: 'msg',
						label: t('Aviso'),
						default: '1min',
						disableAutoExpression: true,
						choices: [
							...AVISOS.map((A) => ({ id: A.id, label: t(A.texto) })),
							{ id: 'texto', label: t('Texto livre') },
						],
					},
					{
						type: 'textinput',
						id: 'texto',
						label: t('Texto'),
						default: '',
						useVariables: true,
						isVisibleExpression: "$(options:msg) == 'texto'",
					},
				],
				callback: ({ options: o }) => {
					const A = AVISOS.find((x) => x.id === o.msg)
					const texto = A ? this.t(A.texto) : String(o.texto ?? '').trim()
					if (!texto) {
						this.log('warn', this.t('Aviso sem texto: nada enviado'))
						return null
					}
					if (o.alvo === 'grupo') {
						if (!o.grupo) return null
						return this.enviar('lr/aviso', { grupo: o.grupo, texto })
					}
					const r = this.remotoDoAlvo(o)
					if (!r) {
						this.log(
							'warn',
							this.t('Nenhum remoto {alvo}: aviso não enviado', { alvo: this.t(this.textoAlvo(o.alvo)) }),
						)
						return null
					}
					return this.enviar('lr/aviso', { id: r.id, texto })
				},
			},
			lr_tela: {
				name: t('LiveRemote: liberar / recolher a tela'),
				description: t(
					'Liberar: o remoto passa a compartilhar a tela do grupo dele. Recolher: tira a tela do grupo (de quem estiver com ela).',
				),
				options: [
					{
						type: 'dropdown',
						id: 'acao',
						label: t('Ação'),
						default: 'liberar',
						disableAutoExpression: true,
						choices: [
							{ id: 'liberar', label: t('Liberar a tela para o remoto') },
							{ id: 'recolher', label: t('Recolher a tela') },
						],
					},
					...this.opcoesAlvo(t),
				],
				callback: ({ options: o }) => {
					if (o.acao === 'recolher') {
						const grupo = this.grupoDoAlvo(o)
						if (!grupo) {
							this.log(
								'warn',
								this.t('Nenhum grupo {alvo}: comando não enviado', { alvo: this.t(this.textoAlvo(o.alvo)) }),
							)
							return null
						}
						return this.enviar('lr/tela', { grupo, acao: 'recolher' })
					}
					const r = o.alvo === 'grupo' ? null : this.remotoDoAlvo(o)
					if (!r) {
						this.log('warn', this.t('Liberar a tela: escolha um remoto (no Programa, no Preview ou da lista)'))
						return null
					}
					return this.enviar('lr/tela', { grupo: r.grupo ?? '', acao: 'liberar', para: r.id })
				},
			},
			lr_pedido: {
				name: t('LiveRemote: aprovar / recusar pedido de tela'),
				options: [
					{
						type: 'dropdown',
						id: 'acao',
						label: t('Ação'),
						default: 'aprovar',
						disableAutoExpression: true,
						choices: [
							{ id: 'aprovar', label: t('Aprovar') },
							{ id: 'recusar', label: t('Recusar') },
						],
					},
					{
						type: 'dropdown',
						id: 'qual',
						label: t('Pedido'),
						default: 'primeiro',
						disableAutoExpression: true,
						choices: [
							{ id: 'primeiro', label: t('O primeiro que está esperando') },
							{ id: 'especifico', label: t('De um remoto (grupo e remoto)') },
						],
					},
					{
						type: 'textinput',
						id: 'grupo',
						label: t('Grupo (id)'),
						default: '',
						useVariables: true,
						isVisibleExpression: "$(options:qual) == 'especifico'",
					},
					{
						type: 'textinput',
						id: 'de',
						label: t('Remoto que pediu (id)'),
						default: '',
						useVariables: true,
						isVisibleExpression: "$(options:qual) == 'especifico'",
					},
				],
				callback: ({ options: o }) => {
					const p = { acao: o.acao === 'recusar' ? 'recusar' : 'aprovar' }
					if (o.qual === 'especifico') Object.assign(p, { grupo: o.grupo ?? '', de: o.de ?? '' })
					else if (this.tem('remotos') && !(this.estado?.pedidos || []).length) {
						this.log('info', this.t('Nenhum pedido de tela esperando'))
						return null
					}
					return this.enviar('lr/pedido', p)
				},
			},
			lr_mixminus: {
				name: t('LiveRemote: mix-minus dos remotos'),
				options: [
					{
						type: 'dropdown',
						id: 'on',
						label: t('Ação'),
						default: 'toggle',
						disableAutoExpression: true,
						choices: [
							{ id: 'toggle', label: t('Alternar') },
							{ id: '1', label: t('Ligar') },
							{ id: '0', label: t('Desligar') },
						],
					},
				],
				callback: ({ options: o }) => this.enviar('lr/mixminus', { on: o.on || 'toggle' }),
			},
			...this.acoes12(t),
			...this.acoesProteus(t),
			// --- conexão
			reconectar: {
				name: t('Conexão: reconectar agora'),
				options: [],
				callback: () => this.conectar(),
			},
			// --- linha rotativa
			linha_take: {
				name: t('Linha: tocar o botão N'),
				description: t(
					'Usa a página atual da linha. Cena, fonte ou item do roteiro: vai para o Preview ou o Programa. Bloco: 1º item do bloco no Preview. Apresentação: ativa.',
				),
				options: [lista, botao, pagina, destino()],
				callback: ({ options: o }) => {
					const it = this.itemDoBotao(o.lista, o.botao, this.pg(o))
					if (it) return this.tomar(o.lista, it, o.destino)
				},
			},
			linha_pagina: {
				name: t('Linha: trocar de página (botão de menu)'),
				description: t(
					'Cada página do Companion tem a sua linha: com 3 botões na página pagina de 3 em 3, com 7 de 7 em 7 (automático). Se couber tudo, não muda nada.',
				),
				options: [
					lista,
					{
						type: 'dropdown',
						id: 'direcao',
						label: t('Direção'),
						default: 'proxima',
						disableAutoExpression: true,
						choices: [
							{ id: 'proxima', label: t('Próxima (volta para a 1ª no fim)') },
							{ id: 'anterior', label: t('Anterior') },
							{ id: 'primeira', label: t('Primeira') },
							{ id: 'no_ar', label: t('Página do que está no ar') },
						],
					},
					pagina,
				],
				callback: ({ options: o }) => {
					if (this.linhas.mudar(o.lista, this.pg(o), o.direcao, indiceDoNoAr(this.itensDe(o.lista)))) this.atualizar()
				},
			},
		})
	}

	/** Feedbacks do MixPresenter 1.2.0. */
	feedbacks12(t, { b, vermelho, ambar, laranja, marrom, apagado }) {
		const e = () => this.estado
		const on = (x) => !!x && ligado(x.on)
		const proc = {
			type: 'dropdown',
			id: 'proc',
			label: t('Processadora (vazio = a primeira)'),
			default: '',
			choices: [{ id: '', label: t('(a primeira)') }, ...(e()?.nova || []).map((n) => ({ id: n, label: n }))],
			allowCustom: true,
		}
		const imagens = (e()?.lists?.imagens || []).map((x, i) => ({ id: x.key, label: `${x.n ?? i + 1}. ${x.name}` }))
		const temComp = (o) => !!this.compDoAlvo(o)
		return {
			licenca_acabando: b(
				'Licença: trial acabando (faltam até N minutos)',
				ambar,
				({ options: o }) => {
					const s = contagemLicenca(e())
					return s != null && s <= Number(o.minutos) * 60
				},
				[{ type: 'number', id: 'minutos', label: t('Minutos'), default: 10, min: 0, max: 100000 }],
			),
			// telas, LED e saídas
			led_ligado: b(
				'LED: recorte ligado (âmbar)',
				ambar,
				({ options: o }) => on(this.led(o)),
				this.opcoesLigavel(t, e()?.led, '(conecte no MixPresenter 1.2.0 para listar os recortes)'),
			),
			saida_ligada: b(
				'Saída de vídeo ligada (âmbar)',
				ambar,
				({ options: o }) => on(this.saida(o)),
				this.opcoesLigavel(t, e()?.saidas, '(conecte no MixPresenter 1.2.0 para listar as saídas)'),
			),
			saida_vazia: b(
				'Saída de vídeo: posição sem saída (apagado)',
				apagado,
				({ options: o }) => !!e() && this.tem('saidas') && !this.saida(o),
				this.opcoesLigavel(t, e()?.saidas, '(conecte no MixPresenter 1.2.0 para listar as saídas)'),
			),
			janela_ligada: b('Janela de saída aberta (âmbar)', ambar, ({ options: o }) => on(janela(e(), o.bus)), [
				this.opcaoJanela(t),
			]),
			timerout_ligada: b('Saída do cronômetro ligada (âmbar)', ambar, () => !!saidaTimer(e())?.on),
			// NovaStar
			nova_preset: b(
				'NovaStar: preset aceso (o último chamado)',
				ambar,
				({ options: o }) => {
					const s = statusNova(e(), o.proc)
					return !!s && s.online !== false && !s.pending && String(s.preset) === String(o.preset)
				},
				[proc, { type: 'number', id: 'preset', label: 'Preset', default: 1, min: 1, max: 128 }],
			),
			nova_pendente: b(
				'NovaStar: preset enviado, esperando a processadora',
				laranja,
				({ options: o }) => !!statusNova(e(), o.proc)?.pending,
				[proc],
			),
			nova_offline: b(
				'NovaStar: processadora fora da rede',
				apagado,
				({ options: o }) => statusNova(e(), o.proc)?.online === false,
				[proc],
			),
			// playlist
			playlist_no_ar: b('Tem playlist no Programa', vermelho, () => !!this.estadoPlaylist()),
			playlist_tocando: b('Playlist no ar tocando', vermelho, () => !!this.estadoPlaylist()?.playing),
			playlist_pausada: b(
				'Playlist no ar pausada',
				marrom,
				() => !!this.estadoPlaylist() && !this.estadoPlaylist().playing,
			),
			playlist_loop: b('Playlist no ar com loop', ambar, () => !!this.estadoPlaylist()?.loop),
			// vídeo no ar
			video_loop: b('Vídeo no ar com loop', ambar, () => this.videoNoAr() && !!e().video.loop),
			video_fim_e: b(
				'Vídeo no ar: ação do fim é…',
				ambar,
				({ options: o }) => this.videoNoAr() && e().video.end === o.do,
				[this.opcaoFim(t)],
			),
			video_in_marcado: b('Vídeo no ar: tem ponto IN', ambar, () => this.videoNoAr() && this.marcado('in')),
			video_out_marcado: b('Vídeo no ar: tem ponto OUT', ambar, () => this.videoNoAr() && this.marcado('out')),
			// composição, KV e fora de proporção
			comp_camada_visivel: b(
				'Composição: camada visível (âmbar)',
				ambar,
				({ options: o }) => {
					const c = this.camadaDoAlvo(o)
					const l = c?.comp ? camada(c.comp, c.n) : null
					return !!l && l.visible !== false && l.visible !== 0
				},
				this.opcoesCamada(t),
			),
			comp_sem_camada: b(
				'Composição: sem a camada (apagado)',
				apagado,
				({ options: o }) => {
					if (!e() || !this.tem('comps')) return false
					const c = this.camadaDoAlvo(o)
					return !c?.comp || !camada(c.comp, c.n)
				},
				this.opcoesCamada(t),
			),
			comp_tem: b(
				'Tem composição no Programa / no Preview',
				ambar,
				({ options: o }) => temComp(o),
				this.opcoesCamada(t).slice(0, 1),
			),
			kv_e: b(
				'KV escolhido é esta imagem',
				ambar,
				({ options: o }) => {
					const k = e()?.kvKey
					if (!k) return false
					if (o.by === 'n') return (e().lists?.imagens || [])[Number(o.n) - 1]?.key === k
					return k === o.key
				},
				[
					{
						type: 'dropdown',
						id: 'by',
						label: t('Escolher por'),
						default: 'key',
						disableAutoExpression: true,
						choices: [
							{ id: 'key', label: t('Imagem da lista') },
							{ id: 'n', label: t('Posição na lista de imagens') },
						],
					},
					{
						type: 'number',
						id: 'n',
						label: t('Posição (1, 2, 3…)'),
						default: 1,
						min: 1,
						max: 999,
						isVisibleExpression: "$(options:by) == 'n'",
					},
					{
						type: 'dropdown',
						id: 'key',
						label: t('Imagem'),
						default: imagens[0]?.id ?? '',
						choices: imagens.length
							? imagens
							: [{ id: '', label: t('(conecte no MixPresenter para listar as imagens)') }],
						allowCustom: true,
						isVisibleExpression: "$(options:by) != 'n'",
					},
				],
			),
			fit_e: b(
				'Fora de proporção: modo do barramento é…',
				ambar,
				({ options: o }) => !!e()?.fit && e().fit[o.bus === 'preview' ? 'preview' : 'pgm'] === o.mode,
				[this.opcaoBusFit(t), this.opcaoFit(t)],
			),
			// apresentação
			pres_oculto: b('Apresentação: slide atual oculto', ambar, () => this.slideOculto()),
			pres_recarregando: b('Apresentação: recarregando a página web', ambar, () => !!e()?.pres?.recarregando),
			// cronômetro
			timer_cue_e: b(
				'Cronômetro: cue atual é o N',
				ambar,
				({ options: o }) => e()?.timer?.cueN != null && Number(e().timer.cueN) === Number(o.n),
				[{ type: 'number', id: 'n', label: 'Cue', default: 1, min: 1, max: 999 }],
			),
			// passador do LiveRemote
			passador_regra: b(
				'LiveRemote: regra do passador é…',
				ambar,
				({ options: o }) => this.passadorDoAlvo(o)?.regra === o.regra,
				[...this.opcoesAlvo(t), this.opcaoRegra(t)],
			),
			passador_travado: b(
				'LiveRemote: passador travado (vermelho)',
				vermelho,
				({ options: o }) => this.passadorDoAlvo(o)?.regra === 'travado',
				this.opcoesAlvo(t),
			),
			passador_bloqueado: b(
				'LiveRemote: passador bloqueado agora pela regra',
				laranja,
				({ options: o }) => !!this.passadorDoAlvo(o)?.bloqueado,
				this.opcoesAlvo(t),
			),
		}
	}
	/** Feedbacks do MixPresenter 1.3.0 / 1.3.1 (módulo 2.6.0): Proteus e NDI das janelas de saída. */
	feedbacksProteus(t, { b, vermelho, verde, ambar, laranja, marrom, apagado }) {
		const se = (id) => (ev) => condicaoProteus(this.estado, id, ev?.options)
		const slot = [{ type: 'number', id: 'n', label: t('Slot (1, 2, 3…)'), default: 1, min: 1, max: 999 }]
		const fb = (id, nome, estilo, options) => [id, b(nome, estilo, se(id), options)]
		return {
			janela_ndi: b(
				'Janela de saída com NDI ligado (âmbar)',
				ambar,
				({ options: o }) => !!ndiDaJanela(this.estado, o.bus),
				[this.opcaoJanela(t)],
			),
			...Object.fromEntries([
				fb('proteus_desligado', 'Proteus: modo Proteus desligado no app (apagado)', apagado),
				fb('proteus_conectado', 'Proteus conectado', verde),
				fb('proteus_desconectado', 'Proteus desconectado / procurando', laranja),
				fb('proteus_usando_backup', 'Proteus: usando o backup (âmbar)', ambar),
				fb('proteus_principal_ok', 'Proteus: principal respondendo (verde)', verde),
				fb('proteus_principal_fora', 'Proteus: principal fora do ar (vermelho)', vermelho),
				fb('proteus_tem_backup', 'Proteus: tem backup configurado', ambar),
				fb('proteus_backup_ok', 'Proteus: backup respondendo (verde)', verde),
				fb('proteus_backup_fora', 'Proteus: backup fora do ar (laranja)', laranja),
				fb('proteus_backup_fase_e', 'Proteus: fase do backup é…', ambar, [
					{
						type: 'dropdown',
						id: 'fase',
						label: t('Fase'),
						default: 'seguindo',
						disableAutoExpression: true,
						choices: FASES.map((F) => ({ id: F.id, label: t(F.nome) })),
					},
				]),
				fb('proteus_troca_automatica', 'Proteus: troca automática para o backup ligada (âmbar)', ambar),
				fb('proteus_slot_no_ar', 'Proteus: slot N no ar (vermelho)', vermelho, slot),
				fb('proteus_slot_standby', 'Proteus: slot N em standby (âmbar)', ambar, slot),
				fb('proteus_slot_vazio', 'Proteus: slot N vazio (apagado)', apagado, slot),
				fb('proteus_video_tocando', 'Proteus: vídeo tocando', vermelho),
				fb('proteus_video_pausado', 'Proteus: vídeo pausado', marrom),
			]),
			// 2.6.1: seletor Mix | Proteus da entrada Apresentação
			...Object.fromEntries(
				[
					['pres_origem_proteus', 'Entrada Apresentação pelo Proteus (âmbar)', ambar],
					['pres_origem_mix', 'Entrada Apresentação pelo Mix, com um Proteus escolhido (verde)', verde],
					['pres_origem_indisponivel', 'Entrada Apresentação: nenhum Proteus escolhido no app (apagado)', apagado],
				].map(([id, nome, estilo]) => [id, b(nome, estilo, () => condicaoOrigem(this.estado, id))]),
			),
		}
	}
	/** Playlist no Programa (playlist{} do estado) ou null. */
	estadoPlaylist() {
		const p = this.estado?.playlist
		return p && typeof p === 'object' && p.key != null && p.key !== '' ? p : null
	}
	/** Vídeo no ar com ponto IN/OUT marcado. */
	marcado(ponto) {
		const v = this.estado?.video
		if (!v) return false
		const set = v[`${ponto}Set`]
		if (set != null) return !!set
		return v[ponto] != null && v[ponto] !== '' && Number(v[ponto]) >= 0
	}

	// ---------------------------------------------------------------- feedbacks
	definirFeedbacks() {
		const t = tradutor(this.config)
		const b = (nome, estilo, fn, options = []) => ({
			type: 'boolean',
			name: t(nome),
			defaultStyle: estilo,
			options,
			callback: fn,
		})
		const val = (nome, fn, options = []) => ({ type: 'value', name: t(nome), options, callback: fn })
		const vermelho = { bgcolor: VERMELHO, color: BRANCO }
		const verde = { bgcolor: VERDE, color: BRANCO }
		const ambar = { bgcolor: AMARELO, color: PRETO }
		const laranja = { bgcolor: LARANJA, color: BRANCO }
		const marrom = { bgcolor: MARROM, color: BRANCO }
		const apagado = { bgcolor: PRETO, color: APAGADO }
		const lista = {
			type: 'dropdown',
			id: 'lista',
			label: t('Lista'),
			default: 'cenas',
			disableAutoExpression: true,
			choices: LISTAS.map((l) => ({ id: l.id, label: t(l.nome) })),
		}
		const botao = {
			type: 'number',
			id: 'botao',
			label: t('Posição do botão na linha (1, 2, 3…)'),
			default: 1,
			min: 1,
			max: MAX_BOTOES,
		}
		const pagina = campoPagina(t)
		const L = [lista, botao, pagina]
		const item = (o) => this.itemDoBotao(o.lista, o.botao, this.pg(o))
		const num = (id, label, def = 1, max = 999) => ({ type: 'number', id, label: t(label), default: def, min: 1, max })
		const fonte = this.opcoesFonte(t)
		const e = () => this.estado
		const ro = () => e()?.roteiro || {}
		const bus = this.opcoesBus(t)
		const fonteAudioOp = this.opcoesFonteAudio(t)
		const campoAudio = {
			type: 'dropdown',
			id: 'campo',
			label: t('Valor'),
			default: 'volume',
			disableAutoExpression: true,
			choices: [
				{ id: 'volume', label: t('Volume como na configuração (dB ou %)') },
				{ id: 'db', label: t('Volume em dB') },
				{ id: 'pct', label: t('Volume em %') },
				{ id: 'vol', label: t('Volume (0 a 125)') },
				{ id: 'nivel_l', label: t('Nível L (dBFS, -60 a 0)') },
				{ id: 'nivel_r', label: t('Nível R (dBFS, -60 a 0)') },
				{ id: 'nivel', label: t('Nível de pico ("-12 dB")') },
				{ id: 'nome', label: t('Nome') },
				{ id: 'mute', label: t('Mudo (Sim/Não)') },
			],
		}
		const retorno = {
			type: 'dropdown',
			id: 'mode',
			label: t('Modo'),
			default: 'auto',
			disableAutoExpression: true,
			choices: RETORNOS.map((R) => ({ id: R.id, label: t(R.nome) })),
		}
		const idRemoto = this.opcoesAlvo(t)
			.filter((x) => x.id === 'id')
			.map(({ isVisibleExpression, ...x }) => x)[0]
		const blocoDoItem = (n) => ro().items?.find((i) => i.n === n)?.block || 0
		const fb = {
			conectado: b('Conectado ao MixPresenter', verde, () => !!e()),
			desconectado: b('Sem conexão com o MixPresenter', { bgcolor: GRAFITE, color: APAGADO }, () => !e()),
			sem_licenca: b('MixPresenter sem licença (comandos bloqueados)', laranja, () => this.semLicenca()),
			licenca_trial: b('Licença: trial ou teste', ambar, () => {
				const l = this.licenca()
				return !!e() && !!l?.liberada && (l.trial || l.teste)
			}),
			licenca_expirando: b(
				'Licença: expira em até N dias',
				ambar,
				({ options: o }) => {
					const l = this.licenca()
					return !!e() && l?.dias != null && l.dias <= Number(o.dias)
				},
				[{ type: 'number', id: 'dias', label: t('Dias'), default: 7, min: 0, max: 3650 }],
			),
			api_ausente: b(
				'App sem o recurso (MixPresenter anterior à 1.1.0 / 1.2.0 / 1.3.0 / 1.3.1)',
				apagado,
				({ options: o }) => !!e() && !this.tem(o.recurso),
				[
					{
						type: 'dropdown',
						id: 'recurso',
						label: t('Recurso'),
						default: 'audio',
						disableAutoExpression: true,
						choices: [
							{ id: 'audio', label: t('Áudio') },
							{ id: 'remotos', label: t('Remotos (LiveRemote)') },
							{ id: 'modo', label: t('Modo e vista') },
							{ id: 'retorno', label: t('Retorno') },
							{ id: 'licenca', label: t('Licença no estado') },
							{ id: 'led', label: t('Recortes de LED (1.2)') },
							{ id: 'saidas', label: t('Saídas de vídeo (1.2)') },
							{ id: 'janelas', label: t('Janelas de saída e cronômetro (1.2)') },
							{ id: 'nova', label: t('Status da NovaStar (1.2)') },
							{ id: 'playlist', label: t('Playlist (1.2)') },
							{ id: 'video', label: t('Vídeo: loop, fim e IN/OUT (1.2)') },
							{ id: 'comps', label: t('Camadas das composições (1.2)') },
							{ id: 'kv', label: t('KV escolhido (1.2)') },
							{ id: 'fit', label: t('Fora de proporção (1.2)') },
							{ id: 'pres', label: t('Slides ocultos e próximo slide (1.2)') },
							{ id: 'meet', label: t('O que a reunião mostra (1.2)') },
							{ id: 'cues', label: t('Cues do cronômetro (1.2)') },
							{ id: 'passador', label: t('Passador do LiveRemote (1.2)') },
							{ id: 'atalhos', label: t('Atalhos do app (1.2)') },
							// 2.6.0
							{ id: 'proteus', label: t('Proteus (1.3)') },
							{ id: 'proteus131', label: t('Proteus: backup, lâmpadas e slots (1.3.1)') },
							{ id: 'ndi', label: t('NDI das janelas de saída (1.3.1)') },
							// 2.6.1
							{ id: 'origem', label: t('Apresentação: seletor Mix | Proteus (1.3.1)') },
						],
					},
				],
			),
			clique_app_programa: b('No app: clique na fonte vai direto ao Programa', ambar, () => !!e()?.clickTake),
			// tally por fonte (mesmos ids do módulo 1.0)
			tally_program: b(
				'Tally: fonte no Programa (vermelho)',
				vermelho,
				({ options: o }) => this.fonte(o)?.state === 'pgm',
				fonte,
			),
			tally_preview: b(
				'Tally: fonte no Preview (âmbar)',
				ambar,
				({ options: o }) => this.fonte(o)?.state === 'pvw',
				fonte,
			),
			fonte_vazia: b('Fonte: posição sem fonte (apagado)', apagado, ({ options: o }) => !!e() && !this.fonte(o), fonte),
			lista_no_ar: b(
				'Lista: item N no Programa (vermelho)',
				vermelho,
				({ options: o }) => this.itemDaLista(o)?.estado === 'no_ar',
				[lista, ...this.opcoesItem(t)],
			),
			lista_preview: b(
				'Lista: item N no Preview, a seguir ou ativo (âmbar)',
				ambar,
				({ options: o }) => ['preview', 'seguinte', 'ativa'].includes(this.itemDaLista(o)?.estado),
				[lista, ...this.opcoesItem(t)],
			),
			lista_vazio: b('Lista: item N não existe (apagado)', apagado, ({ options: o }) => !!e() && !this.itemDaLista(o), [
				lista,
				...this.opcoesItem(t),
			]),
			tem_preview: b(
				'Tem algo no Preview (TAKE armado)',
				ambar,
				() => !!e()?.preview?.key && e().preview.key !== e().program?.key,
			),
			tem_programa: b('Tem algo no Programa (não está em BLACK)', vermelho, () => !!e() && !e().black),
			black: b('BLACK no ar', vermelho, () => !!e()?.black),
			kv: b('KV no ar', vermelho, () => !!e()?.kv),
			freeze: b('FREEZE ligado', laranja, () => !!e()?.freeze),
			fade: b('Transição do TAKE é Fade', ambar, () => !!e()?.fade),
			fade_e: b(
				'Transição é Fade com este tempo',
				ambar,
				({ options: o }) => !!e()?.fade && Number(e().fadeMs) === Number(o.ms),
				[{ type: 'number', id: 'ms', label: t('Tempo (ms)'), default: 500, min: 0, max: 10000 }],
			),
			// roteiro
			rot_tem_no_ar: b('Roteiro: tem item NO AR', vermelho, () => Number(ro().air) > 0),
			rot_tem_seguinte: b('Roteiro: tem item A SEGUIR', ambar, () => Number(ro().next) > 0),
			rot_item_no_ar: b(
				'Roteiro: item N no ar (vermelho)',
				vermelho,
				({ options: o }) => Number(ro().air) === Number(o.idx),
				[num('idx', 'Item (posição na sequência)')],
			),
			rot_item_seguinte: b(
				'Roteiro: item N a seguir (âmbar)',
				ambar,
				({ options: o }) => Number(ro().next) === Number(o.idx),
				[num('idx', 'Item (posição na sequência)')],
			),
			rot_bloco_atual: b(
				'Roteiro: bloco N é o atual',
				vermelho,
				({ options: o }) => Number(ro().block) === Number(o.n),
				[num('n', 'Bloco', 1, 99)],
			),
			rot_bloco_no_ar: b(
				'Roteiro: bloco N tem o item NO AR',
				vermelho,
				({ options: o }) => Number(ro().air) > 0 && blocoDoItem(Number(ro().air)) === Number(o.n),
				[num('n', 'Bloco', 1, 99)],
			),
			// apresentação
			pres_ativa: b('Tem apresentação ativa', ambar, () => !!e()?.pres?.active),
			pres_no_ar: b('Apresentação no Programa (vermelho)', vermelho, () => this.estadoPres() === 'pgm'),
			pres_preview: b('Apresentação no Preview (âmbar)', ambar, () => this.estadoPres() === 'pvw'),
			// vídeo no ar
			video_no_ar: b('Tem vídeo no ar', vermelho, () => this.videoNoAr()),
			video_tocando: b('Vídeo no ar tocando', vermelho, () => this.videoNoAr() && !!e().video.playing),
			video_pausado: b('Vídeo no ar pausado', marrom, () => this.videoNoAr() && !e().video.playing),
			video_terminando: b(
				'Vídeo no ar terminando (restante menor que X s)',
				laranja,
				({ options: o }) => this.terminando(Number(o.segundos)),
				[{ type: 'number', id: 'segundos', label: t('Segundos'), default: 10, min: 1, max: 3600 }],
			),
			// cronômetro (timer_running/alert/over: mesmos ids do módulo 1.0)
			timer_running: b('Cronômetro rodando', verde, () => !!e()?.timer?.running),
			timer_pausado: b('Cronômetro pausado (ativo e parado)', marrom, () => !!e()?.timer?.active && !e().timer.running),
			timer_alert: b('Cronômetro no alerta', laranja, () => e()?.timer?.level === 1),
			timer_over: b('Cronômetro estourado', vermelho, () => e()?.timer?.level === 2),
			// meet: "mostrando" vazio = como na 2.2 (só a câmera ligada); 1.2.0: o que a câmera mostra (meetKey)
			meet: b(
				'Câmera da reunião ligada (e o que ela mostra)',
				vermelho,
				({ options: o }) => {
					if (!e()?.meet) return false
					const k = e().meetKey
					switch (o?.mostra) {
						case 'programa':
							return k != null && k === ''
						case 'preview':
							return !!k && k === e().preview?.key
						case 'fonte': {
							const f = this.fonte(o)
							return !!k && (f ? f.key === k : o.by === 'key' && o.key === k)
						}
						default:
							return true
					}
				},
				[
					{
						type: 'dropdown',
						id: 'mostra',
						label: t('Mostrando'),
						default: '',
						disableAutoExpression: true,
						choices: [
							{ id: '', label: t('(qualquer coisa: só a câmera ligada)') },
							{ id: 'programa', label: t('O Programa') },
							{ id: 'preview', label: t('O que está no Preview') },
							{ id: 'fonte', label: t('Uma fonte') },
						],
						tooltip: t('MixPresenter 1.2.0 ou mais novo (campo meetKey).'),
					},
					...fonte.map((x) => ({
						...x,
						isVisibleExpression: x.isVisibleExpression
							? `$(options:mostra) == 'fonte' && ${x.isVisibleExpression}`
							: "$(options:mostra) == 'fonte'",
					})),
				],
			),
			// áudio (MixPresenter 1.1.0)
			audio_out_mudo: b(
				'Áudio: saída no mudo (vermelho)',
				vermelho,
				({ options: o }) => !!saidaAudio(e(), o.bus)?.mute,
				[bus],
			),
			audio_src_mudo: b(
				'Áudio: fonte no mudo (vermelho)',
				vermelho,
				({ options: o }) => !!fonteAudio(e(), o)?.mute,
				fonteAudioOp,
			),
			audio_linha_mudo: b(
				'Áudio: fonte do botão N da linha no mudo (vermelho)',
				vermelho,
				({ options: o }) => !!this.fonteAudioDaLinha(o)?.mute,
				[botao, pagina],
			),
			audio_out_valor: val(
				'Áudio: valor da saída (para variável local)',
				({ options: o }) => this.campoAudio(saidaAudio(e(), o.bus), o.campo),
				[bus, campoAudio],
			),
			audio_src_valor: val(
				'Áudio: valor da fonte (para variável local)',
				({ options: o }) => this.campoAudio(fonteAudio(e(), o), o.campo),
				[...fonteAudioOp, campoAudio],
			),
			audio_linha_valor: val(
				'Áudio: valor da fonte do botão N da linha (para variável local)',
				({ options: o }) => this.campoAudio(this.fonteAudioDaLinha(o), o.campo),
				[botao, pagina, campoAudio],
			),
			// modo, vista e retorno
			ao_vivo: b('Modo Ao vivo (vermelho)', vermelho, () => e()?.mode === 'aovivo'),
			modo_e: b('Modo é…', ambar, ({ options: o }) => !!e()?.mode && e().mode === o.m, [
				{
					type: 'dropdown',
					id: 'm',
					label: t('Modo'),
					default: 'aovivo',
					disableAutoExpression: true,
					choices: [
						{ id: 'aovivo', label: t('Ao vivo') },
						{ id: 'montagem', label: t('Montagem') },
					],
				},
			]),
			vista_e: b('Vista do Ao vivo é…', ambar, ({ options: o }) => !!e()?.view && e().view === o.v, [
				{
					type: 'dropdown',
					id: 'v',
					label: t('Vista'),
					default: 'roteiro',
					disableAutoExpression: true,
					choices: [
						{ id: 'painel', label: t('Painel') },
						{ id: 'roteiro', label: t('Roteiro') },
					],
				},
			]),
			retorno_modo: b(
				'Retorno: modo escolhido é…',
				ambar,
				({ options: o }) => !!e()?.retorno && e().retorno.mode === o.mode,
				[retorno],
			),
			retorno_efetivo: b(
				'Retorno: modo efetivo é… (o Automático mostrando)',
				ambar,
				({ options: o }) => !!e()?.retorno && (e().retorno.efetivo || e().retorno.mode) === o.mode,
				[retorno],
			),
			retorno_timer: b('Retorno: cronômetro no canto ligado', ambar, () => !!e()?.retorno?.timer),
			// LiveRemote
			lr_conectado: b('LiveRemote conectado', verde, () => !!e()?.liveremote?.conectado),
			lr_desconectado: b('LiveRemote desconectado (comandos dos remotos não vão)', laranja, () =>
				this.lrDesconectado(),
			),
			lr_mixminus: b('LiveRemote: mix-minus dos remotos ligado', ambar, () => !!e()?.liveremote?.mixminus),
			pedido_pendente: b('Pedido de tela esperando (âmbar)', ambar, () => !!e()?.pedidos?.length),
			pedido_piscando: b(
				'Pedido de tela esperando (pisca)',
				ambar,
				() => !!e()?.pedidos?.length && Math.floor(Date.now() / 500) % 2 === 0,
			),
			remoto_tem: b('Tem remoto no Programa / no Preview', vermelho, ({ options: o }) => !!remotoEm(e(), o.onde), [
				{
					type: 'dropdown',
					id: 'onde',
					label: t('Onde'),
					default: 'programa',
					disableAutoExpression: true,
					choices: [
						{ id: 'programa', label: t('Programa') },
						{ id: 'preview', label: 'Preview' },
					],
				},
			]),
			remoto_estado: b(
				'Remoto: estado (conectado, sinal chegando, no ar…)',
				vermelho,
				({ options: o }) => {
					const r = remotoPorId(e(), o.id)
					if (!r) return o.estado === 'offline' && !!e()
					switch (o.estado) {
						case 'pgm':
							return r.state === 'pgm' || r.telaState === 'pgm'
						case 'pvw':
							return r.state === 'pvw' || r.telaState === 'pvw'
						case 'chegando':
							return !!r.chegando
						case 'conectado':
							return !!r.conectado
						default:
							return !r.conectado
					}
				},
				[
					idRemoto,
					{
						type: 'dropdown',
						id: 'estado',
						label: t('Estado'),
						default: 'pgm',
						disableAutoExpression: true,
						choices: [
							{ id: 'pgm', label: t('No Programa') },
							{ id: 'pvw', label: t('No Preview') },
							{ id: 'chegando', label: t('Sinal chegando') },
							{ id: 'conectado', label: t('Conectado') },
							{ id: 'offline', label: t('Desconectado') },
						],
					},
				],
			),
			remoto_linha_offline: b(
				'Remotos: botão N sem sinal (apagado)',
				apagado,
				({ options: o }) => {
					const r = this.remotoDaLinha(o)
					return !!r && !r.chegando && r.state !== 'pgm' && r.state !== 'pvw'
				},
				[botao, pagina],
			),
			remoto_linha_info: val(
				'Remotos: texto do botão N (para variável local)',
				({ options: o }) => {
					const r = this.remotoDaLinha(o)
					return o.campo === 'grupo' ? (r ? this.nomeGrupo(r.grupo) : '') : this.statusRemoto(r)
				},
				[
					botao,
					pagina,
					{
						type: 'dropdown',
						id: 'campo',
						label: t('Texto'),
						default: 'status',
						disableAutoExpression: true,
						choices: [
							{ id: 'status', label: t('Status (no ar, conectado, aguardando, sem sinal)') },
							{ id: 'grupo', label: t('Grupo') },
						],
					},
				],
			),
			tela_liberada: b(
				'Tela do grupo liberada (alguém compartilhando)',
				ambar,
				({ options: o }) => {
					const g = grupoPorId(e(), this.grupoDoAlvo(o))
					return !!g && g.telaCom != null && g.telaCom !== ''
				},
				this.opcoesAlvo(t),
			),
			...this.feedbacks12(t, { b, vermelho, ambar, laranja, marrom, apagado }),
			...this.feedbacksProteus(t, { b, vermelho, verde, ambar, laranja, marrom, apagado }),
			// linha rotativa
			linha_no_ar: b('Linha: botão N no ar (vermelho)', vermelho, ({ options: o }) => item(o)?.estado === 'no_ar', L),
			linha_standby: b(
				'Linha: botão N no Preview, a seguir ou ativo (âmbar)',
				ambar,
				({ options: o }) => ['preview', 'seguinte', 'ativa'].includes(item(o)?.estado),
				L,
			),
			linha_terminando: b(
				'Linha: vídeo do botão N terminando (laranja, últimos 10 s)',
				laranja,
				({ options: o }) =>
					item(o)?.estado === 'no_ar' &&
					!['blocos', 'apresentacoes', 'remotos', 'audio', 'led', 'kvs', 'cues'].includes(o.lista) &&
					this.terminando(10),
				L,
			),
			linha_vazio: b('Linha: botão N sem item (apagado)', apagado, ({ options: o }) => !!e() && !item(o), L),
			linha_varias_paginas: b(
				'Linha: tem mais de uma página',
				laranja,
				({ options: o }) => this.linhas.paginas(o.lista, this.pg(o)) > 1,
				[lista, pagina],
			),
			linha_nome: val('Linha: nome no botão N (para variável local)', ({ options: o }) => item(o)?.nome ?? '', L),
			linha_menu: val(
				'Linha: texto do menu (para variável local)',
				({ options: o }) => this.parteMenu(o.lista, o.parte, this.pg(o)),
				[
					lista,
					{
						type: 'dropdown',
						id: 'parte',
						label: t('Texto'),
						default: 'menu',
						disableAutoExpression: true,
						choices: [
							{ id: 'menu', label: t('Nome e página ("Cenas 1/3")') },
							{ id: 'titulo', label: t('Só o nome ("Cenas")') },
							{ id: 'pagina', label: t('Só a página ("1/3")') },
						],
					},
					pagina,
				],
			),
		}
		for (const [id, listaFixa] of Object.entries(FB_REGISTRAM)) {
			const f = fb[id]
			const cb = f.callback
			f.callback = (ev, ctx) => {
				this.linhas.registrar(ev.id, listaFixa || ev.options.lista, this.pg(ev.options), ev.options.botao)
				return cb(ev, ctx)
			}
			f.unsubscribe = (ev) => this.linhas.esquecer(ev.id)
		}
		this.setFeedbackDefinitions(fb)
	}

	definirPresets() {
		const { secoes, presets } = montarPresets({ label: this.label, t: tradutor(this.config) })
		this.setPresetDefinitions(secoes, presets)
	}

	definirTudo() {
		if (!this.linhas) this.iniciarLinhas()
		if (!this.atalhos) this.atalhos = []
		this.definirVariaveis()
		this.definirAcoes()
		this.definirFeedbacks()
		this.definirPresets()
		this.atualizarVariaveis()
	}
}

export const UpgradeScripts = [upgradePagina(ACOES_LINHA, FB_LINHA)]
