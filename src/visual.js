// Visual das teclas BroadTools no MixPresenter (presets em camadas do Companion), igual ao Proteus Switcher e ao GhostPlayer.
// Cada família de teclas tem a sua cor (onde o conceito é o mesmo do Proteus, a cor é a mesma: apresentações azul,
// vídeos laranja, imagens turquesa, web prata, saída e app grafite). Dois estilos, escolhidos na configuração:
//   faixa (padrão no MixPresenter): tecla grafite, faixa da cor da família no topo, ícone e rótulo de cima na cor da família;
//   bloco: a tecla inteira pintada na cor da família.
// Cada camada lê a variável `estilo` da conexão por expressão: trocar o estilo repinta TODOS os botões feitos com
// estes presets, inclusive os que já estão na Stream Deck.
// Estados por cima, nos dois estilos (iguais em todos os apps BroadTools): vermelho = no ar, âmbar = Preview /
// a seguir / ativo, laranja = terminando, marrom = pausado, apagado = vazio ou sem conexão.
import { ICONES } from './icones.js'

export const ESTILOS = [
	{ id: 'faixa', label: 'Faixa (tecla grafite com faixa de cor)' },
	{ id: 'bloco', label: 'Bloco (tecla pintada na cor da função)' },
]
export const ESTILO_PADRAO = 'faixa'
export const estiloDe = (config) => (config?.estilo === 'bloco' ? 'bloco' : ESTILO_PADRAO)

const hex = (s) => parseInt(String(s).replace('#', ''), 16)
const MOSTRADOR = '#111316'
const GRAFITE = '#17191D'
const TEXTO_FAIXA = '#F2F4F7'
const TINTA_ESCURA = '#141414'

/** Cores de estado (iguais em todos os apps BroadTools; o âmbar é o Preview/A SEGUIR do app). */
export const ESTADOS = {
	no_ar: { bg: '#C8201F', fg: '#FFFFFF' },
	standby: { bg: '#F2B21B', fg: TINTA_ESCURA },
	alerta1: { bg: '#E2601F', fg: '#FFFFFF' }, // terminando (últimos segundos), FREEZE, linha com mais páginas
	alerta2: { bg: '#9C3D10', fg: '#FFFFFF' },
	pausado: { bg: '#6B5010', fg: '#FFFFFF' },
	ok: { bg: '#2EA84D', fg: '#FFFFFF' }, // 2.6.0: lâmpada verde (Proteus principal/backup respondendo), a mesma do app

	sem_app: { bg: '#24272B', fg: '#6C737C' },
	vazio: { bg: '#101114', fg: '#3A3F46' },
}

/**
 * Famílias: fill = fundo da tecla, text = tinta (branco se omitido), accent = rótulo dos mostradores (fundo escuro).
 * Sufixo M = menu da linha (tom mais escuro da mesma cor); C = comandos (tom claro).
 */
