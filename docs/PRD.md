# PRD — Product Requirement Document
## Marketplace Universitário (OLX da UFOPA)

**Versão:** 1.1  
**Data:** 26/11/2026  
**Disciplina:** Programação Web — Sistemas de Informação  
**Prazo Acadêmico (SIGAA):** 30/11/2026 até 23:59  
**Integrantes da Equipe:** Davi da Silva Souza, João Gabriel Vasconcelos Trindade, Luiz Eduardo Eletério de Andrade, Matheus Linhares Teixeira e Victor dos Santos Ferreira  
**Nome Oficial da Plataforma / Marca:** *(Em branco — A definir)*

---

## Sumário
1. [Documentação do Projeto](#1-documentação-do-projeto)
2. [Planejamento de Desenvolvimento (Sprints)](#2-planejamento-de-desenvolvimento-sprints)
3. [Checklist de Implementação](#3-checklist-de-implementação)

---

# 1. Documentação do Projeto

## 1.1 Descrição Completa do Sistema
O sistema é uma **plataforma web de classificados universitários** voltada inicialmente para estudantes da **UFOPA (Universidade Federal do Oeste do Pará)**, permitindo a **compra, venda e doação de produtos usados** entre membros com e-mail institucional verificado.

A aplicação combina:
- **Descoberta acadêmica:** filtros por categoria universitária, curso, campus, tipo (`venda` ou `doacao`) e **dias/horários em que o anunciante está na universidade** para facilitar a entrega presencial.
- **Confiança e reputação:** validação por e-mail institucional (inspirada no modelo SheerID, executada localmente), foto de perfil, contagem de vendas concluídas/canceladas, tempo médio de resposta no chat interno e nota de avaliação (1 a 5 estrelas).
- **Garantia antifraude na entrega (Escrow simulado via QR Code):** nos pagamentos por Pix ou Cartão, o valor fica retido na plataforma e só é liberado ao vendedor após confirmação presencial via leitura de QR Code ou digitação do código único do comprador.
- **Interface editorial de alto contraste:** baseada na paleta `60% #FCE8C8 / 30% #104E30 / 10% #DE84A0`, HTML5 semântico, hero section focada em busca com fundo ASCII animado em formato de canoa amazônica (adaptado de `ascii-sharks`), cards arredondados com hover, Skeleton Screens, SEO por página, `robots.txt`, `sitemap.xml`, página `404.html` personalizada e conformidade LGPD (Termos, Privacidade e Cookies).

---

## 1.2 Objetivos e Justificativa

### Objetivos
1. Facilitar a circulação de livros, eletrônicos, materiais de laboratório, móveis de república e itens acadêmicos entre estudantes da UFOPA.
2. Reduzir riscos de fraude em negociações entre alunos por meio de verificação institucional, reputação transparente e confirmação presencial por QR Code.
3. Cumprir integralmente os requisitos obrigatórios e os **5 itens extras (+1,0 ponto)** da proposta da disciplina ([Proposta_Trabalho_API_Banco_de_Dados.pdf](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/docs/Proposta_Trabalho_API_Banco_de_Dados.pdf)).

### Justificativa Técnica e Acadêmica
- **Problema real:** Grupos informais de WhatsApp/redes sociais perdem histórico facilmente, não filtram por campus/curso/dias de aula e não oferecem histórico de reputação ou controle de entrega.
- **Adequação ao trabalho:** O domínio exige relacionamentos claros (alunos, categorias, anúncios, favoritos, mensagens, transações), operações CRUD completas, agregações em banco (`GROUP BY`, `COUNT`, `AVG`) e persistência transacional (ACID).

---

## 1.3 Escopo do Projeto

### Dentro do Escopo (MVP Acadêmico + Bônus)
- Cadastro e autenticação real de alunos com e-mail institucional (`@discente.ufopa.edu.br`), CPF, curso, campus, dias/horário de aula e foto de perfil.
- CRUD completo de anúncios (`POST`, `GET`, `PUT`, `DELETE`) com categorias em tabela própria e upload de fotos/vídeos (máximo de 10 arquivos por anúncio).
- Hero com barra de busca, exibição de últimas pesquisas, itens salvos e recomendações.
- Busca e filtros combinados no servidor (`busca`, `categoria_id`, `campus`, `curso`, `dia`, `tipo`), ordenação e paginação.
- Tela/modal de detalhe do anúncio (`GET /api/anuncios/:id`) com reputação do anunciante e compartilhamento (copiar link e WhatsApp).
- Favoritos e chat interno por anúncio com cálculo do tempo médio de resposta.
- Fluxo completo de compra/reserva (Pix, Cartão, Dinheiro Físico), geração de QR Code + código alfanumérico, confirmação por leitura de câmera ou digitação de código e avaliação pós-entrega.
- Rotas de relatório com agregação no PostgreSQL (`GROUP BY`).
- SEO (`<title>` e `<meta name="description">` por página), `sitemap.xml`, `robots.txt`, `404.html`, Skeleton Screens, avisos de carregamento/erro, otimização de imagens, Política de Privacidade, Termos de Uso e banner de Cookies.
- Execução local automatizada via Docker (`docker compose up --build`) com criação de schema e seed mínimo de 10+ registros.

### Fora do Escopo (Versão Futura)
- Integração com API real do SheerID ou gateways financeiros reais (proibido pela regra de zero APIs externas da disciplina).
- Envio real de e-mails SMTP / SMS OTP (sinalizado como simulação local no MVP).
- Notificações push nativas e chat em tempo real via WebSockets (no MVP utiliza polling/atualização sob ação via `fetch`).
- Moderação automática de imagens por IA.

---

## 1.4 Perfis de Usuário

| Perfil | Descrição | Principais Ações |
| :--- | :--- | :--- |
| **Visitante (Não autenticado)** | Pessoa acessando a vitrine pública | Pesquisar, filtrar anúncios, ver detalhes, compartilhar link/WhatsApp, acessar páginas legais, cadastrar-se ou fazer login. |
| **Aluno Anunciante (Vendedor / Doador)** | Estudante autenticado com e-mail institucional | Criar/editar/excluir anúncios, subir fotos/vídeos, informar dias/horários no campus, responder chat, escanear/digitar código QR para liberar venda. |
| **Aluno Interessado (Comprador / Donatário)** | Estudante autenticado com e-mail institucional | Favoritar anúncios, enviar mensagens ao anunciante, iniciar compra/retirada (Pix, Cartão, Dinheiro), exibir QR Code/código na entrega, cancelar antes da entrega e avaliar o vendedor. |

---

## 1.5 Requisitos Funcionais (RF)

| ID | Módulo | Descrição | Prioridade | Critério de Aceitação |
| :--- | :--- | :--- | :--- | :--- |
| **RF01** | Alunos | Cadastro de aluno com nome, CPF, e-mail institucional, senha, curso, campus, dias/horário na universidade e foto de perfil opcional (sem matrícula). | Alta (MVP) | Campos obrigatórios validados; CPF e e-mail únicos; senha salva com hash; foto opcional salva em `/uploads`. |
| **RF02** | Alunos | Validação de vínculo universitário por domínio do e-mail institucional (modelo SheerID local). | Alta (MVP) | Servidor aceita por enquanto apenas `@discente.ufopa.edu.br`, recusando outros domínios com HTTP `400` em JSON. |
| **RF03** | Autenticação | Login com e-mail institucional e senha, emissão de sessão/token e logout. | Alta (MVP) | Retorna token válido; protege rotas privadas; contas de teste documentadas no `README.md`. |
| **RF04** | Perfil & Reputação | Exibir foto de perfil e métricas do usuário: vendas/doações concluídas, canceladas, tempo médio de resposta e nota média. | Alta (Extra) | Dados calculados diretamente por consulta agregada no PostgreSQL. |
| **RF05** | Categorias | Manter tabela própria de categorias universitárias (*Livros e Apostilas*, *Eletrônicos e Informática*, *Materiais de Aula/Laboratório*, *Móveis e República*, *Transporte*, *Vestuário e Outros*). | Alta (Extra) | `GET /api/categorias` retorna lista populada pelo seed; `anuncios.categoria_id` referencia `categorias.id`. |
| **RF06** | Anúncios | Cadastrar anúncio (`POST /api/anuncios`) com título, descrição, tipo (`venda`/`doacao`), valor, `categoria_id`, curso, campus, local de entrega, dias/horários disponíveis e mídias. | Alta (MVP) | Recusa campos obrigatórios vazios; força `valor = 0` se `tipo = doacao`; atualiza vitrine sem F5. |
| **RF07** | Anúncios | Listar anúncios (`GET /api/anuncios`) trazendo nome da categoria (`JOIN`) e resumo do anunciante. | Alta (MVP) | Renderizado dinamicamente via `fetch` com Skeleton Screen durante a espera. |
| **RF08** | Anúncios | Editar anúncio existente (`PUT /api/anuncios/:id`). | Alta (MVP) | Apenas o aluno dono do anúncio pode editar; alterações persistem no banco. |
| **RF09** | Anúncios | Excluir anúncio (`DELETE /api/anuncios/:id`). | Alta (MVP) | Apenas o dono pode excluir; bloqueia exclusão se houver transação `retido` ou `liberado` vinculada (ou aplica regra definida em RN06). |
| **RF10** | Mídias | Upload de até **10 arquivos (fotos e vídeos combinados)** pelo vendedor/doador ao criar ou editar anúncio. | Alta (MVP) | Limite de até 10 mídias por anúncio (até **5 MB por foto** e **25 MB por vídeo**); arquivos salvos em `/uploads` e caminhos na coluna `midias`. |
| **RF11** | Disponibilidade | Informar dias da semana, turno/horário no campus e ponto de encontro no anúncio (com opção de herdar do perfil do aluno). | Alta (MVP) | Exibido nos cards e na tela de detalhe do anúncio. |
| **RF12** | Busca & Filtros | Busca na hero e filtros enviados ao servidor (`busca`, `categoria_id`, `campus`, `curso`, `dia`, `tipo`). Hero sem busca exibe últimas pesquisas (locais), favoritos e recomendações. | Alta (Extra) | Query string enviada em `GET /api/anuncios?...` e listagem atualizada sem recarregar a página. |
| **RF13** | Detalhes | Tela/modal de detalhe (`GET /api/anuncios/:id`) exibindo mídias, categoria, disponibilidade no campus, foto e reputação do anunciante. | Alta (Extra) | Atualiza `<title>` e `<meta name="description">` dinamicamente ao abrir. |
| **RF14** | Paginação/Ordem | Suporte a paginação (`page`, `limit`) e ordenação (`sort`: mais recentes, menor preço, maior preço). | Média (Extra) | `GET /api/anuncios?page=1&sort=valor_asc` retorna `dados` + metadados de paginação. |
| **RF15** | Relatórios | Rota de estatísticas com agregação no banco (`GET /api/anuncios/relatorio`). | Alta (Extra) | Usa `JOIN`, `GROUP BY`, `COUNT` e `AVG` por categoria, campus e tipo. |
| **RF16** | Favoritos | Favoritar/desfavoritar anúncio (`POST/DELETE /api/favoritos/:anuncioId`) e listar salvos (`GET /api/favoritos`). | Alta (MVP) | Persistido na tabela `favoritos`; refletido imediatamente na UI e no bloco de "Salvos" da home. |
| **RF17** | Contato / Chat | Enviar e visualizar mensagens por anúncio entre interessado e anunciante (`GET/POST /api/mensagens`). | Alta (MVP) | Marca timestamp de resposta (`respondido_em`) na primeira resposta do vendedor à dúvida para cálculo do tempo médio de resposta. |
| **RF18** | Compartilhamento | Copiar link direto do anúncio (`?anuncio=:id`) e compartilhar via WhatsApp (`https://wa.me/?text=...`). | Alta (MVP) | Clique em "Copiar link" usa Clipboard API e exibe toast de confirmação; clique em WhatsApp abre link formatado com título, preço e URL. |
| **RF19** | Pagamentos | Iniciar compra escolhendo `pix`, `cartao` ou `dinheiro` (`POST /api/transacoes`), ou cancelar antes da entrega (`PATCH /api/transacoes/:id/cancelar`). | Alta (MVP) | `pix`/`cartao` iniciam com status `retido`; `dinheiro` inicia com `aguardando_entrega`; anúncio muda para `reservado`. |
| **RF20** | Garantia QR Code | Gerar QR Code visual + código alfanumérico para o comprador; permitir que o vendedor **escaneie pela câmera** ou **digite o código** (`POST /api/transacoes/:id/confirmar`) para liberar pagamento. | Alta (MVP) | Código válido altera transação para `liberado` e anúncio para `vendido`; código inválido retorna erro `400`; código usado não pode ser reutilizado. |
| **RF21** | Avaliação | Após conclusão (`liberado`) ou cancelamento (`cancelado`), comprador avalia o vendedor de 1 a 5 estrelas + comentário opcional (`POST /api/transacoes/:id/avaliar`). | Alta (MVP) | Uma avaliação por transação; atualiza a média exibida no perfil do vendedor. |
| **RF22** | Conformidade | Páginas/rotas dedicadas de **Política de Privacidade** e **Termos de Uso**, com aceite obrigatório no cadastro. | Alta (MVP) | Links no `<footer>`; cadastro sem checkbox marcado é recusado no front e no back-end. |
| **RF23** | Cookies | Banner de consentimento de cookies no primeiro acesso com salvamento de preferência. | Alta (MVP) | Banner exibido até aceite; preferência gravada em cookie/storage local. |

---

## 1.6 Requisitos Não Funcionais (RNF)

| ID | Categoria | Requisito | Critério Verificável |
| :--- | :--- | :--- | :--- |
| **RNF01** | Front-end | Exclusivamente `HTML5`, `CSS3` e `JavaScript` puro, comunicando-se via `fetch` apenas com a API do grupo. | Zero React/Vue/Angular; zero dado de produto hardcoded no HTML. |
| **RNF02** | API / HTTP | Servidor Node.js + Express respondendo em `JSON` em todas as rotas `/api/*`, com CORS habilitado. | Header `Content-Type: application/json` em respostas de sucesso e erro. |
| **RNF03** | Estabilidade | Validação estrita de entrada e tratamento global de erros; requisições inválidas não derrubam o servidor. | Respostas `400`, `401`, `403`, `404`, `409` ou `500` padronizadas; processo Node permanece ativo. |
| **RNF04** | Persistência | PostgreSQL com integridade referencial (FKs) e volume persistente para dados e uploads. | Dados sobrevivem a F5 e reinicialização dos containers. |
| **RNF05** | Mídias & Otimização | Máximo de **10 arquivos por anúncio** (fotos + vídeos), validação de MIME/extensão e tamanho no upload, armazenamento em `/uploads` e **otimização de imagens** no front-end. | Limite definido: até **5 MB por foto** (`.webp`/`.jpg`/`.png`) e **25 MB por vídeo** (`.mp4`/`.webm`); uso de `loading="lazy"`, `decoding="async"`, `width`/`height` e `alt` descritivo. |
| **RNF06** | Segurança | Senhas com hash seguro (`bcryptjs` ou `crypto.scrypt`), tokens assinados (JWT) e checagem de autorização por dono do recurso. | Nenhuma senha em texto puro; edição/exclusão/confirmação por terceiros bloqueada com HTTP `403`. |
| **RNF07** | Antifraude | Código de confirmação/QR único por transação, gerado de forma criptográfica (`crypto.randomBytes`) e invalidado após confirmação/cancelamento. | Tentativa de reuso retorna HTTP `409 Conflict`. |
| **RNF08** | Feedback & Loading | Avisos visíveis de carregamento, erro e sucesso após cada operação assíncrona. | Botões desabilitam com estado `"Carregando..."`; região `aria-live="polite"` exibe toasts/alertas de erro ou sucesso. |
| **RNF09** | Skeleton Screen | Skeleton Screens animados durante carregamento de vitrine, detalhes e perfil. | Animação CSS (`shimmer`) exibida antes da resolução do `fetch` e removida após renderização. |
| **RNF10** | Responsividade | Layout funcional e legível em desktop e mobile (320px a 1440px+), especialmente na tela de QR Code/leitura no campus. | Sem overflow horizontal; alvos clicáveis $\ge$ 44px de altura. |
| **RNF11** | Containerização | Subida local em um comando (`docker compose up --build`) com criação automática de schema e seed $\ge$ 10 registros. | Avaliador executa seguindo exclusivamente o `README.md`. |
| **RNF12** | Zero APIs Externas | Verificação institucional, geração/leitura de QR Code e armazenamento de dados 100% locais. | Funciona offline em rede local (exceto ação explícita do usuário abrir o link externo `wa.me` ao clicar em compartilhar no WhatsApp). |
| **RNF13** | SEO On-Page | Título (`<title>`) e meta descrição (`<meta name="description">`) específicos em todas as páginas HTML e atualizados dinamicamente nos detalhes do anúncio. | Cada arquivo `.html` possui `<title>`, `<meta name="description">` e tags Open Graph próprias. |
| **RNF14** | Indexação | Arquivos `/robots.txt` e `/sitemap.xml` servidos na raiz pública. | `GET /robots.txt` (`text/plain`) e `GET /sitemap.xml` (`application/xml`) retornam HTTP `200`. |
| **RNF15** | Erro 404 | Página `404.html` personalizada para rotas web inexistentes e JSON `404` para `/api/*` inexistente. | `GET /pagina-que-nao-existe` entrega `404.html` com status HTTP `404`. |
| **RNF16** | Semântica & Qualidade UI | Conformidade com [semantic-html](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/semantic-html/SKILL.md) e [design-taste-frontend](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/design-taste-frontend/SKILL.md). | Landmarks nativos, hierarquia `<h1>`–`<h6>` sem saltos, `<button>` vs `<a href>`, `<dialog>` nativo, `<label>` explícito e contraste WCAG adequado. |

---

## 1.7 Regras de Negócio (RN)

- **RN01 — Domínio Institucional (Simulação SheerID):** Por enquanto, apenas e-mails terminados em **`@discente.ufopa.edu.br`** (configurável via variável de ambiente `ALLOWED_EMAIL_DOMAINS`) são aceitos e marcados com `verificado = true`.
- **RN02 — Tipo Venda vs. Doação:** Se `tipo === 'doacao'`, o campo `valor` é automaticamente definido como `0.00`. Se `tipo === 'venda'`, `valor` deve ser estritamente maior que `0`.
- **RN03 — Ciclo de Vida do Anúncio:** Um anúncio nasce como `disponivel`. Ao iniciar uma transação válida, muda para `reservado` (impedindo compras simultâneas pelo mesmo item). Se a transação for cancelada, retorna para `disponivel`. Se a entrega for confirmada via QR Code/código, passa definitivamente para `vendido` (ou `doado`/concluído — no banco padronizado como `vendido`).
- **RN04 — Auto-compra Proibida:** Um aluno não pode comprar, favoritar para fraudar entrega ou avaliar seu próprio anúncio (`comprador_id !== vendedor_id`).
- **RN05 — Retenção e Liberação de Pagamento:**
  - `pix` e `cartao`: criam transação com status `retido`. O vendedor só recebe a liberação (`status = liberado`, `liberado_em = NOW()`) após validar o código/QR Code do comprador.
  - `dinheiro` (ou doação gratuita): cria transação com status `aguardando_entrega` e também gera QR Code/código para registrar formalmente a conclusão da entrega no campus.
- **RN06 — Integridade de Edição/Exclusão de Anúncio:** Somente o autor do anúncio pode editá-lo ou excluí-lo. Anúncios com status `reservado` ou `vendido` não podem ser excluídos diretamente para preservar o histórico de transações e reputação.
- **RN07 — Tempo Médio de Resposta:** Calculado no banco considerando a diferença média (`AVG(EXTRACT(EPOCH FROM (respondido_em - criado_em)))`) entre a mensagem recebida pelo vendedor e sua resposta naquele anúncio/conversa.
- **RN08 — Reputação e Avaliação Única:** Cada transação com status `liberado` ou `cancelado` aceita no máximo 1 avaliação (`1` a `5` estrelas) enviada pelo comprador.
- **RN09 — Disponibilidade Acadêmica:** Ao criar um anúncio, caso o vendedor não informe dias/horários específicos, o front-end pré-preenche com os `dias_universidade` e `horario_aula` cadastrados no seu perfil.
- **RN10 — Aceite Legal:** Todo novo cadastro exige `aceite_termos = true` (registrado com timestamp no banco para rastreabilidade LGPD).

---

## 1.8 Design System, UX e Diretrizes de Interface

Alinhado às skills [design-taste-frontend](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/design-taste-frontend/SKILL.md) e [semantic-html](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/semantic-html/SKILL.md):

### Paleta de Cores (Proporção 60 / 30 / 10 — Identidade Amazônica / UFOPA)
| Papel | Cor Hex | Proporção | Aplicação |
| :--- | :--- | :---: | :--- |
| **Fundo Dominante (Areia / Tapajós)** | `#FCE8C8` (e variações suaves derivadas como `#FFF4E0` / `#F3DAB2` para superfícies de cards e skeletons) | **60%** | Fundo principal da vitrine, cards de produtos, formulários e modais claros. |
| **Identidade e Contraste (Verde Floresta UFOPA)** | `#104E30` (e variação mais escura `#0A3620` para profundidade na Hero) | **30%** | Fundo da Hero Section (com animação ASCII de canoas), `<header>`, `<footer>`, textos principais, bordas e botões de ação principal (com texto `#FCE8C8`). |
| **Destaque / Regional (Rosa Boto)** | `#DE84A0` | **10%** | Ícone/botão de Favoritar, selo "Doação", badges de destaque, borda de hover nos cards, esteira da canoa na animação ASCII e foco de teclado (`:focus-visible`). |

> **Regra de Contraste:** Nunca aplicar texto branco ou `#FCE8C8` diretamente sobre `#DE84A0`. Sobre `#DE84A0`, usar exclusivamente texto escuro (`#104E30` ou `#0A3620`). Sobre `#FCE8C8`, os textos principais devem usar `#104E30` (contraste 7,8:1 — WCAG AAA).

### Tipografia
- **Fonte Principal (UI e Títulos):** A definir (sugestão técnica compatível com editorial moderno: *Inter* ou *Space Grotesk* com fallback `system-ui, sans-serif`, carregada localmente se offline ou CSS system stack para evitar dependência externa).
- **Fonte Monoespaçada (ASCII, códigos QR e valores):** A definir (ex.: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`).

### Componentes e Layout Chave
1. **Hero Section de Busca + Animação ASCII de Canoas:**
   - **Fundo:** Canvas HTML5 ocupando apenas a Hero Section, com algoritmo adaptado de `github.com/stackedlol/ascii-sharks` (crédito obrigatório no `README.md`): fundo verde amazônico **`#104E30`**, grade sutil e **canoas amazônicas vistas de cima** navegando com esteira d'água em caracteres ASCII nas cores **`#FCE8C8`** (casco/espuma) e **`#DE84A0`** (detalhes). Respeita `prefers-reduced-motion` e pausa quando sai da viewport.
   - **Centro da Hero:** `<h1>` objetivo em `#FCE8C8` + barra de busca (`<form role="search">`) estilo omnibox centralizada em `#FCE8C8` com texto `#104E30`.
   - **Abaixo da busca (estado inicial sem filtro):**
     - *Chips* clicáveis com **Últimas pesquisas** (salvas em `localStorage`);
     - Seções dinâmicas alimentadas via `fetch`: **Baseado nas suas pesquisas**, **Seus Salvos (Favoritos)** e **Disponíveis no Campus**.
2. **Cards de Produto:**
   - Tag semântica `<article>` dentro de `<ul class="anuncios-grid"><li>`, com fundo `#FFF4E0` (tom derivado do `#FCE8C8`) e borda `#104E30` sutil.
   - **Bordas arredondadas:** `border-radius: 16px` no card e `12px` no container da mídia.
   - **Hover:** `transform: translateY(-3px)`, borda muda para **`#DE84A0`** (ou `#104E30` reforçado), e a imagem interna recebe `transform: scale(1.03)` (`transition: 200ms ease`) sem distorcer o layout.
   - Sem legendas abaixo de fotos; dados essenciais em `<dl>` (preço/doação, categoria, campus, dias na universidade).
3. **Skeleton Screens:**
   - Estrutura espelhada dos cards e do modal de detalhes usando gradientes suaves derivados da paleta (`#F3DAB2` $\rightarrow$ `#FFF4E0` $\rightarrow$ `#F3DAB2`) animados enquanto o `fetch` aguarda resposta.
4. **HTML Semântico Estrito:**
   - Landmarks: `<header>`, `<nav aria-label="...">`, `<main>`, `<aside aria-label="Filtros">`, `<section>`, `<footer>`.
   - Apenas **1 `<h1>` e 1 `<main>`** por página HTML.
   - `<dialog>` nativo para modais (Detalhe do anúncio, Compra/QR Code, Leitor/Validador de Código, Avaliação, Chat).
   - `<a href>` apenas para navegação; `<button type="button|submit">` apenas para ações.

---

## 1.9 Arquitetura do Sistema

```text
+-----------------------------------------------------------------------+
|                    CAMADA 1: FRONT-END (Cliente)                      |
|  HTML5 Semântico + CSS3 (#FCE8C8/#104E30/#DE84A0) + JavaScript (fetch)|
|  - Páginas: Vitrine (index.html), Login/Cadastro, Perfil/Painel,      |
|    Termos, Privacidade, 404.html                                      |
|  - Módulos JS: Canvas ASCII Canoas, QR Generator/Scanner, Skeleton    |
+-----------------------------------+-----------------------------------+
                                    | HTTP / JSON / multipart (fetch)
                                    v
+-----------------------------------------------------------------------+
|                CAMADA 2: BACK-END (Servidor HTTP Local)               |
|                     Node.js + Express (Porta 3000)                    |
|  - Serve arquivos estáticos (/public, /uploads, robots.txt, sitemap)  |
|  - Middlewares: Auth JWT, Multer (upload), Validador, Error Handler   |
|  - Rotas REST: /api/auth, /api/alunos, /api/categorias,               |
|    /api/anuncios, /api/favoritos, /api/mensagens, /api/transacoes     |
+-----------------------------------+-----------------------------------+
                                    | TCP (pg driver - SQL parametrizado)
                                    v
+-----------------------------------------------------------------------+
|              CAMADA 3: BANCO DE DADOS & STORAGE PERSISTENTE           |
|  - PostgreSQL 16 (6 tabelas relacionadas + FKs + Índices + Seed)      |
|  - Volume local /uploads (Fotos de perfil, fotos e vídeos de produtos)|
+-----------------------------------------------------------------------+
```

---

## 1.10 Stack Tecnológica e Justificativa

| Camada | Tecnologia Escolhida | Justificativa |
| :--- | :--- | :--- |
| **Front-end** | HTML5, CSS3, JavaScript ES6+ (puro) | Exigência obrigatória do trabalho (React/Vue não permitidos sem autorização prévia). |
| **Back-end** | Node.js (v22 LTS) + Express | Recomendado pelo professor; leve, rápido para APIs JSON + upload (`multer`) + estáticos na mesma porta. |
| **Banco de Dados** | **PostgreSQL 16** (driver `pg`) | Aceito sem aprovação prévia; garante transações **ACID** (essencial para reserva e liberação de pagamento), integridade referencial por FKs, suporte a arrays (`TEXT[]`) para múltiplas mídias/dias e funções de agregação (`GROUP BY`, `AVG`, `COUNT`). |
| **Upload de Arquivos** | `multer` + sistema de arquivos (`/uploads`) | Máximo de **10 arquivos por anúncio** (até **5 MB/foto** e **25 MB/vídeo**). Evita inchaço do banco com BLOBs binários; no banco salva-se apenas o caminho relativo (`/uploads/...`). |
| **Segurança** | `bcryptjs` + `jsonwebtoken` (`JWT`) | Padrão simples e confiável para hash de senha e autenticação stateless via header `Authorization: Bearer`. |
| **QR Code (Cliente)** | Implementação local em JS (sem chamada externa) | Geração em Canvas/SVG local e leitura via `BarcodeDetector` / decodificador JS local + fallback de digitação do código. *(Biblioteca local específica de QR Code/leitura: A definir se será bundled localmente em `public/js/vendor/` — nunca CDN externo para respeitar RNF12).* |
| **Otimização de Imagem** | `sharp` (opcional no servidor) + atributos HTML nativos | `A definir` se haverá conversão automática para `.webp` no upload com `sharp` ou apenas validação de limite + `loading="lazy"` no front-end. |
| **Containerização** | Docker + Docker Compose (`docker-compose.yml`) | Garante ambiente idêntico na máquina do professor e facilidade para subir banco + servidor em um único comando. |

---

## 1.11 Estrutura de Pastas do Projeto

```text
trabalho2-programacao-web/
├── docs/
│   ├── Proposta_Trabalho_API_Banco_de_Dados.pdf
│   ├── documento-de-requisitos.md
│   └── PRD.md
├── database/
│   ├── 01-schema.sql          # Criação das tabelas, FKs e índices
│   └── 02-seed.sql            # Inserção automática de 10+ registros iniciais
├── src/
│   ├── config/
│   │   ├── db.js              # Pool de conexão PostgreSQL
│   │   └── upload.js          # Configuração Multer (filtros MIME, máx 10 mídias e limites MB)
│   ├── middlewares/
│   │   ├── auth.js            # Verificação de JWT
│   │   └── errorHandler.js    # Tratamento global de erros (sempre JSON)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── alunoRoutes.js
│   │   ├── categoriaRoutes.js
│   │   ├── anuncioRoutes.js
│   │   ├── favoritoRoutes.js
│   │   ├── mensagemRoutes.js
│   │   └── transacaoRoutes.js
│   ├── controllers/           # Lógica das rotas e validação de entrada
│   └── server.js              # Entrypoint Express (API + estáticos + 404)
├── public/
│   ├── index.html             # Vitrine + Hero busca + ASCII canoas
│   ├── auth.html              # Login e Cadastro com validação institucional
│   ├── perfil.html            # Perfil, reputação, meus anúncios e vendas/QR
│   ├── privacidade.html       # Política de Privacidade (LGPD)
│   ├── termos.html            # Termos de Uso
│   ├── 404.html               # Página 404 personalizada
│   ├── robots.txt
│   ├── sitemap.xml
│   ├── css/
│   │   ├── tokens.css         # Cores (#FCE8C8/#104E30/#DE84A0), tipografia, radius
│   │   ├── base.css           # Reset, landmarks, skeleton, toasts
│   │   └── components.css     # Hero, cards hover, modais, banner cookies
│   └── js/
│       ├── api.js             # Wrapper fetch com tratamento de erro/token
│       ├── ascii-canoas.js    # Efeito canvas ASCII adaptado de ascii-sharks
│       ├── ui.js              # Skeleton, toasts, cookies, SEO dinâmico
│       ├── qrcode-helper.js   # Geração e leitura local de QR Code
│       ├── home.js            # Busca, filtros, favoritos, detalhes, compra
│       ├── auth.js            # Fluxo login/cadastro
│       └── perfil.js          # Dashboard do usuário, edição e confirmação QR
├── uploads/                   # Volume persistente de fotos e vídeos (.gitkeep)
├── .env.example
├── .dockerignore
├── .gitignore                 # Ignora node_modules, .env e arquivos de upload de teste
├── Dockerfile
├── docker-compose.yml         # Subida local do banco PostgreSQL + servidor Node.js
├── package.json
└── README.md                  # Guia completo para o professor + créditos + uso de IA
```

---

## 1.12 Modelagem Completa do Banco de Dados (PostgreSQL)

```sql
-- 01-schema.sql

CREATE TABLE IF NOT EXISTS alunos (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  cpf VARCHAR(14) NOT NULL UNIQUE,
  email VARCHAR(160) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  curso VARCHAR(100) NOT NULL,
  campus VARCHAR(100) NOT NULL,
  foto_perfil_url TEXT,
  dias_universidade TEXT[] DEFAULT '{}',      -- Ex: {'Seg','Qua','Sex'}
  horario_aula VARCHAR(80),                   -- Ex: 'Manhã (08h às 12h)'
  verificado BOOLEAN NOT NULL DEFAULT TRUE,
  aceite_termos BOOLEAN NOT NULL DEFAULT FALSE,
  aceite_termos_em TIMESTAMP,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categorias (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(80) NOT NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE,
  descricao TEXT,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS anuncios (
  id SERIAL PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  categoria_id INTEGER NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
  titulo VARCHAR(140) NOT NULL,
  descricao TEXT NOT NULL,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('venda', 'doacao')),
  valor NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (valor >= 0),
  curso VARCHAR(100) NOT NULL,
  campus VARCHAR(100) NOT NULL,
  local_entrega VARCHAR(160) NOT NULL,
  dias_disponiveis TEXT[] NOT NULL DEFAULT '{}',
  horario_disponivel VARCHAR(80) NOT NULL,
  midias TEXT[] NOT NULL DEFAULT '{}',        -- Caminhos em /uploads/...
  status VARCHAR(20) NOT NULL DEFAULT 'disponivel'
    CHECK (status IN ('disponivel', 'reservado', 'vendido')),
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS favoritos (
  id SERIAL PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  anuncio_id INTEGER NOT NULL REFERENCES anuncios(id) ON DELETE CASCADE,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (aluno_id, anuncio_id)
);

CREATE TABLE IF NOT EXISTS mensagens (
  id SERIAL PRIMARY KEY,
  anuncio_id INTEGER NOT NULL REFERENCES anuncios(id) ON DELETE CASCADE,
  remetente_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  destinatario_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  conteudo TEXT NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  respondido_em TIMESTAMP                     -- Preenchido quando o destinatário responde
);

CREATE TABLE IF NOT EXISTS transacoes (
  id SERIAL PRIMARY KEY,
  anuncio_id INTEGER NOT NULL REFERENCES anuncios(id) ON DELETE RESTRICT,
  comprador_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE RESTRICT,
  vendedor_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE RESTRICT,
  forma_pagamento VARCHAR(20) NOT NULL
    CHECK (forma_pagamento IN ('pix', 'cartao', 'dinheiro')),
  valor NUMERIC(10, 2) NOT NULL CHECK (valor >= 0),
  codigo_qr VARCHAR(32) NOT NULL UNIQUE,
  status VARCHAR(25) NOT NULL
    CHECK (status IN ('aguardando_entrega', 'retido', 'liberado', 'cancelado')),
  avaliacao_nota INTEGER CHECK (avaliacao_nota BETWEEN 1 AND 5),
  avaliacao_comentario TEXT,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  liberado_em TIMESTAMP
);

-- Índices para filtros, ordenação e métricas
CREATE INDEX idx_anuncios_filtros ON anuncios (status, campus, curso, categoria_id, tipo);
CREATE INDEX idx_anuncios_dias ON anuncios USING GIN (dias_disponiveis);
CREATE INDEX idx_mensagens_anuncio ON mensagens (anuncio_id, criado_em);
CREATE INDEX idx_transacoes_vendedor ON transacoes (vendedor_id, status);
```

### Estratégia do Seed (`02-seed.sql`)
- Inserir **6 categorias universitárias**, **4+ alunos verificados** (com senhas conhecidas e documentadas no `README.md` para teste imediato do professor), **12+ anúncios** variados (vendas e doações em diferentes campi e cursos da UFOPA), **favoritos**, **mensagens** (com exemplos respondidos para cálculo do tempo médio) e **transações** de exemplo (concluídas com avaliação e retidas para teste de QR Code).

---

## 1.13 Contrato Completo da API REST

Todas as respostas retornam JSON padronizado. Erros seguem o formato `{ "erro": "Mensagem descritiva" }`.

### Autenticação e Alunos
| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/cadastro` | Pública | Cadastra aluno (`multipart/form-data` para foto de perfil opcional), valida e-mail institucional e aceite de termos. |
| `POST` | `/api/auth/login` | Pública | Autentica por e-mail institucional e senha; retorna `{ token, aluno }`. |
| `GET` | `/api/auth/me` | JWT | Retorna dados do aluno logado. |
| `GET` | `/api/alunos/:id/reputacao` | Pública | Retorna perfil público + agregações (`vendas_concluidas`, `vendas_canceladas`, `tempo_medio_resposta_min`, `nota_media`, `total_avaliacoes`). |
| `PUT` | `/api/alunos/perfil` | JWT | Atualiza curso, campus, dias/horário na universidade e foto de perfil. |

### Categorias e Anúncios
| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/categorias` | Pública | Lista todas as categorias disponíveis. |
| `GET` | `/api/anuncios` | Pública | Lista anúncios com suporte a filtros: `?busca=&categoria_id=&campus=&curso=&dia=&tipo=&status=&sort=&page=&limit=`. |
| `GET` | `/api/anuncios/relatorio` | Pública | **Agregação no banco (`GROUP BY`)**: totais e média de valores por categoria, campus e tipo. |
| `GET` | `/api/anuncios/:id` | Pública | Detalhes completos do anúncio + dados do anunciante e métricas de reputação. |
| `POST` | `/api/anuncios` | JWT | Cria novo anúncio (`multipart/form-data` aceitando múltiplas fotos/vídeos). |
| `PUT` | `/api/anuncios/:id` | JWT (Dono) | Atualiza anúncio existente (campos e mídias). |
| `DELETE` | `/api/anuncios/:id` | JWT (Dono) | Remove anúncio (se permitido pela RN06). |

### Favoritos, Mensagens e Transações
| Método | Rota | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/favoritos` | JWT | Lista os anúncios favoritados pelo aluno autenticado. |
| `POST` | `/api/favoritos/:anuncioId` | JWT | Adiciona anúncio aos favoritos. |
| `DELETE` | `/api/favoritos/:anuncioId` | JWT | Remove anúncio dos favoritos. |
| `GET` | `/api/mensagens/anuncio/:anuncioId` | JWT | Lista a conversa do usuário logado naquele anúncio. |
| `GET` | `/api/mensagens/minhas` | JWT | Lista threads de conversa do aluno (como comprador ou vendedor). |
| `POST` | `/api/mensagens` | JWT | Envia mensagem e atualiza `respondido_em` quando aplicável. |
| `GET` | `/api/transacoes/minhas` | JWT | Lista compras e vendas do usuário autenticado (com `codigo_qr` visível apenas ao comprador enquanto não liberado). |
| `POST` | `/api/transacoes` | JWT | Cria pedido (`forma_pagamento`: `pix`/`cartao`/`dinheiro`), gera `codigo_qr` único e reserva o anúncio. |
| `POST` | `/api/transacoes/:id/confirmar` | JWT (Vendedor) | Recebe `{ codigo_qr }`, valida correspondência, muda transação para `liberado` e anúncio para `vendido`. |
| `PATCH` | `/api/transacoes/:id/cancelar` | JWT (Comprador/Vendedor) | Cancela transação pendente (`cancelado`) e retorna anúncio para `disponivel`. |
| `POST` | `/api/transacoes/:id/avaliar` | JWT (Comprador) | Registra nota (1–5) e comentário na transação finalizada/cancelada. |

---

## 1.14 Integrações e Bibliotecas Locais
- **Regra do trabalho:** Nenhuma consulta a API externa em tempo de execução.
- **`ascii-sharks` (adaptado):** O código base do repositório `https://github.com/stackedlol/ascii-sharks` será incorporado localmente em `public/js/ascii-canoas.js` e adaptado para formato de canoa + paleta `#FCE8C8`/`#104E30`/`#DE84A0`, com crédito citado no `README.md`.
- **QR Code:** Geração e leitura via câmera executadas localmente no navegador (sem APIs externas de geração de QR Code como `api.qrserver.com`), sempre acompanhadas da opção manual de digitar o código alfanumérico.
- **Compartilhamento WhatsApp:** Realizado no cliente apenas como redirecionamento de intent do usuário (`https://wa.me/?text=...`), sem consumo de dados externos pelo sistema.

---

## 1.15 Segurança e Proteção de Dados
1. **Queries Parametrizadas:** Todas as instruções SQL usam placeholders (`$1`, `$2`, ...) no `pg` para eliminar SQL Injection.
2. **Escape de HTML no Front-end:** Todo texto vindo do banco (título, descrição, mensagens, comentários) deve ser renderizado via `textContent` (ou sanitizado) para prevenir XSS.
3. **Upload Seguro:** Filtragem por extensão e MIME type (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/webm`), nomes gerados aleatoriamente pelo servidor (evitando path traversal) e limite de tamanho por arquivo.
4. **Rate Limiting e Headers:** Uso recomendado de `helmet` (configurando CSP compatível com os assets locais) e limite de requisições em rotas de autenticação.
5. **Privacidade:** O CPF completo do aluno nunca é exposto nas rotas públicas de anúncios ou reputação.

---

## 1.16 Configuração do Ambiente Docker (Desenvolvimento e Avaliação)

O ambiente local (utilizado pela equipe durante o desenvolvimento e pelo professor na correção via `README.md`) é orquestrado pelo `docker-compose.yml` com dois serviços integrados (`postgres` e `app`) e persistência em volumes.

### Especificação do `Dockerfile`
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
COPY public ./public
RUN mkdir -p /app/uploads
EXPOSE 3000
CMD ["node", "src/server.js"]
```

### Especificação do `.dockerignore`
```text
node_modules
.git
.env
docs
*.zip
.taste-skill
```

### Especificação do `docker-compose.yml`
```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: marketplace_postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${DB_NAME:-marketplace_ufopa}
      POSTGRES_USER: ${DB_USER:-marketplace_user}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-marketplace_pass}
    ports:
      - "${DB_HOST_PORT:-5433}:5432"
    volumes:
      - pg_data:/var/lib/postgresql/data
      - ./database:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-marketplace_user} -d ${DB_NAME:-marketplace_ufopa}"]
      interval: 5s
      timeout: 5s
      retries: 10

  app:
    build: .
    container_name: marketplace_app
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "${PORT:-3000}:3000"
    environment:
      NODE_ENV: ${NODE_ENV:-development}
      PORT: 3000
      DB_HOST: postgres
      DB_PORT: 5432
      DB_USER: ${DB_USER:-marketplace_user}
      DB_PASSWORD: ${DB_PASSWORD:-marketplace_pass}
      DB_NAME: ${DB_NAME:-marketplace_ufopa}
      JWT_SECRET: ${JWT_SECRET:-troque_esta_chave_em_desenvolvimento}
      ALLOWED_EMAIL_DOMAINS: ${ALLOWED_EMAIL_DOMAINS:-discente.ufopa.edu.br}
    volumes:
      - ./uploads:/app/uploads

volumes:
  pg_data:
```

### Especificação do `.env.example`
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=marketplace_user
DB_PASSWORD=marketplace_pass
DB_NAME=marketplace_ufopa
JWT_SECRET=troque_esta_chave_em_desenvolvimento
ALLOWED_EMAIL_DOMAINS=discente.ufopa.edu.br
```

### Comandos Principais de Execução Local
- **Subir banco + seed automático + servidor:** `docker compose up --build`
- **Parar mantendo os dados e uploads salvos (testar persistência):** `docker compose down`
- **Resetar banco e reexecutar `01-schema.sql` + `02-seed.sql` do zero:** `docker compose down -v && docker compose up --build`

---

## 1.17 Matriz de Uso das Skills do Projeto

As skills disponíveis em `.agents/skills/` devem ser consultadas e aplicadas **somente nas etapas em que são pertinentes**, sem adicionar complexidade desnecessária ao back-end:

| Skill | Quando Aplicar | O que Garante no Projeto |
| :--- | :--- | :--- |
| [semantic-html](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/semantic-html/SKILL.md) | **Sprint 5** (construção de todas as páginas HTML e templates DOM) e **Sprint 6** (auditoria final) | Landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<section>`, `<footer>`), `<article>` para cards, `<dl>` para metadados, `<dialog>` para modais, `<button>` vs `<a href>`, zero `<div>`/`<span>` clicáveis, `<label>` em todos os inputs e hierarquia `<h1>`–`<h6>` sem saltos. |
| [design-taste-frontend](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/design-taste-frontend/SKILL.md) | **Sprint 5** (Design System, CSS, Hero e responsividade) e **Sprint 6** (revisão visual/responsiva; execução de scripts de checagem apenas quando autorizada) | Proporção `60% #FCE8C8 / 30% #104E30 / 10% #DE84A0`, um único efeito visual na Hero (canoas ASCII), cards arredondados com hover limpo (`translateY` + zoom interno sem tilt), alinhamento igual nas bordas, contraste WCAG, alvos clicáveis $\ge$ 44px e layout testável de `1440px` até `320px`. |

> **Observação de Compatibilidade:** Para respeitar a restrição da disciplina (HTML/CSS/JS puro com vitrine alimentada 100% via `fetch`), os cards de produtos são renderizados dinamicamente após o Skeleton Screen, mantendo sempre o foco visual nos produtos reais.

---

## 1.18 Premissas, Restrições, Riscos e Decisões Técnicas Pendentes

### Premissas e Restrições
- O projeto deve rodar na máquina do professor seguindo exclusivamente o `README.md`.
- O `.zip` entregue no SIGAA não deve conter `node_modules` nem arquivos pesados desnecessários, e deve ser idêntico ao repositório público no GitHub.
- Não usar `json-server`, Supabase REST ou PostgREST.

### Riscos e Mitigações
| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| Prazo curto até 30/11/2026 | Alto | Priorizar rigorosamente o fluxo principal (CRUD + filtros + agregação + upload + QR Code) antes de refinamentos extras. |
| Professor testar sem webcam no PC | Médio | Manter **sempre** a alternativa de digitar o código da transação na tela do vendedor além da câmera. |
| `.zip` muito grande para o SIGAA por causa de vídeos no seed | Médio | Manter imagens leves no seed inicial e ignorar uploads de teste no `.zip` se necessário (ou usar apenas link do GitHub conforme regra do PDF se passar do limite). |

### Decisões Técnicas Pendentes ("A definir")
- [ ] **Nome oficial da plataforma** e identidade textual da marca: *A definir*.
- [ ] **Tipografia exata** (fontes locais ou system stack): *A definir*.
- [ ] **Biblioteca local de geração/leitura de QR Code** (implementação própria simples vs. script local empacotado sem CDN): *A definir*.
- [ ] **Conversão automática para `.webp` via `sharp`** no upload (limites já definidos em **máximo 10 arquivos por anúncio**, sendo **5 MB por foto** e **25 MB por vídeo**): *A definir*.
- [ ] **Possível liberação de outros domínios institucionais no futuro** (por enquanto apenas `@discente.ufopa.edu.br`): *A definir*.
- [ ] **Tempo de expiração do JWT** (ex.: `24h` ou `7d`): *A definir*.

---

# 2. Planejamento de Desenvolvimento (Sprints)

Considerando a data atual (**26/11/2026**) e o prazo final da disciplina (**30/11/2026 às 23:59**), o planejamento é dividido em **6 Sprints curtas e sequenciais**, ordenadas por dependência técnica para garantir um sistema funcional a cada etapa.

| Sprint | Foco Principal | Dependências | Entregável / Resultado Esperado |
| :--- | :--- | :--- | :--- |
| **Sprint 0** | Levantamento de Requisitos e Arquitetura | Nenhuma | `documento-de-requisitos.md` e `PRD.md` aprovados pelo grupo. |
| **Sprint 1** | Infraestrutura, Docker, PostgreSQL e Servidor Base | Sprint 0 | Ambiente subindo com `docker compose up --build`, banco criado e populado com 10+ registros, `/api/health`, `/robots.txt`, `/sitemap.xml` e `404.html`. |
| **Sprint 2** | Autenticação Institucional, Perfil e Categorias | Sprint 1 | Cadastro (validação `@discente.ufopa.edu.br`, aceite de termos, foto de perfil), login JWT, edição de perfil e listagem de categorias. |
| **Sprint 3** | CRUD de Anúncios, Upload de Mídias e Agregações | Sprint 2 | Endpoints `GET/POST/PUT/DELETE /api/anuncios`, upload em `/uploads` (até 10 mídias), filtros completos, paginação/ordenação e rota de relatório `GROUP BY`. |
| **Sprint 4** | Interações Sociais: Favoritos, Mensagens, QR Code e Avaliação | Sprint 3 | Favoritar, chat com tempo de resposta, compra (Pix/Cartão/Dinheiro), geração/leitura de QR Code + código manual, cancelamento e avaliação. |
| **Sprint 5** | Front-end Semântico, Design System, ASCII Canoas e Skeletons | Sprints 2, 3 e 4 | Todas as telas em HTML/CSS/JS (`#FCE8C8`/`#104E30`/`#DE84A0`), Hero com busca e canoas ASCII, cards arredondados com hover, Skeletons, SEO, cookies, termos e privacidade. |
| **Sprint 6** | QA, Validação contra o Edital, README e Entrega | Sprint 5 | Testes ponta a ponta de todas as rotas e telas, auditoria `semantic-html`, geração do `.zip` (sem `node_modules`) e repositório público no GitHub para entrega no SIGAA. |

---

# 3. Checklist de Implementação

## Sprint 0 — Especificação e Planejamento
- [x] **S0.1:** Analisar requisitos e rubrica da proposta oficial em [Proposta_Trabalho_API_Banco_de_Dados.pdf](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/docs/Proposta_Trabalho_API_Banco_de_Dados.pdf).
- [x] **S0.2:** Elaborar e revisar o documento de requisitos em [documento-de-requisitos.md](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/docs/documento-de-requisitos.md).
- [x] **S0.3:** Gerar e revisar o PRD completo com planejamento de sprints e checklist em [PRD.md](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/docs/PRD.md).
- [ ] **S0.4:** Definir com o grupo as pendências marcadas como "A definir" (nome oficial, tipografia, uso de `sharp`, biblioteca local de QR Code e expiração JWT).

## Sprint 1 — Infraestrutura, Banco de Dados e Servidor Base
- [x] **S1.1:** Inicializar `package.json` com dependências mínimas (`express`, `pg`, `cors`, `bcryptjs`, `jsonwebtoken`, `multer`, `dotenv`).
- [x] **S1.2:** Criar `.gitignore`, `.dockerignore` (garantindo exclusão de `node_modules`) e `.env.example`.
- [x] **S1.3:** Criar `database/01-schema.sql` com as 6 tabelas (`alunos`, `categorias`, `anuncios`, `favoritos`, `mensagens`, `transacoes`), FKs e índices.
- [x] **S1.4:** Criar `database/02-seed.sql` inserindo 6 categorias, 4+ alunos (com senhas conhecidas), 12+ anúncios variados, favoritos, mensagens e transações.
- [x] **S1.5:** Criar `Dockerfile` e `docker-compose.yml` conforme especificado na **Seção 1.16**, integrando `app` + `postgres` com healthcheck, init automático de `./database` e volumes persistentes (`pg_data` e `./uploads`).
- [x] **S1.6:** Implementar `src/config/db.js` com pool de conexão PostgreSQL usando variáveis de ambiente (`.env` / `docker-compose.yml`).
- [x] **S1.7:** Configurar `src/server.js` com Express, CORS, JSON parser, estáticos (`/public` e `/uploads`), `/api/health`, `/robots.txt`, `/sitemap.xml`, `404.html` e middleware global de erro (`errorHandler.js`).
- [x] **S1.8:** Testar subida limpa com `docker compose up --build` confirmando criação de tabelas, seed e persistência após reinício.

## Sprint 2 — Autenticação, Validação Institucional, Perfil e Categorias
- [x] **S2.1:** Configurar `src/config/upload.js` com `multer` validando tipos (`.jpg`, `.png`, `.webp`, `.mp4`, `.webm`), máximo de **10 arquivos** por anúncio e limites de **5 MB por foto** e **25 MB por vídeo**.
- [x] **S2.2:** Implementar middleware `src/middlewares/auth.js` para validação de JWT usando `process.env.JWT_SECRET`.
- [x] **S2.3:** Implementar `POST /api/auth/cadastro` validando campos obrigatórios, unicidade de CPF/e-mail, domínio institucional (`@discente.ufopa.edu.br`), checkbox de termos (`aceite_termos`) e upload opcional de `foto_perfil`.
- [x] **S2.4:** Implementar `POST /api/auth/login` e `GET /api/auth/me`.
- [x] **S2.5:** Implementar `PUT /api/alunos/perfil` (edição de curso, campus, dias/horário na universidade e foto).
- [x] **S2.6:** Implementar `GET /api/alunos/:id/reputacao` retornando métricas agregadas no banco (vendas concluídas, canceladas, tempo médio de resposta e média de avaliações).
- [x] **S2.7:** Implementar `GET /api/categorias` retornando as categorias universitárias.

## Sprint 3 — CRUD de Anúncios, Filtros e Relatórios
- [x] **S3.1:** Implementar `POST /api/anuncios` com upload de até 10 fotos/vídeos, regra de valor `0` para doação e validação de campos obrigatórios.
- [x] **S3.2:** Implementar `GET /api/anuncios` com `JOIN` em `categorias` e `alunos`, filtros (`busca`, `categoria_id`, `campus`, `curso`, `dia`, `tipo`, `status`), ordenação (`sort`) e paginação (`page`, `limit`).
- [x] **S3.3:** Implementar `GET /api/anuncios/relatorio` com agregações `GROUP BY` por categoria, campus e tipo.
- [x] **S3.4:** Implementar `GET /api/anuncios/:id` com detalhes completos e reputação do anunciante.
- [x] **S3.5:** Implementar `PUT /api/anuncios/:id` e `DELETE /api/anuncios/:id` com verificação de propriedade (`aluno_id === req.user.id`) e bloqueio de exclusão para anúncios reservados/vendidos.

## Sprint 4 — Favoritos, Contato, Pagamento e Garantia QR Code
- [x] **S4.1:** Implementar `GET /api/favoritos`, `POST /api/favoritos/:anuncioId` e `DELETE /api/favoritos/:anuncioId`.
- [x] **S4.2:** Implementar `GET /api/mensagens/anuncio/:anuncioId`, `GET /api/mensagens/minhas` e `POST /api/mensagens` (atualizando `respondido_em` na resposta do anunciante).
- [x] **S4.3:** Implementar `POST /api/transacoes` validando disponibilidade do anúncio, proibindo auto-compra, definindo status inicial (`retido` para Pix/Cartão, `aguardando_entrega` para Dinheiro), gerando `codigo_qr` criptográfico e marcando anúncio como `reservado`.
- [x] **S4.4:** Implementar `GET /api/transacoes/minhas` exibindo o `codigo_qr` apenas ao comprador enquanto pendente.
- [x] **S4.5:** Implementar `POST /api/transacoes/:id/confirmar` (restrito ao vendedor) validando `codigo_qr`, alterando status para `liberado` e anúncio para `vendido`.
- [x] **S4.6:** Implementar `PATCH /api/transacoes/:id/cancelar` retornando anúncio para `disponivel`.
- [x] **S4.7:** Implementar `POST /api/transacoes/:id/avaliar` (restrito ao comprador) validando nota `1..5` e comentário opcional.

## Sprint 5 — Front-end, Design System, Semântica e Experiência
- [x] **S5.1:** Criar `public/css/tokens.css`, `base.css` e `components.css` seguindo a skill [design-taste-frontend](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/design-taste-frontend/SKILL.md) (**Seção 1.17**): proporção `60% #FCE8C8 / 30% #104E30 / 10% #DE84A0`, bordas arredondadas dos cards (`14px`–`16px`), hover com zoom interno na foto (`scale(1.03)`) e borda `#DE84A0`, alvos $\ge$ 44px e Skeleton Screens.
- [x] **S5.2:** Adaptar o código de `github.com/stackedlol/ascii-sharks` em `public/js/ascii-canoas.js` para fundo `#104E30` e formato de canoas amazônicas em `#FCE8C8`/`#DE84A0`, com pausa automática fora da viewport e suporte a `prefers-reduced-motion`.
- [x] **S5.3:** Construir `public/index.html` seguindo estritamente a skill [semantic-html](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/semantic-html/SKILL.md) (**Seção 1.17**): `<header>`, `<nav>`, `<main>`, `<aside>`, `<section>`, `<article>`, `<footer>`, `<dialog>`, Hero de busca, chips de últimas pesquisas, blocos de recomendação/salvos e painel de filtros.
- [x] **S5.4:** Implementar `public/js/api.js` e `ui.js` (Skeletons, estados de loading em botões, toasts `aria-live`, banner de Cookies LGPD e atualização dinâmica de `<title>`/`<meta description>`).
- [x] **S5.5:** Implementar `public/js/home.js` integrando listagem, busca, filtros, paginação, modal de detalhes (`GET /api/anuncios/:id`), favoritos, compartilhamento (copiar link + WhatsApp), chat interno e modal de compra/pagamento.
- [x] **S5.6:** Implementar `public/js/qrcode-helper.js` localmente (geração visual do QR Code + código para o comprador; leitor por câmera + campo de digitação manual para o vendedor).
- [x] **S5.7:** Construir `public/auth.html` + `auth.js` (login, cadastro com validação visual de e-mail `@discente.ufopa.edu.br`, foto de perfil e aceite obrigatório de Termos/Privacidade).
- [x] **S5.8:** Construir `public/perfil.html` + `perfil.js` (foto e métricas de reputação, criação/edição/exclusão de anúncios com upload de até 10 fotos/vídeos, painel de vendas/compras, validação de QR Code e avaliação).
- [x] **S5.9:** Criar páginas `public/privacidade.html`, `public/termos.html` e `public/404.html` personalizadas com SEO (`<title>` e `<meta name="description">`), `robots.txt` e `sitemap.xml`.
- [x] **S5.10:** Aplicar otimização de imagens (`loading="lazy"`, `decoding="async"`, `width`/`height`, `alt`) e responsividade mobile/desktop (`1440px` a `320px`).

## Sprint 6 — Revisão Final, Documentação e Entrega
- [x] **S6.1:** Auditar todo o HTML/CSS contra as duas skills da **Seção 1.17** ([semantic-html](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/semantic-html/SKILL.md) e [design-taste-frontend](file:///C:/Users/luize/Desktop/trabalho2-programacao-web/.agents/skills/design-taste-frontend/SKILL.md)): zero `<div>`/`<span>` clicáveis, hierarquia de headings, `<label>` em todos os inputs, contraste WCAG e ausência de overflow horizontal (`320px`–`1440px`).
- [x] **S6.2:** Testar todos os fluxos obrigatórios e bônus da rubrica (CRUD, campos vazios recusados, persistência após reinício do Docker, busca/filtros, detalhe, 2+ tabelas relacionadas, relatório `GROUP BY`, paginação/ordenação, QR Code por câmera e por código manual).
- [x] **S6.3:** Escrever `README.md` completo (integrantes: Davi da Silva Souza, João Gabriel Vasconcelos Trindade, Luiz Eduardo Eletério de Andrade, Matheus Linhares Teixeira e Victor dos Santos Ferreira; tema; justificativa do PostgreSQL de até 1 página; contas de teste do seed; passo a passo exato de execução; lista de rotas; crédito do `ascii-sharks` e declaração de uso de ferramentas de IA).
- [x] **S6.4:** Gerar arquivo `.zip` idêntico **sem `node_modules`** e preparar repositório para envio no SIGAA até 30/11/2026 às 23:59.
