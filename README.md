<a href="https://manosanti.github.io/orcamento-vivo/"><img src="docs/capa.webp" width="100%" alt="Orçamento Vivo"></a>

<h1 align="center">Orçamento Vivo</h1>

<p align="center">Sistema de propostas pra marcenaria. O vendedor monta o ambiente em 3D com o catálogo da loja e manda um link; o cliente troca o acabamento, tira opcionais, muda os móveis de lugar e aprova.</p>

<p align="center">
  <a href="https://manosanti.github.io/orcamento-vivo/"><img src="https://img.shields.io/badge/Abrir%20demonstra%C3%A7%C3%A3o-171717?style=for-the-badge" alt="Abrir demonstração"></a>
  <a href="https://manosanti.github.io/orcamento-vivo/#link-77777777-0000-4000-8000-000000000147"><img src="https://img.shields.io/badge/Abrir%20como%20cliente-167447?style=for-the-badge" alt="Abrir como cliente"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232a?style=flat-square&logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/Supabase-171717?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169e1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite">
</p>

## Veja funcionando

O cliente troca o acabamento, acende a luz da noite e arrasta a torre do forno pra outra parede. O preço acompanha.

<img src="docs/demo.webp" width="100%" alt="O cliente troca o acabamento, acende a luz da noite e arrasta a torre do forno pra outra parede. O preço acompanha.">

Quer testar? A demonstração abre sem cadastro:

1. Entre como **Vendas**, abra a **Cozinha da Helena** e arraste a torre do forno pra outra parede.
2. Abra **como cliente** e troque a porta: o preço muda na hora.
3. Entre como **Produção** e veja que o preço não aparece em lugar nenhum.

## O que faz

- **Montagem em 3D:** o móvel é arrastado pra qualquer parede ou pro meio da sala. Um não atravessa o outro, e o vizinho abre espaço quando a parede tem folga.
- **Preço na hora:** trocar porta, tampo ou opcional muda o total. A tela calcula, e o banco recalcula na aprovação.
- **Catálogo da loja:** 19 módulos de partida, com medida, preço e forma de cobrar. O dono cria os dele.
- **Produção:** depois de aprovada, a proposta vira folha com planta numerada, medidas e posição de cada peça. O preço não chega nem na resposta do banco.

<table>
  <tr>
    <td width="50%"><img src="docs/montador.webp" alt="A loja monta o ambiente"><br><sub>A loja monta o ambiente</sub></td>
    <td width="50%"><img src="docs/cliente.webp" alt="O cliente vê com a luz da noite"><br><sub>O cliente vê com a luz da noite</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/verde.webp" alt="Outro acabamento, outro preço"><br><sub>Outro acabamento, outro preço</sub></td>
    <td width="50%"><img src="docs/producao.webp" alt="A produção recebe a planta numerada"><br><sub>A produção recebe a planta numerada</sub></td>
  </tr>
</table>

## Quem vê o quê

| Cargo | Acesso |
|---|---|
| Dono | tudo, inclusive catálogo, equipe e limite de desconto |
| Vendedor | só as próprias propostas, com desconto até o limite |
| Produção | peças, medidas e acabamento, sem preço |

A permissão fica no banco, não só na tela.

## Por dentro

- **3D sem modelo pronto:** os móveis, a madeira e a luz são gerados em código a partir das medidas do catálogo (`src/cena.ts`).
- **Regras de montagem separadas da tela:** colisão, encaixe e medidas ficam em funções puras (`src/montagem.ts`), testadas com 10 mil movimentos sorteados.
- **A conta bate nos dois lados:** um teste sorteia 300 orçamentos e compara o total da tela com o do banco.
- **Testes que tentam furar as regras:** rodam as migrações num Postgres embutido ([PGlite](https://pglite.dev)) e conferem que uma empresa não lê a outra, que o vendedor não passa do limite de desconto, que a produção não recebe preço e que proposta aprovada não muda.
- **No ar a cada envio:** o GitHub Actions testa, monta e atualiza o site.

| Pasta | O que tem |
|---|---|
| `supabase/migrations` | tabelas, regras e permissões |
| `src/cena.ts` | sala, móveis, luz e câmera em Three.js |
| `src/montagem.ts` | onde cada móvel pode ficar |
| `src/conta.ts` | cálculo do preço |
| `src/base/` | login, convite, equipe, tema, conexão com o banco e modo demonstração |

O porquê de cada escolha está em [DECISOES.md](DECISOES.md).

## Rodar no seu computador

```bash
npm install
npm run dev
```

Sem configurar nada, abre em demonstração: os dados ficam no navegador e voltam ao exemplo a cada dia.

<details>
<summary><b>Ligar num banco de verdade (Supabase)</b></summary>

1. Crie um projeto no [Supabase](https://supabase.com).
2. No SQL Editor, rode os arquivos de `supabase/migrations` em ordem, do `0001` ao `0006`.
3. Copie `.env.example` pra `.env` e preencha com a URL e a chave `anon`. Nunca use a `service_role` aqui.
4. Em Authentication, URL Configuration, ponha o endereço do site.
5. Abra o site, crie sua conta e a empresa. Você vira o dono e convida a equipe por link.

Login com Google é opcional: ligue o provedor no Supabase e ponha `VITE_LOGIN_GOOGLE=1` no `.env`.

</details>

## Próximos passos

- Testar login, tempo real e envio de e-mail num projeto Supabase de verdade. Nos testes, a autenticação é imitada.
- Cobrança por assinatura.
- Envio automático pelo WhatsApp. Hoje ele abre com a mensagem pronta, e a pessoa aperta enviar.

---

Feito por [Lucas Santiago](https://github.com/manosanti). Projeto próprio: a empresa, as pessoas e os valores da demonstração são inventados.
