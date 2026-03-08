# Pagaê

Sistema para dividir despesas entre moradores de uma casa e controlar contas pessoais.

## Stack Tecnológica

- **Frontend**: Next.js, React, TypeScript, TailwindCSS, Shadcn UI, Chart.js, React Query
- **Backend**: Node.js, NestJS, TypeScript, API REST
- **Banco de dados**: PostgreSQL com Prisma ORM

## Pré-requisitos

- Node.js 18+
- PostgreSQL
- npm ou yarn

## Configuração

1. Clone o repositório e instale as dependências:

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
```

2. Configure as variáveis de ambiente:

Crie o arquivo `backend/.env`:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/pagae"
JWT_SECRET="sua-chave-secreta-jwt-aqui"
PORT=3001
```

Crie o arquivo `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

3. Execute as migrações do banco:

```bash
npm run db:push
```

4. Inicie a aplicação:

```bash
npm run dev
```

- Backend: http://localhost:3001
- Frontend: http://localhost:3000

## Funcionalidades

- Divisão automática de despesas entre moradores
- Cálculo de quem deve pagar quem
- Despesas parceladas e recorrentes
- Contas pessoais (fora do rateio)
- Dashboard com gráficos e métricas
- Notificações
- Exportação CSV/Excel
- Chave PIX por membro
