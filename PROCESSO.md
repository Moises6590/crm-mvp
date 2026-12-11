# Diário do processo agêntico

Como desenvolvi este CRM com o Claude Code: o que pedi, o que o agente fez,
como foi verificado e o que deu errado. Eu decido e aprovo; o agente executa e me relata.

O MVP inicial (API, funil e contatos) já estava nos primeiros commits, antes deste diário.

> **Como ler:** cada bloco é uma etapa. "Pedido" é o que eu escrevi, "Agente" é o que a
> inteligência artificial fez, "Verificação" é como se conferiu e "Tropeço" é o que deu errado.
> Os termos técnicos estão no glossário do [README](README.md#glossário).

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

## 2026-12-10 — Regra: dados fictícios
- **Pedido:** todas as informações do CRM devem ser fictícias.
- **Agente:** registrou a regra no `CLAUDE.md` e trocou um e-mail de teste que usava domínio real.

## 2026-12-10 — Tarefa 3: login
- **Plano apresentado:** senha com hash, rotas protegidas, tela de login, senha de demonstração fora do Git,
  testes e revisão por um subagente.
- **Pedido:** "sim, pode começar o login".
- **Agente:** sessão em cookie, scrypt, limite de tentativas, `backend/.env` gerado na primeira execução,
  API só em 127.0.0.1 e CORS removido.
- **Verificação:** testes, typecheck, build e, no navegador (banco temporário), entrar e sair.

### Revisão delegada: subagente A1 (Sonnet)
Nada crítico nem alto. Decisão sobre cada achado:

| Achado | Gravidade | Decisão |
|---|---|---|
| Trocar a senha no `.env` não tinha efeito | média | corrigido, com teste |
| Erro do SQLite exposto ao cliente | baixa | corrigido, com teste |
| Bloqueio podia durar menos que 15 minutos | baixa | corrigido, com teste |
| Teste de rotas com lista escrita à mão | lacuna | agora percorre todas as rotas |
| `.gitignore` não cobria `.env.local` | sugestão | corrigido |
| Limite de tentativas vale para a máquina toda | baixa | mantido: o app roda só localmente |
| Outro app em localhost poderia receber o cookie | suposição | mantido: risco baixo numa demonstração |
| E-mail pessoal visível nos commits | aviso | pendente, decidir antes de publicar |

Sem teste ainda: geração do `.env`, escuta em 127.0.0.1 e atributos do cookie no logout.

## 2026-12-10 — Tarefas 4 e 5 em paralelo: subagentes A2 e A3 (Sonnet)
- **Pedido:** "sim, pode chamar o A2 e o A3".
- **Divisão:** cada um numa worktree própria. A2: arrastar e soltar no funil. A3: importar contatos por CSV,
  com instrução de não tocar no funil.
- **Integração:** o agente principal revisou o código, fez os dois merges (sem conflito) e rodou testes,
  typecheck e build.
- **Verificação no navegador** (ambiente separado, banco temporário): importação de um CSV fictício, com uma
  linha aceita e duas recusadas com o motivo; arrastar conferido disparando os eventos de arrastar por script.
- **Não verificado:** arrasto com o mouse de verdade (o simulado pela automação não moveu o cartão), toque,
  Firefox e um CSV exportado do Excel.
- **Decisões do A3, mantidas:** empresa inexistente recusa a linha; linhas sem e-mail não são deduplicadas.
- **Limitação apontada pelo A2:** criar negócio ainda não trata falha da API.
- **Tropeço:** os agentes dividem a mesma pasta de rascunho, e o A3 chegou a executar um script que não era
  dele. O script falhou antes de alterar qualquer coisa. Da próxima vez, cada agente recebe a própria pasta.

## 2026-12-10 — Tarefa 6: README e subagente A4 (Haiku)
- **Pedido:** "sim, escreve o README e chama o A4, mas não publique meu email pessoal".
- **E-mail:** antes de qualquer publicação, o histórico foi reescrito para usar o endereço privado do GitHub.
  Os arquivos ficaram idênticos; os códigos dos commits mudaram.
- **A4:** clonou o projeto numa pasta própria e seguiu só o README: instalação, testes, typecheck, build,
  API em outra porta, login e importação. Tudo funcionou. Não testou a tela.
- **Aceito:** pasta do terminal, `node -v`, portas, avisos esperados e a rota de login.
- **Descartado:** ensinar a trocar a porta, porque o proxy da tela é fixo na 3001; o local do `.env` já estava escrito.

## 2026-12-10 — Dependências vulneráveis
- **Pergunta:** por que um projeto pequeno teria vulnerabilidades? Vinham das bibliotecas (zod, Vite, esbuild).
- **Pedido:** "sim, pode atualizar as duas".
- **Agente:** antes de atualizar, escreveu um teste de atualização parcial, por conhecer o risco no zod 4.
- **Tropeço evitado:** com o zod 4, mudar a etapa zerava o valor do negócio. O teste falhou e a API foi corrigida.
- **Verificação:** testes, typecheck, build, `npm audit` sem alertas e a tela no navegador.

## 2026-12-10 — Edição de contato
- **Pergunta:** "o projeto já está pronto?". O agente listou as faltas e sugeriu a edição de contato.
- **Pedido:** "pode adicionar a edição de contato".
- **Agente:** reaproveitou o formulário, no padrão da tela de empresas.
- **Verificação:** teste novo do cliente de API, typecheck, build e, no navegador, edição de um telefone.

## 2026-12-10 — Visual empresarial: subagentes A5 e A6 (Sonnet)
- **Pedido:** analisar o design, deixar o visual mais empresarial, usar subagentes e animar o fundo do login.
- **Divisão:** o agente principal criou a base (cores, botões, menu lateral) e as telas de contatos e
  empresas; A5 fez funil e detalhe; A6 fez o login. Cada um com seu arquivo de estilo, para evitar conflito.
- **Integração:** dois merges sem conflito; testes, typecheck e build.
- **Achado no navegador:** a quinta coluna do funil ficava cortada em 1280 px; largura mínima reduzida.
- **Não verificado:** tela estreita no navegador, animação em movimento, uso de processador e arrasto
  com o mouse.
- **Tropeços:** as worktrees nasceram um commit atrás e os dois avançaram a própria branch. A ferramenta de
  escrita recusou ao A6 a pasta de rascunho indicada, e ele gravou o arquivo temporário pelo terminal.

## 2026-12-10 — Explicações para quem lê
- **Pedido:** ao publicar, deixar as explicações mais mastigadas para quem for ler.
- **Agente:** reescreveu o README em linguagem simples, com imagens das telas, passo a passo, soluções para
  problemas comuns e glossário.

## 2026-12-10 — Texto em primeira pessoa
- **Pedido:** o texto falava de mim como se fosse outra pessoa; passar para a primeira pessoa.
- **Agente:** reescreveu o README e a abertura do diário e incluiu a imagem da tela de empresas.

## Como trabalho daqui em diante
1. Plano curto antes de cada tarefa, aprovado por mim.
2. Um commit por tarefa, dizendo como foi verificado.
3. Teste para cada mudança de comportamento.
4. Uma entrada neste diário, incluindo o que deu errado.
