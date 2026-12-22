# Decisões

Perguntas feitas antes de construir, com a resposta escolhida. Mudou de ideia em alguma? O lugar de mexer está entre parênteses.

## Produto

**De onde vem o 3D? Alguém modela cada projeto?** Não. O 3D sai do catálogo: 19 módulos de partida com medida e preço. O vendedor junta módulos na parede e o desenho se monta sozinho.

**E um móvel fora do padrão?** O dono cria um módulo novo escolhendo um desenho parecido, a medida e o preço. Curva e peça artística ficam de fora: pra isso, foto e valor fechado.

**Mudou o preço do catálogo, muda proposta enviada?** Não. A proposta guarda o preço do dia.

**O cliente pode mexer no preço?** Só pelo que o vendedor marcou como opcional e pelo acabamento. O total é recalculado no banco na hora de aprovar.

**Desconto?** O dono define o limite do vendedor. Passou, o banco recusa.

**O que a produção vê?** Peças, medidas e acabamento aprovados. Preço não chega nem escondido.

**Onde o móvel pode ficar?** Em qualquer uma das três paredes ou solto na sala. Pendurado escolhe a altura; solto gira de 90 em 90. Dois móveis nunca ocupam o mesmo espaço: quando a parede tem folga, o vizinho dá licença; quando não tem, a peça volta pra onde estava.

**O cliente pode mexer na montagem?** Pode, se a loja deixar (Condições, ligado de fábrica). Lugar não muda preço. O histórico mostra o que ele mudou, e se a loja mexer depois, vale a montagem da loja.

**E na produção?** A folha traz a planta numerada e, em cada peça, a parede e a distância do canto.

## Conta e equipe

**Quem é a conta: a pessoa ou a empresa?** A empresa. Os dados são dela. Cada pessoa tem o próprio login e pode participar de mais de uma (`0001_base.sql`).

**Como o funcionário entra?** O dono cria um convite com nome e cargo e manda o link no WhatsApp. O link vale 7 dias e serve uma vez. Ninguém divide senha.

**E se o cargo tiver outro nome na empresa?** O dono digita o nome ("Projetista", "Auxiliar") e escolhe qual acesso ele tem. O nome aparece na tela; quem manda na permissão é o acesso (`0005_cargo.sql`).

**E quando alguém sai?** O dono desativa. A pessoa perde o acesso na hora e o histórico dela fica.

**O dono pode se trancar pra fora?** Não. O banco recusa tirar o último dono.

**O cliente final cria conta?** Não. Ele recebe um link com código impossível de adivinhar. Menos passo, mais resposta. Quem tem o link vê aquela proposta, consulta ou conserto, e nada além.

**Onde mora a permissão?** No banco. A tela só esconde o botão; quem barra é a regra no Postgres.

**WhatsApp automático?** Ainda não. O app escreve a mensagem e abre o WhatsApp; a pessoa aperta enviar. A API oficial cobra por mensagem e pede conta aprovada, então fica pra quando houver cliente.
