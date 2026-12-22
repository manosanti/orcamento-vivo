export interface Material { id: string; uso: 'porta' | 'tampo'; nome: string; cor: string; veio: boolean; ajuste: number; preco: number; ativo?: boolean }
export interface Modulo { id: string; nome: string; forma: string; grupo: string; largura: number; altura: number; profundidade: number; cobranca: 'unidade' | 'metro' | 'm2'; preco: number; ativo: boolean }
/** Onde o móvel está, em cm. Na parede: x é a distância do canto (o esquerdo no fundo, o do fundo nas laterais) e y a altura do chão.
 *  No meio da sala: x e z são o centro, a partir do canto do fundo à esquerda, e g é o giro. */
export type Lado = 'fundo' | 'esq' | 'dir' | 'meio'
export interface Lugar { lado: Lado; x: number; y: number; z?: number; g?: number }
export interface Item { id: string; modulo_id?: string; nome: string; forma: string; l: number; a: number; p: number; cobranca: Modulo['cobranca']; base: number; preco: number; opcional: boolean; escolhido: boolean; pos?: Lugar }
export interface Ambiente { id: string; nome: string; parede: number; lateral?: number; porta: string; tampo: string; itens: Item[] }
export interface Conteudo { ambientes: Ambiente[]; materiais: Material[]; livre?: boolean }
export interface Escolhas { lugar?: Record<string, Lugar>; itens?: Record<string, boolean>; porta?: Record<string, string>; tampo?: Record<string, string> }
export const COM_TAMPO = ['portas', 'gavetas', 'pia', 'cooktop', 'ilha']
export const precoDe = (m: { cobranca: string; base: number; l: number; a: number }) => Math.round(m.base * (m.cobranca === 'metro' ? m.l / 100 : m.cobranca === 'm2' ? (m.l * m.a) / 10000 : 1))
export const ligado = (i: Item, e: Escolhas) => !i.opcional || (e.itens?.[i.id] ?? i.escolhido ?? true)
/** Espelho de orc_total() no banco (0002_orcamento.sql). Mudou lá, mude aqui. */
export function total(c: Conteudo, e: Escolhas = {}, desconto = 0) {
  let s = 0
  for (const a of c.ambientes) {
    const aj = +(c.materiais.find(m => m.uso === 'porta' && m.id === (e.porta?.[a.id] ?? a.porta))?.ajuste ?? 0), pt = +(c.materiais.find(m => m.uso === 'tampo' && m.id === (e.tampo?.[a.id] ?? a.tampo))?.preco ?? 0)
    for (const i of a.itens) if (ligado(i, e)) { s += i.preco * (['servico', 'led'].includes(i.forma) ? 1 : 1 + aj / 100); if (COM_TAMPO.includes(i.forma)) s += (pt * i.l) / 100 }
  }
  return Math.round(+(s * (1 - desconto / 100)).toFixed(6))
}
export type Fileira = 'piso' | 'alto' | 'cima' | 'ilha' | 'nada'
export const fileira = (f: string, a = 0): Fileira => ['servico', 'led'].includes(f) ? 'nada' : f === 'ilha' ? 'ilha' : ['torre', 'cristaleira', 'alto', 'correr'].includes(f) || (f === 'nicho' && a >= 120) ? 'alto' : ['aereo', 'nicho', 'painel'].includes(f) ? 'cima' : 'piso'
/** Encosta os módulos da esquerda pra direita. Módulo alto ocupa as duas fileiras. */
export function posicoes(itens: Item[]) {
  let piso = 0, cima = 0; const x: Record<string, number> = {}
  for (const i of itens) { const f = fileira(i.forma, i.a); if (f === 'piso') { x[i.id] = piso; piso += i.l } else if (f === 'cima') { x[i.id] = cima; cima += i.l } else if (f === 'alto') { x[i.id] = Math.max(piso, cima); piso = cima = x[i.id] + i.l } }
  return { x, largura: Math.max(piso, cima) }
}
export const FORMAS: Record<string, string> = { portas: 'Gabinete com portas', gavetas: 'Gaveteiro', pia: 'Gabinete de pia', cooktop: 'Gabinete de cooktop', aereo: 'Armário aéreo', torre: 'Torre de forno', cristaleira: 'Cristaleira', alto: 'Armário alto', correr: 'Guarda-roupa de correr', nicho: 'Nicho ou estante', painel: 'Painel de TV', rack: 'Rack suspenso', mesa: 'Escrivaninha', ilha: 'Ilha', led: 'Luz de LED', servico: 'Serviço, sem desenho' }
