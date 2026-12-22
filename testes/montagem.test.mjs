// Regras da montagem: nada atravessa nada, nada sai da sala, ninguém muda de tamanho.
import { buildSync } from 'esbuild'
const { outputFiles: [o] } = buildSync({ entryPoints: [new URL('../src/montagem.ts', import.meta.url).pathname], bundle: true, format: 'esm', write: false }), M = await import('data:text/javascript;base64,' + Buffer.from(o.text).toString('base64'))
let ok = 0, mal = 0; const passa = (n, c, x = '') => { c ? ok++ : (mal++, console.log('  FALHOU:', n, x)) }
let s = 7; const R = (n = 1) => { s = (s * 16807) % 2147483647; return s / 2147483647 * n }, um = l => l[Math.floor(R(l.length))]
const FORMAS = [['portas', 90, 58], ['gavetas', 90, 58], ['pia', 90, 58], ['aereo', 70, 35], ['torre', 226, 60], ['alto', 240, 58], ['nicho', 38, 26], ['rack', 42, 40], ['mesa', 75, 60], ['ilha', 91, 80]]
const peca = (id, f = um(FORMAS), l = 40 + Math.round(R(12)) * 10) => ({ id, nome: id, forma: f[0], l, a: f[1], p: f[2], cobranca: 'metro', base: 1, preco: 1, opcional: false, escolhido: true })
const sala = (itens, parede = 460, lateral = 380) => ({ id: 'a', nome: 'x', parede, lateral, porta: '', tampo: '', itens })
{ const a = sala([peca('a', FORMAS[0], 80), peca('b', FORMAS[0], 60), peca('c', FORMAS[0], 100)]), L = M.lugares(a); passa('sem posição salva: fila centralizada no fundo', L.a.x === 110 && L.b.x === 190 && L.c.x === 250, JSON.stringify(L))
  const I = M.fixar(a.itens, L); let r = M.encaixar(a, I, L, 'a', { lado: 'fundo', x: 353, y: 0 }); passa('encosta no vizinho perto', r.ok && r.L.a.x === 350, JSON.stringify(r)); r = M.encaixar(a, I, L, 'a', { lado: 'esq', x: 4, y: 0 }); passa('vai pra parede esquerda e gruda no canto', r.ok && r.L.a.lado === 'esq' && r.L.a.x === 0)
  r = M.encaixar(a, I, L, 'a', { lado: 'meio', x: 200, z: 260, y: 0, g: 90 }); passa('fica solto no meio, girado', r.ok && r.L.a.g === 90) }
{ const a = sala([peca('a', FORMAS[0], 100), peca('b', FORMAS[0], 100), peca('c', FORMAS[0], 100)], 300), L = M.lugares(a), r = M.encaixar(a, a.itens, L, 'a', { lado: 'fundo', x: 170, y: 0 }); passa('parede cheia: troca a ordem', r.ok && r.L.b.x === 0 && r.L.c.x + r.L.a.x === 300, JSON.stringify(r.L))
  a.itens[0].l = 140; const n = M.medir(a, a.itens, L, 'a'); passa('aumentou e não cabe: avisa', M.problemas(a, a.itens, n).length > 0); a.parede = 340; const m = M.medir(a, a.itens, L, 'a'); passa('aumentou e cabe: empurra', M.problemas(a, a.itens, m).length === 0 && m.b.x === 140 && m.c.x === 240, JSON.stringify(m)) }
{ const a = sala([peca('p', ['painel', 135, 6], 200), peca('r', ['rack', 42, 40], 200)]); a.itens[0].pos = { lado: 'fundo', x: 100, y: 55 }; const L = M.lugares({ ...a, itens: a.itens.map(i => ({ ...i })) }); L.r = { lado: 'fundo', x: 100, y: 20 }; passa('rack fica na frente do painel', M.problemas(a, a.itens, L).length === 0) }
let aceitos = 0, recusas = 0
for (let v = 0; v < 400; v++) {
  const a = sala([], 260 + Math.round(R(30)) * 10, 240 + Math.round(R(20)) * 10); let L = {}
  for (let k = 0; k < 2 + R(8); k++) { const i = peca('m' + k), g = M.vaga(a, a.itens, L, i), itens = [...a.itens, i], T = { ...L, [i.id]: g }; if (M.problemas(a, itens, T).length) continue; a.itens = itens; L = T }
  if (!a.itens.length) continue; const w = JSON.stringify(a.itens.map(i => i.l))
  for (let k = 0; k < 25; k++) { const i = um(a.itens), lado = um(M.pendura(i) ? ['fundo', 'esq', 'dir'] : ['fundo', 'esq', 'dir', 'meio']), r = M.encaixar(a, a.itens, L, i.id, { lado, x: R(a.parede + 100) - 50, y: R(260), z: R(400), g: um([0, 90, 180, 270]) }); if (!r.ok) { recusas++; continue } aceitos++
    const p = M.problemas(a, a.itens, r.L); if (p.length) { passa('móvel atravessou outro ou saiu da sala', false, JSON.stringify({ a, L, i: i.id, r })); v = 1e9; break } L = r.L }
  if (JSON.stringify(a.itens.map(i => i.l)) !== w) passa('medida mudou sozinha', false)
}
passa(`${aceitos} movimentos aleatórios sem atravessar`, aceitos > 3000); console.log(`montagem: ${ok} passaram, ${mal} falharam (${aceitos} movimentos aceitos, ${recusas} recusados)`); process.exit(mal ? 1 : 0)
