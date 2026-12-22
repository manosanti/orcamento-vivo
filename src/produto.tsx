import { Hammer, Ruler, Sofa, UserRoundCog } from 'lucide-react'
import type { Banco, Linha } from './base/banco'
import type { Demo } from './base/demo'
import type { Produto } from './base/nucleo'
import { dia, id, somaDias } from './base/util'
import { precoDe, total, type Conteudo, type Item, type Material, type Modulo } from './conta'
import { Showroom } from './Showroom'
import catC from './telas/catalogo-claro.webp'
import catE from './telas/catalogo-escuro.webp'

type SemId<T> = Omit<T, 'id' | 'ativo'>
/** Catálogo de partida: o marceneiro ajusta os preços em vez de começar do zero. */
export const MATERIAIS: SemId<Material>[] = [
  { uso: 'porta', nome: 'Freijó', cor: '#a87848', veio: true, ajuste: 0, preco: 0 }, { uso: 'porta', nome: 'Nogueira', cor: '#6b432a', veio: true, ajuste: 8, preco: 0 }, { uso: 'porta', nome: 'Carvalho claro', cor: '#cdb08a', veio: true, ajuste: 0, preco: 0 },
  { uso: 'porta', nome: 'Branco fosco', cor: '#eceae4', veio: false, ajuste: 0, preco: 0 }, { uso: 'porta', nome: 'Verde sálvia', cor: '#8d9c84', veio: false, ajuste: 12, preco: 0 }, { uso: 'porta', nome: 'Grafite', cor: '#45474a', veio: false, ajuste: 5, preco: 0 },
  { uso: 'tampo', nome: 'Quartzo claro', cor: '#efece6', veio: false, ajuste: 0, preco: 890 }, { uso: 'tampo', nome: 'Granito preto', cor: '#24241f', veio: false, ajuste: 0, preco: 620 }, { uso: 'tampo', nome: 'Quartzo cinza', cor: '#a5a39d', veio: false, ajuste: 0, preco: 980 }]
const M = (nome: string, forma: string, grupo: string, largura: number, altura: number, profundidade: number, cobranca: Modulo['cobranca'], preco: number): SemId<Modulo> => ({ nome, forma, grupo, largura, altura, profundidade, cobranca, preco })
export const MODULOS = [
  M('Gabinete com portas', 'portas', 'Cozinha', 80, 90, 58, 'metro', 1150), M('Gaveteiro 3 gavetas', 'gavetas', 'Cozinha', 60, 90, 58, 'metro', 1650), M('Gabinete de pia com cuba', 'pia', 'Cozinha', 100, 90, 58, 'metro', 1380), M('Gabinete de cooktop', 'cooktop', 'Cozinha', 80, 90, 58, 'metro', 1150), M('Armário aéreo', 'aereo', 'Cozinha', 80, 70, 35, 'metro', 980), M('Torre quente', 'torre', 'Cozinha', 65, 226, 60, 'unidade', 3200), M('Cristaleira', 'cristaleira', 'Cozinha', 62, 226, 42, 'unidade', 2850), M('Despensa', 'alto', 'Cozinha', 60, 226, 58, 'metro', 2700), M('Ilha', 'ilha', 'Cozinha', 230, 91, 80, 'metro', 2600),
  M('Guarda-roupa de correr', 'correr', 'Quarto', 220, 260, 62, 'm2', 1180), M('Armário de portas', 'alto', 'Quarto', 90, 240, 58, 'm2', 1250), M('Estante aberta', 'nicho', 'Sala e escritório', 90, 220, 32, 'm2', 720), M('Nicho de parede', 'nicho', 'Sala e escritório', 80, 38, 26, 'metro', 460), M('Painel ripado de TV', 'painel', 'Sala e escritório', 200, 135, 6, 'm2', 790), M('Rack suspenso', 'rack', 'Sala e escritório', 200, 42, 40, 'metro', 860), M('Escrivaninha', 'mesa', 'Sala e escritório', 150, 75, 60, 'metro', 1050),
  M('Fita de LED embutida', 'led', 'Serviços', 0, 0, 0, 'unidade', 780), M('Entrega', 'servico', 'Serviços', 0, 0, 0, 'unidade', 350), M('Montagem', 'servico', 'Serviços', 0, 0, 0, 'unidade', 1200)]
