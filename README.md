# MesaCerta
Aplicação web para organizar sessões de jogos de mesa e RPG: mesas, inscrições, agenda,
fichas de personagem, sessões com controle de presença e avaliações entre jogadores.
Trabalho final de Programação para Web II (FACOM33506), semestre 2026/2.
## Integrantes
- Pedro Augusto Siquieroli Martins
- Nicolas Molero
- Isabelle Martins Cavalcante
## Funcionalidades
- Cadastro e login (senha criptografada e token JWT)
- Mesas: criar, editar, excluir, listar com filtro por sistema e data
- Inscrição com regras: limite de vagas, inscrição única, mestre não entra na própria mesa,
 conflito de horário
- Agenda pessoal (próximas sessões e mesas passadas)
- Fichas de personagem por sistema (D&D 5e, Tormenta20, Ordem Paranormal e genérica),
 com limite de PV e outros recursos, inventário e rolagem de testes
- Rolador de dados (d4 a d100, expressões como 2d6+3, vantagem e desvantagem)
- Sessões e controle de presença (feitos pelo mestre)
- Avaliação de mestres e jogadores (nota de 1 a 5, só entre quem jogou junto)
- Tema claro e escuro
## Tecnologias
- Frontend: React + Vite, React Router, Axios
- Backend: Node.js, Express, JWT, bcryptjs
- Banco: PostgreSQL, com Prisma como ORM
## Como rodar
Pré-requisitos: Node 20.19 ou superior e PostgreSQL instalado, com um banco chamado `mesacerta`.
1. Clone o repositório e entre na pasta `backend`:
 git clone https://github.com/pasiquieroli/mesacerta.git
 cd mesacerta/backend
2. Crie o arquivo `.env` a partir do exemplo e coloque a senha do seu PostgreSQL:
 Copy-Item .env.example .env
3. Instale, crie as tabelas, popule o banco e inicie o servidor:
        npm install
        npx prisma migrate dev
        node prisma/seed.js
        npm run dev
 O backend sobe em http://localhost:3000.
4. Em outro terminal, inicie o frontend:
        cd frontend
        npm install
        npm run dev
O site abre em http://localhost:5173.

## Usuários de exemplo (senha: 123456)
| E-mail | Papel no exemplo |
|--------------------|------------------------------------------------|
| nicolas@email.com | Mestre de Strahd e de Valkaria |
| maria@email.com | Mestre de Ordem Paranormal, Cthulhu, Pathfinder |
| lia@email.com | Jogadora, com a ficha da Elara |
## Estrutura
 backend/
 prisma/ schema, migrações e seed
 src/routes/ rotas: auth, mesas, agenda, personagens, sessões, avaliações
 src/middleware/ autenticação por token
 frontend/
 src/pages/ telas
 src/components/ menu, formulário de mesa, ficha e dados
 src/fichas/ modelos de ficha por sistema e lógica dos dados