// Conexão HTTP com o MixPresenter e leitura do estado. MixPresenter 1.2.0+: canal de eventos GET /api/events
// (Server-Sent Events: "state" quando muda e a cada 5 s, "tempo" a cada 200 ms). Apps antigos, ou com o canal
// caído: GET /api/state a cada 200 ms conectado, 0,5 a 2 s sem conexão. Comandos em /api/...
// Licença: campo licenca do estado (1.1.0+) ou 403 {erro:"licenca"} nos comandos; PIN errado: 401.
// Sem dependência do Companion: dá para testar com um servidor falso.
export const PORTA = 31880

/** Segundos -> "mm:ss" (ou "h:mm:ss"). */
export function mmss(seg) {
	const s = Math.max(0, Math.floor(Number(seg) || 0))
	const h = Math.floor(s / 3600)
	const m = Math.floor((s % 3600) / 60)
	const x = String(s % 60).padStart(2, '0')
	return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${String(m).padStart(2, '0')}:${x}`
}
/** Restante com sinal, arredondado para cima ("-01:23"), igual ao GhostPlayer. */
export const restante = (seg) => '-' + mmss(Math.ceil(Math.max(0, Number(seg) || 0)))

const ESTADO_ITEM = { pgm: 'no_ar', pvw: 'preview', ativa: 'ativa', air: 'no_ar', next: 'seguinte' }

/**
 * Itens de uma linha rotativa: [{ n, key, nome, estado }]
 * estado: 'no_ar' (vermelho), 'preview' | 'seguinte' | 'ativa' (âmbar) ou ''.
 */
export function itensDaLista(e, lista) {
	if (!e) return []
	if (lista === 'roteiro')
		return (e.roteiro?.items || []).map((i) => ({
			n: i.n,
			key: i.key,
			nome: i.name || '',
			bloco: i.block,
			estado: ESTADO_ITEM[i.state] || '',
		}))
	if (lista === 'blocos') {
		const ro = e.roteiro || {}
		const blocoDe = (n) => (ro.items || []).find((i) => i.n === n)?.block || 0
		const noAr = Number(ro.air) > 0 ? blocoDe(Number(ro.air)) : 0
		const seguinte = Number(ro.next) > 0 ? blocoDe(Number(ro.next)) : 0
		return (ro.blocks || []).map((b) => ({
			n: b.n,
			nome: b.name || '',
			hora: b.hour || '',
			estado: b.n === noAr ? 'no_ar' : b.n === seguinte ? 'seguinte' : '',
		}))
	}
	if (lista === 'audio')
		return (e.audio?.srcs || []).map((s, i) => ({
			n: s.n ?? i + 1,
			key: s.key,
			nome: s.name || '',
			estado: ESTADO_ITEM[s.state] || '',
			mute: !!s.mute,
			vol: s.vol,
			db: s.db,
		}))
	// MixPresenter 1.2.0: recortes de LED (toque = liga/desliga), KV (toque = define o KV) e cues do cronômetro
	if (lista === 'led')
		return (Array.isArray(e.led) ? e.led : []).map((x, i) => ({
			n: x.n ?? i + 1,
			key: x.name ?? '',
			nome: x.name || '',
			estado: ligado(x.on) ? 'ativa' : '',
		}))
	if (lista === 'kvs')
		return (e.lists?.imagens || []).map((x, i) => ({
			n: x.n ?? i + 1,
			key: x.key,
			nome: x.name || '',
			estado: e.kvKey != null && e.kvKey !== '' && x.key === e.kvKey ? 'ativa' : '',
		}))
	if (lista === 'cues')
		return (Array.isArray(e.timer?.cues) ? e.timer.cues : []).map((x, i) => ({
			n: x.n ?? i + 1,
			nome: x.name ?? x.nome ?? '',
			estado: Number(e.timer.cueN) === Number(x.n ?? i + 1) ? 'ativa' : '',
		}))
	if (lista === 'remotos' && !Array.isArray(e.lists?.remotos))
		return (e.remotos || []).map((r, i) => ({
			n: r.n ?? i + 1,
			key: r.key || '',
			nome: r.nome || '',
			estado: ESTADO_ITEM[r.state] || '',
		}))
	return (e.lists?.[lista] || []).map((i) => ({
		n: i.n,
		key: i.key,
		nome: i.name || '',
		estado: ESTADO_ITEM[i.state] || '',
	}))
}

/** Índice do item no ar (ou, sem ele, do que está no Preview/a seguir/ativo); -1 se nenhum. */
export function indiceDoNoAr(itens) {
	const i = itens.findIndex((x) => x.estado === 'no_ar')
	return i >= 0 ? i : itens.findIndex((x) => x.estado)
}

/** 'padrao' segue a configuração "Clique na fonte manda para". */
export function destinoDe(destino, config) {
	if (destino === 'program' || destino === 'preview') return destino
	return config?.clique === 'program' ? 'program' : 'preview'
}

/** Comando [caminho, parâmetros] de tocar um item de uma linha. */
export function comandoDoItem(lista, item, destino) {
	if (!item) return null
	if (lista === 'roteiro') return [destino === 'program' ? 'rot/air' : 'rot/cue', { idx: item.n }]
	if (lista === 'blocos') return ['rot/block', { n: item.n }]
	if (lista === 'apresentacoes') return ['list/go', { list: 'apresentacoes', n: item.n }]
	// áudio: o toque liga/desliga o mudo da fonte (pela chave: a posição muda quando outra fonte para de tocar)
	if (lista === 'audio')
		return ['audio/src', item.key ? { key: item.key, mute: 'toggle' } : { n: item.n, mute: 'toggle' }]
	// remotos: a câmera do palestrante (fonte dele no MixPresenter) vai pelas rotas de sempre
	if (lista === 'remotos') return item.key ? [destino === 'program' ? 'program' : 'preview', { key: item.key }] : null
	// 1.2.0: recorte de LED liga/desliga; KV só define (não põe no ar); cue N do cronômetro
	if (lista === 'led') return ['led', { n: item.n, on: 'toggle' }]
	if (lista === 'kvs') return ['kv/set', item.key ? { key: item.key } : { n: item.n }]
	if (lista === 'cues') return ['timer/cue', { n: item.n }]
	return ['list/go', { list: lista, n: item.n, to: destino === 'program' ? 'program' : 'preview' }]
}

/** Monta a URL de um comando (parâmetros null/undefined ficam de fora; '' vai vazio, ex.: meet?key= = Programa). */
export function urlComando(base, caminho, params = {}, pin = '') {
	const q = new URLSearchParams()
	for (const [k, v] of Object.entries(params)) if (v != null) q.set(k, String(v))
	if (pin) q.set('pin', pin)
	const s = q.toString()
	return `${base}/api/${caminho}${s ? '?' + s : ''}`
}

/** Item de uma lista pelo nome (sem diferenciar maiúsculas/minúsculas nem espaços nas pontas). */
export function itemPorNome(itens, nome) {
	const alvo = String(nome ?? '')
		.trim()
		.toLowerCase()
	if (!alvo) return null
	return (
		itens.find(
			(x) =>
				String(x.nome || '')
					.trim()
					.toLowerCase() === alvo,
		) || null
	)
}

/**
 * Deslocamento (segundos) para o comando video/seek levar o vídeo no ar a um ponto absoluto.
 * modo 'inicio': `seg` segundos desde o começo; modo 'fim': `seg` segundos antes do fim.
 */
export function deslocamentoVideo(video, modo, seg) {
	if (!video || !(Number(video.dur) > 0)) return null
	const dur = Number(video.dur)
	const alvo = modo === 'fim' ? dur - Math.max(0, Number(seg) || 0) : Math.max(0, Number(seg) || 0)
	const destino = Math.min(Math.max(0, alvo), dur)
	return Math.round((destino - (Number(video.pos) || 0)) * 1000) / 1000
}

// ---------------------------------------------------------------- MixPresenter 1.1.0
/** Barramentos de saída do painel Áudio (parâmetro bus de /api/audio/out). */
export const BUSES = [
	{ id: 'pgm', nome: 'PGM' },
	{ id: 'preview', nome: 'Preview' },
	{ id: 'remotos', nome: 'Remotos' },
	{ id: 'busremotos', nome: 'Bus Remotos' },
]
export const PISO_DB = -60

/** Volume do fader (0 a 125, 100 = 0 dB, ganho linear) em dB; 0 = -Infinity. */
export function volumeDb(vol) {
	const v = Number(vol)
	if (!Number.isFinite(v)) return null
	return v <= 0 ? -Infinity : 20 * Math.log10(v / 100)
}
/** "-6.0 dB", "+1.9 dB", "0.0 dB", "-∞ dB" ('' sem valor). */
export function textoDb(vol) {
	const d = volumeDb(vol)
	if (d === null) return ''
	if (d === -Infinity) return '-∞ dB'
	const r = Math.round(d * 10) / 10
	return `${r > 0 ? '+' : ''}${(Object.is(r, -0) ? 0 : r).toFixed(1)} dB`
}
/** Nível do medidor (dBFS) limitado ao piso de -60 e arredondado a 0,5 dB (menos tráfego de variáveis). */
export function nivel(db) {
	const x = Number(db)
	if (!Number.isFinite(x)) return PISO_DB
	return Math.max(PISO_DB, Math.min(0, Math.round(x * 2) / 2))
}
/** Níveis [L, R] de uma faixa de áudio (mono vira os dois iguais). */
export function niveis(faixa) {
	const db = Array.isArray(faixa?.db) ? faixa.db : faixa?.db != null ? [faixa.db, faixa.db] : []
	const l = nivel(db[0])
	return [l, db.length > 1 ? nivel(db[1]) : l]
}
/** Saída do áudio pelo id do barramento. */
export const saidaAudio = (e, bus) => (e?.audio?.outs || []).find((o) => o.id === bus) || null
/** Fonte do painel Áudio pela chave ou pela posição N (1 = a primeira que está tocando). */
export function fonteAudio(e, o) {
	const l = e?.audio?.srcs || []
	if (o?.by === 'key') return l.find((s) => s.key === o.key) || null
	return l.find((s) => s.n === Number(o?.n)) || l[(Number(o?.n) || 0) - 1] || null
}
/**
 * Parâmetros de /api/audio/out ou /api/audio/src a partir das opções da ação:
 * acao 'mute' (mute = toggle|1|0), 'vol' (0 a 125) ou 'd' (soma ao volume atual).
 */
export function paramsAudio(o) {
	if (o?.acao === 'vol') return { vol: Math.max(0, Math.min(125, Math.round(Number(o.vol) || 0))) }
	if (o?.acao === 'd') return { d: Math.round(Number(o.d) || 0) }
	const m = String(o?.mute ?? 'toggle')
	return { mute: ['1', '0'].includes(m) ? m : 'toggle' }
}

/** Licença lida do estado (MixPresenter 1.1.0+); null em apps antigos (aí vale a resposta 403). */
export function licencaDoEstado(e) {
	const l = e?.licenca
	if (!l || typeof l !== 'object') return null
	const dias = Number(l.diasRestantes)
	return {
		liberada: l.liberada !== false,
		trial: !!l.trial,
		teste: !!l.teste,
		dias: l.diasRestantes != null && Number.isFinite(dias) ? dias : null,
	}
}

/** Remoto (palestrante do LiveRemote) no Programa ou no Preview: a câmera ou a tela dele. */
export function remotoEm(e, onde) {
	const st = onde === 'preview' ? 'pvw' : 'pgm'
	const l = e?.remotos || []
	return l.find((r) => r.state === st) || l.find((r) => r.telaState === st) || null
}
/** Remoto pelo id. */
export const remotoPorId = (e, id) => (e?.remotos || []).find((r) => String(r.id) === String(id)) || null
/** Grupo pelo id. */
export const grupoPorId = (e, id) => (e?.grupos || []).find((g) => String(g.id) === String(id)) || null

/** Modos do retorno (parâmetro mode de /api/return). */
export const RETORNOS = [
	{ id: 'auto', nome: 'Automático', curto: 'Auto', icone: 'auto' },
	{ id: 'apresentador', nome: 'Apresentador', curto: 'Apresentador', icone: 'apresentador' },
	{ id: 'slide', nome: 'Slide', curto: 'Slide', icone: 'slides' },
	{ id: 'programa', nome: 'Programa', curto: 'Programa', icone: 'programa' },
	{ id: 'preview', nome: 'Preview', curto: 'Preview', icone: 'eye' },
	{ id: 'cronometro', nome: 'Só cronômetro', curto: 'Cronômetro', icone: 'timer' },
]

/** Resposta 404 "comando desconhecido": o app é anterior ao comando (MixPresenter < 1.1.0). */
export const comandoDesconhecido = (r) => r?.status === 404 && /desconhecido/i.test(String(r?.erro || ''))

/**
 * Resposta de um comando -> { ok, erro, status }.
 * O app responde { ok:true } (200), { ok:false, erro } (400/404/409/503), 401 { erro:'pin' } e 403 { erro:'licenca' }.
 */
export async function lerResposta(r) {
	const j = await r.json().catch(() => null)
	const ok = r.ok && (j ? j.ok !== false : true)
	const erro = ok
		? ''
		: String(
				j?.erro || (r.status === 401 || r.status === 429 ? 'pin' : r.status === 403 ? 'licenca' : `HTTP ${r.status}`),
			)
	return { ...(j && typeof j === 'object' ? j : {}), ok, erro, status: r.status }
}

// ---------------------------------------------------------------- MixPresenter 1.2.0
/** Versão "1.2.0" -> [1, 2, 0]; vazio/inválido -> null. */
export function versaoNum(v) {
	const m = String(v ?? '').match(/^(\d+)\.(\d+)(?:\.(\d+))?/)
	return m ? [Number(m[1]), Number(m[2]), Number(m[3] || 0)] : null
}
/** O app do estado é desta versão ou mais novo? */
export function versaoAoMenos(e, minima) {
	const a = versaoNum(e?.version)
	const b = versaoNum(minima)
	if (!a || !b) return false
	for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
	return true
}

/** Versão do app que trouxe cada recurso (texto "Requer 1.1" / "Requer 1.2" nas teclas apagadas). */
export const VERSAO_RECURSO = {
	audio: '1.1',
	remotos: '1.1',
	modo: '1.1',
	retorno: '1.1',
	licenca: '1.1',
	led: '1.2',
	saidas: '1.2',
	janelas: '1.2',
	nova: '1.2',
	playlist: '1.2',
	video: '1.2',
	comps: '1.2',
	kv: '1.2',
	fit: '1.2',
	pres: '1.2',
	meet: '1.2',
	cues: '1.2',
	passador: '1.2',
	atalhos: '1.2',
	// módulo 2.6.0: modo Proteus (1.3.0), backup/lâmpadas/slots do Proteus e NDI das janelas (1.3.1)
	proteus: '1.3',
	proteus131: '1.3.1',
	ndi: '1.3.1',
	// módulo 2.6.1: seletor Mix | Proteus da entrada Apresentação (1.3.1)
	origem: '1.3.1',
}

/** Comandos que só existem a partir do MixPresenter 1.2.0 (o 404 "comando desconhecido" pede a 1.2.0). */
const COMANDOS_12 = [
	'led',
	'saida',
	'output',
	'timerout',
	'playlist/',
	'video/loop',
	'video/end',
	'video/inout',
	'comp/layer',
	'kv/set',
	'fit',
	'pres/hide',
	'timer/cue',
	'timer/add',
	'lr/passador',
	'hotkeys',
	'hotkey',
	'events',
]
/** Comandos do MixPresenter 1.3.0 (notas do apresentador, Proteus) e 1.3.1 (backup do Proteus, NDI das janelas). */
const COMANDOS_13 = ['notas_maior', 'notas_menor', 'notas_padrao', 'proteus']
const COMANDOS_131 = ['proteus/backup', 'ndi', 'pres/origem']
/** Módulo 2.7.0: comandos do MixPresenter 1.4.4 (Recarregar a apresentação web). */
const COMANDOS_144 = ['apresentacao_recarregar', 'pres/reload']
const deLista = (l, caminho) => l.some((c) => (c.endsWith('/') ? caminho.startsWith(c) : caminho === c))
/**
 * Versão do app que trouxe o comando: '1.4.4', '1.3.1', '1.3.0', '1.2.0' ou '1.1.0'
 * (os da 1.0 nunca respondem "comando desconhecido").
 */
export const versaoDoComando = (caminho) =>
	deLista(COMANDOS_144, caminho)
		? '1.4.4'
		: deLista(COMANDOS_131, caminho)
			? '1.3.1'
			: deLista(COMANDOS_13, caminho)
				? '1.3.0'
				: deLista(COMANDOS_12, caminho)
					? '1.2.0'
					: '1.1.0'

/** Saídas de janela (parâmetro bus de /api/output). */
export const JANELAS = [
	{ id: 'pgm', nome: 'PGM', icone: 'programa' },
	{ id: 'preview', nome: 'Preview', icone: 'eye' },
	{ id: 'retorno', nome: 'Retorno', icone: 'retorno' },
]
/** Modos de "fora de proporção" (parâmetro mode de /api/fit). */
export const FITS = [
	{ id: 'tarjas', nome: 'Tarjas', icone: 'tarjas' },
	{ id: 'preencher', nome: 'Preencher', icone: 'preencher' },
	{ id: 'esticar', nome: 'Esticar', icone: 'esticar' },
	{ id: 'desfocado', nome: 'Desfocado', icone: 'desfocado' },
	{ id: 'kv', nome: 'KV', icone: 'fundo' },
	{ id: 'bg', nome: 'BG', icone: 'image' },
]
/** O que acontece no fim do vídeo no ar (parâmetro do de /api/video/end). */
export const FINS = [
	{ id: 'nada', nome: 'Parar', curto: 'Parar', icone: 'proibido' },
	{ id: 'next', nome: 'Próximo do roteiro', curto: 'Próximo', icone: 'fimvideo' },
	{ id: 'black', nome: 'BLACK', curto: 'BLACK', icone: 'screenoff' },
	{ id: 'kv', nome: 'KV', curto: 'KV', icone: 'fundo' },
	{ id: 'cena', nome: 'Uma cena', curto: 'Cena', icone: 'cena' },
]
/** Regras do passador do LiveRemote (parâmetro regra de /api/lr/passador; precisa do LiveRemote Host 1.0.3). */
export const REGRAS = [
	{ id: 'sempre', nome: 'Sempre liberado', curto: 'Sempre', icone: 'aberto' },
	{ id: 'slot', nome: 'No horário dele (slot)', curto: 'Slot', icone: 'clock' },
	{ id: 'pgm', nome: 'Com a câmera no PGM', curto: 'No PGM', icone: 'programa' },
	{ id: 'travado', nome: 'Travado', curto: 'Travado', icone: 'cadeado' },
	{ id: 'tela', nome: 'Com a tela no ar', curto: 'Tela', icone: 'tela' },
]

/** Segundos restantes do trial (licenca.segundosRestantes ou minutosRestantes); null sem contagem. */
export function contagemLicenca(e) {
	const l = e?.licenca
	if (!l || typeof l !== 'object') return null
	const s = Number(l.segundosRestantes)
	if (l.segundosRestantes != null && Number.isFinite(s)) return Math.max(0, Math.floor(s))
	const m = Number(l.minutosRestantes)
	if (l.minutosRestantes != null && Number.isFinite(m)) return Math.max(0, Math.round(m * 60))
	return null
}

/** Booleano de liga/desliga vindo do app (true, 1, "1", "on"). */
export const ligado = (x) => x === true || x === 1 || x === '1' || x === 'on'

/** Item de uma lista de liga/desliga ({ n, name, on }) pela posição N ou pelo nome. */
export function itemLigavel(l, o) {
	const lista = Array.isArray(l) ? l : []
	if (o?.by === 'nome') {
		const alvo = String(o.nome ?? '')
			.trim()
			.toLowerCase()
		return (
			lista.find(
				(x) =>
					String(x.name ?? x.nome ?? '')
						.trim()
						.toLowerCase() === alvo,
			) || null
		)
	}
	const n = Number(o?.n)
	return lista.find((x) => Number(x.n) === n) || lista[n - 1] || null
}
/** Parâmetros n= ou name= de /api/led e /api/saida. */
export const paramLigavel = (o) => (o?.by === 'nome' ? { name: String(o.nome ?? '').trim() } : { n: Number(o?.n) || 1 })

/** Saída de janela (outputs[]) pelo barramento. */
export const janela = (e, bus) => (Array.isArray(e?.outputs) ? e.outputs.find((x) => x.bus === bus) : null) || null
/** Saída do cronômetro: o app manda { on, screen, ndi } (ou só true/false). */
export function saidaTimer(e) {
	const t = e?.timerout
	if (t == null) return null
	if (typeof t === 'object') return { on: ligado(t.on), screen: t.screen ?? '', ndi: ligado(t.ndi) }
	return { on: ligado(t), screen: '', ndi: false }
}
/** Status de uma processadora NovaStar (novaStatus[]) pelo nome (vazio = a primeira). */
export function statusNova(e, proc) {
	const l = Array.isArray(e?.novaStatus) ? e.novaStatus : []
	return (proc ? l.find((x) => x.name === proc) : l[0]) || null
}
/** Composição do estado (comps[]) pela chave. */
export const composicao = (e, key) => (Array.isArray(e?.comps) ? e.comps.find((c) => c.key === key) : null) || null
/** Camada N de uma composição. */
export const camada = (c, n) => (c?.layers || []).find((l) => Number(l.n) === Number(n)) || null
/** Opção "camada" das ações: "N@chave" -> { n, key }. */
export function lerCamada(v) {
	const s = String(v ?? '')
	const i = s.indexOf('@')
	if (i < 1) return null
	const n = Number(s.slice(0, i))
	return Number.isInteger(n) && n > 0 ? { n, key: s.slice(i + 1) } : null
}
/** Segundos -> "mm:ss.d" para IN/OUT do vídeo ('' sem marca). */
export function tempoMarca(seg) {
	const s = Number(seg)
	if (seg == null || seg === '' || !Number.isFinite(s) || s < 0) return ''
	return `${mmss(s)}.${Math.floor((s % 1) * 10)}`
}
/** Lista de /api/hotkeys: aceita [..] ou { hotkeys | lista | itens: [..] }, itens { id, label|nome|name }. */
export function listaAtalhos(j) {
	const l = Array.isArray(j) ? j : j?.hotkeys || j?.lista || j?.itens || j?.items || []
	if (!Array.isArray(l)) return []
	return l
		.map((x) => (typeof x === 'string' ? { id: x, label: x } : x))
		.filter((x) => x && x.id != null && x.id !== '')
		.map((x) => ({ id: String(x.id), label: String(x.label ?? x.nome ?? x.name ?? x.id) }))
}

/**
 * Evento "tempo" do canal /api/events (a cada 200 ms): { video, timer, audio: { outs: [{id, db}], srcs: [{key, db}] } }.
 * Mescla no estado atual (o resto do estado só muda com o evento "state").
 */
export function mesclarTempo(e, tempo) {
	if (!e || !tempo || typeof tempo !== 'object') return e
	if (tempo.video && typeof tempo.video === 'object') e.video = { ...(e.video || {}), ...tempo.video }
	if (tempo.timer && typeof tempo.timer === 'object') e.timer = { ...(e.timer || {}), ...tempo.timer }
	const a = tempo.audio
	if (a && e.audio) {
		for (const x of a.outs || []) {
			const o = (e.audio.outs || []).find((y) => y.id === x.id)
			if (o && x.db !== undefined) o.db = x.db
		}
		for (const x of a.srcs || []) {
			const s = (e.audio.srcs || []).find((y) => y.key === x.key)
			if (s && x.db !== undefined) s.db = x.db
		}
	}
	return e
}

/** Leitor de Server-Sent Events: recebe pedaços de texto e chama aoEvento(nome, dados) a cada evento completo. */
export class LeitorSSE {
	constructor(aoEvento) {
		this.aoEvento = aoEvento
		this.resto = ''
	}
	empurrar(texto) {
		this.resto += texto
		let m
		while ((m = /\r\n\r\n|\n\n|\r\r/.exec(this.resto))) {
			const bloco = this.resto.slice(0, m.index)
			this.resto = this.resto.slice(m.index + m[0].length)
			this.bloco(bloco)
		}
	}
	bloco(bloco) {
		let nome = 'message'
		const dados = []
		for (const linha of bloco.split(/\r\n|\n|\r/)) {
			if (!linha || linha.startsWith(':')) continue
			const i = linha.indexOf(':')
			const campo = i < 0 ? linha : linha.slice(0, i)
			let valor = i < 0 ? '' : linha.slice(i + 1)
			if (valor.startsWith(' ')) valor = valor.slice(1)
			if (campo === 'event') nome = valor
			else if (campo === 'data') dados.push(valor)
		}
		if (dados.length) this.aoEvento(nome, dados.join('\n'))
	}
}

/** Caminho que não existe: com licença o app responde 404, sem licença 403 (a licença é conferida antes das rotas). */
export const SONDA_LICENCA = 'companion-licenca'

export class Conexao {
	/**
	 * aoEstado(estado), aoStatus('ok' | 'pin' | 'falha', erro?), aoLicenca(liberada: boolean), aoModo('eventos' | 'polling')
	 * intervalo: polling conectado; espera: [mínima, máxima] entre tentativas sem conexão (dobra a cada falha);
	 * tolerancia: ms sem resposta antes de declarar a queda (o app pode ficar até 3 s ocupado abrindo um PPT).
	 * eventos: usa /api/events quando o app tem (1.2.0+); esperaEventos: [mínima, máxima] antes de reabrir o canal
	 * depois de uma queda (dobra a cada falha); silencio: ms sem nada no canal antes de dar o canal por caído
	 * (o app manda "tempo" a cada 200 ms e "state" a cada 5 s).
	 */
	constructor({
		aoEstado,
		aoStatus,
		aoLicenca = () => {},
		aoModo = () => {},
		intervalo = 200,
		tempoLimite = 1500,
		espera = [500, 2000],
		tolerancia = 2500,
		sondaLivre = 60000,
		sondaBloqueada = 10000,
		eventos = true,
		esperaEventos = [1000, 30000],
		silencio = 6000,
		buscar = (...a) => fetch(...a),
	}) {
		Object.assign(this, {
			aoEstado,
			aoStatus,
			aoLicenca,
			aoModo,
			intervalo,
			tempoLimite,
			espera,
			tolerancia,
			sondaLivre,
			sondaBloqueada,
			eventos,
			esperaEventos,
			silencio,
			buscar,
		})
		this.ativo = false
		this.conectado = null
		this.licenca = null // null = ainda não sabe, true = liberada, false = comandos bloqueados (403)
		this.licencaNoEstado = false // true = o app manda a licença em /api/state (1.1.0+)
		this.modo = 'polling' // 'eventos' = estado pelo canal /api/events (1.2.0+)
		this.semEventos = false // true = o app respondeu 404 em /api/events (anterior à 1.2.0)
		this.sse = null
		this.ultimo = null
		this.timer = null
		this.timerSonda = null
		this.timerSilencio = null
		this.emVoo = false
		this.falhas = 0
		this.falhasEventos = 0
		this.proximoEventos = 0
		this.ultimoOk = 0
	}
	conectar(host, porta, pin) {
		this.parar()
		this.base = `http://${String(host || '127.0.0.1').trim()}:${Number(porta) || PORTA}`
		this.pin = String(pin || '').trim()
		this.ativo = true
		this.conectado = null
		this.licenca = null
		this.licencaNoEstado = false
		this.semEventos = false
		this.falhas = 0
		this.falhasEventos = 0
		this.proximoEventos = 0
		this.ultimoOk = 0
		this.ultimo = null
		this.mudarModo('polling')
		this.agendar(0)
	}
	parar() {
		this.ativo = false
		clearTimeout(this.timer)
		clearTimeout(this.timerSonda)
		this.fecharEventos()
	}
	agendar(ms) {
		clearTimeout(this.timer)
		// com o canal de eventos aberto o app manda o estado sozinho: sem polling
		if (this.ativo && this.modo !== 'eventos') this.timer = setTimeout(() => this.ciclo(), ms)
	}
	mudar(st, erro) {
		if (this.conectado === st) return
		// voltou a conectar: o app pode ter sido atualizado enquanto estava fora, então tenta o canal de eventos de novo
		if (st === 'ok') {
			this.semEventos = false
			this.proximoEventos = 0
		}
		this.conectado = st
		this.aoStatus(st, erro)
		if (st === 'ok') this.sondarLicenca(0)
		else clearTimeout(this.timerSonda)
	}
	mudarLicenca(liberada) {
		if (this.licenca === liberada) return
		this.licenca = liberada
		this.aoLicenca(liberada)
	}
	mudarModo(modo) {
		if (this.modo === modo) return
		this.modo = modo
		this.aoModo(modo)
	}
	/** Espera da próxima tentativa sem conexão: 500 ms, 1 s, 2 s, 2 s… */
	esperaSemConexao() {
		const [min, max] = this.espera
		return Math.min(max, min * 2 ** Math.max(0, this.falhas - 1))
	}
	/** Espera antes de reabrir o canal de eventos: 1 s, 2 s, 4 s… até 30 s. */
	esperaDosEventos() {
		const [min, max] = this.esperaEventos
		return Math.min(max, min * 2 ** Math.max(0, this.falhasEventos - 1))
	}
	/** Estado completo recebido (polling ou evento "state"). */
	receber(e) {
		this.falhas = 0
		this.ultimoOk = Date.now()
		this.ultimo = e
		// MixPresenter 1.1.0+: a licença vem no estado (sem sonda nem palpite pelas respostas)
		if (e.licenca && typeof e.licenca === 'object') {
			this.licencaNoEstado = true
			this.mudarLicenca(e.licenca.liberada !== false)
		}
		this.mudar('ok')
		this.aoEstado(e)
	}
	async ciclo() {
		if (!this.ativo || this.emVoo || this.modo === 'eventos') return
		this.emVoo = true
		const base = this.base
		let espera = this.intervalo
		try {
			const r = await this.buscar(urlComando(base, 'state', {}, this.pin), {
				signal: AbortSignal.timeout(this.tempoLimite),
			})
			if (!this.ativo || base !== this.base) return
			// 2.5.0: 429 = o app bloqueou este computador por 30 s (5 PINs errados): mostra "pin" e tenta de novo em 5 s
			if (r.status === 401 || r.status === 429) {
				this.falhas++
				this.mudar('pin', `HTTP ${r.status}`)
				espera = r.status === 429 ? 5000 : this.espera[1]
				return
			}
			const e = await r.json()
			if (!e || e.app !== 'MixPresenter') throw new Error(e?.erro ? `HTTP ${r.status} ${e.erro}` : `HTTP ${r.status}`)
			if (!this.ativo || base !== this.base || this.modo === 'eventos') return
			this.receber(e)
			if (this.eventos && !this.semEventos && !this.sse && Date.now() >= this.proximoEventos) this.abrirEventos()
		} catch (err) {
			if (!this.ativo || base !== this.base) return
			this.falhas++
			// conectado há pouco: uma resposta perdida (app ocupado) não derruba os tallies
			if (this.conectado === 'ok' && Date.now() - this.ultimoOk < this.tolerancia) espera = this.intervalo
			else {
				this.mudar('falha', err?.cause?.code || err?.message || String(err))
				espera = this.esperaSemConexao()
			}
		} finally {
			this.emVoo = false
			if (this.ativo && base === this.base) this.agendar(espera)
		}
	}
	// ---------------------------------------------------------------- canal de eventos (1.2.0+)
	fecharEventos() {
		clearTimeout(this.timerSilencio)
		const c = this.sse
		this.sse = null
		c?.abort()
	}
	/** Sem nada no canal por `silencio` ms: o canal caiu (o polling assume e o canal é reaberto depois). */
	vigiar(ctrl) {
		clearTimeout(this.timerSilencio)
		this.timerSilencio = setTimeout(() => {
			if (this.sse === ctrl) ctrl.abort(new Error('canal de eventos em silêncio'))
		}, this.silencio)
	}
	async abrirEventos() {
		if (!this.ativo || this.sse) return
		const base = this.base
		const ctrl = new AbortController()
		this.sse = ctrl
		try {
			const r = await this.buscar(urlComando(base, 'events', {}, this.pin), {
				signal: ctrl.signal,
				headers: { accept: 'text/event-stream', ...(this.pin ? { 'x-pin': this.pin } : {}) },
			})
			if (this.sse !== ctrl) return r.body?.cancel().catch(() => {})
			if (r.status === 404) {
				// app anterior à 1.2.0: fica no polling
				this.semEventos = true
				await r.body?.cancel().catch(() => {})
				throw new Error('HTTP 404')
			}
			if (r.status === 401 || r.status === 429) {
				await r.body?.cancel().catch(() => {})
				this.mudar('pin', `HTTP ${r.status}`)
				throw new Error(`HTTP ${r.status}`)
			}
			if (!r.ok || !/event-stream/i.test(r.headers.get('content-type') || '')) {
				await r.body?.cancel().catch(() => {})
				throw new Error(`HTTP ${r.status}`)
			}
			this.vigiar(ctrl)
			const leitor = new LeitorSSE((nome, dados) => this.evento(nome, dados, ctrl))
			const dec = new TextDecoder()
			for await (const pedaco of r.body) {
				if (this.sse !== ctrl) break
				this.vigiar(ctrl)
				leitor.empurrar(dec.decode(pedaco, { stream: true }))
			}
			throw new Error('canal de eventos fechado')
		} catch {
			if (this.sse !== ctrl) return // fechado por nós (parar/conectar)
			this.sse = null
			clearTimeout(this.timerSilencio)
			if (!this.semEventos) {
				this.falhasEventos++
				this.proximoEventos = Date.now() + this.esperaDosEventos()
			}
			// o polling assume (e cuida do status da conexão e da espera sem app)
			this.mudarModo('polling')
			if (this.ativo && base === this.base) this.agendar(0)
		}
	}
	evento(nome, dados, ctrl) {
		if (this.sse !== ctrl || !this.ativo) return
		let j
		try {
			j = JSON.parse(dados)
		} catch {
			return
		}
		if (nome === 'tempo') {
			if (this.modo !== 'eventos' || !this.ultimo) return
			this.ultimoOk = Date.now()
			this.aoEstado(mesclarTempo(this.ultimo, j))
			return
		}
		if ((nome === 'state' || nome === 'message') && j?.app === 'MixPresenter') {
			if (this.modo !== 'eventos') {
				this.falhasEventos = 0
				this.mudarModo('eventos')
				clearTimeout(this.timer)
			}
			this.receber(j)
		}
	}
	/** Confere a licença sem mexer em nada (caminho inexistente). Repete devagar, mais rápido se estiver bloqueada. */
	sondarLicenca(ms) {
		clearTimeout(this.timerSonda)
		if (!this.ativo) return
		this.timerSonda = setTimeout(async () => {
			if (!this.ativo || this.conectado !== 'ok' || this.licencaNoEstado) return
			const base = this.base
			try {
				const r = await this.buscar(urlComando(base, SONDA_LICENCA, {}, this.pin), {
					signal: AbortSignal.timeout(this.tempoLimite),
				})
				await r.text().catch(() => '')
				if (!this.ativo || base !== this.base) return
				if (r.status === 403) this.mudarLicenca(false)
				else if (r.status !== 401 && r.status !== 503) this.mudarLicenca(true)
			} catch {
				/* sem resposta: o polling cuida da conexão */
			}
			if (this.ativo && base === this.base)
				this.sondarLicenca(this.licenca === false ? this.sondaBloqueada : this.sondaLivre)
		}, ms)
	}
	async comando(caminho, params = {}) {
		if (!this.ativo || this.conectado !== 'ok') return { ok: false, erro: 'sem conexão', status: 0 }
		try {
			const r = await this.buscar(urlComando(this.base, caminho, params, this.pin), {
				// 2.5.0: espera bem mais que os 3 s do app (MixPresenter 1.3.1 descarta o comando que passou disso sem
				// começar): "falhou" só quando não rodou mesmo, e o operador não aperta de novo (TAKE duplo)
				signal: AbortSignal.timeout(Math.max(this.tempoLimite + 1500, 6000)),
			})
			const res = await lerResposta(r)
			this.agendar(20)
			if (r.status === 401 || r.status === 429) this.mudar('pin', `HTTP ${r.status}`)
			else if (r.status === 403 && res.erro === 'licenca') this.mudarLicenca(false)
			else if (r.status !== 503 && !this.licencaNoEstado) this.mudarLicenca(true)
			return res
		} catch (err) {
			return { ok: false, erro: err?.cause?.code || err?.message || String(err), status: 0 }
		}
	}
	/** Leitura (GET) que devolve o JSON como veio, ex.: /api/hotkeys. { status, json } ou { status: 0, erro }. */
	async ler(caminho, params = {}) {
		if (!this.ativo || this.conectado !== 'ok') return { status: 0, erro: 'sem conexão' }
		try {
			const r = await this.buscar(urlComando(this.base, caminho, params, this.pin), {
				signal: AbortSignal.timeout(this.tempoLimite + 1500),
			})
			const json = await r.json().catch(() => null)
			return { status: r.status, json }
		} catch (err) {
			return { status: 0, erro: err?.cause?.code || err?.message || String(err) }
		}
	}
}
