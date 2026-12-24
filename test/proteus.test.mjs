// Módulo 2.6.0: leitura do Proteus (MixPresenter 1.3.0 / 1.3.1) e NDI das janelas, só com as funções puras
// (sem o Companion: este arquivo roda sem node_modules).
import test from 'node:test'
import assert from 'node:assert/strict'
import {
	N_SLOTS,
	FASES,
	PROTEUS_CMDS,
	proteusDe,
	proteusLigado,
	temProteus131,
	temNdi,
	videoProteus,
	slotProteus,
	condicaoProteus,
	ndiDaJanela,
	variaveisProteus,
	paramsProteus,
	acaoBackup,
	origemPres,
	temOrigem,
	origemDisponivel,
	paramOrigem,
	condicaoOrigem,
	variavelOrigem,
} from '../src/proteus.js'
import { versaoDoComando, VERSAO_RECURSO } from '../src/estado.js'
import { tradutor, temTraducao } from '../src/i18n.js'

const PROTEUS = {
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
const E131 = {
	app: 'MixPresenter',
	version: '1.3.1',
	outputs: [
		{ bus: 'pgm', on: true, screen: 2, ndi: true },
		{ bus: 'preview', on: false, screen: '', ndi: false },
		{ bus: 'retorno', on: false, screen: 1, ndi: '1' },
	],
	proteus: PROTEUS,
}
// MixPresenter 1.3.0: objeto proteus sem os campos da 1.3.1, janelas sem NDI
const E130 = {
	app: 'MixPresenter',
	version: '1.3.0',
	outputs: [{ bus: 'pgm', on: true, screen: 2 }],
	proteus: {
		ligado: true,
		escolhido: '10.0.0.5:5600',
		backup: '',
		ativo: '10.0.0.5:5600',
		usandoBackup: false,
		conectado: false,
		slide: '',
		apresentacao: '',
		video: { estado: 'vazio', nome: '', restante: 0 },
	},
}
const E12 = { app: 'MixPresenter', version: '1.2.0', outputs: [{ bus: 'pgm', on: true, screen: 2 }] }
const com = (p) => ({ ...E131, proteus: { ...PROTEUS, ...p } })

test('Proteus: recursos (1.3.0, 1.3.1, NDI) e apps antigos', () => {
	assert.equal(proteusDe(E12), null)
	assert.equal(proteusDe({ proteus: true }), null, 'só objeto')
	assert.equal(proteusLigado(E131), true)
	assert.equal(proteusLigado(com({ ligado: false })), false)
	assert.equal(temProteus131(E131), true)
	assert.equal(temProteus131(E130), false)
	assert.equal(temProteus131(E12), false)
	assert.equal(temNdi(E131), true)
	assert.equal(temNdi(E130), false)
	assert.equal(temNdi({}), false)
	assert.equal(VERSAO_RECURSO.proteus, '1.3')
	assert.equal(VERSAO_RECURSO.proteus131, '1.3.1')
	assert.equal(VERSAO_RECURSO.ndi, '1.3.1')
})

test('Proteus: versão dos comandos novos (log "atualize o MixPresenter")', () => {
	assert.equal(versaoDoComando('proteus/backup'), '1.3.1')
	assert.equal(versaoDoComando('ndi'), '1.3.1')
	assert.equal(versaoDoComando('proteus'), '1.3.0')
	assert.equal(versaoDoComando('notas_maior'), '1.3.0')
	assert.equal(versaoDoComando('led'), '1.2.0')
	assert.equal(versaoDoComando('lr/aviso'), '1.1.0')
})

test('Proteus: vídeo (tolerante), slots e NDI das janelas', () => {
	assert.equal(videoProteus(E131), 'tocando')
	assert.equal(videoProteus(com({ video: { estado: 'Playing' } })), 'tocando')
	assert.equal(videoProteus(com({ video: { estado: 'pausado' } })), 'pausado')
	assert.equal(videoProteus(com({ video: { estado: 'segurando' } })), 'pausado')
	assert.equal(videoProteus(com({ video: { estado: 'standby' } })), '')
	assert.equal(videoProteus(com({ video: null })), '')
	assert.equal(videoProteus(E12), '')
	assert.equal(slotProteus(E131, 2).nome, 'Roadmap 2027')
	assert.equal(slotProteus(E131, '4').nome, 'Q&A', 'número do slot, não a posição')
	assert.equal(slotProteus(E131, 3), null)
	assert.equal(slotProteus(E130, 1), null)
	assert.equal(ndiDaJanela(E131, 'pgm'), true)
	assert.equal(ndiDaJanela(E131, 'preview'), false)
	assert.equal(ndiDaJanela(E131, 'retorno'), true, '"1" = ligado')
	assert.equal(ndiDaJanela(E130, 'pgm'), null, 'app sem NDI: null')
	assert.equal(ndiDaJanela(E130, 'retorno'), null)
})

test('Proteus: condições dos feedbacks', () => {
	const c = (e, id, o) => condicaoProteus(e, id, o)
	// conectado, no principal, backup seguindo
	assert.equal(c(E131, 'proteus_conectado'), true)
	assert.equal(c(E131, 'proteus_desconectado'), false)
	assert.equal(c(E131, 'proteus_desligado'), false)
	assert.equal(c(E131, 'proteus_usando_backup'), false)
	assert.equal(c(E131, 'proteus_principal_ok'), true)
	assert.equal(c(E131, 'proteus_principal_fora'), false)
	assert.equal(c(E131, 'proteus_tem_backup'), true)
	assert.equal(c(E131, 'proteus_backup_ok'), true)
	assert.equal(c(E131, 'proteus_backup_fora'), false)
	assert.equal(c(E131, 'proteus_backup_fase_e', { fase: 'seguindo' }), true)
	assert.equal(c(E131, 'proteus_backup_fase_e', { fase: 'assumiu' }), false)
	assert.equal(c(E131, 'proteus_troca_automatica'), true)
	assert.equal(c(E131, 'proteus_slot_no_ar', { n: 1 }), true)
	assert.equal(c(E131, 'proteus_slot_no_ar', { n: 2 }), false)
	assert.equal(c(E131, 'proteus_slot_standby', { n: 2 }), true)
	assert.equal(c(E131, 'proteus_slot_vazio', { n: 3 }), true)
	assert.equal(c(E131, 'proteus_slot_vazio', { n: 4 }), false)
	assert.equal(c(E131, 'proteus_video_tocando'), true)
	assert.equal(c(E131, 'proteus_video_pausado'), false)
	assert.equal(c(E131, 'nao_existe'), false)
	// queda do principal: o backup assumiu
	const queda = com({ principalOk: false, usandoBackup: true, backupFase: 'assumiu', ativo: PROTEUS.backup })
	assert.equal(c(queda, 'proteus_principal_fora'), true)
	assert.equal(c(queda, 'proteus_usando_backup'), true)
	assert.equal(c(queda, 'proteus_backup_fase_e', { fase: 'assumiu' }), true)
	// backup fora / sem backup
	assert.equal(c(com({ backupOk: false }), 'proteus_backup_fora'), true)
	assert.equal(c(com({ backupOk: false, temBackup: false }), 'proteus_backup_fora'), false, 'sem backup: nada')
	assert.equal(c(com({ temBackup: false }), 'proteus_tem_backup'), false)
	// procurando
	assert.equal(c(com({ conectado: false }), 'proteus_desconectado'), true)
	assert.equal(c(com({ conectado: false }), 'proteus_conectado'), false)
	// modo Proteus desligado: só "desligado"
	const off = com({ ligado: false, conectado: false, principalOk: false })
	assert.equal(c(off, 'proteus_desligado'), true)
	for (const id of ['proteus_desconectado', 'proteus_principal_fora', 'proteus_video_tocando', 'proteus_conectado'])
		assert.equal(c(off, id), false, id)
	assert.equal(c(off, 'proteus_slot_no_ar', { n: 1 }), false)
	// 1.3.0 (sem os campos novos): nada de "principal fora"; 1.2: nada aceso
	assert.equal(c(E130, 'proteus_principal_fora'), false)
	assert.equal(c(E130, 'proteus_backup_fora'), false)
	assert.equal(c(E130, 'proteus_slot_vazio', { n: 1 }), false)
	assert.equal(c(E130, 'proteus_desconectado'), true)
	for (const id of ['proteus_desligado', 'proteus_desconectado', 'proteus_conectado']) assert.equal(c(E12, id), false)
	assert.equal(c(null, 'proteus_desligado'), false)
})

test('Proteus: variáveis (português, English e apps antigos)', () => {
	const v = variaveisProteus(E131, tradutor({}), N_SLOTS)
	assert.equal(v.proteus_ligado, 'Sim')
	assert.equal(v.proteus_conexao, 'Conectado')
	assert.equal(v.proteus_comando, 'PROTEUS-A')
	assert.equal(v.proteus_principal, 'PROTEUS-A')
	assert.equal(v.proteus_backup, 'PROTEUS-B')
	assert.equal(v.proteus_usando_backup, 'Não')
	assert.equal(v.proteus_principal_ok, 'Sim')
	assert.equal(v.proteus_backup_ok, 'Sim')
	assert.equal(v.proteus_backup_fase, 'Seguindo o principal')
	assert.equal(v.proteus_troca_auto, 'Ligada')
	assert.equal(v.proteus_apresentacao, 'Keynote CEO')
	assert.equal(v.proteus_slide, '3/12')
	assert.equal(v.proteus_video_estado, 'tocando')
	assert.equal(v.proteus_video_nome, 'Teaser')
	assert.equal(v.proteus_video_restante, '-01:23')
	assert.equal(v.proteus_slot_1, 'Keynote CEO')
	assert.equal(v.proteus_slot_2, 'Roadmap 2027')
	assert.equal(v.proteus_slot_3, '')
	assert.equal(v.proteus_slot_4, 'Q&A')
	assert.equal(Object.keys(v).filter((k) => k.startsWith('proteus_slot_')).length, N_SLOTS)
	const en = variaveisProteus(
		com({ conectado: false, usandoBackup: true, backupFase: 'assumiu' }),
		tradutor({ idioma: 'en' }),
	)
	assert.equal(en.proteus_conexao, 'Searching')
	assert.equal(en.proteus_usando_backup, 'Yes')
	assert.equal(en.proteus_backup_fase, 'Took over')
	assert.equal(en.proteus_video_estado, 'playing')
	// sem nomes: o IP; fase vazia com backup = "Pareado"; sem backup = vazio
	const ip = variaveisProteus(com({ principalNome: '', ativoNome: '', backupFase: '' }))
	assert.equal(ip.proteus_principal, '192.168.0.20:5600')
	assert.equal(ip.proteus_comando, '192.168.0.20:5600')
	assert.equal(ip.proteus_backup_fase, 'Pareado')
	assert.equal(variaveisProteus(com({ temBackup: false, backup: '', backupNome: '' })).proteus_backup_fase, '')
	// modo Proteus desligado
	const off = variaveisProteus(com({ ligado: false }))
	assert.equal(off.proteus_ligado, 'Não')
	assert.equal(off.proteus_conexao, 'Desligado')
	assert.equal(off.proteus_slide, '')
	assert.equal(off.proteus_slot_1, '')
	// 1.3.0: sem os campos da 1.3.1 (vazios) e sem vídeo
	const v130 = variaveisProteus(E130)
	assert.equal(v130.proteus_conexao, 'Procurando')
	assert.equal(v130.proteus_principal_ok, '')
	assert.equal(v130.proteus_backup_ok, '')
	assert.equal(v130.proteus_troca_auto, '')
	assert.equal(v130.proteus_slide, '--')
	assert.equal(v130.proteus_video_estado, '')
	assert.equal(v130.proteus_video_restante, '--:--')
	assert.equal(v130.proteus_principal, '10.0.0.5:5600')
	// app sem Proteus: tudo vazio
	for (const [k, x] of Object.entries(variaveisProteus(E12))) assert.equal(x, '', k)
	for (const [k, x] of Object.entries(variaveisProteus(null))) assert.equal(x, '', k)
})

test('Proteus: parâmetros dos comandos', () => {
	assert.deepEqual(paramsProteus({ cmd: 'preto', item: 3, numero: 9 }), { cmd: 'preto' })
	assert.deepEqual(paramsProteus({ cmd: 'take', item: 3 }), { cmd: 'take', lista: 'apresentacao', item: 3 })
	assert.deepEqual(paramsProteus({ cmd: 'take' }), { cmd: 'take', lista: 'apresentacao', item: 1 })
	assert.deepEqual(paramsProteus({ cmd: 'slide_ir', numero: '7' }), { cmd: 'slide_ir', numero: 7 })
	assert.deepEqual(paramsProteus({ cmd: ' pasta_proxima ' }), { cmd: 'pasta_proxima' }, 'comando digitado')
	assert.equal(paramsProteus({ cmd: '' }), null)
	assert.equal(paramsProteus({}), null)
	assert.equal(acaoBackup('voltar'), 'voltar')
	assert.equal(acaoBackup('assumir'), 'assumir')
	assert.equal(acaoBackup(undefined), 'assumir')
	const ids = PROTEUS_CMDS.map((C) => C.id)
	assert.equal(new Set(ids).size, ids.length)
	for (const id of ['take', 'slide_proximo', 'slide_anterior', 'slide_ir', 'apresentacao_tirar', 'preto', 'play_pause'])
		assert.ok(ids.includes(id), id)
})

test('2.6.1: seletor Mix | Proteus da entrada Apresentação', () => {
	const pres = (p) => ({ ...E131, pres: p })
	const pt = pres({ origem: 'proteus', proteusDisponivel: true })
	const mix = pres({ origem: 'mix', proteusDisponivel: true })
	const sem = pres({ origem: 'mix', proteusDisponivel: false })
	assert.equal(origemPres(pt), 'proteus')
	assert.equal(origemPres(mix), 'mix')
	assert.equal(origemPres(pres({ origem: 'outra' })), '')
	assert.equal(origemPres(E12), '')
	assert.equal(temOrigem(E131), false, '1.3.1 sem o seletor (antes desta versão)')
	assert.equal(temOrigem(sem), true)
	assert.equal(origemDisponivel(sem), false)
	assert.equal(origemDisponivel(mix), true)
	assert.equal(condicaoOrigem(pt, 'pres_origem_proteus'), true)
	assert.equal(condicaoOrigem(pt, 'pres_origem_mix'), false)
	assert.equal(condicaoOrigem(mix, 'pres_origem_mix'), true)
	assert.equal(condicaoOrigem(mix, 'pres_origem_proteus'), false)
	assert.equal(condicaoOrigem(sem, 'pres_origem_mix'), false, 'sem Proteus: o Mix não acende')
	assert.equal(condicaoOrigem(sem, 'pres_origem_indisponivel'), true)
	assert.equal(condicaoOrigem(mix, 'pres_origem_indisponivel'), false)
	assert.equal(condicaoOrigem(E12, 'pres_origem_indisponivel'), false, 'app antigo: só "Requer 1.3.1"')
	assert.equal(condicaoOrigem(null, 'pres_origem_proteus'), false)
	assert.equal(variavelOrigem(pt), 'Proteus')
	assert.equal(variavelOrigem(mix), 'Mix')
	assert.equal(variavelOrigem(E12), '')
	assert.equal(paramOrigem('mix'), 'mix')
	assert.equal(paramOrigem('proteus'), 'proteus')
	assert.equal(paramOrigem(undefined), 'toggle')
	assert.equal(paramOrigem('toggle'), 'toggle')
	assert.equal(versaoDoComando('pres/origem'), '1.3.1')
	assert.equal(VERSAO_RECURSO.origem, '1.3.1')
})

test('Proteus: todos os nomes dos comandos e das fases têm tradução', () => {
	const pt = (s) => /[^\x00-\x7f]|\b(de|do|da|a|o)\b/i.test(s)
	const faltam = [...PROTEUS_CMDS, ...FASES].map((x) => x.nome).filter((s) => pt(s) && !temTraducao(s))
	assert.deepEqual(faltam, [])
	for (const s of ['Pareado', 'tocando', 'pausado', 'segurando', 'Procurando', 'Conectado', 'Desligado'])
		assert.ok(temTraducao(s), s)
})
