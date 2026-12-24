// Presets do módulo do MixPresenter, no padrão BroadTools (mesmo sistema do Proteus Switcher e do GhostPlayer).
// Modos principais: CENAS (linha rotativa das cenas) e ROTEIRO (blocos e itens em sequência, GO).
import { criarTeclas } from './visual.js'
import { PAGINA_ATUAL, MAX_BOTOES } from './linhas.js'
import { tradutor } from './i18n.js'
import { BUSES, RETORNOS, JANELAS, FITS, FINS, REGRAS, VERSAO_RECURSO } from './estado.js'
import { N_SLOTS } from './proteus.js'

/**
 * Como cada lista da linha rotativa aparece.
 * api: nome da lista em /api/list/go · destino: o toque manda para Preview ou Programa (cenas e fontes).
 */
export const LISTAS = [
	{
		id: 'cenas',
		api: 'cenas',
		nome: 'Cenas',
		curto: 'CENAS',
		familia: 'cena',
		menu: 'cenaM',
		icone: 'cena',
		topo: 'Modo',
		botao: 'Cena',
		destino: true,
	},
	{
		id: 'roteiro',
		nome: 'Itens do roteiro',
		curto: 'ROTEIRO',
		familia: 'rot',
		menu: 'rotM',
		icone: 'roteiro',
		topo: 'Roteiro',
		botao: 'Item do roteiro',
		destino: true,
	},
	{
		id: 'blocos',
		nome: 'Blocos do roteiro',
		curto: 'BLOCOS',
		familia: 'rot',
		menu: 'rotM',
		icone: 'bloco',
		topo: 'Roteiro',
		botao: 'Bloco do roteiro',
	},
	{
		id: 'imagens',
		api: 'imagens',
		nome: 'Imagens',
		curto: 'IMAGENS',
		familia: 'img',
		menu: 'imgM',
		icone: 'image',
		topo: 'Fontes',
		botao: 'Imagem',
		destino: true,
	},
	{
		id: 'videos',
		api: 'videos',
		nome: 'Vídeos',
		curto: 'VIDEOS',
		familia: 'vid',
		menu: 'vidM',
		icone: 'film',
		topo: 'Fontes',
		botao: 'Vídeo',
		destino: true,
	},
	{
		id: 'capturas',
		api: 'capturas',
		nome: 'Capturas',
		curto: 'CAPTURAS',
		familia: 'cap',
		menu: 'capM',
		icone: 'captura',
		topo: 'Fontes',
		botao: 'Captura',
		destino: true,
	},
	{
		id: 'composicoes',
		api: 'composicoes',
		nome: 'Composições',
		curto: 'COMPOSICOES',
		familia: 'comp',
		menu: 'compM',
		icone: 'composicao',
		topo: 'Fontes',
		botao: 'Composição',
		destino: true,
	},
	{
		id: 'web',
		api: 'web',
		nome: 'Web',
		curto: 'WEB',
		familia: 'web',
		menu: 'webM',
		icone: 'web',
		topo: 'Fontes',
		botao: 'Página web',
		destino: true,
	},
	{
		id: 'playlists',
		api: 'playlists',
		nome: 'Playlists',
		curto: 'PLAYLISTS',
		familia: 'pl',
		menu: 'plM',
		icone: 'playlist',
		topo: 'Fontes',
		botao: 'Playlist',
		destino: true,
	},
	{
		id: 'apresentacoes',
		api: 'apresentacoes',
		nome: 'Apresentações',
		curto: 'APRESENTACOES',
		familia: 'pres',
		menu: 'presM',
		icone: 'apresentacao',
		topo: 'Ativar',
		botao: 'Apresentação',
	},
	// MixPresenter 1.1.0: palestrantes do LiveRemote (toque = câmera do remoto no Preview/Programa)
	{
		id: 'remotos',
		api: 'remotos',
		nome: 'Remotos',
		curto: 'REMOTOS',
		familia: 'remoto',
		menu: 'remotoM',
		icone: 'remoto',
		topo: 'LiveRemote',
		botao: 'Remoto',
		destino: true,
		recurso: 'remotos',
	},
	// MixPresenter 1.1.0: fontes que estão tocando no painel Áudio (toque = mudo; teclas próprias com medidor)
	{
		id: 'audio',
		nome: 'Fontes de áudio',
		curto: 'AUDIO',
		familia: 'audio',
		menu: 'audioM',
		icone: 'volume',
		topo: 'Áudio',
		botao: 'Fonte de áudio',
		propria: true,
		recurso: 'audio',
	},
	// MixPresenter 1.2.0: recortes de LED (toque = liga/desliga; âmbar = ligado)
	{
		id: 'led',
		nome: 'Recortes de LED',
		curto: 'LED',
		familia: 'nova',
		menu: 'novaM',
		icone: 'led',
		topo: 'LED',
		botao: 'Recorte de LED',
		recurso: 'led',
	},
	// MixPresenter 1.2.0: escolher o KV entre as imagens (toque = define o KV, não põe no ar; âmbar = o KV atual)
	{
		id: 'kvs',
		nome: 'KV (escolher a imagem)',
		curto: 'KV',
		familia: 'saida',
		menu: 'saidaM',
		icone: 'fundo',
		topo: 'KV',
		botao: 'Imagem do KV',
		recurso: 'kv',
	},
	// MixPresenter 1.2.0: cues do cronômetro (toque = vai para o cue; âmbar = o cue atual)
	{
		id: 'cues',
		nome: 'Cues do cronômetro',
		curto: 'CUES',
		familia: 'timer',
		menu: 'timerM',
		icone: 'timer',
		topo: 'Cue',
		botao: 'Cue do cronômetro',
		recurso: 'cues',
	},
]

/** Avisos prontos para o palestrante remoto (o texto sai no idioma da conexão). */
export const AVISOS = [
	{ id: '30s', texto: '30 s' },
	{ id: '1min', texto: '1 min' },
	{ id: '2min', texto: '2 min' },
	{ id: '5min', texto: '5 min' },
	{ id: 'encerrar', texto: 'Encerrar' },
]
/** Passo do volume nas teclas +/- e no giro do Stream Deck+ (unidades do fader, 0 a 125). */
export const PASSO_VOL = 5
export const PASSO_GIRO = 2

/** Cargas rápidas do cronômetro (minutos). */
export const MINUTOS = [1, 3, 5, 10, 15, 20, 30, 45, 60]
export const N_NOVA = 8
/** Teclas fixas da 1.2.0: saídas de vídeo e camadas da composição no Programa. */
export const N_SAIDAS_PRESET = 4
export const N_CAMADAS_PRESET = 6