export const FAMILIAS = {
	// modo CENAS: índigo
	cena: { fill: '#3D2FA0', accent: '#9A8FF5' },
	cenaM: { fill: '#261C6E', accent: '#9A8FF5' },
	// modo ROTEIRO (itens, blocos, GO e leituras): verde
	rot: { fill: '#17784A', accent: '#5CCB8F' },
	rotM: { fill: '#0E5233', accent: '#5CCB8F' },
	// apresentações e slides: azul (Proteus pP / pS / pC)
	pres: { fill: '#2A5DB5', accent: '#7FA8EE' },
	presM: { fill: '#173C84', accent: '#7FA8EE' },
	presC: { fill: '#8DB3F2', accent: '#B9D0F8', text: '#0B1B3A' },
	// imagens: turquesa (Proteus iS / iP)
	img: { fill: '#157E8A', accent: '#4CC0CC' },
	imgM: { fill: '#0D5760', accent: '#4CC0CC' },
	// vídeos: laranja queimado (Proteus vS / vP / vC)
	vid: { fill: '#A5501D', accent: '#E88A45' },
	vidM: { fill: '#6B300F', accent: '#E88A45' },
	vidC: { fill: '#F0A06A', accent: '#F5B98A', text: '#2A1206' },
	// capturas (câmeras, NDI, janelas): magenta
	cap: { fill: '#8C2273', accent: '#E070C4' },
	capM: { fill: '#5C1449', accent: '#E070C4' },
	// composições: oliva
	comp: { fill: '#5E7016', accent: '#B5CC4E' },
	compM: { fill: '#3C480C', accent: '#B5CC4E' },
	// web: prata (Proteus wS)
	web: { fill: '#A7B0BB', accent: '#C9CFD7', text: '#12151A' },
	webM: { fill: '#6E7782', accent: '#C9CFD7' },
	// playlists: rosa
	pl: { fill: '#E59BBE', accent: '#F2B8D3', text: '#3A0A22' },
	plM: { fill: '#B84E79', accent: '#F2B8D3' },
	// transição e saída: TAKE/GO em vermelho escuro, CUT/BLACK/KV/FREEZE/fades em grafite (Proteus "saida")
	take: { fill: '#A31B1A', accent: '#E5534B' },
	saida: { fill: '#3A3F47', accent: '#C9CED6' },
	// menu da linha do KV (1.2.0): grafite mais escuro
	saidaM: { fill: '#30353C', accent: '#C9CED6' },
	// cronômetro: verde-limão; M = menu da linha dos cues (1.2.0)
	timer: { fill: '#86B83A', accent: '#B8DC7A', text: '#1A2405' },
	timerM: { fill: '#4E7019', accent: '#B8DC7A' },
	// reunião e retorno: verde-água
	reuniao: { fill: '#6FD6C4', accent: '#9BE7DA', text: '#06302A' },
	// remotos do LiveRemote (palestrantes, avisos, tela, pedidos): verde-petróleo (parente escuro do verde-água)
	remoto: { fill: '#167A68', accent: '#4FD1B5' },
	remotoM: { fill: '#0C4F44', accent: '#4FD1B5' },
	// áudio (mudo, volume, medidor): azul-cerúleo; C = volume +/- (tom claro)
	audio: { fill: '#1677A8', accent: '#5FB4E6' },
	audioM: { fill: '#0D4F73', accent: '#5FB4E6' },
	audioC: { fill: '#8CCBEB', accent: '#A9D8F2', text: '#06263A' },
	// NovaStar e LED: lavanda
	nova: { fill: '#C77DF0', accent: '#D9A6F5', text: '#2A0A40' },
	// menu da linha dos recortes de LED (1.2.0): lavanda escura
	novaM: { fill: '#6E3391', accent: '#D9A6F5' },
	// app e conexão: grafite escuro (Proteus "app")
	app: { fill: '#2A2E34', accent: '#C9CED6' },
}

/** Cores em que os ícones precisam existir (o gerador de ícones lê esta lista). */
export function coresDosIcones() {
	const s = new Set(['#FFFFFF', TINTA_ESCURA])
	for (const f of Object.values(FAMILIAS)) {
		s.add((f.text || '#FFFFFF').toUpperCase())
		s.add(f.accent.toUpperCase())
	}
	return [...s]
}

/** Cores do medidor de nível (iguais às do painel Áudio do app): verde até -12 dB, amarelo até -3 dB, vermelho. */
export const MEDIDOR = {
	verde: '#23B26A',
	amarelo: '#E8C547',
	vermelho: '#E5322D',
	min: -60,
	amarelo_db: -12,
	vermelho_db: -3,
}

const faltando = new Set()
const usados = new Set()
function icone(nome, cor) {
	if (!nome) return null
	const k = `${nome}|${String(cor).toUpperCase()}`
	usados.add(k)
	const v = ICONES[k]
	if (!v) faltando.add(k)
	return v || null
}
export const iconesFaltando = () => [...faltando]
/** Ícones (nome|cor) pedidos pelos presets montados até agora (o gerador de ícones usa). */
export const iconesUsados = () => [...usados]

