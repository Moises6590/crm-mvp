# CRM MVP

Monorepo (npm workspaces) de um CRM simples, feito para desenvolvimento com agentes.

## Estrutura
- `backend/` — API Fastify + zod + SQLite (`node:sqlite`, Node >= 22). Rotas em `src/app.ts`, schema em `src/db.ts`, dados de exemplo em `src/seed.ts`.
- `frontend/` — React + Vite + TypeScript. Chamadas à API em `src/api.ts` (proxy `/api` -> `localhost:3001`).

## Comandos
- `npm install` — instala tudo
- `npm run dev:api` — API em :3001 (cria `crm.db` com seed)
- `npm run dev:web` — front em :5173
- `npm test` — testes do backend e do cliente de API do front (node:test)
- `npm run typecheck` — tsc nos dois pacotes

## Convenções
- Toda rota exige login, salvo as listadas em `PUBLIC_ROUTES` (`backend/src/auth.ts`).
- A senha de demonstração fica em `backend/.env` (fora do Git); a API cria o arquivo na primeira execução.
- **Regra: todas as informações do CRM são fictícias** (seed, testes, exemplos, capturas e documentação). Nomes e empresas inventados, e-mails e sites em domínios `.example`, telefones de mentira. Nunca usar dados de pessoas ou empresas reais.
- Toda rota nova precisa de teste em `backend/src/*.test.ts` e de validação com zod.
- Tipos do front espelham a API em `frontend/src/api.ts`; ao mudar um, mude o outro.
- Antes de concluir uma tarefa: `npm test && npm run typecheck`.

## Roadmap sugerido
Autenticação, empresas (CRUD no front), detalhe do negócio com atividades, drag-and-drop no funil, importação de CSV, e-mails.
