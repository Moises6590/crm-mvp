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

## Como trabalhamos daqui em diante
1. Plano curto antes de cada tarefa, aprovado pela pessoa.
2. Um commit por tarefa, dizendo como foi verificado.
3. Teste para cada mudança de comportamento.
4. Uma entrada neste diário, incluindo o que deu errado.
