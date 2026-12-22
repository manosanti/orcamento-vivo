# Orçamento Vivo

Sistema de propostas pra marcenaria. O vendedor monta o ambiente em 3D com o catálogo da loja e manda um link; o cliente troca o acabamento, tira opcionais, muda os móveis de lugar e aprova.

![Montador 3D com a ficha da torre quente aberta e a lista de móveis com preço](docs/montador.webp)

Projeto próprio, sem cliente por trás. A empresa, as pessoas e os valores da demonstração são inventados.

## O que faz

- **Montagem em 3D:** o móvel é arrastado pra qualquer parede ou pro meio da sala. Um não atravessa o outro, e o vizinho abre espaço quando a parede tem folga.
- **Preço na hora:** trocar porta, tampo ou opcional muda o total. A tela calcula, e o banco recalcula na aprovação.
- **Catálogo da loja:** 19 módulos de partida, com medida, preço e forma de cobrar. O dono cria os dele.
- **Produção:** depois de aprovada, a proposta vira folha com planta numerada, medidas e posição de cada peça. O preço não chega nem na resposta do banco.

![Página do cliente no tema escuro, com a cozinha iluminada à noite](docs/cliente.webp)

![Folha de produção com foto, planta numerada e tabela de peças](docs/producao.webp)

## Quem vê o quê

| Cargo | Acesso | Conta de demonstração |
|---|---|---|
| Dono | tudo, inclusive catálogo, equipe e limite de desconto | `dono@demo.com` |
| Vendedor | só as próprias propostas, com desconto até o limite | `vendas@demo.com` |
| Produção | peças, medidas e acabamento, sem preço | `producao@demo.com` |

## Tecnologia

React 18, TypeScript, Vite, Three.js, Supabase (PostgreSQL, Row Level Security, Realtime e Auth), CSS puro.

- **3D sem modelo pronto:** os móveis, a madeira e a luz são gerados em código a partir das medidas do catálogo (`src/cena.ts`).
- **Regras de montagem separadas da tela:** colisão, encaixe e medidas ficam em funções puras (`src/montagem.ts`), testadas com 10 mil movimentos sorteados.
- **A conta bate nos dois lados:** um teste sorteia 300 orçamentos e compara o total da tela com o do banco.

## Rodar

```
npm install
npm run dev
```

Sem configurar nada, abre em **demonstração**: os dados ficam no navegador e voltam ao exemplo a cada dia. Dá pra entrar com um clique no cargo ou com as contas acima, senha `demo1234`.

## Ligar no Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. No SQL Editor, rode os arquivos de `supabase/migrations` em ordem, do `0001` ao `0006`.
3. Copie `.env.example` pra `.env` e preencha com a URL e a chave `anon`. Nunca use a `service_role` aqui.
4. Em Authentication, URL Configuration, ponha o endereço do site. É pra lá que volta o link de "esqueci a senha".
5. `npm run build` gera a pasta `dist`, que é um site estático.
6. Abra o site, crie sua conta e a empresa. Você vira o dono e convida a equipe por link.

Login com Google é opcional: ligue o provedor no Supabase e ponha `VITE_LOGIN_GOOGLE=1` no `.env`.

## Testes

```
npm run tipos
npm run teste
```

Os testes rodam as migrações num Postgres embutido ([PGlite](https://pglite.dev)) e tentam furar as permissões. Conferem, por exemplo, que uma empresa não lê a outra, que o vendedor não passa do limite de desconto, que a produção não recebe preço e que proposta aprovada não muda.

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `supabase/migrations` | tabelas, regras e permissões |
| `src/cena.ts` | sala, móveis, luz e câmera em Three.js |
| `src/montagem.ts` | onde cada móvel pode ficar |
| `src/conta.ts` | cálculo do preço |
| `src/base/` | login, convite, equipe, tema, conexão com o banco e modo demonstração |
| `testes` | testes do banco e da montagem |

O porquê de cada escolha está em [DECISOES.md](DECISOES.md).

## O que falta

- Testar login, tempo real e envio de e-mail num projeto Supabase de verdade. Nos testes, a autenticação é imitada.
- Cobrança: não há assinatura nem limite por plano.
- O WhatsApp abre com a mensagem pronta, e a pessoa aperta enviar. Não há envio automático.