/** Cria a fábrica de teclas (presets "layered") para a conexão `label`. */
export function criarTeclas({ label, t = (s) => s } = {}) {
	const ehFaixa = `$(${label}:estilo) != 'bloco'`
	const porEstilo = (faixa, bloco) =>
		faixa === bloco ? faixa : { isExpression: true, value: `${ehFaixa} ? ${faixa} : ${bloco}` }
	const seFaixa = { isExpression: true, value: ehFaixa }
	const seBloco = { isExpression: true, value: `!(${ehFaixa})` }

	function sobreposicoes(estado, { temIcone, texto, temMedidor, trocaIcone }) {
		const e = ESTADOS[estado]
		const r = [
			{ elementId: 'fundo', elementProperty: 'color', override: hex(e.bg) },
			{ elementId: 'faixa', elementProperty: 'enabled', override: false },
			{ elementId: 'topo', elementProperty: 'color', override: hex(e.fg) },
			{ elementId: 'rotulo', elementProperty: 'color', override: hex(e.fg) },
			{ elementId: 'sub', elementProperty: 'color', override: hex(e.fg) },
		]
		if (temIcone) {
			const ic = e.fg.toUpperCase() === TINTA_ESCURA ? 'icone_d' : 'icone_e'
			r.push(
				{ elementId: 'icone_b', elementProperty: 'enabled', override: false },
				{ elementId: 'icone_f', elementProperty: 'enabled', override: false },
				{ elementId: ic, elementProperty: 'enabled', override: true },
			)
			if (estado === 'sem_app' || estado === 'vazio')
				r.push({ elementId: ic, elementProperty: 'opacity', override: 35 })
			if (trocaIcone) r.push({ elementId: ic, elementProperty: 'base64Image', override: icone(trocaIcone, e.fg) })
		}
		if (temMedidor && (estado === 'sem_app' || estado === 'vazio'))
			r.push(
				{ elementId: 'medidor_l', elementProperty: 'enabled', override: false },
				{ elementId: 'medidor_r', elementProperty: 'enabled', override: false },
			)
		if (texto != null) r.push({ elementId: 'rotulo', elementProperty: 'text', override: texto })
		return r.map((o) => ({ ...o, override: { isExpression: false, value: o.override } }))
	}

	/**
	 * spec: { nome, familia, icone?, rotulo, valor?, sub?, topo?, arquivo?, grande?, medidor?, steps, estados, feedbacks?, keywords?, localVariables? }
	 * - medidor: { l, r } = expressões do nível em dBFS (-60 a 0); desenha duas barras (L e R) embaixo, nas cores do app.
	 * - com `valor`: mostrador (fundo escuro nos dois estilos; faixa e rótulo de cima na cor da família).
	 * - sem `valor`: tecla de função (ícone + rótulo), grafite com faixa (Faixa) ou pintada (Bloco).
	 */
	function tecla(spec) {
		const fam = FAMILIAS[spec.familia]
		if (!fam) throw new Error(`família desconhecida: ${spec.familia}`)
		const leitura = spec.valor != null
		const temIcone = !leitura && !!spec.icone
		const med = spec.medidor
		const fundoBloco = leitura ? MOSTRADOR : fam.fill
		const fundoFaixa = leitura ? MOSTRADOR : GRAFITE
		const tintaBloco = leitura ? '#FFFFFF' : fam.text || '#FFFFFF'
		const tintaFaixa = leitura ? '#FFFFFF' : TEXTO_FAIXA
		const topoBloco = leitura ? fam.accent : tintaBloco
		const topoFaixa = fam.accent
		const txt = (id, text, extra) => ({
			id,
			type: 'text',
			text,
			font: 'companion-sans',
			halign: 'center',
			valign: 'center',
			fontsizeAllowShrink: true,
			outlineColor: 0,
			...extra,
		})
		const el = [
			{
				id: 'fundo',
				name: t('Fundo'),
				type: 'box',
				x: 0,
				y: 0,
				width: 100,
				height: 100,
				color: porEstilo(hex(fundoFaixa), hex(fundoBloco)),
			},
			// mostrador: faixa nos dois estilos (fundo escuro); tecla de função: só no Faixa
			{
				id: 'faixa',
				name: t('Faixa'),
				type: 'box',
				x: 0,
				y: 0,
				width: 100,
				height: 7,
				color: hex(leitura ? fam.fill : fam.accent),
				enabled: leitura ? true : seFaixa,
			},
		]
		if (temIcone) {
			const caixa = med
				? { x: 36, y: 9, width: 28, height: 26, halign: 'center', valign: 'center', fillMode: 'fit' }
				: spec.arquivo
					? { x: 37, y: 7, width: 26, height: 24, halign: 'center', valign: 'center', fillMode: 'fit' }
					: spec.topo
						? { x: 36, y: 23, width: 28, height: 26, halign: 'center', valign: 'center', fillMode: 'fit' }
						: {
								x: 30,
								y: spec.sub ? 9 : 12,
								width: 40,
								height: 38,
								halign: 'center',
								valign: 'center',
								fillMode: 'fit',
							}
			el.push(
				{
					id: 'icone_b',
					name: t('Ícone (bloco)'),
					type: 'image',
					base64Image: icone(spec.icone, tintaBloco),
					enabled: seBloco,
					...caixa,
				},
				{
					id: 'icone_f',
					name: t('Ícone (faixa)'),
					type: 'image',
					base64Image: icone(spec.icone, fam.accent),
					enabled: seFaixa,
					...caixa,
				},
				{
					id: 'icone_e',
					name: t('Ícone (estado)'),
					type: 'image',
					base64Image: icone(spec.icone, '#FFFFFF'),
					enabled: false,
					...caixa,
				},
				{
					id: 'icone_d',
					name: t('Ícone (estado escuro)'),
					type: 'image',
					base64Image: icone(spec.icone, TINTA_ESCURA),
					enabled: false,
					...caixa,
				},
			)
		}
		if (leitura) {
			el.push(
				txt('topo', spec.rotulo, {
					x: 3,
					y: 9,
					width: 94,
					height: 17,
					fontsize: 100,
					weight: 'bold',
					color: hex(fam.accent),
				}),
				txt('rotulo', spec.valor, {
					x: 2,
					y: med ? 25 : spec.sub ? 26 : 28,
					width: 96,
					height: med ? (spec.sub ? 36 : 52) : spec.sub ? 48 : 64,
					fontsize: spec.grande ? 100 : 72,
					weight: 'bold',
					color: hex('#FFFFFF'),
				}),
				txt('sub', spec.sub || '', {
					x: 3,
					y: med ? 61 : 76,
					width: 94,
					height: med ? 17 : 18,
					fontsize: 100,
					color: hex('#AEB5BE'),
					enabled: !!spec.sub,
				}),
			)
		} else {
			const cor = porEstilo(hex(tintaFaixa), hex(tintaBloco))
			if (spec.topo)
				el.push(
					txt('topo', spec.topo, {
						x: 3,
						y: 8,
						width: 94,
						height: 15,
						fontsize: 100,
						weight: 'bold',
						color: porEstilo(hex(topoFaixa), hex(topoBloco)),
					}),
				)
			else el.push(txt('topo', '', { enabled: false, x: 0, y: 0, width: 1, height: 1, color: cor }))
			let y = temIcone ? (spec.sub ? 50 : 54) : spec.sub ? 26 : 20
			let h = temIcone ? 24 : spec.sub ? 44 : 60
			let fs = temIcone ? 100 : spec.sub ? 70 : 55
			if (spec.arquivo) {
				y = 33
				h = spec.sub ? 42 : 62
				fs = spec.sub ? 48 : 36
			}
			if (med) {
				y = temIcone ? 36 : spec.sub ? 12 : 16
				h = temIcone ? 22 : spec.sub ? 42 : 58
				fs = temIcone ? 100 : 55
			}
			el.push(
				txt('rotulo', spec.rotulo, {
					x: 3,
					y: spec.topo && !temIcone ? 30 : y,
					width: 94,
					height: h,
					fontsize: fs,
					weight: 'bold',
					color: cor,
				}),
				txt('sub', spec.sub || '', {
					x: 3,
					y: med ? 60 : 76,
					width: 94,
					height: 18,
					fontsize: 100,
					color: cor,
					opacity: 85,
					enabled: !!spec.sub,
				}),
			)
		}
		if (med) {
			const barra = (id, y, valor) => ({
				id,
				name: t(id === 'medidor_l' ? 'Medidor L' : 'Medidor R'),
				type: 'gauge',
				x: 6,
				y,
				width: 88,
				height: 6,
				value: { isExpression: true, value: valor },
				min: MEDIDOR.min,
				max: 0,
				orientation: 'horizontal',
				multiColour: true,
				fillEnabled: true,
				stops: [
					{ value: MEDIDOR.min, color: hex(MEDIDOR.verde), gradient: false },
					{ value: MEDIDOR.amarelo_db, color: hex(MEDIDOR.amarelo), gradient: false },
					{ value: MEDIDOR.vermelho_db, color: hex(MEDIDOR.vermelho), gradient: false },
				],
				trackStyle: 'dimmed',
				markerEnabled: false,
			})
			el.push(barra('medidor_l', 81, med.l), barra('medidor_r', 90, med.r))
		}
		const feedbacks = []
		for (const e of spec.estados || [])
			feedbacks.push({
				feedbackId: e.feedbackId,
				options: e.options || {},
				isInverted: !!e.invertido,
				styleOverrides: sobreposicoes(e.estado, { temIcone, texto: e.texto, temMedidor: !!med, trocaIcone: e.icone }),
			})
		if (spec.feedbacks) feedbacks.push(...spec.feedbacks)
		const p = {
			type: 'layered',
			name: spec.nome,
			elements: el,
			canvas: { decoration: 'none' },
			steps: spec.steps || [{ down: [], up: [] }],
			feedbacks,
		}
		if (spec.keywords) p.keywords = spec.keywords
		if (spec.localVariables) p.localVariables = spec.localVariables
		// Stream Deck+ (encoder): girar = rotate_left/rotate_right
		if (spec.girar) {
			p.steps = p.steps.map((s) => ({ ...s, rotate_left: spec.girar.esquerda, rotate_right: spec.girar.direita }))
		}
		return p
	}
	return { tecla }
}
