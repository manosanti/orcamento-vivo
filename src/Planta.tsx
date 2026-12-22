import type { Ambiente, Item } from './conta'
import { LATERAL, caixa, pendura, type Lugares } from './montagem'
/** Vista de cima, em escala, com os números da lista de peças. Pendurado aparece tracejado. */
export function Planta({ amb, itens, L }: { amb: Ambiente; itens: Item[]; L: Lugares }) {
  const W = amb.parede, D = amb.lateral ?? LATERAL, f = Math.max(W, D) / 26, l = itens.map((i, n) => ({ i, n: n + 1, g: L[i.id] })).filter(o => o.g).sort((a, b) => +pendura(a.i) - +pendura(b.i))
  return <svg className="planta" viewBox={`${-f * 2.4} ${-f * 2.4} ${W + f * 4.8} ${D + f * 3.4}`} role="img" aria-label={`Planta de ${amb.nome}: ${W} por ${D} cm`}>
    <path d={`M0 ${D}V0H${W}V${D}`} fill="none" stroke="currentColor" strokeWidth={f * .28} />
    {l.map(({ i, n, g }) => { const c = caixa(amb, i, g), p = pendura(i); return <g key={i.id}><rect x={c.x0} y={c.z0} width={c.x1 - c.x0} height={c.z1 - c.z0} fill={p ? 'none' : 'var(--so)'} stroke="currentColor" strokeWidth={f * .09} strokeDasharray={p ? `${f * .4} ${f * .3}` : undefined} /><text x={p ? c.x1 - f * .5 : (c.x0 + c.x1) / 2} y={p ? c.z0 + f * 1 : c.z1 - f * .45} fontSize={p ? f * .8 : f} fontWeight="600" textAnchor={p ? 'end' : 'middle'} fill="currentColor">{n}</text></g> })}
    <text x={W / 2} y={-f * .9} fontSize={f * .95} textAnchor="middle" fill="currentColor">{W} cm</text><text x={-f * .9} y={D / 2} fontSize={f * .95} textAnchor="middle" fill="currentColor" transform={`rotate(-90 ${-f * .9} ${D / 2})`}>{D} cm</text></svg>
}
