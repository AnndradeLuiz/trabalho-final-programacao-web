# Vitrine UFOPA — Marketplace Universitário

**Disciplina:** Programação Web — Sistemas de Informação  
**Professor:** Fellipe Queiroz  
**Prazo de Entrega (SIGAA):** 30/11/2026 até 23:59  

---

## 1. Integrantes da Equipe

- **Davi da Silva Souza**
- **João Gabriel Vasconcelos Trindade**
- **Luiz Eduardo Eletério de Andrade**
- **Matheus Linhares Teixeira**
- **Victor dos Santos Ferreira**

---

## 2. Tema do Projeto

**Marketplace Universitário (Vitrine UFOPA)**: Plataforma Web em três camadas para **compra, venda e doação de produtos usados** (livros, calculadoras, jalecos, materiais de laboratório, periféricos e itens de república) exclusivamente entre estudantes da Universidade Federal do Oeste do Pará (UFOPA).

O sistema conta com:
- Validação institucional por e-mail discente (`@discente.ufopa.edu.br`).
- Informação de disponibilidade presencial no campus (dias da semana, turnos e ponto de encontro).
- Garantia antifraude na entrega via confirmação por **QR Code** ou código alfanumérico.
- Chat interno com cálculo do tempo médio de resposta e avaliações de 1 a 5 estrelas.

---

## 3. Justificativa da Escolha do Banco de Dados (PostgreSQL 16)

O banco de dados escolhido pela equipe é o **PostgreSQL 16** (relacional SQL), conectado ao servidor Node.js por meio do driver nativo `pg` com consultas 100% parametrizadas.

### 3.1 Por que o PostgreSQL serve ao problema
1. **Integridade Referencial Estrita:** O marketplace lida com entidades fortemente conectadas (`alunos`, `categorias`, `anuncios`, `favoritos`, `mensagens` e `transacoes`). As chaves estrangeiras (`FOREIGN KEY`) com `ON DELETE CASCADE` e `ON DELETE RESTRICT` impedem inconsistências críticas, como transações órfãs ou exclusão acidental de categorias com anúncios ativos.
2. **Concorrência e Transações ACID:** Na reserva de um produto e na liberação de pagamento, é indispensável garantir atomicidade e isolamento. O PostgreSQL permite transações explícitas (`BEGIN ... COMMIT / ROLLBACK`) e bloqueio pessimista (`SELECT ... FOR UPDATE`), impedindo que dois compradores reservem o mesmo item simultaneamente (*venda dupla*).
3. **Suporte a Arrays (`TEXT[]`):** Permite armazenar de forma nativa e enxuta as fotos/mídias (`midias TEXT[]`), formas de pagamento aceitas (`formas_pagamento TEXT[]`) e dias disponíveis na universidade (`dias_disponiveis TEXT[]`), com consultas indexadas por `GIN`.
4. **Funções de Agregação e Relatórios:** Facilita a geração de métricas de reputação e relatórios analíticos diretamente no banco via `GROUP BY`, `COUNT`, `AVG` e cálculos de intervalo temporal (`NOW() - criado_em`), sem sobrecarregar a memória do Node.js.

### 3.2 Como os dados foram modelados
O banco foi normalizado em **6 tabelas relacionais**:
- `alunos`: dados cadastrais, curso, campus, dias/horário de aula e foto de perfil.
- `categorias`: categorias acadêmicas predefinidas vinculadas por `categoria_id`.
- `anuncios`: dados do produto, tipo (`venda`/`doacao`), valor, regras de parcelamento, formas de pagamento, dias e horários no campus.
- `favoritos`: relação N:N entre alunos e anúncios favoritados.
- `mensagens`: mensagens internas entre compradores e vendedores com marcação de resposta para cálculo de tempo de retorno.
- `transacoes`: ciclo de vida da compra (`retido`, `aguardando_entrega`, `liberado`, `cancelado`), código QR criptográfico, prazo para combinação e avaliação pós-entrega.

### 3.3 Limitações percebidas
- Maior rigidez no schema em comparação a bancos orientados a documentos (NoSQL), exigindo migrações planejadas caso novos campos sejam adicionados.
- Necessidade de configuração cuidadosa de pools de conexão (`pg.Pool`) para evitar saturação de conexões em ambientes com alta concorrência.

