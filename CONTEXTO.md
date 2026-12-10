# Contexto para o Claude Code

Projeto: CRM MVP feito para demonstrar aprendizado com desenvolvimento agêntico.
Leia `CLAUDE.md` (estrutura, comandos, convenções) antes de qualquer tarefa.

## Estado atual
- Backend: Fastify + zod + SQLite (`node:sqlite`, exige Node >= 22). API em :3001.
  CRUD de companies/contacts/deals, atividades por deal, `/pipeline` (contagem e total por etapa). Seed fictício.
- Frontend: React + Vite + TS. Funil (5 colunas, troca de etapa por select) e lista de contatos (busca, criar, excluir).
- 4 testes passando (`npm test`), typecheck e build ok.

## Primeiro uso
```
npm install
npm test && npm run typecheck
npm run dev:api   # terminal 1
npm run dev:web   # terminal 2
```

## Próximas tarefas sugeridas (nesta ordem)
1. Detalhe do negócio no front com timeline de atividades (API já pronta).
2. Tela de empresas (CRUD) e vínculo contato -> empresa no formulário.
3. Autenticação (login + rotas protegidas) com testes.
4. Drag-and-drop no funil.
5. Importação de contatos por CSV.
6. README documentando o processo agêntico (prompts, decisões, uso de CLAUDE.md e testes) e publicação no GitHub.

## Regras
- Toda rota nova: validação zod + teste em `backend/src/*.test.ts`.
- Tipos do front espelham a API em `frontend/src/api.ts`.
- Antes de concluir: `npm test && npm run typecheck`.