export function montarPresets({ label, fontes = 20, t = tradutor({}) }) {
	const { tecla } = criarTeclas({ label, t })
	const v = (id) => `$(${label}:${id})`
	const passo = (actionId, options = {}) => [{ down: [{ actionId, options }], up: [] }]
	const nada = [{ down: [], up: [] }]
	const expr = (s) => ({ isExpression: true, value: s })
	const SEM = [{ feedbackId: 'desconectado', estado: 'sem_app' }]
	// app anterior à 1.1.0 / 1.2.0 (o campo não vem no estado): tecla apagada com o aviso
	const ausente = (recurso) => ({
		feedbackId: 'api_ausente',
		options: { recurso },
		estado: 'vazio',
		texto:
			VERSAO_RECURSO[recurso] === '1.3.1'
				? t('Requer 1.3.1')
				: VERSAO_RECURSO[recurso] === '1.3'
					? t('Requer 1.3')
					: VERSAO_RECURSO[recurso] === '1.2'
						? t('Requer 1.2')
						: t('Requer 1.1'),
	})
	const presets = {}
	const secoes = []
	const secao = (id, nome, desc) => {
		const s = { id, name: t(nome), description: desc && t(desc), definitions: [] }
		secoes.push(s)
		const grupo = { id: `${id}_g`, type: 'simple', name: t(nome), presets: [] }
		s.definitions.push(grupo)
		return (pid, spec) => {
			presets[pid] = tecla(spec)
			grupo.presets.push(pid)
		}
	}

	// ---------------------------------------------------------------- linha rotativa (menu + botões)
	for (const L of LISTAS) {
		const parte = (p) => ({ lista: L.id, parte: p, pagina: PAGINA_ATUAL })
		presets[`${L.id}_menu`] = tecla({
			nome: t('{lista}: menu (troca de página)', { lista: t(L.nome) }),
			keywords: ['linha', 'menu', 'página', L.curto],
			familia: L.menu,
			icone: L.icone,
			topo: t(L.topo),
			rotulo: '$(local:titulo)',
			sub: t('pág {pagina}', { pagina: '$(local:pagina)' }),
			steps: passo('linha_pagina', { lista: L.id, direcao: 'proxima', pagina: PAGINA_ATUAL }),
			localVariables: [
				{
					variableType: 'feedback',
					variableName: 'titulo',
					headline: t('Nome da linha'),
					feedbackId: 'linha_menu',
					options: parte('titulo'),
				},
				{
					variableType: 'feedback',
					variableName: 'pagina',
					headline: t('Página da linha nesta página do Companion'),
					feedbackId: 'linha_menu',
					options: parte('pagina'),
				},
			],
			estados: [
				{ feedbackId: 'linha_varias_paginas', options: { lista: L.id, pagina: PAGINA_ATUAL }, estado: 'alerta1' },
				...(L.recurso ? [ausente(L.recurso)] : []),
				...SEM,
			],
		})
		if (L.propria) continue
		const op = { lista: L.id, botao: expr('$(local:botao)'), pagina: PAGINA_ATUAL }
		const locais = [
			{ variableType: 'simple', variableName: 'botao', headline: t('Posição na linha (1, 2, 3…)'), startupValue: 1 },
			{
				variableType: 'feedback',
				variableName: 'nome',
				headline: t('Nome desta posição na página atual'),
				feedbackId: 'linha_nome',
				options: op,
			},
		]
		const remotos = L.id === 'remotos'
		const opR = { botao: op.botao, pagina: PAGINA_ATUAL }
		if (remotos)
			locais.push({
				variableType: 'feedback',
				variableName: 'status',
				headline: t('Remoto: conectado / aguardando / sem sinal'),
				feedbackId: 'remoto_linha_info',
				options: { ...opR, campo: 'status' },
			})
		const estados = [
			{ feedbackId: 'linha_vazio', options: op, estado: 'vazio' },
			...(remotos ? [{ feedbackId: 'remoto_linha_offline', options: opR, estado: 'sem_app' }] : []),
			{ feedbackId: 'linha_standby', options: op, estado: 'standby' },
			{ feedbackId: 'linha_no_ar', options: op, estado: 'no_ar' },
			{ feedbackId: 'linha_terminando', options: op, estado: 'alerta1' },
			...(L.recurso ? [ausente(L.recurso)] : []),
			...SEM,
		]
		const variante = (sufixo, destino, sub, nome, kw = []) =>
			(presets[`${L.id}_${sufixo}`] = tecla({
				nome,
				keywords: ['linha', L.curto, ...kw],
				familia: L.familia,
				icone: L.icone,
				rotulo: '$(local:nome)',
				sub,
				arquivo: true,
				steps: passo('linha_take', { ...op, destino }),
				localVariables: locais,
				estados,
			}))
		variante(
			'botao',
			'padrao',
			remotos ? '$(local:status)' : undefined,
			t('{botao} (posição na linha)', { botao: t(L.botao) }),
		)
		if (L.destino) {
			variante('pvw', 'preview', 'PVW', t('{botao}: sempre no Preview (posição na linha)', { botao: t(L.botao) }), [
				'preview',
				'pvw',
			])
			variante(
				'pgm',
				'program',
				'PGM',
				t('{botao}: direto ao ar, Programa (posição na linha)', { botao: t(L.botao) }),
				['programa', 'pgm'],
			)
		}
	}
	const modelo = (lista, nome, rotulo, desc, sufixo = 'botao') => ({
		id: `${lista}_${sufixo}s`,
		type: 'template',
		name: t(nome),
		description: desc && t(desc),
		presetId: `${lista}_${sufixo}`,
		templateVariableName: 'botao',
		templateValues: Array.from({ length: MAX_BOTOES }, (_, i) => ({ name: `${t(rotulo)} ${i + 1}`, value: i + 1 })),
	})
	const simples = (id, nome, lista, desc) => ({
		id,
		type: 'simple',
		name: t(nome),
		description: desc && t(desc),
		presets: lista,
	})
	const linhaFonte = (L, rot) => [
		simples(`${L}_m`, '{lista}: menu', [`${L}_menu`]),
		modelo(L, '{lista}: Preview ou Programa (como na configuração)', rot),
		modelo(L, '{lista}: sempre no Preview', 'PVW', null, 'pvw'),
		modelo(L, '{lista}: direto ao ar (Programa)', 'PGM', null, 'pgm'),
	]
	const nomear = (defs, lista) => defs.map((d) => ({ ...d, name: d.name.replace('{lista}', t(lista)) }))

	// ---------------------------------------------------------------- transição (TAKE, CUT, BLACK, KV, FREEZE)
	const tr = secao(
		'transicao',
		'Transição e saída',
		'TAKE, CUT, BLACK, KV, FREEZE, tipo de transição e o que está no Preview e no Programa.',
	)
	tr('take', {
		nome: t('TAKE (o Preview vai ao ar com a transição)'),
		keywords: ['take', 'auto'],
		familia: 'take',
		icone: 'tbar',
		rotulo: 'TAKE',
		sub: v('preview'),
		steps: passo('take'),
		estados: [{ feedbackId: 'tem_preview', estado: 'standby' }, ...SEM],
	})
	tr('cut', {
		nome: t('CUT (o Preview vai ao ar com corte seco)'),
		keywords: ['cut', 'corte'],
		familia: 'saida',
		icone: 'cut',
		rotulo: 'CUT',
		steps: passo('cut'),
		estados: SEM,
	})
	tr('black', {
		nome: 'BLACK',
		keywords: ['black', 'preto'],
		familia: 'saida',
		icone: 'screenoff',
		rotulo: 'BLACK',
		steps: passo('black'),
		estados: [{ feedbackId: 'black', estado: 'no_ar' }, ...SEM],
	})
	tr('kv', {
		nome: t('KV (imagem de fundo)'),
		keywords: ['kv', 'fundo'],
		familia: 'saida',
		icone: 'fundo',
		rotulo: 'KV',
		steps: passo('kv'),
		estados: [{ feedbackId: 'kv', estado: 'no_ar' }, ...SEM],
	})
	tr('freeze', {
		nome: t('FREEZE (congela a saída)'),
		keywords: ['freeze', 'congelar'],
		familia: 'saida',
		icone: 'freeze',
		rotulo: 'FREEZE',
		steps: passo('freeze', { on: 'toggle' }),
		estados: [{ feedbackId: 'freeze', estado: 'alerta1' }, ...SEM],
	})
	tr('transicao', {
		nome: t('Transição do TAKE: alternar Fade / Corte (mostra o tempo)'),
		keywords: ['fade', 'corte', 'transição', 'mix'],
		familia: 'saida',
		icone: 'fade',
		rotulo: v('transicao'),
		sub: v('fade_ms'),
		steps: passo('transition', { on: 'alternar', ms: 0 }),
		estados: SEM,
	})
	for (const ms of [300, 500, 1000, 2000])
		tr(`fade_${ms}`, {
			nome: t('Transição: Fade de {ms} ms', { ms }),
			keywords: ['fade', 'tempo', String(ms)],
			familia: 'saida',
			icone: 'fade',
			topo: 'Fade',
			rotulo: ms >= 1000 ? `${ms / 1000} s` : `${ms} ms`,
			steps: passo('transition', { on: '1', ms }),
			estados: [{ feedbackId: 'fade_e', options: { ms }, estado: 'standby' }, ...SEM],
		})
	tr('corte', {
		nome: t('Transição: Corte'),
		keywords: ['corte', 'cut'],
		familia: 'saida',
		icone: 'cut',
		topo: t('Transição'),
		rotulo: t('Corte'),
		steps: passo('transition', { on: '0', ms: 0 }),
		estados: [{ feedbackId: 'fade', estado: 'standby', invertido: true }, ...SEM],
	})
	tr('preview', {
		nome: t('PREVIEW (nome do que está no Preview)'),
		familia: 'saida',
		rotulo: 'PREVIEW',
		valor: v('preview'),
		steps: nada,
		estados: [{ feedbackId: 'tem_preview', estado: 'standby' }, ...SEM],
	})
	tr('programa', {
		nome: t('PROGRAMA (nome do que está no ar)'),
		familia: 'saida',
		rotulo: t('PROGRAMA'),
		valor: v('program'),
		steps: nada,
		estados: [{ feedbackId: 'tem_programa', estado: 'no_ar' }, ...SEM],
	})

	// ---------------------------------------------------------------- modo CENAS
	secoes.push({
		id: 'modo_cenas',
		name: t('Modo CENAS (linha rotativa, modo principal)'),
		description: t(
			'As cenas do Painel numa linha: o menu e as posições 1, 2, 3… (até 16). O módulo conta quantas posições estão na página e pagina por esse número. Vermelho = no Programa, âmbar = no Preview.',
		),
		definitions: nomear(linhaFonte('cenas', 'Cena'), 'Cenas'),
	})

	// ---------------------------------------------------------------- modo ROTEIRO
	const ro = secao(
		'roteiro_cmd',
		'Modo ROTEIRO · GO e leituras',
		'GO leva o item A SEGUIR ao ar e traz o seguinte para o Preview. Anterior/Próximo mudam o A SEGUIR.',
	)
	ro('rot_go', {
		nome: t('GO (o A SEGUIR vai ao ar)'),
		keywords: ['go', 'roteiro', 'take'],
		familia: 'take',
		icone: 'go',
		rotulo: 'GO',
		sub: v('rot_seguinte'),
		steps: passo('rot_go'),
		estados: [{ feedbackId: 'rot_tem_seguinte', estado: 'standby' }, ...SEM],
	})
	ro('rot_no_ar', {
		nome: t('Roteiro: NO AR (nome do item)'),
		familia: 'rot',
		rotulo: t('NO AR'),
		valor: v('rot_no_ar'),
		sub: v('rot_posicao'),
		steps: nada,
		estados: [{ feedbackId: 'rot_tem_no_ar', estado: 'no_ar' }, ...SEM],
	})
	ro('rot_seguinte', {
		nome: t('Roteiro: A SEGUIR (nome do item; toque = GO)'),
		familia: 'rot',
		rotulo: t('A SEGUIR'),
		valor: v('rot_seguinte'),
		steps: passo('rot_go'),
		estados: [{ feedbackId: 'rot_tem_seguinte', estado: 'standby' }, ...SEM],
	})
	ro('rot_bloco', {
		nome: t('Roteiro: BLOCO atual (nome e hora)'),
		familia: 'rot',
		rotulo: v('rot_bloco_rotulo'),
		valor: v('rot_bloco'),
		sub: v('rot_bloco_hora'),
		steps: nada,
		estados: SEM,
	})
	ro('rot_anterior', {
		nome: t('Roteiro: A SEGUIR anterior'),
		familia: 'rot',
		icone: 'prev',
		rotulo: t('Anterior'),
		sub: t('a seguir'),
		steps: passo('rot_prev'),
		estados: SEM,
	})
	ro('rot_proximo', {
		nome: t('Roteiro: próximo A SEGUIR'),
		familia: 'rot',
		icone: 'next',
		rotulo: t('Próximo'),
		sub: t('a seguir'),
		steps: passo('rot_next'),
		estados: SEM,
	})
	secoes.push({
		id: 'modo_roteiro',
		name: t('Modo ROTEIRO (linhas rotativas)'),
		description: t(
			'1ª linha: os blocos do roteiro (toque = 1º item do bloco no Preview; vermelho = bloco no ar, âmbar = bloco do A SEGUIR). 2ª linha: os itens em sequência (vermelho = no ar, âmbar = a seguir).',
		),
		definitions: [
			simples('modo_rot_menu_b', '1ª linha: menu dos blocos', ['blocos_menu']),
			modelo('blocos', '1ª linha: blocos (posição 1, 2, 3…)', 'Bloco'),
			simples('modo_rot_menu_i', '2ª linha: menu dos itens', ['roteiro_menu']),
			modelo('roteiro', '2ª linha: itens, Preview ou Programa (como na configuração)', 'Item'),
			modelo('roteiro', '2ª linha: itens, A SEGUIR (Preview)', 'PVW', null, 'pvw'),
			modelo('roteiro', '2ª linha: itens, direto ao ar', 'PGM', null, 'pgm'),
		],
	})

	// ---------------------------------------------------------------- fontes
	secoes.push({
		id: 'modo_fontes',
		name: t('Fontes (linhas rotativas)'),
		description: t(
			'Imagens, vídeos, capturas, composições, páginas web e playlists, cada uma na sua linha. O toque manda para o Preview ou para o Programa (configuração da conexão) ou, nas versões PVW e PGM, sempre para o mesmo lugar.',
		),
		definitions: [
			...nomear(linhaFonte('imagens', 'Imagem'), 'Imagens'),
			...nomear(linhaFonte('videos', 'Vídeo'), 'Vídeos'),
			...nomear(linhaFonte('capturas', 'Captura'), 'Capturas'),
			...nomear(linhaFonte('composicoes', 'Composição'), 'Composições'),
			...nomear(linhaFonte('web', 'Web'), 'Web'),
			...nomear(linhaFonte('playlists', 'Playlist'), 'Playlists'),
		],
	})

	// ---------------------------------------------------------------- apresentações
	secoes.push({
		id: 'modo_apresentacoes',
		name: t('Apresentações (linha rotativa)'),
		description: t(
			'Tocar ativa a apresentação (fica âmbar): ela passa a receber os comandos de slide. Ativar não põe no ar; a cena Apresentação mostra a ativa.',
		),
		definitions: [
			simples('modo_pres_menu', 'Menu das apresentações', ['apresentacoes_menu']),
			modelo('apresentacoes', 'Apresentações (posição 1, 2, 3…)', 'Apresentação'),
		],
	})
	const ap = secao(
		'apresentacao',
		'Apresentação · slides',
		'Slide anterior e próximo, ir para o slide 1 e a leitura "3/24" da apresentação ativa.',
	)
	ap('pres_anterior', {
		nome: t('Slide anterior'),
		keywords: ['slide'],
		familia: 'presC',
		icone: 'prev',
		rotulo: 'Slide',
		sub: t('anterior'),
		steps: passo('slide_prev'),
		estados: SEM,
	})
	ap('pres_slide', {
		nome: t('Slide atual (3/24) e nome da apresentação'),
		keywords: ['slide'],
		familia: 'pres',
		rotulo: 'Slide',
		valor: v('slide'),
		sub: v('pres'),
		grande: true,
		steps: nada,
		estados: [{ feedbackId: 'pres_ativa', estado: 'vazio', invertido: true }, ...SEM],
	})
	ap('pres_proximo', {
		nome: t('Próximo slide'),
		keywords: ['slide'],
		familia: 'presC',
		icone: 'next',
		rotulo: 'Slide',
		sub: t('próximo'),
		steps: passo('slide_next'),
		estados: SEM,
	})
	ap('pres_primeiro', {
		nome: t('Ir para o slide 1'),
		keywords: ['slide'],
		familia: 'presC',
		icone: 'skipprev',
		rotulo: t('Slide 1'),
		steps: passo('slide_go', { slide: 1 }),
		estados: SEM,
	})
	for (const [sufixo, destino, sub] of [
		['pvw', 'preview', 'PVW'],
		['pgm', 'program', 'PGM'],
	])
		ap(`pres_${sufixo}`, {
			nome:
				destino === 'preview' ? t('Apresentação (cena) no Preview') : t('Apresentação (cena) direto ao ar, Programa'),
			keywords: ['apresentação', 'slide', sufixo],
			familia: 'pres',
			icone: 'apresentacao',
			rotulo: t('Apresentação'),
			sub,
			steps: passo('fonte', { by: 'key', n: 1, key: 'apresentacao:', destino }),
			estados: [
				{ feedbackId: 'pres_ativa', estado: 'vazio', invertido: true },
				{ feedbackId: 'pres_preview', estado: 'standby' },
				{ feedbackId: 'pres_no_ar', estado: 'no_ar' },
				...SEM,
			],
		})
	ap('pres_nome', {
		nome: t('Apresentação ativa (nome)'),
		familia: 'pres',
		rotulo: t('Apresentação'),
		valor: v('pres'),
		steps: nada,
		estados: [{ feedbackId: 'pres_ativa', estado: 'standby' }, ...SEM],
	})

	// ---------------------------------------------------------------- vídeo no ar
	const vi = secao(
		'video',
		'Vídeo no ar',
		'Transporte e tempos do vídeo que está no Programa. Laranja nos últimos 10 s.',
	)
	const terminando = { feedbackId: 'video_terminando', options: { segundos: 10 }, estado: 'alerta1' }
	const pausado = { feedbackId: 'video_pausado', estado: 'pausado' }
	const semVideo = { feedbackId: 'video_no_ar', estado: 'vazio', invertido: true }
	vi('video_play_pause', {
		nome: t('Vídeo no ar: Play/Pause'),
		familia: 'vidC',
		icone: 'playpause',
		rotulo: 'Play/Pause',
		steps: passo('video', { cmd: 'toggle' }),
		estados: [{ feedbackId: 'video_tocando', estado: 'no_ar' }, { ...pausado, texto: t('Pausado') }, ...SEM],
	})
	vi('video_play', {
		nome: t('Vídeo no ar: Play'),
		familia: 'vidC',
		icone: 'play',
		rotulo: 'Play',
		steps: passo('video', { cmd: 'play' }),
		estados: [{ feedbackId: 'video_tocando', estado: 'no_ar' }, ...SEM],
	})
	vi('video_pause', {
		nome: t('Vídeo no ar: Pause'),
		familia: 'vidC',
		icone: 'pause',
		rotulo: 'Pause',
		steps: passo('video', { cmd: 'pause' }),
		estados: [pausado, ...SEM],
	})
	vi('video_reiniciar', {
		nome: t('Vídeo no ar: reiniciar'),
		familia: 'vidC',
		icone: 'restart',
		rotulo: t('Reiniciar'),
		steps: passo('video', { cmd: 'restart' }),
		estados: SEM,
	})
	vi('video_voltar10', {
		nome: t('Vídeo no ar: voltar 10 s'),
		familia: 'vidC',
		icone: 'back',
		rotulo: '10 s',
		steps: passo('video_seek', { d: -10 }),
		estados: SEM,
	})
	vi('video_avancar10', {
		nome: t('Vídeo no ar: avançar 10 s'),
		familia: 'vidC',
		icone: 'fwd',
		rotulo: '10 s',
		steps: passo('video_seek', { d: 10 }),
		estados: SEM,
	})
	vi('video_fim10', {
		nome: t('Vídeo no ar: ir para 10 s antes do fim'),
		keywords: ['video', 'fim', 'ensaio'],
		familia: 'vidC',
		icone: 'skipnext',
		rotulo: t('Fim -10 s'),
		steps: passo('video_goto', { modo: 'fim', seg: 10 }),
		estados: [semVideo, ...SEM],
	})
	vi('video_restante', {
		nome: t('Vídeo no ar: tempo restante (toque = Play/Pause)'),
		familia: 'vid',
		rotulo: t('Restante'),
		valor: v('video_restante'),
		sub: v('video_nome'),
		steps: passo('video', { cmd: 'toggle' }),
		estados: [semVideo, pausado, terminando, ...SEM],
	})
	vi('video_decorrido', {
		nome: t('Vídeo no ar: tempo decorrido'),
		familia: 'vid',
		rotulo: t('Decorrido'),
		valor: v('video_decorrido'),
		sub: t('vídeo'),
		steps: nada,
		estados: [semVideo, pausado, ...SEM],
	})
	vi('video_total', {
		nome: t('Vídeo no ar: tempo total'),
		familia: 'vid',
		rotulo: t('Total'),
		valor: v('video_total'),
		sub: t('vídeo'),
		steps: nada,
		estados: [semVideo, ...SEM],
	})

	// ---------------------------------------------------------------- cronômetro
	const cr = secao(
		'cronometro',
		'Cronômetro',
		'Iniciar/pausar, stop, cues do Over Timer/roteiro e cargas rápidas. A leitura fica laranja no alerta e vermelha no estouro.',
	)
	cr('timer', {
		nome: t('Cronômetro (toque = iniciar/pausar)'),
		keywords: ['timer', 'cronômetro', 'tempo'],
		familia: 'timer',
		rotulo: t('Cronômetro'),
		valor: v('timer'),
		sub: v('timer_cue'),
		grande: true,
		steps: passo('timer_go'),
		estados: [
			{ feedbackId: 'timer_pausado', estado: 'pausado' },
			{ feedbackId: 'timer_alert', estado: 'alerta1' },
			{ feedbackId: 'timer_over', estado: 'no_ar' },
			...SEM,
		],
	})
	cr('timer_go', {
		nome: t('Cronômetro: iniciar/pausar'),
		familia: 'timer',
		icone: 'playpause',
		rotulo: t('Iniciar'),
		steps: passo('timer_go'),
		estados: [{ feedbackId: 'timer_running', estado: 'no_ar', texto: t('Pausar') }, ...SEM],
	})
	cr('timer_stop', {
		nome: t('Cronômetro: stop'),
		familia: 'timer',
		icone: 'stop',
		rotulo: 'Stop',
		steps: passo('timer_stop'),
		estados: SEM,
	})
	cr('timer_cue_anterior', {
		nome: t('Cronômetro: cue anterior'),
		familia: 'timer',
		icone: 'skipprev',
		rotulo: 'Cue',
		sub: t('anterior'),
		steps: passo('timer_prev'),
		estados: SEM,
	})
	cr('timer_cue', {
		nome: t('Cronômetro: cue atual (nome)'),
		familia: 'timer',
		rotulo: 'Cue',
		valor: v('timer_cue'),
		steps: nada,
		estados: SEM,
	})
	cr('timer_cue_proximo', {
		nome: t('Cronômetro: próximo cue'),
		familia: 'timer',
		icone: 'skipnext',
		rotulo: 'Cue',
		sub: t('próximo'),
		steps: passo('timer_next'),
		estados: SEM,
	})
	for (const m of MINUTOS)
		cr(`timer_${m}`, {
			nome: t('Cronômetro: carregar {m} min', { m }),
			keywords: ['timer', 'cronômetro', String(m)],
			familia: 'timer',
			icone: 'timer',
			topo: t('Carregar'),
			rotulo: `${m} min`,
			steps: passo('timer_load', { min: m, sec: 0 }),
			estados: SEM,
		})

	// ---------------------------------------------------------------- reunião e NovaStar
	const re = secao(
		'reuniao',
		'Reunião e NovaStar',
		'Câmera da reunião (NDI): ligar/desligar e o que ela mostra. Presets da processadora NovaStar.',
	)
	re('meet', {
		nome: t('Reunião: câmera liga/desliga'),
		keywords: ['reunião', 'zoom', 'meet', 'teams'],
		familia: 'reuniao',
		icone: 'reuniao',
		rotulo: t('Reunião'),
		sub: v('meet'),
		steps: passo('meet', { mode: 'toggle', by: 'n', n: 1, key: '' }),
		estados: [{ feedbackId: 'meet', estado: 'no_ar' }, ...SEM],
	})
	re('meet_programa', {
		nome: t('Reunião: câmera = Programa'),
		familia: 'reuniao',
		icone: 'programa',
		topo: t('Reunião'),
		rotulo: t('Programa'),
		steps: passo('meet', { mode: 'pgm', by: 'n', n: 1, key: '' }),
		// 1.2.0: acesa quando a câmera está ligada mostrando o Programa (meetKey vazio)
		estados: [{ feedbackId: 'meet', options: { mostra: 'programa', by: 'n', n: 1, key: '' }, estado: 'no_ar' }, ...SEM],
	})
	re('meet_preview', {
		nome: t('Reunião: câmera = o que está no Preview'),
		familia: 'reuniao',
		icone: 'eye',
		topo: t('Reunião'),
		rotulo: 'Preview',
		sub: v('preview'),
		steps: passo('meet', { mode: 'pvw', by: 'n', n: 1, key: '' }),
		estados: [{ feedbackId: 'meet', options: { mostra: 'preview', by: 'n', n: 1, key: '' }, estado: 'no_ar' }, ...SEM],
	})
	re('meet_off', {
		nome: t('Reunião: desligar a câmera'),
		familia: 'reuniao',
		icone: 'reuniaooff',
		topo: t('Reunião'),
		rotulo: t('Desligar'),
		steps: passo('meet', { mode: 'off', by: 'n', n: 1, key: '' }),
		estados: SEM,
	})
	for (let i = 1; i <= N_NOVA; i++)
		re(`nova_${i}`, {
			nome: t('NovaStar: preset {n} (1ª processadora)', { n: i }),
			keywords: ['novastar', 'led', 'preset', String(i)],
			familia: 'nova',
			icone: 'led',
			topo: 'NovaStar',
			rotulo: `Preset ${i}`,
			steps: passo('nova', { proc: '', preset: i }),
			// 1.2.0: âmbar = preset aceso, laranja = enviando, apagado "Offline" = processadora fora da rede
			estados: [
				{ feedbackId: 'nova_preset', options: { proc: '', preset: i }, estado: 'standby' },
				{ feedbackId: 'nova_pendente', options: { proc: '' }, estado: 'alerta1' },
				{ feedbackId: 'nova_offline', options: { proc: '' }, estado: 'sem_app', texto: 'Offline' },
				...SEM,
			],
		})

	// ---------------------------------------------------------------- áudio (MixPresenter 1.1.0)
	const au = secao(
		'audio',
		'Áudio · saídas',
		'Mudo (vermelho quando mudo, como no app), volume +/- e medidor L/R de cada saída do painel Áudio. No Stream Deck+, girar o botão muda o volume e apertar liga/desliga o mudo.',
	)
	const AUDIO = ausente('audio')
	const giroOut = (bus) => ({
		esquerda: [{ actionId: 'audio_out', options: { bus, acao: 'd', mute: 'toggle', vol: 100, d: -PASSO_GIRO } }],
		direita: [{ actionId: 'audio_out', options: { bus, acao: 'd', mute: 'toggle', vol: 100, d: PASSO_GIRO } }],
	})
	for (const B of BUSES) {
		const nb = t(B.nome)
		const medidor = { l: v(`audio_${B.id}_nivel_l`), r: v(`audio_${B.id}_nivel_r`) }
		const mudo = { feedbackId: 'audio_out_mudo', options: { bus: B.id }, estado: 'no_ar', icone: 'mudo' }
		au(`audio_${B.id}_mudo`, {
			nome: t('Áudio {bus}: mudo, volume e medidor (girar = volume)', { bus: nb }),
			keywords: ['audio', 'mute', 'mudo', 'volume', B.id],
			familia: 'audio',
			icone: 'volume',
			rotulo: nb,
			sub: v(`audio_${B.id}_volume`),
			medidor,
			steps: passo('audio_out', { bus: B.id, acao: 'mute', mute: 'toggle', vol: 100, d: 0 }),
			girar: giroOut(B.id),
			estados: [mudo, AUDIO, ...SEM],
		})
		for (const [sufixo, sinal, ic] of [
			['menos', -1, 'menos'],
			['mais', 1, 'mais'],
		])
			au(`audio_${B.id}_${sufixo}`, {
				nome: t(sinal > 0 ? 'Áudio {bus}: volume +' : 'Áudio {bus}: volume −', { bus: nb }),
				keywords: ['audio', 'volume', B.id],
				familia: 'audioC',
				icone: ic,
				topo: nb,
				rotulo: v(`audio_${B.id}_volume`),
				steps: passo('audio_out', { bus: B.id, acao: 'd', mute: 'toggle', vol: 100, d: sinal * PASSO_VOL }),
				estados: [AUDIO, ...SEM],
			})
		au(`audio_${B.id}_nivel`, {
			nome: t('Áudio {bus}: nível de pico (medidor)', { bus: nb }),
			keywords: ['audio', 'nível', 'vu', 'meter', B.id],
			familia: 'audio',
			rotulo: nb,
			valor: v(`audio_${B.id}_nivel`),
			sub: v(`audio_${B.id}_volume`),
			medidor,
			steps: passo('audio_out', { bus: B.id, acao: 'mute', mute: 'toggle', vol: 100, d: 0 }),
			girar: giroOut(B.id),
			estados: [{ ...mudo, icone: undefined }, AUDIO, ...SEM],
		})
	}

	// linha rotativa das fontes de áudio (segue o que está tocando)
	{
		const op = { lista: 'audio', botao: expr('$(local:botao)'), pagina: PAGINA_ATUAL }
		const opA = { botao: expr('$(local:botao)'), pagina: PAGINA_ATUAL }
		const valor = (variableName, campo, headline) => ({
			variableType: 'feedback',
			variableName,
			headline: t(headline),
			feedbackId: 'audio_linha_valor',
			options: { ...opA, campo },
		})
		const locais = (comNivel) => [
			{ variableType: 'simple', variableName: 'botao', headline: t('Posição na linha (1, 2, 3…)'), startupValue: 1 },
			{
				variableType: 'feedback',
				variableName: 'nome',
				headline: t('Nome desta posição na página atual'),
				feedbackId: 'linha_nome',
				options: op,
			},
			valor('volume', 'volume', 'Volume desta posição'),
			...(comNivel
				? [valor('nivel_l', 'nivel_l', 'Nível L (dBFS)'), valor('nivel_r', 'nivel_r', 'Nível R (dBFS)')]
				: []),
		]
		const acaoLinha = (o) => [{ actionId: 'audio_linha', options: { ...opA, mute: 'toggle', vol: 100, d: 0, ...o } }]
		const estados = (mudo) => [
			{ feedbackId: 'linha_vazio', options: op, estado: 'vazio' },
			...(mudo ? [{ feedbackId: 'audio_linha_mudo', options: opA, estado: 'no_ar', icone: 'mudo' }] : []),
			AUDIO,
			...SEM,
		]
		presets.audio_botao = tecla({
			nome: t('Fonte de áudio: mudo, volume e medidor (posição na linha; girar = volume)'),
			keywords: ['linha', 'AUDIO', 'mute', 'mudo', 'volume'],
			familia: 'audio',
			icone: 'mic',
			arquivo: true,
			rotulo: '$(local:nome)',
			sub: '$(local:volume)',
			medidor: { l: '$(local:nivel_l)', r: '$(local:nivel_r)' },
			steps: [{ down: acaoLinha({ acao: 'mute' }), up: [] }],
			girar: { esquerda: acaoLinha({ acao: 'd', d: -PASSO_GIRO }), direita: acaoLinha({ acao: 'd', d: PASSO_GIRO }) },
			localVariables: locais(true),
			estados: estados(true),
		})
		for (const [sufixo, sinal, ic] of [
			['menos', -1, 'menos'],
			['mais', 1, 'mais'],
		])
			presets[`audio_${sufixo}`] = tecla({
				nome: t(
					sinal > 0 ? 'Fonte de áudio: volume + (posição na linha)' : 'Fonte de áudio: volume − (posição na linha)',
				),
				keywords: ['linha', 'AUDIO', 'volume'],
				familia: 'audioC',
				icone: ic,
				rotulo: '$(local:nome)',
				sub: '$(local:volume)',
				steps: [{ down: acaoLinha({ acao: 'd', d: sinal * PASSO_VOL }), up: [] }],
				localVariables: locais(false),
				estados: estados(false),
			})
	}
	secoes.push({
		id: 'modo_audio',
		name: t('Áudio · fontes (linha rotativa)'),
		description: t(
			'As fontes que estão tocando no painel Áudio, na ordem do app: a linha acompanha o que entra e sai. Toque = mudo (vermelho), girar no Stream Deck+ = volume. As linhas de volume +/- usam as mesmas posições.',
		),
		definitions: [
			simples('modo_audio_menu', 'Menu das fontes de áudio', ['audio_menu']),
			modelo('audio', 'Fontes de áudio: mudo e medidor (posição 1, 2, 3…)', 'Fonte'),
			modelo('audio', 'Fontes de áudio: volume −', 'Vol −', null, 'menos'),
			modelo('audio', 'Fontes de áudio: volume +', 'Vol +', null, 'mais'),
		],
	})

	// ---------------------------------------------------------------- remotos do LiveRemote (MixPresenter 1.1.0)
	secoes.push({
		id: 'modo_remotos',
		name: t('Remotos (linha rotativa)'),
		description: t(
			'Os palestrantes do LiveRemote: o toque manda a câmera do remoto para o Preview ou o Programa (vermelho = no ar, âmbar = Preview, apagado = sem sinal). Embaixo: conectado / aguardando.',
		),
		definitions: nomear(linhaFonte('remotos', 'Remoto'), 'Remotos'),
	})
	const lr = secao(
		'remotos',
		'Remotos · LiveRemote',
		'Avisos para o remoto que está no Programa, liberar/recolher a tela, aprovar o pedido de tela (pisca âmbar e mostra quem pediu) e mix-minus. Apagado com "LiveRemote" = o app não está ligado ao LiveRemote Host.',
	)
	const REM = ausente('remotos')
	const lrOff = { feedbackId: 'lr_desconectado', estado: 'sem_app', texto: t('Sem LiveRemote') }
	const semRemotoNoAr = { feedbackId: 'remoto_tem', options: { onde: 'programa' }, estado: 'vazio', invertido: true }
	lr('lr_status', {
		nome: t('LiveRemote: conexão e remotos conectados'),
		keywords: ['liveremote', 'remoto', 'conexão'],
		familia: 'remoto',
		rotulo: 'LiveRemote',
		valor: v('lr_conexao'),
		sub: v('remotos_resumo'),
		steps: nada,
		estados: [{ feedbackId: 'lr_desconectado', estado: 'alerta1' }, REM, ...SEM],
	})
	lr('lr_no_ar', {
		nome: t('Remoto no ar (nome e grupo)'),
		keywords: ['liveremote', 'remoto', 'no ar'],
		familia: 'remoto',
		rotulo: t('REMOTO NO AR'),
		valor: v('remoto_no_ar'),
		sub: v('remoto_no_ar_grupo'),
		steps: nada,
		estados: [{ feedbackId: 'remoto_tem', options: { onde: 'programa' }, estado: 'no_ar' }, REM, ...SEM],
	})
	lr('lr_pedido_aprovar', {
		nome: t('Pedido de tela: aprovar (pisca âmbar e mostra quem pediu)'),
		keywords: ['liveremote', 'pedido', 'tela', 'aprovar'],
		familia: 'remoto',
		icone: 'mao',
		rotulo: t('Aprovar'),
		sub: v('pedido_nome'),
		steps: passo('lr_pedido', { qual: 'primeiro', acao: 'aprovar', grupo: '', de: '' }),
		estados: [
			{ feedbackId: 'pedido_pendente', estado: 'vazio', invertido: true },
			{ feedbackId: 'pedido_piscando', estado: 'standby' },
			lrOff,
			REM,
			...SEM,
		],
	})
	lr('lr_pedido_recusar', {
		nome: t('Pedido de tela: recusar'),
		keywords: ['liveremote', 'pedido', 'tela', 'recusar'],
		familia: 'remoto',
		icone: 'xis',
		rotulo: t('Recusar'),
		sub: v('pedido_nome'),
		steps: passo('lr_pedido', { qual: 'primeiro', acao: 'recusar', grupo: '', de: '' }),
		estados: [{ feedbackId: 'pedido_pendente', estado: 'vazio', invertido: true }, lrOff, REM, ...SEM],
	})
	for (const A of AVISOS)
		lr(`lr_aviso_${A.id}`, {
			nome: t('Aviso para o remoto no ar: "{texto}"', { texto: t(A.texto) }),
			keywords: ['liveremote', 'aviso', 'mensagem', A.id],
			familia: 'remoto',
			icone: 'aviso',
			topo: t('Aviso'),
			rotulo: t(A.texto),
			steps: passo('lr_aviso', { alvo: 'programa', id: '', grupo: '', msg: A.id, texto: '' }),
			estados: [semRemotoNoAr, lrOff, REM, ...SEM],
		})
	lr('lr_aviso_texto', {
		nome: t('Aviso para o remoto no ar: texto livre (edite o texto na ação)'),
		keywords: ['liveremote', 'aviso', 'mensagem', 'texto'],
		familia: 'remoto',
		icone: 'aviso',
		topo: t('Aviso'),
		rotulo: t('Texto'),
		steps: passo('lr_aviso', { alvo: 'programa', id: '', grupo: '', msg: 'texto', texto: '' }),
		estados: [semRemotoNoAr, lrOff, REM, ...SEM],
	})
	lr('lr_tela_liberar', {
		nome: t('Tela: liberar para o remoto no ar'),
		keywords: ['liveremote', 'tela', 'compartilhar', 'liberar'],
		familia: 'remoto',
		icone: 'tela',
		rotulo: t('Liberar tela'),
		sub: v('remoto_no_ar'),
		steps: passo('lr_tela', { alvo: 'programa', acao: 'liberar', id: '', grupo: '' }),
		estados: [
			semRemotoNoAr,
			{ feedbackId: 'tela_liberada', options: { alvo: 'programa', id: '', grupo: '' }, estado: 'standby' },
			lrOff,
			REM,
			...SEM,
		],
	})
	lr('lr_tela_recolher', {
		nome: t('Tela: recolher (grupo do remoto no ar)'),
		keywords: ['liveremote', 'tela', 'recolher'],
		familia: 'remoto',
		icone: 'telaoff',
		rotulo: t('Recolher tela'),
		sub: v('tela_com'),
		steps: passo('lr_tela', { alvo: 'programa', acao: 'recolher', id: '', grupo: '' }),
		estados: [
			{
				feedbackId: 'tela_liberada',
				options: { alvo: 'programa', id: '', grupo: '' },
				estado: 'vazio',
				invertido: true,
			},
			lrOff,
			REM,
			...SEM,
		],
	})
	lr('lr_mixminus', {
		nome: t('Mix-minus dos remotos: liga/desliga'),
		keywords: ['liveremote', 'mixminus', 'mix-minus', 'retorno', 'áudio'],
		familia: 'remoto',
		icone: 'fone',
		rotulo: 'Mix-minus',
		sub: v('lr_mixminus'),
		steps: passo('lr_mixminus', { on: 'toggle' }),
		estados: [{ feedbackId: 'lr_mixminus', estado: 'standby' }, REM, ...SEM],
	})

	// ---------------------------------------------------------------- modo Montagem / Ao vivo e vista (MixPresenter 1.1.0)
	const mo = secao(
		'modo',
		'Modo e vista',
		'AO VIVO (vermelho no modo de segurança) / Montagem e a vista do Ao vivo: Painel ou Roteiro.',
	)
	const MODO = ausente('modo')
	mo('modo_aovivo', {
		nome: t('AO VIVO: alternar Montagem / Ao vivo (vermelho ao vivo)'),
		keywords: ['modo', 'ao vivo', 'live', 'montagem'],
		familia: 'saida',
		icone: 'aovivo',
		rotulo: t('AO VIVO'),
		sub: v('modo'),
		steps: passo('modo', { m: 'toggle' }),
		estados: [{ feedbackId: 'ao_vivo', estado: 'no_ar' }, MODO, ...SEM],
	})
	mo('modo_montagem', {
		nome: t('Modo Montagem'),
		keywords: ['modo', 'montagem', 'edição'],
		familia: 'saida',
		icone: 'montagem',
		rotulo: t('Montagem'),
		steps: passo('modo', { m: 'montagem' }),
		estados: [{ feedbackId: 'modo_e', options: { m: 'montagem' }, estado: 'standby' }, MODO, ...SEM],
	})
	mo('vista_toggle', {
		nome: t('Vista do Ao vivo: alternar Painel / Roteiro'),
		keywords: ['vista', 'painel', 'roteiro'],
		familia: 'saida',
		icone: 'painel',
		topo: t('Vista'),
		rotulo: v('vista'),
		steps: passo('vista', { v: 'toggle' }),
		estados: [MODO, ...SEM],
	})
	for (const [id, ic, nome] of [
		['painel', 'painel', 'Painel'],
		['roteiro', 'lista', 'Roteiro'],
	])
		mo(`vista_${id}`, {
			nome: t('Vista do Ao vivo: {vista}', { vista: t(nome) }),
			keywords: ['vista', id],
			familia: 'saida',
			icone: ic,
			topo: t('Vista'),
			rotulo: t(nome),
			steps: passo('vista', { v: id }),
			estados: [{ feedbackId: 'vista_e', options: { v: id }, estado: 'standby' }, MODO, ...SEM],
		})

	// ---------------------------------------------------------------- retorno (MixPresenter 1.1.0)
	const rt = secao(
		'retorno',
		'Retorno',
		'O que vai no retorno dos remotos e do palco. A tecla do modo escolhido fica âmbar; a do Automático mostra o modo efetivo. Cronômetro no canto liga/desliga.',
	)
	const RET = ausente('retorno')
	for (const R of RETORNOS)
		rt(`retorno_${R.id}`, {
			nome: t('Retorno: {modo}', { modo: t(R.nome) }),
			keywords: ['retorno', 'return', R.id],
			familia: 'reuniao',
			icone: R.icone,
			topo: t('Retorno'),
			rotulo: t(R.curto),
			sub: R.id === 'auto' ? v('retorno_efetivo') : undefined,
			steps: passo('retorno', { mode: R.id, timer: '' }),
			estados: [{ feedbackId: 'retorno_modo', options: { mode: R.id }, estado: 'standby' }, RET, ...SEM],
		})
	rt('retorno_timer', {
		nome: t('Retorno: cronômetro no canto (liga/desliga)'),
		keywords: ['retorno', 'cronômetro', 'timer'],
		familia: 'reuniao',
		icone: 'clock',
		topo: t('Retorno'),
		rotulo: t('Cronômetro'),
		sub: t('no canto'),
		steps: passo('retorno', { mode: '', timer: 'toggle' }),
		estados: [{ feedbackId: 'retorno_timer', estado: 'standby' }, RET, ...SEM],
	})
	rt('retorno', {
		nome: t('Retorno: modo efetivo (leitura)'),
		keywords: ['retorno'],
		familia: 'reuniao',
		rotulo: t('RETORNO'),
		valor: v('retorno_efetivo'),
		sub: v('retorno_modo'),
		steps: nada,
		estados: [RET, ...SEM],
	})

	// ================================================================ MixPresenter 1.2.0
	// ---------------------------------------------------------------- linhas novas (LED, KV, cues)
	for (const [id, lista, nomeL, rot, desc] of [
		[
			'modo_led',
			'led',
			'Recortes de LED (linha rotativa)',
			'Recorte',
			'Os recortes de LED do app numa linha: toque = liga/desliga o recorte (âmbar = ligado). Ex.: laterais apagadas na abertura.',
		],
		[
			'modo_kv',
			'kvs',
			'KV: escolher a imagem (linha rotativa)',
			'KV',
			'As imagens do app numa linha: toque = esta imagem passa a ser o KV (âmbar = o KV atual). Não põe no ar: a tecla KV continua pondo o KV no ar.',
		],
		[
			'modo_cues',
			'cues',
			'Cronômetro · cues (linha rotativa)',
			'Cue',
			'Os cues do cronômetro numa linha: toque = vai direto para o cue (âmbar = o cue atual).',
		],
	])
		secoes.push({
			id,
			name: t(nomeL),
			description: t(desc),
			definitions: [
				simples(`${id}_menu`, 'Menu', [`${lista}_menu`]),
				modelo(lista, '{lista}: posição 1, 2, 3…', rot),
			].map((d) => ({ ...d, name: d.name.replace('{lista}', t(nomeL.split(' (')[0])) })),
		})

	// ---------------------------------------------------------------- telas, LED e saídas
	const te = secao(
		'telas',
		'Telas, LED e saídas',
		'Janelas de saída do Programa, do Preview e do Retorno numa tela, saída do cronômetro e as saídas de vídeo do app (âmbar = ligada). MixPresenter 1.2.0.',
	)
	const JAN = ausente('janelas')
	for (const J of JANELAS)
		te(`janela_${J.id}`, {
			nome: t('Janela de saída {bus}: abre / fecha', { bus: t(J.nome) }),
			keywords: ['saída', 'output', 'janela', 'tela', J.id],
			familia: 'saida',
			icone: 'monitor',
			topo: t('Saída'),
			rotulo: t(J.nome),
			sub: v(`output_${J.id}_tela`),
			steps: passo('janela', { bus: J.id, on: 'toggle', screen: '' }),
			estados: [{ feedbackId: 'janela_ligada', options: { bus: J.id }, estado: 'standby' }, JAN, ...SEM],
		})
	// 2.6.0 (MixPresenter 1.3.1): NDI da janela de saída de cada barramento
	const NDI = ausente('ndi')
	for (const J of JANELAS)
		te(`ndi_${J.id}`, {
			nome: t('NDI da janela de saída {bus}: liga / desliga', { bus: t(J.nome) }),
			keywords: ['ndi', 'saída', 'output', 'janela', J.id],
			familia: 'saida',
			icone: 'cast',
			topo: 'NDI',
			rotulo: t(J.nome),
			sub: v(`output_${J.id}_ndi`),
			steps: passo('ndi', { bus: J.id, on: 'toggle' }),
			estados: [{ feedbackId: 'janela_ndi', options: { bus: J.id }, estado: 'standby' }, NDI, ...SEM],
		})
	te('timerout', {
		nome: t('Saída do cronômetro: liga / desliga'),
		keywords: ['cronômetro', 'timer', 'saída', 'tela', 'ndi'],
		familia: 'timer',
		icone: 'timer',
		topo: t('Saída'),
		rotulo: t('Cronômetro'),
		sub: v('timerout_tela'),
		steps: passo('timerout', { on: 'toggle', screen: '', ndi: '' }),
		estados: [{ feedbackId: 'timerout_ligada', estado: 'standby' }, JAN, ...SEM],
	})
	const SAI = ausente('saidas')
	for (let i = 1; i <= N_SAIDAS_PRESET; i++) {
		const o = { by: 'n', n: i, nome: '' }
		te(`saida_${i}`, {
			nome: t('Saída de vídeo {n}: liga / desliga', { n: i }),
			keywords: ['saída', 'output', 'ndi', String(i)],
			familia: 'saida',
			icone: 'cast',
			topo: t('Saída {n}', { n: i }),
			rotulo: v(`saida_${i}`),
			steps: passo('saida', { ...o, on: 'toggle' }),
			estados: [
				{ feedbackId: 'saida_vazia', options: o, estado: 'vazio' },
				{ feedbackId: 'saida_ligada', options: o, estado: 'standby' },
				SAI,
				...SEM,
			],
		})
	}
	te('led_ligados', {
		nome: t('LED: recortes ligados (leitura)'),
		keywords: ['led', 'recorte'],
		familia: 'nova',
		rotulo: 'LED',
		valor: v('led_ligados'),
		sub: t('ligados'),
		steps: nada,
		estados: [ausente('led'), ...SEM],
	})

	// ---------------------------------------------------------------- playlist no ar
	const pl = secao(
		'playlist',
		'Playlist no ar',
		'Play/pause, item anterior e próximo e loop da playlist que está no Programa; a leitura mostra o item atual e "2/5". MixPresenter 1.2.0.',
	)
	const PL = ausente('playlist')
	const semPl = { feedbackId: 'playlist_no_ar', estado: 'vazio', invertido: true }
	pl('playlist_play_pause', {
		nome: t('Playlist no ar: Play/Pause'),
		keywords: ['playlist', 'play', 'pause'],
		familia: 'pl',
		icone: 'playpause',
		topo: 'Playlist',
		rotulo: 'Play/Pause',
		steps: passo('playlist', { cmd: 'toggle', qual: 'noar', key: '' }),
		estados: [
			semPl,
			{ feedbackId: 'playlist_tocando', estado: 'no_ar' },
			{ feedbackId: 'playlist_pausada', estado: 'pausado', texto: t('Pausada') },
			PL,
			...SEM,
		],
	})
	for (const [id, cmd, ic, rot] of [
		['playlist_anterior', 'prev', 'skipprev', 'Anterior'],
		['playlist_proximo', 'next', 'skipnext', 'Próximo'],
	])
		pl(id, {
			nome: t(cmd === 'next' ? 'Playlist no ar: próximo item' : 'Playlist no ar: item anterior'),
			keywords: ['playlist', cmd],
			familia: 'pl',
			icone: ic,
			topo: 'Playlist',
			rotulo: t(rot),
			steps: passo('playlist', { cmd, qual: 'noar', key: '' }),
			estados: [semPl, PL, ...SEM],
		})
	pl('playlist_loop', {
		nome: t('Playlist no ar: loop'),
		keywords: ['playlist', 'loop', 'repetir'],
		familia: 'pl',
		icone: 'loop',
		topo: 'Playlist',
		rotulo: 'Loop',
		steps: passo('playlist_loop', { on: 'toggle' }),
		estados: [semPl, { feedbackId: 'playlist_loop', estado: 'standby' }, PL, ...SEM],
	})
	pl('playlist', {
		nome: t('Playlist no ar: item atual e posição (leitura)'),
		keywords: ['playlist', 'item'],
		familia: 'pl',
		rotulo: v('playlist_posicao'),
		valor: v('playlist_item'),
		sub: v('playlist_nome'),
		steps: passo('playlist', { cmd: 'toggle', qual: 'noar', key: '' }),
		estados: [semPl, { feedbackId: 'playlist_pausada', estado: 'pausado' }, PL, ...SEM],
	})

	// ---------------------------------------------------------------- vídeo no ar: loop, fim e IN/OUT
	const vf = secao(
		'video_fim',
		'Vídeo no ar · loop, fim e IN/OUT',
		'Loop do vídeo no ar, o que acontece no fim (a tecla da ação escolhida fica âmbar) e os pontos IN/OUT (marcar na posição atual, ver o tempo, limpar). MixPresenter 1.2.0.',
	)
	const VID = ausente('video')
	vf('video_loop', {
		nome: t('Vídeo no ar: loop'),
		keywords: ['video', 'loop', 'repetir'],
		familia: 'vidC',
		icone: 'loop',
		rotulo: 'Loop',
		sub: v('video_loop'),
		steps: passo('video_loop', { on: 'toggle' }),
		estados: [semVideo, { feedbackId: 'video_loop', estado: 'standby' }, VID, ...SEM],
	})
	for (const F of FINS)
		vf(`video_fim_${F.id}`, {
			nome:
				F.id === 'cena'
					? t('Vídeo no ar: no fim = uma cena (escolha a cena na ação)')
					: t('Vídeo no ar: no fim = {fim}', { fim: t(F.nome) }),
			keywords: ['video', 'fim', 'end', F.id],
			familia: 'vidC',
			icone: F.icone,
			topo: t('No fim'),
			rotulo: t(F.curto),
			sub: F.id === 'cena' ? v('video_fim_cena') : undefined,
			steps: passo('video_fim', { do: F.id, key: '' }),
			estados: [semVideo, { feedbackId: 'video_fim_e', options: { do: F.id }, estado: 'standby' }, VID, ...SEM],
		})
	for (const [ponto, ic] of [
		['in', 'marcain'],
		['out', 'marcaout'],
	]) {
		const P = ponto.toUpperCase()
		vf(`video_${ponto}`, {
			nome: t('Vídeo no ar: marcar {p} aqui (mostra o tempo)', { p: P }),
			keywords: ['video', 'in', 'out', 'marca', ponto],
			familia: 'vidC',
			icone: ic,
			rotulo: P,
			sub: v(`video_${ponto}`),
			steps: passo('video_inout', {
				in: ponto === 'in' ? 'here' : '',
				out: ponto === 'out' ? 'here' : '',
				in_seg: 0,
				out_seg: 0,
			}),
			estados: [semVideo, { feedbackId: `video_${ponto}_marcado`, estado: 'standby' }, VID, ...SEM],
		})
	}
	vf('video_inout_limpar', {
		nome: t('Vídeo no ar: limpar IN e OUT'),
		keywords: ['video', 'in', 'out', 'limpar'],
		familia: 'vidC',
		icone: 'limpar',
		topo: 'IN/OUT',
		rotulo: t('Limpar'),
		steps: passo('video_inout', { in: 'clear', out: 'clear', in_seg: 0, out_seg: 0 }),
		estados: [semVideo, VID, ...SEM],
	})

	// ---------------------------------------------------------------- composições: camadas
	const co = secao(
		'composicoes_camadas',
		'Composições · camadas',
		'Mostrar/esconder as camadas da composição que está no Programa (ex.: o PIP do palestrante) sem abrir o editor; âmbar = camada visível. A ação escolhe também a do Preview ou uma camada da lista. MixPresenter 1.2.0.',
	)
	const COMP = ausente('comps')
	co('comp_pgm', {
		nome: t('Composição no Programa (nome)'),
		keywords: ['composição', 'camada'],
		familia: 'comp',
		rotulo: t('Composição'),
		valor: v('comp_pgm'),
		steps: nada,
		estados: [
			{ feedbackId: 'comp_tem', options: { alvo: 'programa' }, estado: 'vazio', invertido: true },
			COMP,
			...SEM,
		],
	})
	for (let i = 1; i <= N_CAMADAS_PRESET; i++) {
		const o = { alvo: 'programa', n: i, camada: '' }
		co(`comp_camada_${i}`, {
			nome: t('Composição no Programa: camada {n} mostra / esconde', { n: i }),
			keywords: ['composição', 'camada', 'pip', String(i)],
			familia: 'comp',
			icone: 'camada',
			topo: t('Camada {n}', { n: i }),
			rotulo: v(`comp_camada_${i}`),
			steps: passo('comp_camada', { ...o, visible: 'toggle' }),
			estados: [
				{ feedbackId: 'comp_sem_camada', options: o, estado: 'vazio' },
				{ feedbackId: 'comp_camada_visivel', options: o, estado: 'standby' },
				COMP,
				...SEM,
			],
		})
	}

	// ---------------------------------------------------------------- KV e fora de proporção
	const fp = secao(
		'fora_de_proporcao',
		'KV e fora de proporção',
		'O KV escolhido e o modo de "fora de proporção" do Programa e do Preview: tarjas, preencher, esticar, desfocado, KV ou BG (âmbar = o modo atual). MixPresenter 1.2.0.',
	)
	const FIT = ausente('fit')
	fp('kv_nome', {
		nome: t('KV escolhido (nome; toque = KV no ar)'),
		keywords: ['kv', 'fundo'],
		familia: 'saida',
		rotulo: 'KV',
		valor: v('kv_nome'),
		steps: passo('kv'),
		estados: [{ feedbackId: 'kv', estado: 'no_ar' }, ausente('kv'), ...SEM],
	})
	for (const [bus, nb] of [
		['pgm', 'PGM'],
		['preview', 'PVW'],
	])
		for (const F of FITS)
			fp(`fit_${bus}_${F.id}`, {
				nome: t('Fora de proporção {bus}: {modo}', { bus: nb, modo: t(F.nome) }),
				keywords: ['fit', 'proporção', 'tarjas', bus, F.id],
				familia: 'saida',
				icone: F.icone,
				topo: nb,
				rotulo: t(F.nome),
				steps: passo('fit', { bus, mode: F.id }),
				estados: [{ feedbackId: 'fit_e', options: { bus, mode: F.id }, estado: 'standby' }, FIT, ...SEM],
			})

	// ---------------------------------------------------------------- apresentação: slides ocultos
	const po = secao(
		'apresentacao_ocultos',
		'Apresentação · slides ocultos',
		'Ocultar/mostrar o slide atual (âmbar = oculto), o próximo slide visível e o tipo da apresentação ativa (PDF, PPT, web). MixPresenter 1.2.0.',
	)
	const PRES = ausente('pres')
	const semPres = { feedbackId: 'pres_ativa', estado: 'vazio', invertido: true }
	po('pres_ocultar', {
		nome: t('Slide atual: ocultar / mostrar'),
		keywords: ['slide', 'ocultar', 'esconder', 'hide'],
		familia: 'presC',
		icone: 'oculto',
		rotulo: t('Ocultar'),
		sub: t('slide {n}', { n: v('slide_n') }),
		steps: passo('pres_ocultar', { on: 'toggle', qual: 'atual', slide: 1 }),
		estados: [semPres, { feedbackId: 'pres_oculto', estado: 'standby', texto: t('Oculto') }, PRES, ...SEM],
	})
	// 2.7.0 (MixPresenter 1.4.4)
	po('pres_recarregar', {
		nome: t('Recarregar a apresentação web (no mesmo slide)'),
		keywords: ['apresentação', 'recarregar', 'atualizar', 'reload', 'refresh', 'canva', 'google'],
		familia: 'presC',
		icone: 'restart',
		rotulo: t('Recarregar'),
		sub: t('web'),
		steps: passo('pres_recarregar'),
		estados: [semPres, { feedbackId: 'pres_recarregando', estado: 'standby', texto: t('Recarregando') }, PRES, ...SEM],
	})
	po('pres_proximo_visivel', {
		nome: t('Próximo slide visível (toque = próximo slide)'),
		keywords: ['slide', 'próximo'],
		familia: 'pres',
		rotulo: t('Próximo'),
		valor: v('pres_proximo'),
		sub: v('pres_tipo'),
		grande: true,
		steps: passo('slide_next'),
		estados: [semPres, PRES, ...SEM],
	})

	// ---------------------------------------------------------------- cronômetro: somar/tirar tempo
	const ct = secao(
		'cronometro_tempo',
		'Cronômetro · somar tempo e modo',
		'+1 min e −1 min com o cronômetro rodando, e o modo do cronômetro. Os cues ficam na linha rotativa "Cronômetro · cues". MixPresenter 1.2.0.',
	)
	const CUE = ausente('cues')
	for (const [id, sec, ic] of [
		['timer_mais1', 60, 'mais'],
		['timer_menos1', -60, 'menos'],
		['timer_mais5', 300, 'mais'],
		['timer_menos5', -300, 'menos'],
	])
		ct(id, {
			nome: t(sec > 0 ? 'Cronômetro: somar {m} min' : 'Cronômetro: tirar {m} min', { m: Math.abs(sec) / 60 }),
			keywords: ['timer', 'cronômetro', 'somar', 'tirar', String(sec)],
			familia: 'timer',
			icone: ic,
			topo: t('Cronômetro'),
			rotulo: `${sec > 0 ? '+' : '−'}${Math.abs(sec) / 60} min`,
			steps: passo('timer_add', { sec }),
			estados: [CUE, ...SEM],
		})
	ct('timer_modo', {
		nome: t('Cronômetro: modo e cue (leitura)'),
		keywords: ['timer', 'cronômetro', 'modo'],
		familia: 'timer',
		rotulo: t('Modo'),
		valor: v('timer_modo'),
		sub: v('timer_cue'),
		steps: nada,
		estados: [CUE, ...SEM],
	})

	// ---------------------------------------------------------------- NovaStar: status
	re('nova_status', {
		nome: t('NovaStar: status da 1ª processadora (preset aceso, offline)'),
		keywords: ['novastar', 'led', 'preset', 'status'],
		familia: 'nova',
		rotulo: 'NovaStar',
		valor: v('nova_status'),
		sub: v('nova_erro'),
		steps: nada,
		estados: [
			{ feedbackId: 'nova_pendente', options: { proc: '' }, estado: 'alerta1' },
			{ feedbackId: 'nova_offline', options: { proc: '' }, estado: 'sem_app', texto: 'Offline' },
			ausente('nova'),
			...SEM,
		],
	})

	// ---------------------------------------------------------------- passador do LiveRemote
	const pa = secao(
		'passador',
		'Remotos · passador',
		'Regra do passador de slides do remoto que está no Programa: sempre, no horário dele, com a câmera no PGM, travado (vermelho) ou com a tela no ar. Âmbar = a regra atual. Precisa do LiveRemote Host 1.0.3; a recusa do app vai para o log e para ultimo_erro.',
	)
	const PAS = ausente('passador')
	const alvoPgm = { alvo: 'programa', id: '', grupo: '' }
	for (const R of REGRAS)
		pa(`passador_${R.id}`, {
			nome: t('Passador do remoto no ar: {regra}', { regra: t(R.nome) }),
			keywords: ['liveremote', 'passador', 'slides', 'regra', R.id],
			familia: 'remoto',
			icone: R.icone,
			topo: t('Passador'),
			rotulo: t(R.curto),
			steps: passo('lr_passador', { ...alvoPgm, regra: R.id }),
			estados: [
				semRemotoNoAr,
				{
					feedbackId: 'passador_regra',
					options: { ...alvoPgm, regra: R.id },
					estado: R.id === 'travado' ? 'no_ar' : 'standby',
				},
				lrOff,
				PAS,
				...SEM,
			],
		})
	pa('passador', {
		nome: t('Passador do remoto no ar: regra e bloqueio (leitura)'),
		keywords: ['liveremote', 'passador'],
		familia: 'remoto',
		rotulo: t('Passador'),
		valor: v('passador_regra'),
		sub: v('passador_motivo'),
		steps: nada,
		estados: [
			semRemotoNoAr,
			{ feedbackId: 'passador_bloqueado', options: alvoPgm, estado: 'alerta1' },
			{ feedbackId: 'passador_travado', options: alvoPgm, estado: 'no_ar' },
			lrOff,
			PAS,
			...SEM,
		],
	})

	// ---------------------------------------------------------------- atalhos do app
	const at = secao(
		'atalhos',
		'Atalhos do app',
		'Qualquer ação que tem atalho de teclado no app (ex.: "Ver todos os slides"): escolha o atalho na ação da tecla. A lista vem do MixPresenter 1.2.0.',
	)
	at('atalho', {
		nome: t('Atalho do app (escolha o atalho na ação)'),
		keywords: ['atalho', 'hotkey', 'teclado'],
		familia: 'app',
		icone: 'atalho',
		topo: t('Atalho'),
		rotulo: t('Atalho'),
		steps: passo('atalho', { id: '' }),
		estados: [ausente('atalhos'), ...SEM],
	})

	// ================================================================ MixPresenter 1.3.0 / 1.3.1 (módulo 2.6.0)
	// ---------------------------------------------------------------- Proteus
	const px = secao(
		'proteus',
		'Proteus',
		'Modo Proteus do app: slots de apresentação do Proteus (vermelho = no ar, âmbar = standby), backup assume / voltar ao principal, lâmpadas do principal e do backup (verde = respondendo, vermelho = fora do ar), slides, preto, tirar a apresentação e o vídeo do Proteus. Apagado = modo Proteus desligado no app. MixPresenter 1.3.0; backup, lâmpadas e slots na 1.3.1.',
	)
	const PX = ausente('proteus')
	const PX131 = ausente('proteus131')
	const pxOff = { feedbackId: 'proteus_desligado', estado: 'sem_app', texto: t('Proteus desligado') }
	const pxCmd = (cmd) => passo('proteus_cmd', { cmd, item: 1, numero: 1 })
	const semBackup = { feedbackId: 'proteus_tem_backup', estado: 'vazio', invertido: true }
	px('proteus_status', {
		nome: t('Proteus: conexão e quem está no comando (leitura)'),
		keywords: ['proteus', 'conexão', 'backup', 'principal'],
		familia: 'pres',
		rotulo: 'Proteus',
		valor: v('proteus_conexao'),
		sub: v('proteus_comando'),
		steps: nada,
		estados: [
			{ feedbackId: 'proteus_desconectado', estado: 'alerta1' },
			{ feedbackId: 'proteus_usando_backup', estado: 'standby' },
			pxOff,
			PX,
			...SEM,
		],
	})
	px('proteus_principal', {
		nome: t('Proteus: lâmpada do principal (verde = respondendo, vermelho = fora do ar)'),
		keywords: ['proteus', 'principal', 'lâmpada', 'status'],
		familia: 'pres',
		rotulo: t('Principal'),
		valor: v('proteus_principal'),
		sub: v('proteus_principal_ok'),
		steps: nada,
		estados: [
			{ feedbackId: 'proteus_principal_ok', estado: 'ok' },
			{ feedbackId: 'proteus_principal_fora', estado: 'no_ar' },
			pxOff,
			PX131,
			PX,
			...SEM,
		],
	})
	px('proteus_backup_status', {
		nome: t('Proteus: lâmpada do backup (verde = seguindo, âmbar = assumiu, laranja = fora do ar)'),
		keywords: ['proteus', 'backup', 'lâmpada', 'status'],
		familia: 'pres',
		rotulo: 'Backup',
		valor: v('proteus_backup'),
		sub: v('proteus_backup_fase'),
		steps: nada,
		estados: [
			semBackup,
			{ feedbackId: 'proteus_backup_ok', estado: 'ok' },
			{ feedbackId: 'proteus_backup_fase_e', options: { fase: 'assumiu' }, estado: 'standby' },
			{ feedbackId: 'proteus_backup_fora', estado: 'alerta1' },
			pxOff,
			PX131,
			PX,
			...SEM,
		],
	})
	px('proteus_assumir', {
		nome: t('Proteus: backup assume agora (âmbar = usando o backup)'),
		keywords: ['proteus', 'backup', 'assumir', 'takeover'],
		familia: 'saida',
		topo: 'Backup',
		rotulo: t('Assumir'),
		sub: v('proteus_backup'),
		steps: passo('proteus_backup', { acao: 'assumir' }),
		estados: [
			semBackup,
			// principal fora e o backup ainda não assumiu: laranja; usando o backup: âmbar
			{ feedbackId: 'proteus_principal_fora', estado: 'alerta1' },
			{ feedbackId: 'proteus_usando_backup', estado: 'standby' },
			pxOff,
			PX131,
			PX,
			...SEM,
		],
	})
	px('proteus_voltar', {
		nome: t('Proteus: voltar ao principal (âmbar = o backup assumiu)'),
		keywords: ['proteus', 'backup', 'principal', 'voltar'],
		familia: 'saida',
		topo: t('Principal'),
		rotulo: t('Voltar'),
		sub: v('proteus_principal'),
		steps: passo('proteus_backup', { acao: 'voltar' }),
		estados: [
			semBackup,
			{ feedbackId: 'proteus_backup_fase_e', options: { fase: 'assumiu' }, estado: 'standby' },
			pxOff,
			PX131,
			PX,
			...SEM,
		],
	})
	// 2.6.1: seletor Mix | Proteus da entrada Apresentação (âmbar = Proteus, verde = Mix, apagado = sem Proteus no app)
	const OR = ausente('origem')
	const semProteus = { feedbackId: 'pres_origem_indisponivel', estado: 'vazio', texto: t('Sem Proteus') }
	px('pres_origem', {
		nome: t('Entrada Apresentação: alterna Mix / Proteus (âmbar = Proteus, verde = Mix)'),
		keywords: ['proteus', 'mix', 'apresentação', 'origem', 'seletor'],
		familia: 'pres',
		rotulo: t('Apresentação'),
		valor: v('pres_origem'),
		sub: 'Mix | Proteus',
		grande: true,
		steps: passo('pres_origem', { o: 'toggle' }),
		estados: [
			{ feedbackId: 'pres_origem_mix', estado: 'ok' },
			{ feedbackId: 'pres_origem_proteus', estado: 'standby' },
			semProteus,
			OR,
			...SEM,
		],
	})
	for (const [id, nome, est] of [
		['mix', 'Mix', 'ok'],
		['proteus', 'Proteus', 'standby'],
	])
		px(`pres_origem_${id}`, {
			nome: t('Entrada Apresentação: {o} (aceso = em uso)', { o: nome }),
			keywords: ['proteus', 'mix', 'apresentação', 'origem'],
			familia: 'pres',
			icone: 'apresentacao',
			topo: t('Apresentação'),
			rotulo: nome,
			steps: passo('pres_origem', { o: id }),
			estados: [{ feedbackId: `pres_origem_${id}`, estado: est }, semProteus, OR, ...SEM],
		})
	for (let i = 1; i <= N_SLOTS; i++) {
		const o = { n: i }
		px(`proteus_slot_${i}`, {
			nome: t('Proteus: slot {n} de apresentação (toque = no ar)', { n: i }),
			keywords: ['proteus', 'slot', 'apresentação', String(i)],
			familia: 'pres',
			icone: 'apresentacao',
			arquivo: true,
			rotulo: v(`proteus_slot_${i}`),
			sub: String(i),
			steps: passo('proteus_slot', o),
			estados: [
				{ feedbackId: 'proteus_slot_vazio', options: o, estado: 'vazio' },
				{ feedbackId: 'proteus_slot_standby', options: o, estado: 'standby' },
				{ feedbackId: 'proteus_slot_no_ar', options: o, estado: 'no_ar' },
				pxOff,
				PX131,
				PX,
				...SEM,
			],
		})
	}
	px('proteus_slide_anterior', {
		nome: t('Proteus: slide anterior'),
		keywords: ['proteus', 'slide'],
		familia: 'presC',
		icone: 'prev',
		rotulo: 'Slide',
		sub: t('anterior'),
		steps: passo('slide_prev'),
		estados: [pxOff, PX, ...SEM],
	})
	px('proteus_slide', {
		nome: t('Proteus: slide (3/12) e apresentação no ar'),
		keywords: ['proteus', 'slide'],
		familia: 'pres',
		rotulo: 'Slide',
		valor: v('proteus_slide'),
		sub: v('proteus_apresentacao'),
		grande: true,
		steps: nada,
		estados: [pxOff, PX, ...SEM],
	})
	px('proteus_slide_proximo', {
		nome: t('Proteus: próximo slide'),
		keywords: ['proteus', 'slide'],
		familia: 'presC',
		icone: 'next',
		rotulo: 'Slide',
		sub: t('próximo'),
		steps: passo('slide_next'),
		estados: [pxOff, PX, ...SEM],
	})
	px('proteus_preto', {
		nome: t('Proteus: preto'),
		keywords: ['proteus', 'preto', 'black'],
		familia: 'saida',
		icone: 'screenoff',
		topo: 'Proteus',
		rotulo: t('Preto'),
		steps: pxCmd('preto'),
		estados: [pxOff, PX, ...SEM],
	})
	px('proteus_tirar', {
		nome: t('Proteus: tirar a apresentação do ar'),
		keywords: ['proteus', 'apresentação', 'tirar'],
		familia: 'presC',
		icone: 'oculto',
		topo: 'Proteus',
		rotulo: t('Tirar'),
		steps: pxCmd('apresentacao_tirar'),
		estados: [pxOff, PX, ...SEM],
	})
	px('proteus_video_play_pause', {
		nome: t('Proteus: vídeo Play/Pause'),
		keywords: ['proteus', 'video', 'play', 'pause'],
		familia: 'vidC',
		icone: 'playpause',
		topo: 'Proteus',
		rotulo: 'Play/Pause',
		steps: pxCmd('play_pause'),
		estados: [
			{ feedbackId: 'proteus_video_tocando', estado: 'no_ar' },
			{ feedbackId: 'proteus_video_pausado', estado: 'pausado', texto: t('Pausado') },
			pxOff,
			PX,
			...SEM,
		],
	})
	px('proteus_video_restante', {
		nome: t('Proteus: vídeo, tempo restante (toque = Play/Pause)'),
		keywords: ['proteus', 'video', 'restante'],
		familia: 'vid',
		rotulo: t('Restante'),
		valor: v('proteus_video_restante'),
		sub: v('proteus_video_nome'),
		steps: pxCmd('play_pause'),
		estados: [{ feedbackId: 'proteus_video_pausado', estado: 'pausado' }, pxOff, PX, ...SEM],
	})

	// ---------------------------------------------------------------- fontes fixas (posição no Painel)
	const fx = secao(
		'fontes_fixas',
		'Fontes fixas (posição no Painel)',
		'Uma tecla por posição no Painel do app (1 a 20), com tally. O toque segue a configuração (Preview ou Programa).',
	)
	for (let i = 1; i <= fontes; i++) {
		const o = { by: 'n', n: i, key: '' }
		fx(`fonte_${i}`, {
			nome: t('Fonte {n} do Painel', { n: i }),
			keywords: ['fonte', 'tally', String(i)],
			familia: 'cena',
			icone: 'cena',
			arquivo: true,
			rotulo: v(`src_${i}`),
			sub: String(i),
			steps: passo('fonte', { ...o, destino: 'padrao' }),
			estados: [
				{ feedbackId: 'fonte_vazia', options: o, estado: 'vazio' },
				{ feedbackId: 'tally_preview', options: o, estado: 'standby' },
				{ feedbackId: 'tally_program', options: o, estado: 'no_ar' },
				...SEM,
			],
		})
	}

	// ---------------------------------------------------------------- app
	const app = secao('app', 'App e status', 'Conexão com o MixPresenter.')
	app('conexao', {
		nome: t('Conexão com o MixPresenter'),
		familia: 'app',
		icone: 'tbar',
		rotulo: 'MixPresenter',
		sub: v('conexao'),
		steps: nada,
		estados: [{ feedbackId: 'sem_licenca', estado: 'alerta1', texto: t('Sem licença') }, ...SEM],
	})
	app('licenca', {
		nome: t('Licença do app (trial e dias restantes)'),
		keywords: ['licença', 'trial'],
		familia: 'app',
		rotulo: t('Licença'),
		valor: v('licenca'),
		sub: v('licenca_tempo'),
		steps: nada,
		estados: [
			{ feedbackId: 'licenca_expirando', options: { dias: 7 }, estado: 'standby' },
			{ feedbackId: 'licenca_acabando', options: { minutos: 60 }, estado: 'standby' },
			{ feedbackId: 'licenca_acabando', options: { minutos: 5 }, estado: 'alerta1' },
			{ feedbackId: 'sem_licenca', estado: 'alerta1' },
			...SEM,
		],
	})
	app('reconectar', {
		nome: t('Conexão: reconectar agora'),
		familia: 'app',
		icone: 'restart',
		rotulo: t('Reconectar'),
		steps: passo('reconectar'),
		estados: [],
	})
	return { secoes, presets }
}
