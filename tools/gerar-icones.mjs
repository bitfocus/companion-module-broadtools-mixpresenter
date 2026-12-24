// Regenera src/icones.js só com os pares ícone|cor que os presets usam (nos dois estilos e em todos os estados).
// O desenho de cada ícone é a versão branca que já está em src/icones.js (traço Lucide/GhostPlayer, 96 px);
// as outras cores são tingidas a partir dela, então o desenho não muda.
// Uso (numa pasta com `npm i @resvg/resvg-js`):
//   node tools/gerar-icones.mjs <pasta node_modules com @resvg/resvg-js>
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SAIDA = path.join(RAIZ, 'src', 'icones.js')
const [, , NM] = process.argv
if (!NM) throw new Error('uso: node tools/gerar-icones.mjs <node_modules com @resvg/resvg-js>')
const require = createRequire(path.join(path.resolve(NM), 'x.js'))
const { Resvg } = require('@resvg/resvg-js')

const { ICONES } = await import(new URL('../src/icones.js', import.meta.url))
const { iconesUsados } = await import(new URL('../src/visual.js', import.meta.url))
const { montarPresets } = await import(new URL('../src/presets.js', import.meta.url))
montarPresets({ label: 'MixPresenter' })
const USADOS = iconesUsados()

const png = (svg) => new Resvg(svg, { fitTo: { mode: 'width', value: 96 } }).render().asPng().toString('base64')
const tingir = (b64, cor) =>
	png(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="96" height="96" viewBox="0 0 96 96">
<defs><filter id="f" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feFlood flood-color="${cor}"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>
<image width="96" height="96" xlink:href="data:image/png;base64,${b64}" filter="url(#f)"/></svg>`)

const out = {}
// a versão branca de todos os ícones fica sempre (é o desenho de origem)
for (const k of Object.keys(ICONES)) if (k.endsWith('|#FFFFFF')) out[k] = ICONES[k]
for (const k of USADOS.sort()) {
	const [nome, cor] = k.split('|')
	const branco = ICONES[`${nome}|#FFFFFF`]
	if (!branco) throw new Error(`sem a versão branca de ${nome}`)
	if (!out[k]) out[k] = tingir(branco, cor)
}
const nomes = [...new Set(Object.keys(out).map((k) => k.split('|')[0]))]
fs.writeFileSync(
	SAIDA,
	'// Gerado por tools/gerar-icones.mjs (PNG 96 px, chave "nome|#COR"). Não editar à mão.\nexport const ICONES = ' +
		JSON.stringify(out) +
		'\n',
)
console.log('ícones:', nomes.length, 'entradas:', Object.keys(out).length, 'tamanho:', fs.statSync(SAIDA).size)
