import { useMemo, useState } from 'react'
import { rs } from './base/util'
import { Cena3D } from './Cena3D'
import { Amostra } from './Cliente'
import { total, type Material } from './conta'
import { fixar, type Lugares } from './montagem'
import { MATERIAIS, MODULOS, itemDe } from './produto'
/** A mesma cena e a mesma conta que o cliente usa, dentro da tela de login. */
export function Showroom({ escuro }: { escuro: boolean }) {
  const [porta, sp] = useState('1'), mats = useMemo(() => MATERIAIS.map((m, i) => ({ ...m, id: String(i) })) as Material[], []), [itens, si] = useState(() => { const m = (n: string, l?: number) => { const x = MODULOS.find(k => k.nome.startsWith(n))!; return { ...itemDe(l ? { ...x, largura: l } : x), id: n + l } }; return [m('Armário aéreo', 90), m('Armário aéreo', 100), m('Gabinete de pia', 100), m('Gaveteiro', 90), m('Torre'), m('Ilha', 210), m('Fita')] }), [sel, ss] = useState<string | null>(null), amb = { id: 'e', nome: '', parede: 400, porta, tampo: '6', itens }, levar = (L: Lugares) => si(fixar(itens, L))
  return <div className="sr"><Cena3D mats={mats} amb={amb} noite={escuro} marcado={sel} aoTocar={x => { if (matchMedia('(pointer:coarse)').matches) ss(x) }} aoMover={levar} /><div className="sr-e" role="group" aria-label="Trocar o acabamento">{mats.filter(m => m.uso === 'porta').map(m => <button key={m.id} title={m.nome} aria-label={m.nome} aria-pressed={porta === m.id} onClick={() => sp(m.id)}><Amostra m={m} /></button>)}<strong>{rs(total({ ambientes: [amb], materiais: mats }))}</strong></div></div>
}
