## Sistema de Ocorrências — E.E. Padre Renildo de Andrade Maia

Substitui o Google Forms + planilha por um sistema web com banco de dados, login (e-mail e Google) e painel administrativo com exportação para Excel e PDF.

### Fluxo do usuário

1. **Login** (e-mail/senha ou Google) — obrigatório para registrar ocorrência.
2. **Formulário de registro** — mesmos campos do Google Forms:
   - Professor (texto)
   - Turma (select: 1º REG 1, 1º REG 2, 2º REG 1, 2º REG 2, 2º REG 3, 3º REG 1, 3º REG 2, 3º EJA)
   - Aluno (texto)
   - Motivo (select com as 10 opções + "Outro" com campo livre)
   - Data/hora automática
3. **"Minhas ocorrências"** — professor vê o que registrou.
4. **Painel Admin** (apenas usuários com role `admin`):
   - Lista de todas as ocorrências, com filtros (turma, motivo, período, aluno)
   - Busca
   - Botões **Exportar Excel** e **Exportar PDF**
   - Gerenciar administradores (promover usuários)

### Design

Visual institucional escolar: azul marinho + branco, tipografia limpa (Inter), cards com sombras suaves. Cabeçalho com nome da escola.

### Detalhes técnicos

- **Backend**: Lovable Cloud (Postgres + Auth).
- **Tabelas**:
  - `profiles` (id, full_name, email) — auto criada por trigger no signup.
  - `user_roles` (id, user_id, role) — enum `app_role` (`admin`, `user`); função `has_role()` security definer.
  - `occurrences` (id, created_by, professor, turma, aluno, motivo, motivo_outro, created_at).
- **RLS**:
  - `occurrences`: usuário vê/insere as suas; admin vê todas.
  - `user_roles`: leitura via `has_role()`.
- **Auth**: e-mail/senha + Google OAuth (broker Lovable). Rota `/auth` pública, resto sob `_authenticated`.
- **Primeiro admin**: promovido manualmente via UI de admin ou via SQL após o primeiro cadastro (explico como).
- **Exportação**:
  - Excel: `xlsx` no cliente a partir dos dados filtrados.
  - PDF: `jspdf` + `jspdf-autotable` com cabeçalho da escola.
- **Rotas**:
  - `/auth` — login/cadastro
  - `/` — formulário de registro (autenticado)
  - `/minhas` — minhas ocorrências
  - `/admin` — painel (admin apenas)

### O que vou entregar nesta iteração

1. Ativar Lovable Cloud + configurar Google Auth.
2. Migrations: `profiles`, `user_roles`, `occurrences`, trigger, RLS, grants.
3. Telas: Auth, Formulário, Minhas ocorrências, Admin com filtros e exportação Excel/PDF.
4. Design system institucional (azul/branco, Inter).
5. Instruções para promover o primeiro admin.

Confirma que posso seguir?