---

## 4. Passo a Passo de Execução

O sistema foi preparado para rodar de forma automática e reproduzível na máquina do avaliador.

### Pré-requisitos
- **Docker** e **Docker Compose** instalados (método oficial e recomendado).
- Alternativamente: **Node.js 20+** e **PostgreSQL 16** locais.

---

### Opção A: Execução via Docker (Recomendada)

1. Na pasta raiz do projeto, execute:
   ```bash
   docker compose up --build
   ```
2. Aguarde os containers iniciarem. O banco será configurado e populado automaticamente com o script de seed (`01-schema.sql` e `02-seed.sql`).
3. Abra no navegador:
   ```text
   http://localhost:3000
   ```
4. Para parar os containers preservando os dados:
   ```bash
   docker compose down
   ```
5. Para reiniciar e resetar o banco do zero:
   ```bash
   docker compose down -v
   docker compose up --build
   ```

---

### Opção B: Execução Manual (Sem Docker)

1. Crie um banco de dados no PostgreSQL chamado `marketplace_ufopa`.
2. Execute no banco os scripts na ordem:
   - `database/01-schema.sql`
   - `database/02-seed.sql`
3. Instale as dependências da aplicação:
   ```bash
   npm install
   ```
4. Configure as variáveis de ambiente criando um arquivo `.env` baseado no `.env.example`:
   ```env
   NODE_ENV=development
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=seu_usuario_postgres
   DB_PASSWORD=sua_senha_postgres
   DB_NAME=marketplace_ufopa
   JWT_SECRET=chave_secreta_para_testes
   ALLOWED_EMAIL_DOMAINS=discente.ufopa.edu.br
   ```
5. Inicie o servidor:
   ```bash
   npm start
   ```
6. Acesse `http://localhost:3000`.

---

## 5. Contas de Teste (Seed Inicial)

O banco já vem previamente populado com **6 categorias**, **15 anúncios** com fotos e **4 contas de alunos**.

**Senha padrão de todas as contas:** `Senha@123`

| Nome | E-mail Institucional | Campus | Situação no Seed |
| :--- | :--- | :--- | :--- |
| **Ana Beatriz Tapajós** | `ana.beatriz@discente.ufopa.edu.br` | UFOPA Tapajós | 5 anúncios cadastrados (livro, calculadora, mochila, suporte e caderno de doação). |
| **Carlos Eduardo Santarém** | `carlos.eduardo@discente.ufopa.edu.br` | UFOPA Tapajós | 5 anúncios cadastrados (mouse, apostila doação, teclado vendido, pendrive e fone). |
| **Mariana Silva Amazônia** | `mariana.silva@discente.ufopa.edu.br` | UFOPA Tapajós | 5 anúncios cadastrados (jaleco, vidraria doação, livro Alberts, escrivaninha e ventilador). |
| **Pedro Henrique Rondon** | `pedro.henrique@discente.ufopa.edu.br` | UFOPA Rondon | **0 anúncios cadastrados**; possui **1 compra ativa no Pix** (Mochila da Ana) e histórico de conversa interna para retirada no campus. |

---

## 6. Lista de Rotas da API

Todas as rotas respondem exclusivamente em **JSON** (`Content-Type: application/json`).

### 6.1 Rotas Mínimas Obrigatórias (CRUD de Anúncios)
- `GET /api/anuncios` — Lista anúncios cadastrados com suporte a busca, filtros e paginação.
- `POST /api/anuncios` — Cadastra um novo anúncio (requer autenticação JWT e upload de fotos/vídeos).
- `PUT /api/anuncios/:id` — Altera um anúncio existente (restrito ao aluno proprietário).
- `DELETE /api/anuncios/:id` — Exclui um anúncio existente (restrito ao aluno proprietário).

### 6.2 Autenticação e Perfil de Alunos
- `POST /api/auth/cadastro` — Cadastra aluno com e-mail `@discente.ufopa.edu.br`, CPF, foto opcional e aceite de termos.
- `POST /api/auth/login` — Autentica aluno e emite token JWT.
- `GET /api/auth/me` — Retorna os dados do aluno autenticado.
- `PUT /api/alunos/perfil` — Atualiza informações de perfil, foto e horários no campus.
- `GET /api/alunos/:id/reputacao` — Retorna métricas de reputação agregadas do aluno.

