// Modo Proteus do MixPresenter (1.3.0+; backup, lâmpadas e slots na 1.3.1) e NDI das janelas de saída (1.3.1).
// Só leitura do estado e montagem dos parâmetros: sem dependência do Companion (dá para testar sem ele).
import { restante, ligado } from './estado.js'

/** Slots do Proteus com variável (proteus_slot_N) e tecla pronta: o mesmo número das variáveis apresentacao_N. */
export const N_SLOTS = 12

/** Objeto proteus do /api/state (MixPresenter 1.3.0+); null em apps antigos. */
export const proteusDe = (e) => (e?.proteus && typeof e.proteus === 'object' ? e.proteus : null)
/** Modo Proteus ligado (a apresentação é a do Proteus). */
export const proteusLigado = (e) => !!proteusDe(e)?.ligado
/** O app manda os campos da 1.3.1 (lâmpadas do par, fase do backup, slots). */
export const temProteus131 = (e) => {
	const p = proteusDe(e)
	return !!p && ('temBackup' in p || 'principalOk' in p || Array.isArray(p.slots))
}
/** O app manda o NDI das janelas de saída (outputs[].ndi, 1.3.1). */
export const temNdi = (e) =>
	Array.isArray(e?.outputs) && e.outputs.some((x) => !!x && typeof x === 'object' && 'ndi' in x)

/** Fases do backup (backupFase): procurando o principal, seguindo o principal, assumiu o comando. */
export const FASES = [
	{ id: 'procurando', nome: 'Procurando' },
	{ id: 'seguindo', nome: 'Seguindo o principal' },
	{ id: 'assumiu', nome: 'Assumiu' },
]

/** Estado do vídeo do Proteus ('tocando', 'pausado', 'standby', 'segurando', 'vazio'…) -> 'tocando', 'pausado' ou ''. */
export function videoProteus(e) {
	const s = String(proteusDe(e)?.video?.estado ?? '')
		.trim()
		.toLowerCase()
	if (['tocando', 'playing', 'play', 'rodando'].includes(s)) return 'tocando'
	if (['pausado', 'paused', 'pause', 'segurando', 'hold'].includes(s)) return 'pausado'
	return ''
}

/** Slot N do Proteus (número do slot, o mesmo de take&item=N). */
export function slotProteus(e, n) {
	const l = proteusDe(e)?.slots
	return (Array.isArray(l) ? l.find((s) => Number(s?.n) === Number(n)) : null) || null
}

/** Condições dos feedbacks do Proteus (id do feedback -> verdadeiro/falso). o = opções do feedback. */
export function condicaoProteus(e, id, o = {}) {
	const p = proteusDe(e)
	if (!p) return false
	const lig = !!p.ligado
	switch (id) {
		case 'proteus_desligado':
			return !lig
		case 'proteus_conectado':
			return lig && !!p.conectado
		case 'proteus_desconectado':
			return lig && !p.conectado
		case 'proteus_usando_backup':
			return lig && !!p.usandoBackup
		case 'proteus_principal_ok':
			return lig && p.principalOk === true
		case 'proteus_principal_fora':
			return lig && p.principalOk === false
		case 'proteus_tem_backup':
			return lig && !!p.temBackup
		case 'proteus_backup_ok':
			return lig && !!p.temBackup && p.backupOk === true
		case 'proteus_backup_fora':
			return lig && !!p.temBackup && p.backupOk === false
		case 'proteus_backup_fase_e':
			return lig && !!p.temBackup && String(p.backupFase ?? '') === String(o.fase ?? '')
		case 'proteus_troca_automatica':
			return lig && p.trocaAutomatica === true
		case 'proteus_slot_no_ar':
			return lig && slotProteus(e, o.n)?.estado === 'no_ar'
		case 'proteus_slot_standby':
			return lig && slotProteus(e, o.n)?.estado === 'standby'
		case 'proteus_slot_vazio':
			return lig && Array.isArray(p.slots) && !slotProteus(e, o.n)
		case 'proteus_video_tocando':
			return lig && videoProteus(e) === 'tocando'
		case 'proteus_video_pausado':
			return lig && videoProteus(e) === 'pausado'
		default:
			return false
	}
}

