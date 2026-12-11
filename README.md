# CRM MVP

Um **CRM** é um programa que ajuda uma empresa a organizar seus clientes e suas vendas: quem são os contatos, em que ponto está cada negociação e o que já foi conversado.

Fiz este CRM como **projeto de estudo de desenvolvimento agêntico**: em vez de escrever o código linha por linha, orientei agentes de inteligência artificial (o [Claude Code](https://claude.com/claude-code)), defini as regras, aprovei as etapas e conferi os resultados. O código foi escrito pelos agentes, sob a minha direção.

> Todos os nomes, empresas, valores e e-mails são **fictícios**. Fiz o projeto para rodar no próprio computador, não para ser colocado na internet.

## As telas

### Entrada
![Tela de login com fundo animado](docs/login.jpg)

### Funil de vendas
Cada coluna é uma etapa da negociação. Dá para arrastar um negócio de uma coluna para outra.

![Funil de vendas com indicadores e cinco colunas](docs/funil.jpg)

### Detalhe do negócio
Mostra o valor, o contato e o histórico de conversas.

![Detalhe de um negócio com o registro de atividades](docs/detalhe.jpg)

### Contatos
![Lista de contatos com busca e importação](docs/contatos.jpg)

### Empresas
![Lista de empresas](docs/empresas.jpg)

## O que dá para fazer
| Área | Ações |
|---|---|
| Funil | Criar negócios, mudar de etapa, ver totais em aberto e ganhos |
| Detalhe | Registrar ligação, e-mail, reunião ou nota |
| Contatos | Buscar, criar, editar, excluir e importar de uma planilha |
| Empresas | Criar, editar e excluir |
| Acesso | Entrar com e-mail e senha, e sair |

## Como rodar no seu computador

### 1. Instale o Node.js
Baixe em [nodejs.org](https://nodejs.org) a versão 22.13 ou mais nova. Para conferir, digite no terminal:
```
node -v
```

### 2. Baixe o projeto
```
git clone https://github.com/Moises6590/crm-mvp.git
cd crm-mvp
```
Sem o Git, use o botão **Code → Download ZIP** desta página, extraia e abra o terminal na pasta (a que tem o arquivo `package.json`).

### 3. Instale as bibliotecas
```
npm install
```

### 4. Ligue o programa
O programa tem duas partes, e cada uma fica em **um terminal aberto**.

Terminal 1, o **servidor** (guarda e entrega os dados):
```
npm run dev:api
```

Terminal 2, a **tela** (o que você vê no navegador):
```
npm run dev:web
```

Depois abra http://localhost:5173.

### 5. Entre
Na primeira vez, o servidor cria o arquivo `backend/.env` com um e-mail de demonstração e uma senha sorteada. Abra esse arquivo em um editor de texto, copie os dois e cole na tela de entrada.

## Se algo der errado
| O que apareceu | O que fazer |
|---|---|
| Erro de porta em uso | Feche a outra janela que já está rodando o projeto |
| A tela abre, mas não entra | Confira se o terminal 1 continua aberto |
| Muitas tentativas de senha | Espere 15 minutos ou reinicie o servidor |
| Quero trocar a senha | Edite `backend/.env` e reinicie o servidor |
| Quero os dados originais de volta | Desligue o servidor e apague o arquivo `backend/crm.db` |
| Aviso `ExperimentalWarning` sobre SQLite | É normal, pode ignorar |

## Importar contatos de uma planilha
Salve a planilha como **CSV** com estas colunas (só `nome` é obrigatória):
```
nome;e-mail;telefone;empresa
Elisa Teste;elisa@teste.example;+55 11 90000-0000;Nuvem Tech
```
A empresa precisa já estar cadastrada. Limite: 1000 linhas ou 256 KB.

## Como eu construí este projeto
1. Eu pedia uma tarefa e aprovava o plano.
2. O agente principal escrevia o código e testava.
3. Em algumas partes, pedi **subagentes**, ajudantes que trabalham cada um na sua tarefa.
4. Eu conferia o resultado, e tudo ficava anotado, inclusive o que deu errado.

| ID | Tarefa que passei ao subagente | Modelo |
|---|---|---|
| A1 | Revisou a segurança do login | Sonnet |
| A2 | Arrastar e soltar no funil | Sonnet |
| A3 | Importação de planilha | Sonnet |
| A4 | Testou o guia de instalação como um visitante | Haiku |
| A5 | Visual do funil e do detalhe | Sonnet |
| A6 | Tela de entrada animada | Sonnet |

Para ver o meu processo de perto:
- [`PROCESSO.md`](PROCESSO.md): meu diário, com os pedidos, as decisões e os erros
- [`CLAUDE.md`](CLAUDE.md): as regras que os agentes seguem no projeto
- [`CONTEXTO.md`](CONTEXTO.md): o ponto de partida do projeto

**Um exemplo do que esse processo pegou:** ao atualizar uma biblioteca, mudar a etapa de um negócio passou a zerar o valor dele. Um teste escrito antes da atualização apontou o erro, e ele foi corrigido.

## Para quem é da área
**Tecnologias:** TypeScript; React e Vite na tela; Fastify, zod e SQLite (`node:sqlite`) no servidor.

**Segurança:** senhas com hash (scrypt), sessão em cookie `HttpOnly`, limite de tentativas e servidor acessível apenas pela própria máquina.

**Verificação:**
```
npm test
npm run typecheck
npm run build
```

**API:** `POST /login` com `{"email": "...", "password": "..."}` devolve o cookie de sessão. As demais rotas, exceto `/health` e `/logout`, exigem esse cookie.

## Limitações
- Há um único usuário de demonstração, sem cadastro
- Excluir não pede confirmação
- Importar de novo linhas sem e-mail duplica os contatos
- O arrastar e soltar pode não funcionar em tela de toque; use o seletor de etapa

## Glossário
| Termo | Significado |
|---|---|
| CRM | Programa para organizar clientes e vendas |
| Agente | Inteligência artificial que executa tarefas, não só responde perguntas |
| Subagente | Ajudante que o agente principal chama para uma parte do trabalho |
| Terminal | Janela onde se digitam comandos |
| Servidor (API) | A parte que guarda os dados e responde à tela |
| CSV | Formato simples de planilha, em texto |
| Commit | Um ponto salvo no histórico do projeto |
