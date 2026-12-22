import { fileira, posicoes, type Ambiente, type Escolhas, type Item, type Lado, type Lugar } from './conta'
// Regras de lugar: onde cada móvel fica, o que encosta em quê e o que não cabe. Só conta, sem desenho.
export type Lugares = Record<string, Lugar>
export const LADOS: Record<Lado, string> = { fundo: 'Fundo', esq: 'Esquerda', dir: 'Direita', meio: 'Solto' }
export const TETO = 270, LATERAL = 380
export const temCorpo = (i: Item) => fileira(i.forma, i.a) !== 'nada'
/** Vai preso na parede e pode subir e descer. */
export const pendura = (i: Item) => fileira(i.forma, i.a) === 'cima' || i.forma === 'rack'
export const alturaPadrao = (i: Item) => i.forma === 'aereo' || (i.forma === 'nicho' && i.a < 120) ? 150 : i.forma === 'painel' ? 55 : i.forma === 'rack' ? 20 : 0
export const comprimento = (a: Ambiente, l: Lado) => l === 'fundo' ? a.parede : a.lateral ?? LATERAL
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

interface Caixa { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export function caixa(a: Ambiente, i: Item, g: Lugar): Caixa {
  const y = { y0: g.y, y1: g.y + i.a }
  if (g.lado === 'fundo') return { x0: g.x, x1: g.x + i.l, z0: 0, z1: i.p, ...y }
  if (g.lado === 'esq') return { x0: 0, x1: i.p, z0: g.x, z1: g.x + i.l, ...y }
  if (g.lado === 'dir') return { x0: a.parede - i.p, x1: a.parede, z0: g.x, z1: g.x + i.l, ...y }
  const [w, d] = (g.g ?? 0) % 180 ? [i.p, i.l] : [i.l, i.p]; return { x0: g.x - w / 2, x1: g.x + w / 2, z0: (g.z ?? 0) - d / 2, z1: (g.z ?? 0) + d / 2, ...y }
}
const F = .5, cruza = (p: Caixa, q: Caixa) => p.x0 < q.x1 - F && q.x0 < p.x1 - F && p.y0 < q.y1 - F && q.y0 < p.y1 - F && p.z0 < q.z1 - F && q.z0 < p.z1 - F
const junto = (a: Item, b: Item) => (a.forma === 'painel') !== (b.forma === 'painel') // painel é fundo de parede: rack e nicho ficam na frente dele
export const dentro = (a: Ambiente, i: Item, g: Lugar) => { const c = caixa(a, i, g); return c.x0 >= -F && c.x1 <= a.parede + F && c.z0 >= -F && c.z1 <= (a.lateral ?? LATERAL) + F && c.y0 >= -F && c.y1 <= TETO + 50 }
const livre = (a: Ambiente, itens: Item[], L: Lugares, i: Item, g: Lugar) => { if (!dentro(a, i, g)) return false; const c = caixa(a, i, g); return itens.every(k => k.id === i.id || !L[k.id] || junto(i, k) || !cruza(c, caixa(a, k, L[k.id]))) }

/** Lugar de cada móvel. Proposta antiga, sem posição salva, continua encostada em fila no fundo. */
export function lugares(a: Ambiente, e: Escolhas = {}): Lugares {
  const L: Lugares = {}, corpo = a.itens.filter(temCorpo), sem = corpo.filter(i => !(e.lugar?.[i.id] ?? i.pos)); for (const i of corpo) { const g = e.lugar?.[i.id] ?? i.pos; if (g) L[i.id] = g }
  if (sem.length === corpo.length) { const P = posicoes(corpo), o = Math.max(0, Math.round((a.parede - P.largura) / 2)); for (const i of corpo) L[i.id] = i.forma === 'ilha' ? { lado: 'meio', x: a.parede / 2, z: Math.min(230, (a.lateral ?? LATERAL) - i.p / 2), y: 0, g: 0 } : { lado: 'fundo', x: o + P.x[i.id], y: alturaPadrao(i) } }
  else for (const i of sem) L[i.id] = vaga(a, corpo, L, i)
  return L
}
/** Primeiro lugar em que o móvel cabe: fundo, depois as laterais, depois o meio da sala. */
export function vaga(a: Ambiente, itens: Item[], L: Lugares, i: Item): Lugar {
  const y = alturaPadrao(i), n = itens.filter(k => k.id !== i.id && L[k.id])
  if (i.forma !== 'ilha') for (const lado of ['fundo', 'esq', 'dir'] as const) { const xs = new Set([0]); for (const k of n) { const c = caixa(a, k, L[k.id]); xs.add(lado === 'fundo' ? c.x1 : c.z1) } for (const x of [...xs].sort((p, q) => p - q)) { const g = { lado, x, y }; if (livre(a, itens, L, i, g)) return g } }
  const meio = (x: number, z: number): Lugar => ({ lado: 'meio', x, z, y: 0, g: 0 }), W = a.parede, D = a.lateral ?? LATERAL
  if (!pendura(i)) for (let z = Math.min(230, D - i.p / 2); z <= D - i.p / 2; z += 20) for (const x of [W / 2, i.l / 2 + 70, W - i.l / 2 - 70]) if (livre(a, itens, L, i, meio(x, z))) return meio(x, z)
  return i.forma === 'ilha' ? meio(W / 2, Math.min(230, D - i.p / 2)) : { lado: 'fundo', x: Math.max(0, W - i.l), y }
}
const ima = (v: number, alvos: number[], perto: number) => { let m = v, d = perto; for (const t of alvos) if (Math.abs(t - v) < d) { d = Math.abs(t - v); m = t } return m }
/** Abre espaço na parede: quem está de cada lado anda só o necessário. Devolve null se não couber. */
function abrir(a: Ambiente, itens: Item[], L: Lugares, i: Item, g: Lugar): Lugares | null {
  const C = comprimento(a, g.lado), viz = itens.filter(k => k.id !== i.id && L[k.id]?.lado === g.lado && !junto(i, k)), c = g.x + i.l / 2, meio = (k: Item) => L[k.id].x + k.l / 2, alt = (p: { y: number; a: number }, q: { y: number; a: number }) => p.y < q.y + q.a - F && q.y < p.y + p.a - F
  const E = viz.filter(k => meio(k) < c).sort((p, q) => L[q.id].x + q.l - L[p.id].x - p.l), D = viz.filter(k => meio(k) >= c).sort((p, q) => L[p.id].x - L[q.id].x), faixa = viz.filter(k => alt({ y: g.y, a: i.a }, { y: L[k.id].y, a: k.a }))
  const fimE = Math.max(0, ...faixa.filter(k => E.includes(k)).map(k => L[k.id].x + k.l)), iniD = Math.min(C, ...faixa.filter(k => D.includes(k)).map(k => L[k.id].x)); let melhor: Lugares | null = null, custo = Infinity
  for (const x0 of [g.x, fimE, iniD - i.l, (fimE + iniD - i.l) / 2]) {
    const x = entre(Math.round(x0), 0, C - i.l); if (C < i.l) return null
    const N: Lugares = { ...L, [i.id]: { ...g, x } }, feitos: { y: number; a: number; x: number; f: number }[] = [{ y: g.y, a: i.a, x, f: x + i.l }]; let ok = true, gasto = Math.abs(x - g.x) * .3
    for (const k of D) { const q = L[k.id], n = Math.max(q.x, ...feitos.filter(o => alt(o, { y: q.y, a: k.a })).map(o => o.f)); if (n + k.l > C + F) { ok = false; break } N[k.id] = { ...q, x: n }; gasto += n - q.x; feitos.push({ y: q.y, a: k.a, x: n, f: n + k.l }) }
    feitos.length = 1; if (ok) for (const k of E) { const q = L[k.id], n = Math.min(q.x, ...feitos.filter(o => alt(o, { y: q.y, a: k.a })).map(o => o.x - k.l)); if (n < -F) { ok = false; break } N[k.id] = { ...q, x: n }; gasto += q.x - n; feitos.push({ y: q.y, a: k.a, x: n, f: n + k.l }) }
    if (ok && gasto < custo && itens.every(k => !N[k.id] || (k.id !== i.id && N[k.id] === L[k.id]) || livre(a, itens, N, k, N[k.id]))) { custo = gasto; melhor = N }
  }
  return melhor
}
/** Leva o móvel pro lugar pedido, encostando no que estiver perto (exato: sem ímã, pra quem digitou a medida). ok falso: não cabe ali. */
export function encaixar(a: Ambiente, itens: Item[], L: Lugares, id: string, alvo: Lugar, exato = false): { ok: boolean; L: Lugares } {
  const i = itens.find(k => k.id === id)!, outros = itens.filter(k => k.id !== id && L[k.id]), põe = (g: Lugar) => ({ ok: true, L: { ...L, [id]: g } })
  if (alvo.lado === 'meio') {
    const [w, d] = (alvo.g ?? 0) % 180 ? [i.p, i.l] : [i.l, i.p], cs = outros.map(k => caixa(a, k, L[k.id])), x = ima(alvo.x, [a.parede / 2, ...cs.flatMap(c => [c.x1 + w / 2, c.x0 - w / 2, (c.x0 + c.x1) / 2])], exato ? 0 : 6), z = ima(alvo.z ?? 0, cs.flatMap(c => [c.z1 + d / 2, c.z0 - d / 2, (c.z0 + c.z1) / 2]), exato ? 0 : 6)
    const g: Lugar = { lado: 'meio', y: 0, g: alvo.g ?? 0, x: Math.round(entre(x, w / 2, a.parede - w / 2)), z: Math.round(entre(z, d / 2, (a.lateral ?? LATERAL) - d / 2)) }; return livre(a, itens, L, i, g) ? põe(g) : { ok: false, L: { ...L, [id]: g } }
  }
  const C = comprimento(a, alvo.lado), max = C - i.l, viz = outros.filter(k => L[k.id].lado === alvo.lado), xs = [0, max, ...viz.flatMap(k => { const q = L[k.id]; return [q.x + k.l, q.x - i.l, q.x, q.x + k.l - i.l, q.x + (k.l - i.l) / 2] })], quina: number[] = []
  for (const k of outros) if (L[k.id].lado !== alvo.lado) { const c = caixa(a, k, L[k.id]); quina.push(...(alvo.lado === 'fundo' ? [c.x1, c.x0 - i.l] : [c.z1, c.z0 - i.l])) }
  const g: Lugar = { lado: alvo.lado, x: Math.round(entre(ima(alvo.x, [...xs, ...quina], exato ? 0 : 8), 0, Math.max(0, max))), y: pendura(i) ? Math.round(entre(ima(alvo.y, [alturaPadrao(i), ...viz.flatMap(k => { const q = L[k.id]; return [q.y, q.y + k.a, q.y + k.a - i.a, q.y - i.a] })], exato ? 0 : 7), 0, TETO - i.a)) : 0 }
  if (livre(a, itens, L, i, g)) return põe(g)
  const perto = [...xs, ...quina].map(x => ({ ...g, x: Math.round(x) })).filter(q => livre(a, itens, L, i, q)).sort((p, q) => Math.abs(p.x - g.x) - Math.abs(q.x - g.x))[0]
  if (perto && Math.abs(perto.x - g.x) <= 30) return põe(perto)
  const n = abrir(a, itens, L, i, g); if (n) return { ok: true, L: n }
  return perto ? põe(perto) : { ok: false, L: { ...L, [id]: g } }
}
/** Mudou a medida: fica onde está e empurra o vizinho; se não couber, avisa na régua em vez de travar. */
export function medir(a: Ambiente, itens: Item[], L: Lugares, id: string): Lugares {
  const i = itens.find(k => k.id === id)!, g = L[id]; if (!g || livre(a, itens, L, i, g)) return L
  if (g.lado === 'meio') { const r = encaixar(a, itens, L, id, g); return r.ok ? r.L : L }
  return abrir(a, itens, L, i, { ...g, x: entre(g.x, 0, Math.max(0, comprimento(a, g.lado) - i.l)) }) ?? L
}
export const problemas = (a: Ambiente, itens: Item[], L: Lugares) => itens.filter(i => L[i.id] && !livre(a, itens, L, i, L[i.id]))
/** Quanto da parede ainda está vazio, somando o que está no chão e o que está pendurado. */
export function sobra(a: Ambiente, itens: Item[], L: Lugares, lado: Lado) {
  let fim = 0, uso = 0; for (const [p, q] of itens.filter(i => L[i.id]?.lado === lado).map(i => [L[i.id].x, L[i.id].x + i.l]).sort((p, q) => p[0] - q[0])) { uso += Math.max(0, q - Math.max(fim, p)); fim = Math.max(fim, q) } return comprimento(a, lado) - uso
}
/** Espaço até o vizinho ou o canto, de cada lado. No pendurado, vem primeiro a altura do chão. */
export function folgas(a: Ambiente, itens: Item[], L: Lugares, id: string): { n: number; x: number; y: number; z: number }[] {
  const i = itens.find(k => k.id === id), g = L[id]; if (!i || !g) return []; const c = caixa(a, i, g), y = g.y + Math.min(i.a, 100) / 2
  if (g.lado === 'meio') return [{ n: c.z0, x: g.x, y: 4, z: c.z0 / 2 }, c.x0 <= a.parede - c.x1 ? { n: c.x0, x: c.x0 / 2, y: 4, z: g.z! } : { n: a.parede - c.x1, x: (c.x1 + a.parede) / 2, y: 4, z: g.z! }].filter(o => o.n >= 1)
  let e = 0, d = comprimento(a, g.lado); for (const k of itens) { const q = L[k.id]; if (k.id === id || !q || q.lado !== g.lado || junto(i, k) || q.y >= g.y + i.a || g.y >= q.y + k.a) continue; if (q.x + k.l <= g.x + F) e = Math.max(e, q.x + k.l); else if (q.x >= g.x + i.l - F) d = Math.min(d, q.x) }
  const ponto = (n: number, u: number) => ({ n, y, ...(g.lado === 'fundo' ? { x: u, z: i.p } : g.lado === 'esq' ? { x: i.p, z: u } : { x: a.parede - i.p, z: u }) }); return [...(pendura(i) ? [{ ...ponto(g.y, g.x + i.l / 2), y: g.y - 9 }] : []), ponto(g.x - e, (g.x + e) / 2), ponto(d - g.x - i.l, (g.x + i.l + d) / 2)].filter(o => o.n >= 1)
}
export const onde = (i: Item, g?: Lugar) => !g ? '' : g.lado === 'meio' ? 'Solto na sala' : `${g.lado === 'fundo' ? 'Parede do fundo' : g.lado === 'esq' ? 'Parede esquerda' : 'Parede direita'}, a ${Math.round(g.x)} cm do ${g.lado === 'fundo' ? 'canto esquerdo' : 'fundo'}${pendura(i) ? ` e ${Math.round(g.y)} cm do chão` : ''}`
export const ondeCurto = (g?: Lugar) => !g ? '' : g.lado === 'meio' ? 'solto' : `${LADOS[g.lado].toLowerCase()}, ${Math.round(g.x)} cm`
/** Grava a posição de todo mundo, pra mexer em um não arrastar os outros. */
export const fixar = (itens: Item[], L: Lugares): Item[] => itens.map(i => L[i.id] ? { ...i, pos: L[i.id] } : i)