/** NDI da janela de saída do barramento: true/false, ou null se o app não manda (anterior à 1.3.1). */
export function ndiDaJanela(e, bus) {
	const x = Array.isArray(e?.outputs) ? e.outputs.find((y) => y?.bus === bus) : null
	return x && 'ndi' in x ? ligado(x.ndi) : null
}

/** Textos do estado do vídeo do Proteus (o que vier diferente aparece como veio). */
const ESTADOS_VIDEO = { tocando: 'tocando', pausado: 'pausado', standby: 'standby', segurando: 'segurando', vazio: '' }

/**
 * Valores das variáveis do Proteus (vazias sem o objeto proteus, ou seja, apps anteriores à 1.3.0).
 * t = tradutor da conexão; n = quantidade de variáveis proteus_slot_N.
 */
export function variaveisProteus(e, t = (s) => s, n = N_SLOTS) {
	const p = proteusDe(e)
	const m = {}
	const sn = (b) => (p ? t(b ? 'Sim' : 'Não') : '')
	const tem = (k) => !!p && k in p
	const lig = !!p?.ligado
	m.proteus_ligado = sn(lig)
	m.proteus_conexao = !p ? '' : !lig ? t('Desligado') : p.conectado ? t('Conectado') : t('Procurando')
	m.proteus_comando = p ? String(p.ativoNome || p.ativo || '') : ''
	m.proteus_principal = p ? String(p.principalNome || p.escolhido || '') : ''
	m.proteus_backup = p ? String(p.backupNome || p.backup || '') : ''
	m.proteus_usando_backup = sn(lig && p.usandoBackup)
	m.proteus_principal_ok = tem('principalOk') ? sn(p.principalOk === true) : ''
	m.proteus_backup_ok = tem('backupOk') && p.temBackup !== false ? sn(p.backupOk === true) : ''
	const F = FASES.find((x) => x.id === p?.backupFase)
	m.proteus_backup_fase = !p?.temBackup ? '' : F ? t(F.nome) : p.backupFase ? String(p.backupFase) : t('Pareado')
	m.proteus_troca_auto = tem('trocaAutomatica') ? t(p.trocaAutomatica ? 'Ligada' : 'Desligada') : ''
	m.proteus_apresentacao = lig ? String(p.apresentacao || '') : ''
	m.proteus_slide = lig ? String(p.slide || '') || '--' : ''
	const v = lig && p.video && typeof p.video === 'object' ? p.video : null
	const est = String(v?.estado ?? '')
		.trim()
		.toLowerCase()
	const temVideo = !!v && (est !== '' && est !== 'vazio' ? true : !!v.nome)
	m.proteus_video_estado = !v ? '' : est in ESTADOS_VIDEO ? (ESTADOS_VIDEO[est] ? t(ESTADOS_VIDEO[est]) : '') : est
	m.proteus_video_nome = temVideo ? String(v.nome || '') : ''
	m.proteus_video_restante = !p ? '' : temVideo && v.restante != null ? restante(v.restante) : '--:--'
	for (let i = 1; i <= n; i++) m[`proteus_slot_${i}`] = lig ? slotProteus(e, i)?.nome || '' : ''
	return m
}

/**
 * Comandos do Proteus mais usados (cmd= de /api/proteus, a mesma API do Proteus).
 * item: take precisa de lista=apresentacao&item=N; numero: slide_ir precisa de numero=N.
 */
