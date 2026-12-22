import { ChevronLeft, ChevronRight, PanelLeft, PanelRight, PanelTop, Rotate3d, Square } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as T from 'three'
import { Palco, miniatura, type Vista } from './cena'
import type { Ambiente, Escolhas, Material } from './conta'
import type { Lugares } from './montagem'

const VISTAS: [Vista, string, typeof Square][] = [['livre', '3D', Rotate3d], ['fundo', 'Frente', Square], ['esq', 'Esquerda', PanelLeft], ['dir', 'Direita', PanelRight], ['cima', 'Planta', PanelTop]]
/** A sala em 3D. Arrasta no vazio pra girar, no móvel pra mudar de lugar (quando aoMover existe), e anda pros lados. */
export function Cena3D({ amb, mats, esc, todos, noite = false, marcado, aoTocar, aoMover, pinos, desloca = 0, controles }: { amb: Ambiente; mats: Material[]; esc?: Escolhas; todos?: boolean; noite?: boolean; marcado?: string | null; aoTocar?: (id: string | null) => void; aoMover?: (l: Lugares, id: string) => void; pinos?: (id: string) => ReactNode; desloca?: number; controles?: boolean }) {
  const caixa = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null), sujo = useRef(true), [falhou, sf] = useState(false), [ids, sids] = useState<string[]>([]), [vista, sv] = useState<Vista>('livre'), v = useRef({ noite, aoTocar, aoMover, desloca, marcado }); v.current = { noite, aoTocar, aoMover, desloca, marcado }
  useEffect(() => {
    const el = caixa.current!; let r: T.WebGLRenderer; try { r = new T.WebGLRenderer({ antialias: true }) } catch { sf(true); return }
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); const p = palco.current = new Palco(r), tela = r.domElement; el.prepend(tela)
    const tam = () => { if (el.clientWidth) { p.tamanho(el.clientWidth, el.clientHeight, v.current.desloca); sujo.current = true } }, ro = new ResizeObserver(tam); ro.observe(el); tam()
    const poe = (e: HTMLElement, k: { x: number; y: number; z: number }) => { const [x, y] = p.projetar({ id: '', ...k }, el.clientWidth, el.clientHeight); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }
    let vivo = true, volta = 0; const quadro = () => { if (!vivo) return; if (sujo.current) { sujo.current = p.quadro(v.current.noite ? 1 : 0); el.querySelectorAll<HTMLElement>('[data-pino]').forEach(e => { const k = p.pinos.find(x => x.id === e.dataset.pino); if (k) { poe(e, k); e.style.visibility = p.grupos.get(k.id)?.visible === false || p.naMao?.id === k.id ? 'hidden' : '' } }); const cs = v.current.aoMover ? p.cotas() : []; el.querySelectorAll<HTMLElement>('[data-cota]').forEach((e, n) => { const c = cs[n]; const x = c && p.projetar(c, el.clientWidth, el.clientHeight)[0]; e.style.visibility = c && x! > 34 && x! < el.clientWidth - v.current.desloca - 34 ? 'visible' : 'hidden'; if (c) { poe(e, c); (e.firstChild as HTMLElement).textContent = `${c.n} cm` } }) } volta = requestAnimationFrame(quadro) }; quadro()
    const pts = new Map<number, [number, number]>(), perto = (e: PointerEvent): [number, number] => { const b = tela.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2] }; let d0 = 0, andou = 0, modo: 'girar' | 'andar' | 'levar' | '' = '', meio: [number, number] | null = null
    tela.style.touchAction = 'none'; tela.oncontextmenu = e => e.preventDefault()
    tela.onpointerdown = e => {
      tela.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); andou = 0; if (pts.size > 1) { if (modo === 'levar') p.soltar(); modo = 'andar'; meio = null; return }
      const [nx, ny] = perto(e), id = v.current.aoMover && !e.button && !e.shiftKey ? p.tocar(nx, ny) : null // no dedo, primeiro toca pra escolher, depois arrasta
      modo = e.button || e.shiftKey ? 'andar' : id && (e.pointerType === 'mouse' || id === v.current.marcado) && p.pegar(id, nx, ny) ? 'levar' : 'girar'; tela.style.cursor = 'grabbing'; sujo.current = true }
    tela.onpointermove = e => {
      const a = pts.get(e.pointerId); if (!a) { if (e.pointerType === 'mouse') { const id = v.current.aoMover && p.tocar(...perto(e)); tela.style.cursor = id ? 'move' : 'grab' } return }
      const dx = e.clientX - a[0], dy = e.clientY - a[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); andou += Math.abs(dx) + Math.abs(dy); const passo = .0042 * p.quer.zoom
      if (pts.size === 2) { const [q, w] = [...pts.values()], d = Math.hypot(q[0] - w[0], q[1] - w[1]), m: [number, number] = [(q[0] + w[0]) / 2, (q[1] + w[1]) / 2]; if (d0) p.quer.zoom *= d0 / d; if (meio) p.andar(-(m[0] - meio[0]) * passo * 1.6, (m[1] - meio[1]) * passo * 1.6); d0 = d; meio = m; andou = 99; p.limites(); sv('livre') }
      else if (modo === 'levar') { if (andou > 5) p.levar(...perto(e)) } else if (modo === 'andar') { p.andar(-dx * passo, dy * passo); sv('livre') } else { p.quer.az -= dx * .0055; p.quer.po -= dy * .0045; p.limites(); if (andou > 5) sv('livre') }
      sujo.current = true }
    tela.onpointerup = tela.onpointercancel = e => {
      pts.delete(e.pointerId); d0 = 0; meio = null; tela.style.cursor = ''; const id = p.naMao?.id, toque = e.type === 'pointerup' && andou < 6
      if (modo === 'levar') { if (toque || e.type !== 'pointerup') { p.soltar(); if (toque) v.current.aoTocar?.(id!) } else { const l = p.soltar(); if (p.mostrar(id!)) sv('livre'); v.current.aoTocar?.(id!); if (l) v.current.aoMover?.(l, id!) } } else if (toque && v.current.aoTocar) v.current.aoTocar(p.tocar(...perto(e)))
      if (!pts.size) modo = ''; sujo.current = true }
    const roda = (e: WheelEvent) => { e.preventDefault(); p.quer.zoom *= 1 + e.deltaY * .0009; p.limites(); sujo.current = true }; tela.addEventListener('wheel', roda, { passive: false })
    return () => { vivo = false; cancelAnimationFrame(volta); ro.disconnect(); p.fim(); tela.remove(); palco.current = null }
  }, [])
  const chave = JSON.stringify([amb, esc, mats, todos])
  useEffect(() => { const p = palco.current; if (p) { const antes = marcado && p.lado(marcado); p.montar(amb, mats, esc, todos); p.marcar(marcado ?? null); if (marcado && p.lado(marcado) !== antes && p.mostrar(marcado)) sv('livre'); sids(p.pinos.map(x => x.id)); sujo.current = true } }, [chave])
  useEffect(() => { palco.current?.marcar(marcado ?? null); if (palco.current?.mostrar(marcado ?? null)) sv('livre'); sujo.current = true }, [marcado, noite, ids.length])
  useEffect(() => { const p = palco.current; if (p && caixa.current?.clientWidth) { p.tamanho(caixa.current.clientWidth, caixa.current.clientHeight, desloca); sujo.current = true } }, [desloca])
  // andar: segura o botão e a câmera segue; um clique dá um passo
  const seg = useRef(0), parar = () => { cancelAnimationFrame(seg.current); removeEventListener('pointerup', parar) }, anda = (s: number) => { sv('livre'); let n = 0; const f = () => { palco.current?.andar(s * (n++ < 14 ? .035 : .05)); sujo.current = true; seg.current = requestAnimationFrame(f) }; f(); addEventListener('pointerup', parar) }
  useEffect(() => { if (!controles) return; const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).matches('input,textarea,select') || document.querySelector('dialog[open]') || v.current.marcado || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); palco.current?.andar(e.key === 'ArrowLeft' ? -.35 : e.key === 'ArrowRight' ? .35 : 0, e.key === 'ArrowUp' ? .35 : e.key === 'ArrowDown' ? -.35 : 0); sv('livre'); sujo.current = true }; addEventListener('keydown', f); return () => { removeEventListener('keydown', f); parar() } }, [controles])
  const passo = (s: number, rot: string, I: typeof Square, st: React.CSSProperties) => <button className="anda" style={st} aria-label={rot} title={rot} onPointerDown={e => { e.preventDefault(); anda(s) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); palco.current?.andar(s * .5); sujo.current = true } }}><I /></button>
  return <div className="cena" ref={caixa}>{falhou && <p className="cena-sem">Este navegador não abriu o 3D. A lista e o preço continuam funcionando.</p>}{!falhou && <>{pinos && ids.map(i => <div key={i} data-pino={i} className="pino">{pinos(i)}</div>)}{aoMover && [0, 1, 2].map(i => <div key={'c' + i} data-cota={i} className="pino cota"><span /></div>)}
    {controles && <>{passo(-1, 'Andar pra esquerda', ChevronLeft, { left: 14 })}{passo(1, 'Andar pra direita', ChevronRight, { right: 14 + desloca })}<div className="seg vistas" role="group" aria-label="De onde olhar" style={{ '--d': desloca + 'px' } as React.CSSProperties}>{VISTAS.map(([k, n, I]) => <button key={k} aria-pressed={vista === k} title={n} onClick={() => { palco.current?.olhar(k); sv(k); sujo.current = true }}><I /><span>{n}</span></button>)}</div></>}</>}</div>
}
export function Foto({ amb, mats, esc, todos, alt }: { amb: Ambiente; mats: Material[]; esc?: Escolhas; todos?: boolean; alt: string }) { const [s, ss] = useState(''), k = JSON.stringify([amb, esc, mats]); useEffect(() => { let v = true; miniatura(amb, mats, esc, todos).then(x => v && ss(x)); return () => { v = false } }, [k]); return <div className="foto">{s ? <img src={s} alt={alt} /> : <span role="status">Desenhando…</span>}</div> }
