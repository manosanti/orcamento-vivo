// Roda as migrações num Postgres embutido (PGlite) e tenta quebrar as permissões.
// O que NÃO é testado aqui: o serviço de login do Supabase. Só imito o que ele entrega ao banco (papel + claims).
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { readFileSync, readdirSync } from 'node:fs'
import { randomUUID as uid } from 'node:crypto'
const db = new PGlite({ extensions: { btree_gist } })
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key, email text);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 grant usage on schema auth to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
 alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`)
const dir = new URL('../supabase/migrations/', import.meta.url)
for (const f of readdirSync(dir).sort()) { try { await db.exec(readFileSync(new URL(f, dir), 'utf8')) } catch (e) { console.error('ERRO em', f, e.message, e.position); process.exit(1) } }

let ok = 0, mal = 0
const como = async (u, q, p = []) => db.transaction(async t => {
  await t.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(u ? { sub: u.id, email: u.email, role: 'authenticated' } : { role: 'anon' })])
  await t.exec(`set local role ${u ? 'authenticated' : 'anon'}`); return (await t.query(q, p)).rows })
const passa = (n, c) => { c ? ok++ : (mal++, console.log('  FALHOU:', n)); if (c) console.log('  ok:', n) }
const barra = async (n, f, trecho) => { try { const r = await f(); passa(n + ' (devia barrar, voltou ' + JSON.stringify(r).slice(0, 80) + ')', false) } catch (e) { passa(n, !trecho || e.message.includes(trecho)); if (trecho && !e.message.includes(trecho)) console.log('   ', e.message) } }
const pessoa = async n => { const u = { id: uid(), email: n + '@teste.com' }; await db.query('insert into auth.users values ($1,$2)', [u.id, u.email]); return u }
const criar = async (u, prod, cfg = {}) => (await como(u, `select criar_empresa($1,'Loja ${prod}','1199','Dono Teste',$2) id`, [prod, JSON.stringify(cfg)]))[0].id
const convidar = async (dono, e, papel, u) => { const [c] = await como(dono, 'insert into convites(empresa_id,papel,nome) values ($1,$2,$2) returning token', [e, papel]); await como(u, 'select aceitar_convite($1,$2)', [c.token, 'Pessoa ' + papel]); return c.token }

console.log('Base'); const [ana, bia, caio, dani, eva] = await Promise.all(['ana', 'bia', 'caio', 'dani', 'eva'].map(pessoa))
const o1 = await criar(ana, 'orcamento', { desconto_max: 5 }), o2 = await criar(bia, 'orcamento')
passa('dono vê só a própria empresa', (await como(ana, 'select id from empresas')).length === 1)
const tk = await convidar(ana, o1, 'vendedor', caio); await convidar(ana, o1, 'producao', dani); await convidar(ana, o1, 'vendedor', eva)
await barra('convite não serve duas vezes', () => como(bia, 'select aceitar_convite($1,$2)', [tk, 'Bia Intrusa']), 'não vale mais')
await barra('cargo que não existe', () => como(ana, `insert into convites(empresa_id,papel) values ($1,'dentista')`, [o1]), 'não existe')
passa('vendedor não vira dono sozinho', (await como(caio, `update membros set papel='dono' where usuario_id=$1 returning id`, [caio.id])).length === 0)
await barra('ninguém se põe em outra empresa', () => como(bia, `insert into membros(empresa_id,usuario_id,nome,papel) values ($1,$2,'Bia','dono')`, [o1, bia.id]))
{ const fe = await pessoa('fe'), [c] = await como(ana, `insert into convites(empresa_id,papel,cargo,nome) values ($1,'producao','Dono da oficina','Fê') returning token`, [o1]); passa('convite mostra o cargo digitado', (await como(null, 'select ver_convite($1) v', [c.token]))[0].v.cargo === 'Dono da oficina'); await como(fe, 'select aceitar_convite($1,$2)', [c.token, 'Fê Costa'])
  const [m] = await como(fe, 'select papel, cargo from membros where usuario_id=$1', [fe.id]); passa('cargo digitado vem do convite', m.cargo === 'Dono da oficina' && m.papel === 'producao'); passa('cargo é só o nome, não dá acesso', (await como(fe, `update empresas set nome='Minha' where id=$1 returning id`, [o1])).length === 0)
  passa('ninguém troca o próprio cargo', (await como(fe, `update membros set cargo='Chefe' where usuario_id=$1 returning id`, [fe.id])).length === 0); passa('dono troca o cargo', (await como(ana, `update membros set cargo='Auxiliar' where usuario_id=$1 returning id`, [fe.id])).length === 1) }
await barra('empresa não fica sem dono', () => como(ana, `update membros set ativo=false where usuario_id=$1`, [ana.id]), 'pelo menos um dono')
await barra('dono não troca o produto', () => como(ana, `update empresas set produto='outro' where id=$1`, [o1]), 'permission denied')

console.log('Orçamento'); const conteudo = { materiais: [{ id: 'p1', uso: 'porta', ajuste: 0 }, { id: 'p2', uso: 'porta', ajuste: 10 }, { id: 't1', uso: 'tampo', preco: 800 }], ambientes: [{ id: 'a', porta: 'p1', tampo: 't1', itens: [{ id: '1', forma: 'portas', l: 80, preco: 1000 }, { id: '2', forma: 'aereo', l: 80, preco: 500, opcional: true, escolhido: false }, { id: '3', forma: 'servico', l: 0, preco: 300 }] }] }
await como(ana, `insert into orc_modulos(empresa_id,nome,forma,preco) values ($1,'Gaveteiro','gavetas',900)`, [o1])
const mem = async u => (await como(u, 'select id from membros where usuario_id=$1', [u.id]))[0].id
const [p] = await como(caio, `insert into orc_propostas(empresa_id,vendedor_id,cliente,titulo,conteudo,numero) values ($1,$2,'Helena','Cozinha',$3,0) returning *`, [o1, await mem(ana), JSON.stringify(conteudo)])
passa('vendedor assina a própria proposta mesmo mandando outro id', p.vendedor_id === await mem(caio)); passa('total no banco: 1000 + 640 de tampo + 300 = 1940', +p.total === 1940)
passa('outro vendedor não vê', (await como(eva, 'select id from orc_propostas')).length === 0); passa('outra empresa não vê', (await como(bia, 'select id from orc_propostas')).length === 0); passa('dono vê', (await como(ana, 'select id from orc_propostas')).length === 1)
await barra('vendedor passa do teto de desconto', () => como(caio, 'update orc_propostas set desconto=20 where id=$1', [p.id]), 'limite de desconto')
passa('vendedor não mexe no catálogo', (await como(caio, 'update orc_modulos set preco=1 returning id')).length === 0)
passa('rascunho não abre pelo link', (await como(null, 'select ver_proposta($1) v', [p.token]))[0].v === null)
await como(caio, `update orc_propostas set situacao='enviada' where id=$1`, [p.id])
await como(caio, 'select ver_proposta($1)', [p.token]); passa('loja espiando não marca como vista', (await como(ana, 'select situacao from orc_propostas'))[0].situacao === 'enviada')
await como(null, 'select ver_proposta($1)', [p.token]); passa('cliente abrindo marca como vista', (await como(ana, 'select situacao from orc_propostas'))[0].situacao === 'vista')
const esc = (await como(null, 'select escolher($1,$2,$3) v', [p.token, JSON.stringify({ itens: { 2: true }, porta: { a: 'p2' }, preco: 1, total: 1 }), 'Pôs o armário']))[0].v
passa('cliente escolhe e o banco recalcula: (1000+500)*1,1+640+300 = 2590', +esc.total === 2590)
await barra('anônimo não lê a tabela direto', () => como(null, 'select * from orc_propostas'), 'permission denied')
await como(null, 'select aprovar_proposta($1,$2)', [p.token, 'Helena Couto']); await barra('aprovar duas vezes', () => como(null, 'select aprovar_proposta($1,$2)', [p.token, 'Outra']), 'já foi respondida')
{ const it = JSON.parse(JSON.stringify(conteudo)).ambientes[0].itens[0].id; const [n] = await como(caio, `insert into orc_propostas(empresa_id,vendedor_id,cliente,titulo,conteudo,numero) values ($1,$2,'Lia','Sala',$3,0) returning *`, [o1, await mem(caio), JSON.stringify(conteudo)]); await como(caio, `update orc_propostas set situacao='enviada' where id=$1`, [n.id])
  const e = { lugar: { [it]: { lado: 'esq', x: 40, y: 0, xss: '<b>' }, 'nao-existe': { lado: 'esq', x: 1, y: 0 } } }, r = (await como(null, 'select escolher($1,$2,$3) v', [n.token, JSON.stringify(e), 'Mudou de lugar']))[0].v
  passa('cliente muda móvel de lugar', r.escolhas.lugar[it]?.x === 40); passa('lugar só aceita id e campo conhecidos', Object.keys(r.escolhas.lugar).length === 1 && !r.escolhas.lugar[it].xss); passa('mudar de lugar não muda o preço', r.total === +n.total)
  await como(caio, `update orc_propostas set conteudo = conteudo || '{"livre":false}' where id=$1`, [n.id]); const q = (await como(null, 'select escolher($1,$2,$3) v', [n.token, JSON.stringify(e), 'Mudou de lugar']))[0].v; passa('loja pode travar a montagem', Object.keys(q.escolhas.lugar).length === 0); await como(caio, 'delete from orc_propostas where id=$1', [n.id]) }
await barra('aprovada não muda', () => como(caio, `update orc_propostas set conteudo='{"ambientes":[]}' where id=$1`, [p.id]), 'não muda')
passa('produção não lê propostas direto', (await como(dani, 'select id from orc_propostas')).length === 0)
const pr = (await como(dani, 'select orc_producao($1) v', [o1]))[0].v; passa('produção recebe medidas sem preço', pr.length === 1 && !JSON.stringify(pr).includes('preco')); await barra('vendedor não chama a lista de produção', () => como(caio, 'select orc_producao($1)', [o1]), 'Sem permissão')

{ // a conta da tela (conta.ts) tem que bater com a do banco (orc_total)
  const { transformSync } = await import('esbuild'), { code } = transformSync(readFileSync(new URL('../src/conta.ts', import.meta.url), 'utf8'), { loader: 'ts', format: 'esm' }), { total } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  let bate = true; const R = n => Math.floor(Math.random() * n), F = ['portas', 'aereo', 'pia', 'ilha', 'torre', 'servico', 'led']
  for (let k = 0; k < 300; k++) { const c = { materiais: [...conteudo.materiais, { id: 't2', uso: 'tampo', preco: 733.5 }], ambientes: ['a', 'b'].map(id => ({ id, porta: 'p' + (1 + R(2)), tampo: 't' + (1 + R(2)), itens: Array.from({ length: 1 + R(6) }, (_, i) => ({ id: id + i, forma: F[R(7)], l: 40 + R(90), preco: 100 + R(3000), opcional: !R(2), escolhido: !R(3) })) })) }, e = { itens: { a0: !R(2), b1: !R(2) }, porta: { a: 'p2' }, tampo: { b: 't1' } }, d = [0, 5, 12.5][R(3)]
    const b = +(await db.query('select orc_total($1,$2,$3) t', [JSON.stringify(c), JSON.stringify(e), d])).rows[0].t; if (Math.abs(b - total(c, e, d)) > 0) { bate = false; console.log(b, total(c, e, d), d) } }
  passa('300 orçamentos sorteados: tela e banco dão o mesmo total', bate) }
passa('desativado perde o acesso na hora', (await como(ana, 'update membros set ativo=false where id=$1 returning id', [await mem(caio)])).length === 1 && (await como(caio, 'select id from orc_propostas')).length === 0)
passa('token inventado não abre nada', (await como(null, 'select ver_proposta($1) v', [uid()]))[0].v === null)
console.log(`\n${ok} passaram, ${mal} falharam`); process.exit(mal ? 1 : 0)
