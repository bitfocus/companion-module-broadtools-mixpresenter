// Linha rotativa (mesma lógica do Proteus Switcher, do Phantom Presenter e do GhostPlayer):
// cada lista vira 1 menu + N botões; o tamanho é o número de posições daquela lista em cada página do Companion,
// e cada página tem a sua posição (1/3, 2/3…).
export const MAX_BOTOES = 16
export const PADRAO_BOTOES = 7
export const PAGINA_ATUAL = '$(this:page)'

export function paginaDe(v) {
	const s = String(v ?? '').trim()
	if (!/^\d{1,6}$/.test(s)) return '*'
	const n = Number(s)
	return n >= 1 ? String(n) : '*'
}

export function campoPagina(t = (s) => s) {
	return {
		type: 'textinput',
		id: 'pagina',
		label: t('Página do Companion'),
		default: PAGINA_ATUAL,
		useVariables: true,
		tooltip: t(
			'Deixe $(this:page): cada página do Companion tem o próprio tamanho de linha e a própria posição (1/3, 2/3...).',
		),
	}
}

export class Linhas {
	constructor({ listas, contar, aoMudar, espera = 40 }) {
		this.listas = listas
		this.contar = contar
		this.aoMudar = aoMudar
		this.espera = espera
		this.ocupacao = new Map()
		this.posicao = {}
		this.tamanhoVisto = {}
		this.timer = null
		for (const l of listas) this.posicao[l] = {}
	}
	parar() {
		clearTimeout(this.timer)
	}
	botoesDe(lista, pg) {
		const s = new Set()
		for (const o of this.ocupacao.values()) if (o.lista === lista && o.pg === pg) s.add(o.botao)
		return [...s].sort((a, b) => a - b)
	}
	paginasComBotoes(lista) {
		const s = new Set()
		for (const o of this.ocupacao.values()) if (o.lista === lista) s.add(o.pg)
		return [...s]
	}
	principal(lista) {
		const p = this.paginasComBotoes(lista)
			.filter((x) => x !== '*')
			.map(Number)
			.sort((a, b) => a - b)
		return p.length ? String(p[0]) : '*'
	}
	tamanho(lista, pg = '*') {
		const n = this.botoesDe(lista, pg).length
		return n ? Math.min(MAX_BOTOES, n) : PADRAO_BOTOES
	}
	registrar(id, lista, pg, botao) {
		botao = Number(botao)
		if (!id || !this.listas.includes(lista) || !Number.isInteger(botao) || botao < 1 || botao > MAX_BOTOES) return false
		const o = this.ocupacao.get(id)
		if (o && o.lista === lista && o.pg === pg && o.botao === botao) return false
		this.ocupacao.set(id, { lista, pg, botao })
		this.agendar()
		return true
	}
	esquecer(id) {
		if (this.ocupacao.delete(id)) this.agendar()
	}
	agendar() {
		clearTimeout(this.timer)
		this.timer = setTimeout(() => this.aplicarTamanhos(), this.espera)
	}
	aplicarTamanhos() {
		let mudou = false
		for (const lista of this.listas) {
			const pgs = new Set([...this.paginasComBotoes(lista), ...Object.keys(this.posicao[lista])])
			for (const k of Object.keys(this.tamanhoVisto)) if (k.startsWith(`${lista}|`)) pgs.add(k.slice(lista.length + 1))
			for (const pg of pgs) {
				const k = `${lista}|${pg}`
				const novo = this.tamanho(lista, pg)
				const antigo = this.tamanhoVisto[k] ?? PADRAO_BOTOES
				if (antigo === novo && k in this.tamanhoVisto) continue
				const primeiro = this.pagina(lista, pg) * antigo
				this.tamanhoVisto[k] = novo
				this.posicao[lista][pg] = Math.min(Math.floor(primeiro / novo), this.paginas(lista, pg) - 1)
				mudou = true
			}
		}
		if (mudou) this.aoMudar()
		return mudou
	}
	pagina(lista, pg = '*') {
		return this.posicao[lista]?.[pg] || 0
	}
	paginas(lista, pg = '*') {
		return Math.max(1, Math.ceil(this.contar(lista) / this.tamanho(lista, pg)))
	}
	textoPagina(lista, pg = '*') {
		return `${this.pagina(lista, pg) + 1}/${this.paginas(lista, pg)}`
	}
	lugar(lista, pg, botao) {
		botao = Number(botao)
		if (!Number.isInteger(botao) || botao < 1 || botao > MAX_BOTOES) return -1
		const i = this.botoesDe(lista, pg).indexOf(botao)
		return i >= 0 ? i : botao <= this.tamanho(lista, pg) ? botao - 1 : -1
	}
	indiceDoBotao(lista, pg, botao) {
		const l = this.lugar(lista, pg, botao)
		return l < 0 ? -1 : this.pagina(lista, pg) * this.tamanho(lista, pg) + l
	}
	indiceDoLugar(lista, pg, n) {
		n = Number(n)
		const t = this.tamanho(lista, pg)
		return n >= 1 && n <= t ? this.pagina(lista, pg) * t + (n - 1) : -1
	}
	mudar(lista, pg, direcao, indiceNoAr = -1) {
		if (!this.listas.includes(lista)) return false
		const total = this.paginas(lista, pg)
		const atual = this.pagina(lista, pg)
		let nova = atual
		if (direcao === 'proxima') nova = (atual + 1) % total
		else if (direcao === 'anterior') nova = (atual - 1 + total) % total
		else if (direcao === 'primeira') nova = 0
		else if (direcao === 'no_ar' && indiceNoAr >= 0) nova = Math.floor(indiceNoAr / this.tamanho(lista, pg))
		if (nova === atual) return false
		this.posicao[lista][pg] = nova
		return true
	}
	zerar(lista) {
		if (this.posicao[lista]) this.posicao[lista] = {}
	}
	ajustar() {
		for (const lista of this.listas)
			for (const pg of Object.keys(this.posicao[lista])) {
				const t = this.paginas(lista, pg)
				if (this.posicao[lista][pg] >= t) this.posicao[lista][pg] = Math.max(0, t - 1)
			}
	}
}

/** Upgrade: ações e feedbacks da linha ganham a opção "pagina" = $(this:page). */
export function upgradePagina(acoes, feedbacks) {
	return (_ctx, props) => {
		const fix = (x) => {
			if (x.options?.pagina !== undefined) return false
			x.options = { ...(x.options || {}), pagina: { isExpression: false, value: PAGINA_ATUAL } }
			return true
		}
		return {
			updatedConfig: null,
			updatedActions: props.actions.filter((a) => acoes.includes(a.actionId) && fix(a)),
			updatedFeedbacks: props.feedbacks.filter((f) => feedbacks.includes(f.feedbackId) && fix(f)),
		}
	}
}