export const PROTEUS_CMDS = [
	{ id: 'take', nome: 'Pôr no ar a apresentação N (take)', item: true },
	{ id: 'slide_proximo', nome: 'Próximo slide' },
	{ id: 'slide_anterior', nome: 'Slide anterior' },
	{ id: 'slide_ir', nome: 'Ir para o slide N', numero: true },
	{ id: 'apresentacao_tirar', nome: 'Tirar a apresentação do ar' },
	{ id: 'preto', nome: 'Preto (tela preta)' },
	{ id: 'logo', nome: 'Logo' },
	{ id: 'kv', nome: 'KV' },
	{ id: 'freeze', nome: 'FREEZE' },
	{ id: 'play', nome: 'Vídeo: Play' },
	{ id: 'pause', nome: 'Vídeo: Pause' },
	{ id: 'play_pause', nome: 'Vídeo: Play/Pause' },
	{ id: 'stop', nome: 'Vídeo: Stop' },
	{ id: 'reiniciar', nome: 'Vídeo: reiniciar' },
	{ id: 'midia_proximo', nome: 'Próxima mídia' },
	{ id: 'midia_anterior', nome: 'Mídia anterior' },
	{ id: 'loop', nome: 'Vídeo: loop' },
	{ id: 'mudo', nome: 'Mudo' },
	{ id: 'pasta_proxima', nome: 'Próxima pasta' },
	{ id: 'pasta_anterior', nome: 'Pasta anterior' },
	{ id: 'playlist_tocar', nome: 'Playlist: tocar' },
	{ id: 'playlist_pausar', nome: 'Playlist: pausar' },
	{ id: 'playlist_proximo', nome: 'Playlist: próximo item' },
	{ id: 'playlist_anterior', nome: 'Playlist: item anterior' },
	{ id: 'fade', nome: 'Fade' },
	{ id: 'operador_mostrar', nome: 'Mostrar a tela do operador' },
]

/** Parâmetros de /api/proteus a partir das opções da ação "Proteus: comando" (null = sem comando). */
export function paramsProteus(o) {
	const cmd = String(o?.cmd ?? '').trim()
	if (!cmd) return null
	if (cmd === 'take') return { cmd, lista: 'apresentacao', item: Math.max(1, Math.round(Number(o.item) || 1)) }
	if (cmd === 'slide_ir') return { cmd, numero: Math.max(1, Math.round(Number(o.numero) || 1)) }
	return { cmd }
}

/** Ação do backup (/api/proteus/backup?acao=): 'assumir' (o backup assume agora) ou 'voltar' (ao principal). */
export const acaoBackup = (a) => (a === 'voltar' ? 'voltar' : 'assumir')

// ---------------------------------------------------------------- Mix | Proteus (módulo 2.6.1, MixPresenter 1.3.1)
/** De onde vem a entrada Apresentação (pres.origem): 'mix', 'proteus' ou '' (app sem o seletor). */
export function origemPres(e) {
	const o = e?.pres?.origem
	return o === 'mix' || o === 'proteus' ? o : ''
}
/** O app manda pres.origem (1.3.1 com o seletor Mix | Proteus). */
export const temOrigem = (e) => origemPres(e) !== ''
/** Tem um Proteus escolhido no app (sem ele o seletor não aparece e a Apresentação é sempre a do Mix). */
export const origemDisponivel = (e) => temOrigem(e) && !!e.pres.proteusDisponivel
/** Parâmetro o= de /api/pres/origem: 'mix', 'proteus' ou 'toggle'. */
export const paramOrigem = (o) => (o === 'mix' || o === 'proteus' ? o : 'toggle')
/** Condições dos feedbacks do seletor (id do feedback -> verdadeiro/falso). */
export function condicaoOrigem(e, id) {
	if (!temOrigem(e)) return false
	switch (id) {
		case 'pres_origem_proteus':
			return origemPres(e) === 'proteus'
		case 'pres_origem_mix':
			return origemDisponivel(e) && origemPres(e) === 'mix'
		case 'pres_origem_indisponivel':
			return !origemDisponivel(e)
		default:
			return false
	}
}
/** Variável pres_origem: 'Mix' / 'Proteus' (vazia em app sem o seletor). */
export const variavelOrigem = (e) => ({ mix: 'Mix', proteus: 'Proteus', '': '' })[origemPres(e)]