### 6.3 Categorias e Relatórios
- `GET /api/categorias` — Lista as categorias universitárias cadastradas.
- `GET /api/anuncios/relatorio` — **Relatório analítico** com agregação (`GROUP BY`, `COUNT`, `AVG`) por categoria, campus e tipo.
- `GET /api/anuncios/:id` — Retorna os dados detalhados de um anúncio específico.

### 6.4 Favoritos, Mensagens e Transações
- `GET /api/favoritos` — Lista anúncios salvos pelo aluno logado.
- `POST /api/favoritos/:anuncioId` — Adiciona anúncio aos favoritos.
- `DELETE /api/favoritos/:anuncioId` — Remove anúncio dos favoritos.
- `GET /api/mensagens/anuncio/:anuncioId` — Lista mensagens trocadas sobre determinado anúncio.
- `GET /api/mensagens/minhas` — Lista conversas ativas do usuário.
- `POST /api/mensagens` — Envia mensagem para outro discente.
- `GET /api/transacoes/minhas` — Lista compras e vendas do usuário com status de entrega.
- `POST /api/transacoes` — Cria pedido com forma de pagamento (`pix`, `cartao`, `dinheiro`) e gera código de entrega.
- `POST /api/transacoes/:id/confirmar` — Vendedor confirma entrega via código ou QR Code, liberando o pagamento.
- `PATCH /api/transacoes/:id/cancelar` — Cancela pedido pendente e libera o anúncio de volta para a vitrine.
- `POST /api/transacoes/:id/avaliar` — Comprador avalia a venda finalizada de 1 a 5 estrelas.

---

## 7. Itens Extras Atendidos (Bônus de até +1,0 Ponto)

Todos os itens extras previstos na proposta da disciplina foram plenamente implementados:

1. **Busca e filtros enviados ao servidor (+0,25):**  
   Parâmetros `?busca=...&categoria_id=...&campus=...&curso=...&dia=...&tipo=...` processados diretamente na rota `GET /api/anuncios`.
2. **Tela de detalhe do registro (+0,25):**  
   Visualização completa via `GET /api/anuncios/:id`, com galeria de mídias, reputação do vendedor e horários no campus.
3. **Paginação e ordenação na listagem (+0,25):**  
   Suporte a `?page=...&limit=...&sort=...` com cálculo de total de páginas e registros.
4. **Segunda tabela relacionada à primeira (+0,25):**  
   Tabela `categorias` vinculada por chave estrangeira `categoria_id` em `anuncios`, além das tabelas `alunos`, `favoritos`, `mensagens` e `transacoes`.
5. **Rota de relatório com agregação no banco (+0,25):**  
   Endpoint `GET /api/anuncios/relatorio` executando `GROUP BY`, `COUNT` e `AVG` para consolidação estatística.

---

## 8. Conformidade, Tecnologias e Declarações (Seção 10 do Edital)

### Tecnologias e Bibliotecas Utilizadas
- **Front-end:** HTML5 semântico, CSS3 e JavaScript ES6+ puro (sem frameworks como React ou Vue).
- **Back-end:** Node.js com Express.
- **Banco de Dados:** PostgreSQL 16 com driver nativo `pg`.
- **Bibliotecas auxiliares no servidor:** `cors` (controle de origens), `dotenv` (variáveis de ambiente), `multer` (upload de arquivos), `bcryptjs` (hash seguro de senhas) e `jsonwebtoken` (autenticação JWT).
- **Efeito visual da Hero:** Adaptado localmente a partir do projeto aberto `ascii-sharks` (`https://github.com/stackedlol/ascii-sharks`), remodelado com ondas geométricas abstratas e paleta institucional da aplicação.

### Declaração de Uso de Ferramentas de IA
Conforme exigido nas regras da disciplina, declara-se que ferramentas de Inteligência Artificial foram utilizadas como suporte e assistência de desenvolvimento na estruturação inicial dos requisitos, geração de mockups conceituais, testes de consultas SQL e refinamento de estilização CSS. Todo o código foi revisado, testado e validado pelos integrantes da equipe.