export async function primeiros(b: Banco, empresa_id: string) { await b.por('orc_materiais', MATERIAIS.map(m => ({ ...m, empresa_id }))); await b.por('orc_modulos', MODULOS.map(m => ({ ...m, empresa_id }))) }
export const itemDe = (m: Pick<Modulo, 'nome' | 'forma' | 'largura' | 'altura' | 'profundidade' | 'cobranca' | 'preco'> & { id?: string }, x: Partial<Item> = {}): Item => { const i = { id: id(), modulo_id: m.id, nome: m.nome, forma: m.forma, l: m.largura, a: m.altura, p: m.profundidade, cobranca: m.cobranca, base: +m.preco, preco: 0, opcional: false, escolhido: true, ...x }; return { ...i, preco: precoDe(i) } }

const E = '11111111-0000-4000-8000-000000000001', U = (n: number) => `22222222-0000-4000-8000-00000000000${n}`, MB = (n: number) => `33333333-0000-4000-8000-00000000000${n}`
const antes = (d: number, h = 14, m = 0) => { const x = somaDias(new Date(), -d); x.setHours(h, m, 0, 0); return x.toISOString() }
function semente() {
  const mats = MATERIAIS.map((m, i) => ({ id: `44444444-0000-4000-8000-00000000000${i}`, empresa_id: E, ativo: true, criado_em: antes(90), ...m })), mods = MODULOS.map((m, i) => ({ id: `55555555-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`, empresa_id: E, ativo: true, criado_em: antes(90), ...m })), md = (f: string) => mods.find(x => x.nome.startsWith(f))!, mt = (n: string) => mats.find(x => x.nome === n)!.id, foto = mats.map(({ empresa_id: _, criado_em: __, ativo: ___, ...m }) => m)
  const it = (f: string, x: Partial<Item> = {}) => itemDe(md(f), x), amb = (nome: string, parede: number, porta: string, tampo: string, itens: Item[]) => ({ id: id(), nome, parede, porta: mt(porta), tampo: mt(tampo), itens })
  const P = (numero: number, v: number, cliente: string, titulo: string, situacao: string, ambientes: Conteudo['ambientes'], d: number, x: Linha = {}) => { const conteudo = { ambientes, materiais: foto }; return { id: `66666666-0000-4000-8000-000000000${numero}`, empresa_id: E, numero, vendedor_id: MB(v), cliente, telefone: `(11) 5555-0${numero}`, titulo, situacao, conteudo, escolhas: {}, desconto: 0, validade: dia(somaDias(new Date(), 15 - d)), token: `77777777-0000-4000-8000-000000000${numero}`, total: total(conteudo, {}, x.desconto ?? 0), criada_em: antes(d, 10), atualizada_em: antes(Math.max(0, d - 1)), enviada_em: situacao === 'rascunho' ? null : antes(d, 17), ...x } }
  const props = [
    P(147, 2, 'Helena Couto', 'Cozinha da Helena', 'vista', [amb('Cozinha', 460, 'Freijó', 'Quartzo claro', [it('Cristaleira', { opcional: true }), it('Armário aéreo', { l: 90 }), it('Armário aéreo', { l: 80 }), it('Armário aéreo', { l: 90 }), it('Gabinete com portas', { l: 70 }), it('Gabinete de pia', { l: 100 }), it('Gaveteiro', { l: 50 }), it('Gabinete de cooktop', { l: 40 }), it('Torre quente', { opcional: true }), it('Ilha', { opcional: true, escolhido: false }), it('Fita de LED', { opcional: true }), it('Entrega'), it('Montagem')])], 2),
    P(148, 2, 'Bianca Torres', 'Sala de TV', 'rascunho', [amb('Sala', 340, 'Nogueira', 'Quartzo claro', [it('Estante aberta', { l: 60 }), it('Painel ripado', { l: 200 }), it('Rack', { l: 200 }), it('Montagem')])], 0),
    P(146, 2, 'Rafael Antunes', 'Escritório em casa', 'producao', [amb('Escritório', 300, 'Carvalho claro', 'Quartzo claro', [it('Escrivaninha', { l: 160, pos: { lado: 'fundo', x: 90, y: 0 } }), it('Nicho', { l: 90, pos: { lado: 'fundo', x: 90, y: 150 } }), it('Nicho', { l: 70, pos: { lado: 'fundo', x: 180, y: 150 } }), it('Estante aberta', { l: 90, pos: { lado: 'esq', x: 40, y: 0 } }), it('Entrega'), it('Montagem')])], 9, { aprovada_em: antes(6, 21), aprovada_por: 'Rafael Antunes' }),
    P(145, 1, 'Juliano Peixoto', 'Quarto do casal', 'enviada', [amb('Quarto', 420, 'Branco fosco', 'Quartzo claro', [it('Armário de portas', { l: 90 }), it('Guarda-roupa', { l: 280 }), it('Montagem')])], 5),
    P(144, 1, 'Marta Siqueira', 'Cozinha compacta', 'aprovada', [amb('Cozinha', 280, 'Verde sálvia', 'Granito preto', [it('Armário aéreo', { l: 80 }), it('Armário aéreo', { l: 100 }), it('Gabinete de pia', { l: 100 }), it('Gaveteiro', { l: 80 }), it('Despensa', { l: 60 }), it('Entrega'), it('Montagem')])], 11, { aprovada_em: antes(1, 20), aprovada_por: 'Marta Siqueira' }),
    P(141, 2, 'Otávio Prado', 'Closet', 'perdida', [amb('Closet', 300, 'Grafite', 'Quartzo claro', [it('Guarda-roupa', { l: 260 })])], 24)]
  const ev = (n: number, d: number, h: number, m: number, quem: string, texto: string) => ({ id: id(), empresa_id: E, proposta_id: `66666666-0000-4000-8000-000000000${n}`, quem, texto, criado_em: antes(d, h, m) })
  return {
    usuarios: [[1, 'dono'], [2, 'vendas'], [3, 'producao']].map(([n, e]) => ({ id: U(n as number), email: `${e}@demo.com`, senha: 'demo1234' })),
    empresas: [{ id: E, produto: 'orcamento', nome: 'Marcenaria Veio Vivo', telefone: '(11) 5555-0100', config: { desconto_max: 5, condicoes: 'Entrada de 40% na medição final e o restante na entrega. Prazo de 35 a 45 dias. Garantia de 5 anos nas ferragens.' }, criada_em: antes(90) }],
    membros: [[1, 'Osvaldo Ramos', 'dono', 'dono'], [2, 'Camila Freire', 'vendas', 'vendedor'], [3, 'Nivaldo Costa', 'producao', 'producao']].map(([n, nome, e, papel]) => ({ id: MB(n as number), empresa_id: E, usuario_id: U(n as number), nome, email: `${e}@demo.com`, papel, ativo: true, criado_em: antes(80) })),
    convites: [], orc_materiais: mats, orc_modulos: mods, orc_propostas: props,
    orc_eventos: [ev(147, 2, 17, 0, 'loja', 'Proposta enviada'), ev(147, 1, 12, 10, 'cliente', 'Abriu a proposta'), ev(147, 1, 12, 14, 'cliente', 'Pôs Ilha'), ev(147, 1, 12, 16, 'cliente', 'Tirou Ilha'), ev(147, 0, 8, 42, 'cliente', 'Pôs Ilha'), ev(147, 0, 8, 44, 'cliente', 'Tirou Ilha'), ev(146, 6, 21, 0, 'cliente', 'Rafael Antunes aprovou'), ev(145, 5, 17, 0, 'loja', 'Proposta enviada'), ev(144, 1, 20, 5, 'cliente', 'Marta Siqueira aprovou')] }
}
const TRAVADA = ['aprovada', 'producao', 'entregue']
const demo: Demo = {
  chave: 'orcamento-2', semente,
  ve(t, l, eu, m) { if (t === 'orc_propostas') return eu.papel === 'dono' || (eu.papel === 'vendedor' && l.vendedor_id === eu.id); if (t === 'orc_eventos') return eu.papel === 'dono' || m.orc_propostas.some(p => p.id === l.proposta_id && p.vendedor_id === eu.id); if (t === 'orc_modulos' || t === 'orc_materiais') return eu.papel !== 'producao'; if (t === 'convites') return eu.papel === 'dono'; return true },
  confere(t, n, a, eu, m) {
    if (['orc_modulos', 'orc_materiais', 'convites'].includes(t) && eu.papel !== 'dono') throw new Error('Seu cargo não permite isso.')
    if (t !== 'orc_propostas') return
    const cfg = m.empresas.find(e => e.id === n.empresa_id)!.config
    if (!a) { n.numero = Math.max(100, ...m.orc_propostas.filter(p => p.empresa_id === n.empresa_id).map(p => p.numero)) + 1; if (eu.papel === 'vendedor') n.vendedor_id = eu.id; n.criada_em = new Date().toISOString() }
    if (a && TRAVADA.includes(a.situacao) && TRAVADA.includes(n.situacao) && JSON.stringify([a.conteudo, a.escolhas, a.desconto]) !== JSON.stringify([n.conteudo, n.escolhas, n.desconto])) throw new Error('Proposta aprovada não muda. Peça pro dono reabrir.')
    if (eu.papel === 'vendedor' && n.desconto > (cfg.desconto_max ?? 5)) throw new Error(`Seu limite de desconto é ${cfg.desconto_max ?? 5}%`)
    n.total = total(n.conteudo, n.escolhas, n.desconto); n.atualizada_em = new Date().toISOString()
  },
  funcoes: (() => {
    const pub = (p: Linha, t: any) => { const e = t.empresas.find((e: Linha) => e.id === p.empresa_id); return { numero: p.numero, cliente: p.cliente, titulo: p.titulo, situacao: p.situacao, conteudo: p.conteudo, escolhas: p.escolhas, desconto: p.desconto, validade: p.validade, total: p.total, aprovada_por: p.aprovada_por, aprovada_em: p.aprovada_em, vencida: p.validade < dia(new Date()), empresa: { nome: e.nome, telefone: e.telefone, condicoes: e.config.condicoes ?? '' } } }
    const nota = (t: any, p: Linha, texto: string) => t.orc_eventos.push({ id: id(), empresa_id: p.empresa_id, proposta_id: p.id, quem: 'cliente', texto, criado_em: new Date().toISOString() }), viva = (t: any, k: string) => { const p = t.orc_propostas.find((p: Linha) => p.token === k && ['enviada', 'vista'].includes(p.situacao) && p.validade >= dia(new Date())); if (!p) throw new Error('Esta proposta não aceita mais mudanças'); return p }
    return {
      ver_proposta(a: any, c: any) { const p = c.t.orc_propostas.find((p: Linha) => p.token === a.t && p.situacao !== 'rascunho'); if (!p) return null; if (p.situacao === 'enviada') { p.situacao = 'vista'; p.vista_em = new Date().toISOString(); nota(c.t, p, 'Abriu a proposta') } return pub(p, c.t) },
      escolher(a: any, c: any) { const p = viva(c.t, a.t); p.escolhas = p.conteudo.livre === false ? { ...a.e, lugar: {} } : a.e; p.total = total(p.conteudo, a.e, p.desconto); if (a.nota) nota(c.t, p, a.nota); return pub(p, c.t) },
      aprovar_proposta(a: any, c: any) { const p = viva(c.t, a.t); Object.assign(p, { situacao: 'aprovada', aprovada_em: new Date().toISOString(), aprovada_por: a.nome.trim() }); nota(c.t, p, p.aprovada_por + ' aprovou'); return pub(p, c.t) },
      orc_producao(a: any, c: any) { return c.t.orc_propostas.filter((p: Linha) => p.empresa_id === a.e && TRAVADA.includes(p.situacao)).map((p: Linha) => ({ id: p.id, numero: p.numero, cliente: p.cliente, titulo: p.titulo, situacao: p.situacao, aprovada_em: p.aprovada_em, escolhas: p.escolhas, conteudo: { materiais: p.conteudo.materiais.map(({ preco: _, ajuste: __, ...m }: any) => m), ambientes: p.conteudo.ambientes.map((x: any) => ({ ...x, itens: x.itens.map(({ preco: _, base: __, ...i }: any) => i) })) } })) },
      orc_andar(a: any, c: any) { const p = c.t.orc_propostas.find((p: Linha) => p.id === a.p); if (p) p.situacao = a.nova } }
  })()
}
export const produto: Produto = {
  chave: 'orcamento', nome: 'Orçamento Vivo', empresa: 'sua marcenaria', exemploEmpresa: 'Marcenaria do Zé', demo, primeiros, config: { desconto_max: 5, condicoes: '' },
  marca: Sofa, sobre: 'Monte em 3D com o seu catálogo e mande um link que o cliente aprova.', icones: { dono: UserRoundCog, vendedor: Ruler, producao: Hammer },
  vitrine: [{ vivo: Showroom, titulo: ['O cliente troca o acabamento', 'e vê o preço na hora.'] }, { imagem: [catC, catE], titulo: ['Seu catálogo já vira 3D,', 'ninguém modela nada.'], texto: 'Cada módulo tem medida e preço.' }],
  papeis: { dono: ['Dono', 'Vê tudo, muda preços e convida a equipe'], vendedor: ['Vendedor', 'Monta e envia as próprias propostas, com limite de desconto'], producao: ['Produção', 'Vê as medidas do que foi aprovado, sem preço'] },
  contas: [{ email: 'dono@demo.com', nome: 'Osvaldo', papel: 'Dono', cargo: 'dono' }, { email: 'vendas@demo.com', nome: 'Camila', papel: 'Vendas', cargo: 'vendedor' }, { email: 'producao@demo.com', nome: 'Nivaldo', papel: 'Produção', cargo: 'producao' }]
}
