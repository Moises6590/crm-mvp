# CRM MVP

Um CRM pequeno, feito para demonstrar aprendizado com **desenvolvimento agêntico** usando o Claude Code.
Todos os dados são fictícios. É um projeto de demonstração para rodar na própria máquina, não para colocar na internet.

## O que faz
- Funil de vendas com arrastar e soltar entre etapas
- Detalhe do negócio com histórico de atividades
- Contatos, com busca e importação por CSV
- Empresas (criar, editar, excluir)
- Login com sessão

## Como rodar
Precisa do [Node.js](https://nodejs.org) 22.13 ou mais novo (confira com `node -v`).

Abra o terminal na pasta do projeto (a que tem o `package.json`) e instale:

```
npm install
```

Depois, em dois terminais na pasta do projeto:

```
npm run dev:api
```

```
npm run dev:web
```

Abra http://localhost:5173.

A API usa a porta 3001 e a tela, a 5173. Se aparecer erro de porta em uso, feche a outra janela que está rodando o projeto.

### Login
Na primeira execução, a API cria o arquivo `backend/.env` com o e-mail e uma senha aleatória. Use esses dados para entrar.
O arquivo fica fora do Git. Para trocar a senha, edite o arquivo e reinicie a API.
Depois de 5 senhas erradas, o login fica bloqueado por 15 minutos (reiniciar a API também libera).

O banco de dados é o arquivo `backend/crm.db`, criado com dados de exemplo. Apague-o para recomeçar.

## Importar contatos (CSV)
Colunas: `nome` (obrigatória), `e-mail`, `telefone` e `empresa`, separadas por vírgula ou ponto e vírgula.
A empresa precisa já estar cadastrada. Limites: 256 KB e 1000 linhas.

```
nome;e-mail;telefone;empresa
Elisa Teste;elisa@teste.example;+55 11 90000-0000;Nuvem Tech
```

## Verificação
```
npm test
npm run typecheck
npm run build
```
Os três devem terminar sem erro. O aviso `ExperimentalWarning` do SQLite é normal.
O `npm install` pode avisar sobre vulnerabilidades em dependências; elas ainda não foram analisadas.

## API
A entrada é `POST /login` com `{"email": "...", "password": "..."}`. A sessão vai num cookie, e as demais rotas (exceto `/health` e `/logout`) exigem esse cookie.

## Como foi desenvolvido
A pessoa decide e aprova; o agente executa, testa e relata, inclusive o que deu errado.

- [`CLAUDE.md`](CLAUDE.md): regras e convenções que os agentes seguem
- [`CONTEXTO.md`](CONTEXTO.md): ponto de partida entregue ao agente
- [`PROCESSO.md`](PROCESSO.md): diário com pedidos, decisões, verificações e tropeços

Parte do trabalho foi delegada a subagentes:

| ID | Papel | Modelo |
|---|---|---|
| A1 | Revisão de segurança do login | Sonnet |
| A2 | Arrastar e soltar no funil | Sonnet |
| A3 | Importação de CSV | Sonnet |
| A4 | Visitante: instalar e rodar seguindo este README | Haiku |

## Tecnologias
Fastify, zod e SQLite (`node:sqlite`) no backend; React, Vite e TypeScript no front.

## Limitações conhecidas
- Um único usuário de demonstração, sem cadastro
- Excluir não pede confirmação
- Contato existente não pode ser editado
- Importar de novo linhas sem e-mail duplica os contatos
