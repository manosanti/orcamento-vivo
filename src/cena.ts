import * as T from 'three'
import { fileira, ligado, type Ambiente, type Escolhas, type Item, type Lado, type Lugar, type Material } from './conta'
import { LATERAL, alturaPadrao, encaixar, folgas, lugares, pendura, temCorpo, type Lugares } from './montagem'
// Desenha qualquer ambiente a partir das medidas do catálogo. Nenhum modelo pronto: tudo é caixa, com medida em cm.
const L = (c: string) => new T.Color(c).convertSRGBToLinear()
const sorteio = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
const texturas = new Map<string, T.CanvasTexture>()
export function veio(cor: string): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d')!; g.fillStyle = cor; g.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 190; i++) { const r = (k: number) => sorteio(i * 7 + k + cor.length), x = r(1) * 256; g.strokeStyle = r(2) > .55 ? `rgba(60,32,12,${.05 + r(3) * .14})` : `rgba(255,226,180,${.03 + r(3) * .09})`; g.lineWidth = .5 + r(4) * 2.4; const a = r(5) * 9 - 4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + a, 170, x - a, 340, x + a * .6, 512); g.stroke() }
  return c
}
const textura = (cor: string) => { let t = texturas.get(cor); if (!t) { t = new T.CanvasTexture(veio(cor)); t.encoding = T.sRGBEncoding; t.anisotropy = 8; texturas.set(cor, t) } return t }
const std = (c: string, r = .7, m = 0, x: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color: L(c), roughness: r, metalness: m, ...x })
const VULTO = new T.MeshBasicMaterial({ color: '#8a8a88', transparent: true, opacity: .07, depthWrite: false }), RISCO = new T.LineBasicMaterial({ color: '#8a8a88', transparent: true, opacity: .55 })
const F = { casco: std('#dcdad7', .8), preto: std('#1c1c1b', .4, .5), vidroP: std('#111213', .12, .3), inox: std('#c9cbcb', .28, .9), vidro: std('#dfeceb', .05, 0, { transparent: true, opacity: .22 }), louca: std('#ffffff', .35), luz: new T.MeshBasicMaterial({ color: '#ffe2b0' }), parede: std('#e8e7e5', .95), rodape: std('#f6f6f5', .8), folha: std('#5d7a52', .8), vaso: std('#c8b7a0', .9), roupa: [std('#6d7f8c', .9), std('#b7876b', .9), std('#e4ded2', .9), std('#3f4a46', .9)], espelho: std('#e9eef0', .04, 1), livro: [std('#8c3b2e', .8), std('#d9b25f', .8), std('#2f4d5c', .8), std('#eee6d8', .8)] }
const troca = new Map<string, T.MeshStandardMaterial>()
const material = (m?: Material) => { if (!m) return F.casco; const k = m.cor + m.veio + m.uso; let x = troca.get(k); if (!x) { x = m.veio ? new T.MeshStandardMaterial({ map: textura(m.cor), roughness: .58 }) : std(m.cor, m.uso === 'tampo' ? .28 : .72); troca.set(k, x) } return x }

