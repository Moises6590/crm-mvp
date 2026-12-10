# Diário do processo agêntico

Como este CRM está sendo desenvolvido com o Claude Code: o pedido, o que o agente fez,
como foi verificado e o que deu errado. A pessoa decide e aprova; o agente executa e relata.

O MVP inicial (API, funil e contatos) já estava nos primeiros commits, antes deste diário.

## 2026-12-10 — Retomada do projeto
- **Pedido:** abrir o arquivo compactado do projeto e continuar a partir dele.
- **Agente:** extraiu, leu `CONTEXTO.md` e `CLAUDE.md`, instalou as dependências.
- **Verificação:** 4 testes e typecheck passando antes de qualquer mudança.
- **Pendência:** `npm install` apontou 3 vulnerabilidades (2 altas, 1 moderada), ainda não analisadas.

## 2026-12-10 — Tarefa 1: detalhe do negócio
- **Pedido:** "pode começar pela tarefa 1".
- **Agente:** criou `DealDetail.tsx`, que usa a API de atividades já existente.
- **Verificação:** testes, typecheck, build e, no navegador, registro de uma atividade e volta ao funil.
- **Não verificado:** troca de etapa pela tela de detalhe.
- **Tropeços:** o primeiro script de edição era em Python, que não está instalado (refeito em Node);
  a captura de tela falhou, e o agente testou a página pelos elementos.

## 2026-12-10 — Correção: excluir contato
- **Achado:** ao revisar o cliente de API, o agente suspeitou do `DELETE` e confirmou o erro 400.
  Os testes do backend passavam, porque não exercitavam o cliente do front.
- **Pedido:** "sim, corrige o botão excluir".
- **Agente:** só envia `Content-Type` quando há corpo.
- **Verificação:** teste novo em `frontend/test/`, que falha sem a correção e passa com ela.

## 2026-12-10 — Tarefa 2: empresas
- **Plano apresentado:** aba Empresas (listar, criar, editar, excluir), empresa no formulário de contato,
  testes do cliente de API, diário e commit. A API já existia, então a mudança ficou no front.
- **Pedido:** "sim, pode seguir com a tarefa 2".
- **Agente:** criou `Companies.tsx` e o campo de empresa no novo contato.
- **Verificação:** testes (inclui um novo para empresas), typecheck, build e, no navegador,
  edição de uma empresa e criação de um contato vinculado.
- **Não verificado no navegador:** criar e excluir empresa (cobertos pelo teste do cliente de API).
- **Limitações:** excluir não pede confirmação; contato já existente ainda não pode trocar de empresa.
- **Tropeço:** no Windows, parar o `npm run dev` não encerrava os processos filhos. Os servidores da
  tarefa 1 seguiram ligados e o banco de teste não foi apagado, embora o agente tivesse relatado que sim.
  Percebido na tarefa 2; os processos foram encerrados pelo id e o banco, removido.

## Como trabalhamos daqui em diante
1. Plano curto antes de cada tarefa, aprovado pela pessoa.
2. Um commit por tarefa, dizendo como foi verificado.
3. Teste para cada mudança de comportamento.
4. Uma entrada neste diário, incluindo o que deu errado.
