# 🎬 CineClube

Plataforma social privada (não comercial) para criação de grupos de indicação e avaliação de filmes e séries, controle de listas pessoais, progresso granular de episódios e dashboard inteligente de descoberta.

Desenvolvida em **pt-BR**, com datas persistidas em **UTC (`timestamptz`)** e convertidas automaticamente para o fuso horário local do navegador do usuário.

---

## ✨ Funcionalidades

* **Autenticação & Segurança:** Acesso fechado, E-mail/Senha, Login Social (Google e Facebook), **2FA (TOTP)** obrigatório quando habilitado (`aal2`), avatar genérico fallback e headers HTTP de segurança.
* **Conformidade LGPD:** Aceite explícito versionado no cadastro (timestamp UTC gerado no banco), exportação completa dos dados pessoais em JSON (`/api/lgpd/export`) e exclusão de conta em cascata.
* **Dashboard em 3 Colunas (Dark Theme):**
  * Destaques **Em Alta** filtráveis por plataforma de streaming (*Netflix, Prime Video, Max, Disney+, Apple TV+* — região `BR`).
  * **Lançamentos** recentes nas plataformas.
  * **Indicações de gosto parecido** baseadas nos títulos marcados como **Amei (`LOVED`)**.
  * Painel lateral com **Continuar assistindo** (episódios faltantes) e **Último que assistiu**.
  * Badges de nota do **Rotten Tomatoes** (cache de 7 dias via OMDb API) e resumo das reações internas.
* **Listas Pessoais & Séries:** Listas de *Quero ver* e *Assistidos*, além de checklist por temporada/episódio (individual ou temporada inteira).
* **Grupos Privados & RBAC:**
  * Descoberta por **nome único** (case-insensitive) com solicitação de entrada (`PENDING`).
  * Convites diretos com token UUIDv4 **exclusivos do criador (`OWNER`)**.
  * Administradores (`ADMIN`) com permissões granulares via `jsonb` (`approve_requests`, `remove_members`, `manage_recommendations`, `moderate_notes`).
  * Isolamento garantido no nível do banco via **Row Level Security (RLS)** no Supabase.
* **Reações, Observações & Moderação:**
  * Escala simples: **Amei / Gostei / Não gostei**.
  * Visibilidade estrita: **`PRIVATE`** (somente autor) ou **`GROUP`** (membros ativos do grupo).
  * Moderação server-side *fail-closed* via API externa (Gemini) contra discurso de ódio e ofensas de gênero, raça, credo e assédio.

---

## 🧱 Stack Tecnológica (100% Free Tier)

* **Frontend & BFF:** Next.js (App Router, TypeScript) + Tailwind CSS + `lucide-react`
* **Hospedagem:** Vercel (Hobby Plan)
* **Banco, Auth, Storage & RLS:** Supabase (Free Tier)
* **Catálogo & Streaming:** TMDB API (`language=pt-BR`, `watch_region=BR`)
* **Nota Rotten Tomatoes:** OMDb API (cache local de 7 dias)
* **Moderação de Texto:** Gemini API (server-side)
* **Rate Limiting:** Upstash Redis (opcional, com fallback em memória em dev local)
* **Testes:** Vitest (unitários) + Playwright (E2E e segurança)

---

## 🚀 Como Rodar Localmente

### 1. Pré-requisitos
* Node.js 20+
* Conta gratuita no [Supabase](https://supabase.com)
* Chaves gratuitas de API: [TMDB](https://www.themoviedb.org/settings/api), [OMDb](https://www.omdbapi.com/apikey.aspx) e [Google AI Studio (Gemini)](https://aistudio.google.com/)

### 2. Instalação
```bash
npm install

```

### 3. Configurar o Banco no Supabase

1. Crie um projeto no Supabase.
2. Abra o **SQL Editor** e execute o arquivo `supabase/migrations/001_initial_schema.sql`.
3. Valide que todas as tabelas do schema `public` possuem RLS habilitado:
```sql
select tablename from pg_tables where schemaname = 'public' and rowsecurity = false;

```


*(O resultado deve ser vazio).*

### 4. Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```env
# Supabase (públicas)
NEXT_PUBLIC_SUPABASE_URL=[https://SEU-PROJETO.supabase.co](https://SEU-PROJETO.supabase.co)
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_ANON_KEY

# Server-side (NUNCA expor no cliente)
SUPABASE_SERVICE_ROLE_KEY=SUA_SERVICE_ROLE_KEY
TMDB_API_KEY=SUA_CHAVE_TMDB
OMDB_API_KEY=SUA_CHAVE_OMDB
GEMINI_API_KEY=SUA_CHAVE_GEMINI

# Opcional — Rate Limit em produção
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

```

### 5. Iniciar em Desenvolvimento

```bash
npm run dev

```

Acesse `http://localhost:3000`.

---

## 🧪 Testes & Segurança

```bash
# Testes unitários (cache OMDb, RBAC, validação Zod e moderação fail-closed)
npx vitest run

# Testes E2E e segurança (acesso fechado, 401 em APIs, headers HTTP, LGPD)
npx playwright test

# Build de produção (checagem de tipos e bundle)
npm run build

```

> **Aviso sobre testes de carga/DDoS:** execute scripts de teste de rate limit (ex: `k6`) **apenas** contra o ambiente local (`http://localhost:3000`), nunca contra URLs públicas em produção no free tier.

---

## ☁️ Deploy Gratuito (Vercel)

1. Conecte o repositório na Vercel e configure todas as variáveis de ambiente do `.env.local`.
2. No painel do **Supabase → Authentication → URL Configuration**:
* Defina `Site URL` como `https://seu-app.vercel.app`.
* Adicione `https://seu-app.vercel.app/auth/callback` em **Redirect URLs**.


3. Ative os provedores **Google** e **Facebook** e habilite **MFA (TOTP)** em *Authentication → Multi-Factor*.

---

## 📁 Documentação do Projeto

* `SPEC.md` — Especificação funcional, arquitetura e paleta visual.
* `TEST_SCENARIOS.md` — Cenários BDD (Gherkin).
* `SECURITY_TESTS.md` — Cenários de segurança (OWASP Top 10, força bruta e DDoS/abuso de cota).
* `supabase/migrations/001_initial_schema.sql` — Schema PostgreSQL, índices, triggers e políticas RLS.