const invisivel = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), espalha = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h }
export type Vista = 'livre' | 'fundo' | 'esq' | 'dir' | 'cima'
interface Camera { az: number; po: number; zoom: number; px: number; py: number; pz: number }
export interface Pino { id: string; x: number; y: number; z: number }
export class Palco {
  cena = new T.Scene(); cam = new T.PerspectiveCamera(34, 1, .1, 60); private mob = new T.Group(); private sala = new T.Group(); private sol = new T.DirectionalLight('#fff0d8', 2.7); private ceu = new T.HemisphereLight('#fff8ee', '#8d7a66', .4); private frente = new T.PointLight('#ffe2bd', .3, 14, 1.6); private lampadas: { l: T.PointLight; dia: number; noite: number }[] = []
  private vultos = new T.Group(); noite = 0; W = 3; F = 3.8; cam0: Camera = { az: .36, po: 1.33, zoom: 1, px: 0, py: 1.05, pz: .7 }; quer: Camera = { ...this.cam0 }; alvo = new T.Vector3(); pinos: Pino[] = []; grupos = new Map<string, T.Group>(); nasce = new Map<string, number>(); private marca: T.BoxHelper | null = null; private sel: string | null = null; private feita = ''; private paredes: Partial<Record<Lado, T.Group>> = {}; private amb!: Ambiente; private itens: Item[] = []; L: Lugares = {}; private mao: { id: string; L: Lugares; ok: boolean; dx: number; dz: number; du: number; dv: number; lado: Lado } | null = null
  constructor(public r: T.WebGLRenderer, private simples = false) {
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap
    const e = new T.Scene(), b = (c: string, i: number, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m) }
    e.add(new T.Mesh(new T.BoxGeometry(12, 8, 12), new T.MeshBasicMaterial({ color: '#a89f92', side: T.BackSide }))); b('#ffffff', 5, -5.5, 1, 0, .1, 4, 6); b('#ffffff', 2.5, 0, 3.9, 2, 6, .1, 4); b('#5d5348', 1, 0, -3.9, 0, 12, .1, 12)
    const p = new T.PMREMGenerator(r); this.cena.environment = p.fromScene(e, .04).texture; p.dispose()
    Object.assign(this.sol.shadow.camera, { left: -5.5, right: 5.5, top: 4.5, bottom: -4, near: .5, far: 18 }); this.sol.castShadow = true; this.sol.shadow.mapSize.set(simples ? 1024 : 2048, simples ? 1024 : 2048); this.sol.shadow.bias = -.0004; this.sol.shadow.normalBias = .02; this.sol.shadow.radius = 5
    this.frente.position.set(1.2, 2.6, 6.2); this.cena.add(this.sol, this.sol.target, this.ceu, this.frente, this.mob, this.sala, this.vultos); this.cena.background = new T.Color()
  }
  private cx(g: T.Object3D, m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, sombra = true) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x + w / 2, y + h / 2, z + d / 2); o.castShadow = sombra; o.receiveShadow = true; g.add(o); return o }
  private cil(g: T.Object3D, m: T.Material, x: number, y: number, z: number, r: number, h: number, r2 = r, n = 28) { const o = new T.Mesh(new T.CylinderGeometry(r2, r, h, n), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o }
  private porta(g: T.Object3D, m: T.Material, x: number, y: number, z: number, w: number, h: number, sem = 1) { const o = this.cx(g, m, x + .003, y + .003, z, w - .006, h - .006, .02), u = o.geometry.attributes.uv as T.BufferAttribute, s = sorteio(sem + x * 9 + y) * .5; for (let i = 0; i < u.count; i++) u.setXY(i, s + u.getX(i) * w * .75, u.getY(i) * h * .42); return o }
  private lampada(g: T.Object3D, x: number, y: number, z: number, dia: number, noite: number, alcance: number) { const l = new T.PointLight('#ffca85', 0, alcance, 2); l.position.set(x, y, z); g.add(l); this.lampadas.push({ l, dia, noite }) }
  private limpa(g: T.Group) { g.traverse(o => { if ((o as T.Mesh).geometry) (o as T.Mesh).geometry.dispose() }); g.clear() }

  private modulo(it: Item, mp: T.Material, mt: T.Material) {
    const g = new T.Group(), x = 0, semente = espalha(it.id); g.userData.id = it.id; const w = it.l / 100, a = it.a / 100, p = it.p / 100, { preto, casco, vidroP, inox, vidro, louca } = F, cx = this.cx.bind(this, g), pt = (m: T.Material, X: number, y: number, z: number, W: number, h: number) => this.porta(g, m, X, y, z, W, h, semente + w * 31)
    const lados = (y: number, h: number, d: number, X = x) => { cx(mp, X, y, 0, .018, h, d); cx(mp, X + w - .018, y, 0, .018, h, d) }, n = Math.max(1, Math.round(w / .45)), dw = w / n
    const puxa = (X: number, y: number, z: number, h = .15) => cx(preto, X - .006, y, z, .012, h, .022), puxaH = (X: number, y: number, z: number) => cx(preto, X - .09, y, z, .18, .012, .022)
    const base = (z0 = 0) => { cx(preto, x, 0, z0 + .06, w, .1, p - .1); cx(casco, x + .001, .1, z0, w - .002, a - .14, p - .02); lados(.1, a - .14, p - .02); cx(mt, x - .003, a - .04, z0, w + .006, .04, p + .04); if (!z0) cx(mt, x, a, 0, w, .58, .014, false).userData.costas = true }
    const portas = (y: number, h: number, z: number, puxador: 'cima' | 'baixo' | 'meio') => { for (let i = 0; i < n; i++) { pt(mp, x + i * dw, y, z, dw, h); const lado = n === 1 ? x + dw - .04 : i % 2 ? x + i * dw + .035 : x + (i + 1) * dw - .035; puxa(lado, puxador === 'cima' ? y + h - .19 : puxador === 'baixo' ? y + .04 : y + h / 2 - .1, z + .02, puxador === 'meio' ? .2 : .15) } }
    switch (it.forma) {
      case 'portas': case 'pia': case 'cooktop': base(); portas(.1, a - .14, p - .02, 'cima')
        if (it.forma === 'pia') { cx(vidroP, x + w / 2 - .24, a + .0005, .16, .48, .002, .34, false); const c = new T.CatmullRomCurve3([[0, 0, 0], [0, .24, 0], [0, .32, .05], [0, .33, .13], [0, .27, .18]].map(v => new T.Vector3(...(v as [number, number, number])))), t = new T.Mesh(new T.TubeGeometry(c, 30, .012, 10), preto); t.position.set(x + w / 2, a, .09); t.castShadow = true; g.add(t) }
        if (it.forma === 'cooktop') cx(vidroP, x + w / 2 - .28, a + .001, .08, .56, .006, .46, false)
        if (it.forma === 'portas' && w >= .5) { this.cil(g, F.vaso, x + w * .6, a, .2, .055, .13, .07); for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.SphereGeometry(.05, 10, 8), F.folha), k = i * .7; l.scale.set(.5, 1.7, .22); l.position.set(x + w * .6 + Math.cos(k) * .06, a + .21 + (i % 3) * .035, .2 + Math.sin(k) * .05); l.rotation.set(Math.sin(k) * .6, k, -Math.cos(k) * .6); l.castShadow = true; g.add(l) } } break
      case 'gavetas': { base(); const h = (a - .14) / 3; for (let k = 0; k < 3; k++) { pt(mp, x, .1 + k * h, p - .02, w, h); puxaH(x + w / 2, .1 + k * h + h - .055, p) } break }
      case 'aereo': cx(casco, x + .001, 1.5, 0, w - .002, a, p - .02); lados(1.5, a, p - .02); cx(mp, x, 1.5 + a, 0, w, .018, p - .02); portas(1.5, a, p - .02, 'baixo'); break
      case 'torre': { cx(preto, x, 0, .06, w, .1, p - .1); cx(casco, x + .02, .1, 0, w - .04, a - .1, p - .02); lados(.1, a - .1, p - .02); pt(mp, x, .1, p - .02, w, .6); pt(mp, x, .7, p - .02, w, .05); pt(mp, x, 1.76, p - .02, w, a - 1.76); puxaH(x + w / 2, .655, p); cx(vidroP, x + .03, .76, p - .02, w - .06, .56, .025); cx(inox, x + .08, 1.23, p + .01, w - .16, .018, .03); cx(vidroP, x + .03, 1.35, p - .02, w - .06, .38, .025); break }
      case 'cristaleira': { cx(preto, x, 0, .04, w, .1, p - .08); cx(casco, x + .02, .1, 0, w - .04, .72, p - .02); lados(.1, a - .1, p - .02); portas(.1, .72, p - .02, 'cima'); cx(mp, x, a - .02, 0, w, .02, p - .02); cx(mp, x, .82, 0, w, .02, p - .02); cx(mp, x, .84, 0, w, a - .86, .012); const h = (a - .88) / 3; for (const k of [1, 2]) cx(vidro, x + .02, .84 + k * h, .02, w - .04, .012, p - .07, false); cx(vidro, x + .03, .86, p - .02, w - .06, a - .92, .006, false); cx(preto, x + w / 2 - .006, .86, p - .02, .012, a - .92, .016); for (let i = 0; i < Math.floor(w / .14); i++) { this.cil(g, louca, x + .1 + i * .13, .852 + h, .16, .03, .11, .04); this.cil(g, vidro, x + .1 + i * .13, .852 + 2 * h, .16, .028, .15, .036) } for (let i = 0; i < 5; i++) this.cil(g, louca, x + .16, .842 + i * .016, .17, .07, .012, .1); this.lampada(g, x + w / 2, a - .1, p * .6, .25, 1.1, 1.6); break }
      case 'alto': cx(preto, x, 0, .06, w, .1, p - .1); cx(casco, x + .02, .1, 0, w - .04, a - .12, p - .02); lados(.1, a - .1, p - .02); cx(mp, x, a - .018, 0, w, .018, p - .02); portas(.1, a - .118, p - .02, 'meio'); break
      case 'correr': { cx(preto, x, 0, .06, w, .08, p - .1); cx(casco, x + .02, .08, 0, w - .04, a - .1, p - .06); lados(.08, a - .08, p); cx(mp, x, a - .04, 0, w, .04, p); const k = Math.max(2, Math.round(w / .95)), W = (w - .036) / k; for (let i = 0; i < k; i++) { const z = p - .05 + (i % 2 ? .024 : 0), m = k > 2 && i === 1 ? F.espelho : mp; pt(m, x + .018 + i * W - (i ? .02 : 0), .09, z, W + .03, a - .14); cx(preto, x + .018 + i * W + (i % 2 ? 0 : W - .02), .09, z + .02, .018, a - .14, .008) } break }
      case 'nicho': { const y0 = a >= 1.2 ? 0 : 1.5, k = Math.max(1, Math.round(a / .38)); lados(y0, a, p); for (let i = 0; i <= k; i++) cx(mp, x, y0 + (a - .02) * i / k, 0, w, .02, p); cx(mp, x, y0, 0, w, a, .012); for (let i = 0; i < k; i++) { let X = x + .05; const y = y0 + (a - .02) * i / k + .02; for (let j = 0; X < x + w * .55; j++) { const e = .022 + sorteio(i * 9 + j) * .026, h = Math.min((a / k) * .74, .17 + sorteio(i + j * 3) * .09); cx(F.livro[(i + j) % 4], X, y, .04, e, h, p * .62); X += e + .002 } if (i % 2) this.cil(g, F.vaso, x + w * .78, y, p / 2, .05, .12, .065) } break }
      case 'painel': { const y0 = .55, r = Math.round(w / .045); cx(casco, x, y0, 0, w, a, .02); for (let i = 0; i < r; i++) pt(mp, x + i * w / r, y0, .02, w / r * .78, a); const tw = Math.min(w * .7, 1.45); cx(vidroP, x + w / 2 - tw / 2, y0 + a / 2 - tw * .28, .06, tw, tw * .56, .035); break }
      case 'rack': cx(casco, x + .02, .2, 0, w - .04, a - .02, p - .02); lados(.2, a, p - .02); cx(mp, x, .2 + a - .02, 0, w, .02, p); for (let i = 0; i < n; i++) pt(mp, x + i * dw, .2, p - .02, dw, a - .02); cx(preto, x + w * .1, .2 + a, p * .3, .28, .06, .2); this.cil(g, F.vaso, x + w * .84, .2 + a, p / 2, .06, .16, .045); break
      case 'mesa': cx(mp, x, a - .03, 0, w, .03, p); cx(mp, x, 0, .02, .03, a - .03, p - .04); { const gw = Math.min(.42, w * .4), X = x + w - gw; cx(casco, X + .01, .1, .02, gw - .02, a - .13, p - .06); cx(preto, X, 0, .06, gw, .1, p - .12); for (let i = 0; i < 3; i++) { pt(mp, X, .1 + i * (a - .13) / 3, p - .04, gw, (a - .13) / 3); puxaH(X + gw / 2, .1 + (i + 1) * (a - .13) / 3 - .05, p - .02) } } cx(vidroP, x + w * .22, a, p * .3, .44, .008, .24); cx(vidroP, x + w * .22, a, p * .3, .44, .27, .008).rotation.x = -.2; break
      case 'ilha': { const z = 0, X = x; cx(preto, X + .04, 0, z + .06, w - .08, .1, p - .12); cx(casco, X, .1, z, w, a - .145, p - .02); for (let i = 0; i < n; i++) pt(mp, X + i * dw, .1, z + p - .02, dw, a - .145); cx(mp, X - .02, .1, z, .02, a - .145, p); cx(mp, X + w, .1, z, .02, a - .145, p); cx(mt, X - .05, a - .045, z - .05, w + .1, .045, p + .25); const k = w > 1.7 ? 2 : 1; for (let i = 0; i < k; i++) { const px = X + w * (i + 1) / (k + 1); this.cil(g, preto, px, 1.96, z + p / 2, .004, 4); const s = new T.Mesh(new T.CylinderGeometry(.045, .19, .17, 36, 1, true), std('#22211f', .5, .3, { side: T.DoubleSide })); s.position.set(px, 1.88, z + p / 2); s.castShadow = true; g.add(s); const l = new T.Mesh(new T.SphereGeometry(.05, 16, 12), F.luz); l.position.set(px, 1.82, z + p / 2); g.add(l); this.lampada(g, px, 1.72, z + p / 2, .08, 1.8, 5) } this.cil(g, F.vaso, X + w * .62, a, z + p / 2, .08, .075, .17); for (let i = 0; i < 5; i++) { const f = new T.Mesh(new T.SphereGeometry(.052, 18, 14), std(['#d8862f', '#cf6d2a', '#dfa03a'][i % 3], .55)); f.position.set(X + w * .62 + Math.cos(i * 1.3) * .075, a + .095 + (i > 3 ? .05 : 0), z + p / 2 + Math.sin(i * 1.3) * .075); f.castShadow = true; g.add(f) } break }
    }
    return g
  }
  /** Põe o móvel na parede, na altura ou no giro pedido. */
  private assenta(g: T.Group, it: Item, q: Lugar) {
    const l = it.l / 100, p = it.p / 100, W = this.W, dy = (q.y - alturaPadrao(it)) / 100, u = q.x / 100; g.userData.lado = q.lado; for (const o of g.children) if (o.userData.costas) o.visible = q.lado !== 'meio' // frontão é da parede, não do móvel solto
    if (q.lado === 'fundo') { g.rotation.y = 0; g.position.set(u - W / 2, dy, 0) } else if (q.lado === 'esq') { g.rotation.y = Math.PI / 2; g.position.set(-W / 2, dy, u + l) } else if (q.lado === 'dir') { g.rotation.y = -Math.PI / 2; g.position.set(W / 2, dy, u) }
    else { const a = (q.g ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); g.rotation.y = a; g.position.set(u - W / 2 - (l / 2 * c + p / 2 * s), 0, (q.z ?? 0) / 100 - (-l / 2 * s + p / 2 * c)) }
  }
  /** Contorno do móvel que está na parede escondida: a parede sai da frente, mas ninguém acha que o móvel sumiu. */
  private vulto(i: Item) { const g = new T.BoxGeometry(i.l / 100, i.a / 100, i.p / 100).translate(i.l / 200, (alturaPadrao(i) + i.a / 2) / 100, i.p / 200), v = new T.Mesh(g, VULTO); v.add(new T.LineSegments(new T.EdgesGeometry(g), RISCO)); v.userData.id = i.id; v.visible = false; this.vultos.add(v) }
  /** Vista 3D: virada pro lado que tem mais móvel, e mais aberta quanto mais pra frente ele estiver. */
  geral(): Camera { const f = (l: Lado) => this.itens.filter(i => this.L[i.id]?.lado === l), d = f('dir'), e = f('esq'), s = d.length > e.length ? -1 : 1, k = Math.min(1, Math.max(0, ...(s < 0 ? d : e).map(i => (this.L[i.id].x + i.l) / 100 / this.F))); return { az: s * (.36 + .4 * k), po: 1.33, zoom: 1 + .16 * k, px: -s * .1 * k * this.W, py: 1.05, pz: .7 + .5 * k } }
  lado(id: string) { return this.L?.[id]?.lado }
  /** Se a parede do móvel está escondida, vira a câmera até ela aparecer. */
  mostrar(id: string | null) { const l = id && this.L[id]?.lado; if ((l !== 'esq' && l !== 'dir') || this.paredes[l]?.visible !== false) return false; const s = l === 'dir' ? 1 : -1, i = this.itens.find(k => k.id === id), z = (this.L[id!].x + (i?.l ?? 0) / 2) / 100; this.quer = { az: -.92 * s, po: 1.33, zoom: Math.max(this.quer.zoom, .95), px: s * this.W * .28, py: 1.05, pz: Math.max(.9, z * .8) }; this.limites(); return true }
  /** Remonta o ambiente. O que é novo aparece crescendo. */
  montar(amb: Ambiente, mats: Material[], esc: Escolhas = {}, todos = false) {
    const antes = new Set(this.grupos.keys()), corpo = amb.itens.filter(temCorpo), vistos = corpo.filter(i => todos || ligado(i, esc)), mp = material(mats.find(m => m.uso === 'porta' && m.id === (esc.porta?.[amb.id] ?? amb.porta))), mt = material(mats.find(m => m.uso === 'tampo' && m.id === (esc.tampo?.[amb.id] ?? amb.tampo)))
    this.marcar(null); this.limpa(this.mob); this.limpa(this.vultos); this.grupos.clear(); this.lampadas = []; this.pinos = []; this.W = amb.parede / 100; this.F = (amb.lateral ?? LATERAL) / 100; this.amb = amb; this.itens = vistos; this.L = lugares(amb, esc); this.mao = null
    const led = amb.itens.find(i => i.forma === 'led' && (todos || ligado(i, esc)))
    for (const i of vistos) { const g = this.modulo(i, mp, mt); if (led && i.forma === 'aereo') { this.cx(g, F.luz, .02, 1.487, i.p / 100 - .09, i.l / 100 - .04, .012, .02, false); this.lampada(g, i.l / 200, 1.4, .26, .22, 1, 1.9) }
      this.assenta(g, i, this.L[i.id]); this.mob.add(g); this.grupos.set(i.id, g); this.vulto(i); if (antes.size && !antes.has(i.id)) { this.nasce.set(i.id, 0); g.scale.y = .01 } }
    this.mob.updateMatrixWorld(true); const aereo = corpo.find(i => i.forma === 'aereo'), tmp = new T.Group()
    for (const i of amb.itens) if (i.opcional && i.forma !== 'servico') { const k = i.forma === 'led' ? aereo : i, q = k && this.L[k.id]; if (!k || !q) continue; this.assenta(tmp, k, q); tmp.updateMatrixWorld(true); const f = fileira(k.forma, k.a), v = new T.Vector3(k.l / 200, i.forma === 'led' ? 1.42 : f === 'ilha' ? 1.15 : f === 'piso' ? .6 : 1.75, k.p / 100).applyMatrix4(tmp.matrixWorld); this.pinos.push({ id: i.id, x: v.x, y: v.y, z: v.z }) }
    if (!antes.size && !this.feita) { this.quer = this.geral(); this.cam0 = { ...this.quer } } this.montaSala()
  }
  private montaSala() {
    const W = this.W, D = this.F, k = W + 'x' + D; if (k === this.feita) return; this.feita = k; this.limpa(this.sala); const s = this.sala, cx = this.cx.bind(this, s), e = -W / 2 - (this.simples ? 1.2 : 1.35), P = D + 3.4
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!; for (let i = 0; i < 8; i++) { g.drawImage(veio(['#94795c', '#8b7054', '#9c8164', '#846a4f'][(i * 3) % 4]), i * 128, 0, 128, 1024); g.fillStyle = '#0003'; g.fillRect(i * 128, 0, 2, 1024); g.fillRect(i * 128, (i * 397) % 1024, 128, 2) }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(W / 2, P / 2.25); t.anisotropy = 8; const f = new T.Mesh(new T.PlaneGeometry(W, P), new T.MeshStandardMaterial({ map: t, roughness: .6 })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, P / 2); f.receiveShadow = true; s.add(f)
    cx(F.parede, -W / 2 - .1, 0, -.1, W + .2, 2.7, .1, false); cx(F.rodape, -W / 2, 0, 0, W, .08, .014, false)
    for (const [lado, x] of [['esq', -W / 2 - .1], ['dir', W / 2]] as const) { const q = new T.Group(); this.cx(q, F.parede, x, 0, 0, .1, 2.7, D, false); this.cx(q, F.rodape, lado === 'esq' ? -W / 2 : W / 2 - .014, 0, 0, .014, .08, D, false); s.add(q); this.paredes[lado] = q }
    // janela fora de cena: só recorta o sol que bate na parede
    cx(invisivel, e - .12, 0, 0, .12, .8, 8.8); cx(invisivel, e - .12, 2.5, 0, .12, 3.5, 8.8); cx(invisivel, e - .12, .8, 0, .12, 1.7, .9); cx(invisivel, e - .12, .8, 3.7, .12, 1.7, 5.1); for (const z of [.9, 2.28, 3.655]) cx(invisivel, e - .1, .8, z, .06, 1.7, .045)
    this.sol.position.set(e - 3.4, 3.9, 5.6); this.sol.target.position.set(0, .7, .7)
  }

  /* ---------- pegar e levar um móvel ---------- */
  private raio(nx: number, ny: number) { const r = new T.Raycaster(); r.setFromCamera({ x: nx, y: ny }, this.cam); return r.ray }
  /** Onde o raio cruza uma parede (por dentro) ou um plano na altura y. Devolve cm a partir do canto do fundo à esquerda. */
  private noPlano(r: T.Ray, lado: Lado | 'chao', y = .45, afasta = 0) { const W = this.W / 2, p = lado === 'chao' ? new T.Plane(new T.Vector3(0, 1, 0), -y) : lado === 'fundo' ? new T.Plane(new T.Vector3(0, 0, 1), -afasta) : lado === 'esq' ? new T.Plane(new T.Vector3(1, 0, 0), W - afasta) : new T.Plane(new T.Vector3(-1, 0, 0), W - afasta), v = r.intersectPlane(p, new T.Vector3()); return v && { x: (v.x + W) * 100, y: v.y * 100, z: v.z * 100, d: v.distanceTo(r.origin) } }
  private centro(i: Item, q: Lugar) { return q.lado === 'meio' ? [q.x, q.z ?? 0] : q.lado === 'fundo' ? [q.x + i.l / 2, i.p / 2] : [q.lado === 'esq' ? i.p / 2 : this.W * 100 - i.p / 2, q.x + i.l / 2] }
  pegar(id: string, nx: number, ny: number) {
    const i = this.itens.find(k => k.id === id), q = this.L[id]; if (!i || !q) return false; const r = this.raio(nx, ny), c = this.noPlano(r, 'chao'), [cx, cz] = this.centro(i, q), w = q.lado === 'meio' ? null : this.noPlano(r, q.lado, 0, i.p / 100), u = w && (q.lado === 'fundo' ? w.x : w.z)
    this.mao = { id, L: this.L, ok: true, dx: c ? cx - c.x : 0, dz: c ? cz - c.z : 0, du: u != null ? u - q.x : i.l / 2, dv: w ? w.y - q.y : i.a / 2, lado: q.lado }; this.marcar(id); return true
  }
  levar(nx: number, ny: number) {
    const m = this.mao; if (!m) return; const i = this.itens.find(k => k.id === m.id)!, r = this.raio(nx, ny), q = this.L[m.id], agora = (m.ok ? m.L : this.L)[m.id], W = this.W * 100, solto = pendura(i), pique = Math.abs(r.direction.y) > .72; let alvo: Lugar | null = null
    if (!solto || pique) {
      const c = this.noPlano(r, 'chao'); if (!c) return; const x = c.x + m.dx, z = c.z + m.dz, d: Record<string, number> = { fundo: z - i.p / 2, esq: x - i.p / 2, dir: W - x - i.p / 2 }; for (const k in d) d[k] -= k === agora.lado ? 18 : 0
      const [lado, falta] = Object.entries(d).sort((a, b) => a[1] - b[1])[0] as [Lado, number]
      alvo = falta < 28 || solto ? { lado, x: (lado === 'fundo' ? x : z) - i.l / 2, y: agora.y } : { lado: 'meio', x, z, y: 0, g: agora.lado === 'meio' ? agora.g : agora.lado === 'esq' ? 90 : agora.lado === 'dir' ? 270 : 0 }
    } else {
      const bate = (['fundo', 'esq', 'dir'] as const).map(l => ({ l, h: this.noPlano(r, l), C: l === 'fundo' ? W : this.F * 100 })).filter(o => o.h && (o.l === 'fundo' || this.paredes[o.l]?.visible) && (o.l === 'fundo' ? o.h.x : o.h.z) > -8 && (o.l === 'fundo' ? o.h.x : o.h.z) < o.C + 8 && o.h.y > -40).sort((a, b) => a.h!.d - b.h!.d)[0], lado = bate?.l ?? (agora.lado as 'fundo'), mesmo = lado === m.lado, h = this.noPlano(r, lado, 0, mesmo ? i.p / 100 : 0); if (!h) return
      alvo = { lado, x: (lado === 'fundo' ? h.x : h.z) - (mesmo ? m.du : i.l / 2), y: h.y - m.dv }
    }
    const e = encaixar(this.amb, this.itens, this.L, m.id, alvo); m.ok = e.ok; m.L = e.L; void q
    for (const k of this.itens) { const g = this.grupos.get(k.id); if (g) this.assenta(g, k, e.L[k.id]) } if (this.marca) (this.marca.material as T.LineBasicMaterial).color.copy(L(e.ok ? '#ff6d2e' : '#e0182d'))
  }
  /** Solta. Se não couber ali, volta pra onde estava. */
  soltar(): Lugares | null { const m = this.mao; this.mao = null; if (!m) return null; if (!m.ok) { for (const k of this.itens) { const g = this.grupos.get(k.id); if (g) this.assenta(g, k, this.L[k.id]) } this.marcar(this.sel); return null } this.L = m.L; return m.L }
  get naMao() { return this.mao }
  cotas() { return this.sel ? folgas(this.amb, this.itens, this.mao ? this.mao.L : this.L, this.sel).map(o => ({ n: Math.round(o.n), id: '', x: o.x / 100 - this.W / 2, y: o.y / 100, z: o.z / 100 })) : [] }

  /* ---------- andar pela sala ---------- */
  /** Distância que mostra a parede do fundo inteira. */
  private distancia() { const tan = Math.tan(17 * Math.PI / 180); return Math.max((this.W + .5) / (2 * tan * this.util) + .5, 5.3) }
  limites() { const q = this.quer; q.az = Math.max(-1.5, Math.min(1.5, q.az)); q.po = Math.max(.02, Math.min(1.53, q.po)); q.zoom = Math.max(.3, Math.min(1.7, q.zoom)); q.px = Math.max(-this.W / 2, Math.min(this.W / 2, q.px)); q.pz = Math.max(-.2, Math.min(this.F, q.pz)) }
  andar(d: number, frente = 0) { const q = this.quer; q.px += Math.cos(q.az) * d - Math.sin(q.az) * frente; q.pz += -Math.sin(q.az) * d - Math.cos(q.az) * frente; this.limites() }
  olhar(v: Vista) {
    const D = this.distancia(), tan = Math.tan(17 * Math.PI / 180), cabe = (w: number, h: number) => Math.max(w / this.util, h) / (2 * tan)
    this.quer = v === 'fundo' ? { az: 0, po: 1.44, zoom: 1, px: 0, py: 1.15, pz: 0 } : v === 'esq' ? { az: 1.4, po: 1.4, zoom: Math.max(cabe(this.F + .5, 3), 4.4) / D, px: -this.W / 2 + .3, py: 1.15, pz: this.F / 2 } : v === 'dir' ? { az: -1.4, po: 1.4, zoom: Math.max(cabe(this.F + .5, 3), 4.4) / D, px: this.W / 2 - .3, py: 1.15, pz: this.F / 2 } : v === 'cima' ? { az: 0, po: .02, zoom: (cabe(this.W + .4, this.F + .4) + 2.6) / D, px: 0, py: 0, pz: this.F / 2 } : this.geral()
  }
  marcar(id: string | null) { this.sel = id; if (this.marca) { this.cena.remove(this.marca); this.marca.geometry.dispose(); this.marca = null } const g = id && this.grupos.get(id); if (g) { this.marca = new T.BoxHelper(g, 0xff6d2e as any); (this.marca.material as T.LineBasicMaterial).depthTest = false; this.cena.add(this.marca) } }
  tocar(nx: number, ny: number) { const r = new T.Raycaster(); r.setFromCamera({ x: nx, y: ny }, this.cam); const h = r.intersectObjects(this.mob.children.filter(g => g.visible), true)[0]; let o: T.Object3D | null = h?.object ?? null; while (o && !o.userData.id) o = o.parent; return (o?.userData.id as string) ?? null }
  tamanho(w: number, h: number, desloca = 0) { this.r.setSize(w, h, false); this.cam.aspect = w / h; if (desloca) this.cam.setViewOffset(w, h, desloca / 2, 0, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); this.util = (w - desloca) / h }
  util = 1
  /** Distância fixa quando a foto é de um móvel só; 0 usa a conta normal. */
  perto = 0
  enquadrar() { this.mob.updateMatrixWorld(true); const b = new T.Box3(); b.setFromObject(this.mob); if (b.max.y > 2.9) b.max.y = 1.1; // a ilha tem pendente que sobe até o teto
    const t = b.getSize(new T.Vector3()); b.getCenter(this.alvo); this.perto = Math.max(t.y * 1.18, (t.x + t.z * .5) * 1.12 / this.util, .75) / (2 * Math.tan(17 * Math.PI / 180)) + t.z / 2 }
  /** Desenha. Devolve true enquanto ainda tem animação. */
  quadro(alvoNoite: number) {
    let anda = false; this.nasce.forEach((v, k) => { const g = this.grupos.get(k), n = v + (1 - v) * .16; if (g) g.scale.y = n; if (n > .995 || !g) { if (g) g.scale.y = 1; this.nasce.delete(k) } else { this.nasce.set(k, n); anda = true } })
    if (Math.abs(alvoNoite - this.noite) > .004) { this.noite += (alvoNoite - this.noite) * .1; anda = true } else this.noite = alvoNoite
    const n = this.noite, d = 1 - n; this.sol.intensity = 2.7 * d; this.ceu.intensity = .36 * d + .06; this.frente.intensity = .22 * d + .6 * n; const amb = .62 * d + .1; [...troca.values(), F.casco, F.preto, F.vidroP, F.inox, F.louca, F.parede, F.vaso, F.folha].forEach(m => { m.envMapIntensity = amb }); this.r.toneMappingExposure = .94 + n * .12; (this.cena.background as T.Color).copy(L('#f1f1f0')).lerp(L('#1c1c1c'), n); this.lampadas.forEach(l => { l.l.intensity = l.dia + (l.noite - l.dia) * n })
    const c = this.cam0, q = this.quer; for (const k of Object.keys(c) as (keyof Camera)[]) { const falta = q[k] - c[k]; if (Math.abs(falta) > .0008) { c[k] += falta * .24; anda = true } else c[k] = q[k] }
    if (!this.perto) this.alvo.set(c.px, c.py, c.pz); const D = this.perto || this.distancia() * c.zoom; this.cam.position.set(this.alvo.x + D * Math.sin(c.po) * Math.sin(c.az), this.alvo.y + D * Math.cos(c.po), this.alvo.z + D * Math.sin(c.po) * Math.cos(c.az)); this.cam.lookAt(this.alvo)
    // parede entre a câmera e a sala some, com o que estiver nela
    for (const lado of ['esq', 'dir'] as const) { const v = lado === 'esq' ? this.cam.position.x > -this.W / 2 : this.cam.position.x < this.W / 2; if (this.paredes[lado]) this.paredes[lado]!.visible = v; this.grupos.forEach((g, id) => { if (g.userData.lado === lado) g.visible = v || this.mao?.id === id }) } this.grupos.forEach(g => { if (g.userData.lado === 'fundo' || g.userData.lado === 'meio') g.visible = true }); for (const o of this.vultos.children) { const g = this.grupos.get(o.userData.id); o.visible = !!g && !g.visible; if (g) { o.position.copy(g.position); o.rotation.copy(g.rotation) } }
    this.marca?.update(); this.r.render(this.cena, this.cam); return anda
  }
  projetar(p: Pino, w: number, h: number): [number, number] { const v = new T.Vector3(p.x, p.y, p.z).project(this.cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] }
  fim() { this.limpa(this.mob); this.limpa(this.sala); this.r.dispose() }
}

/* Miniaturas: um renderizador só, uma foto por vez, com memória. */
let foto: Palco | null = null; const album = new Map<string, Promise<string>>(); let fila: Promise<unknown> = Promise.resolve()
export function miniatura(amb: Ambiente, mats: Material[], esc: Escolhas = {}, todos = false): Promise<string> {
  const k = JSON.stringify([amb, esc, mats.map(m => m.cor + m.veio), todos]); let p = album.get(k)
  if (!p) { p = fila.then(() => new Promise<string>(ok => setTimeout(() => { try { if (!foto) { foto = new Palco(new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), true); foto.tamanho(640, 440) } foto.grupos.clear(); foto.montar(amb, mats, esc, todos); foto.perto = 0; const v = foto.geral(); foto.cam0 = { ...v, az: v.az * 1.16, zoom: v.zoom * .9, pz: v.pz - .2 }; foto.quer = { ...foto.cam0 }; if (amb.itens.length === 1) foto.enquadrar(); foto.quadro(0); ok(foto.r.domElement.toDataURL('image/jpeg', .82)) } catch { ok('') } }, 0))); fila = p; album.set(k, p) }
  return p
}
