# Documento de Requisitos — Marketplace Universitário (OLX da UFOPA)

**Disciplina:** Programação Web — Sistemas de Informação  
**Prazo de entrega do trabalho:** 30/11/2026 às 23:59  
**Versão:** 1.0 (Rascunho inicial para alinhamento da equipe)

---

## 1. Visão Geral do Projeto

Plataforma web de classificados universitários voltada para estudantes (inicialmente com foco na UFOPA), permitindo **compra, venda e doação de produtos usados** entre alunos verificados, com filtros acadêmicos (universidade/campus, curso), sistema de favoritos, contato interno com o anunciante e mecanismo de pagamento com garantia na entrega via QR Code.

---

## 2. Restrições do Trabalho (Baseadas na Proposta da Disciplina)

Para atender integralmente à rubrica de avaliação:
1. **Arquitetura em 3 camadas própria:** Front-end (`HTML`, `CSS` e `JavaScript` puro com `fetch`) $\rightarrow$ Servidor local próprio (JSON) $\rightarrow$ Banco de dados próprio.
2. **Sem APIs de terceiros:** Nenhum dado exibido na tela pode vir de API externa (ex.: SheerID real, gateways de pagamento externos). Validação acadêmica e fluxo de pagamento/escrow devem ser **simulados e persistidos no servidor e banco do próprio grupo**.
3. **CRUD completo e atualização sem F5:** Listar, cadastrar, editar e excluir registros pela página web, atualizando a tela dinamicamente e exibindo mensagens visíveis de sucesso ou erro.
4. **Validação e estabilidade:** O servidor deve recusar campos obrigatórios vazios com mensagem de erro em JSON e não pode cair diante de requisições inválidas.
5. **Banco de dados populado por script:** Criação automática da estrutura e inserção de **no mínimo 10 registros iniciais**.
6. **Execução via README:** Todo o ambiente (servidor + banco) deve subir seguindo apenas os passos do `README.md` (ex.: via `docker compose up --build`).

---

## 3. Perfis de Usuário

* **Aluno Anunciante (Vendedor / Doador):** Cadastra produtos para venda ou doação, edita/remove seus anúncios, responde contatos e confirma a entrega via QR Code.
* **Aluno Interessado (Comprador / Donatário):** Busca e filtra anúncios, visualiza detalhes, favorita itens, entra em contato com o anunciante e realiza compra/reserva com geração de QR Code de recebimento.

---

## 4. Requisitos Funcionais (RF)

> **Priorização sugerida (considerando o prazo de 30/11/2026):**  
> - **MVP (Essencial para a entrega):** Garante todos os requisitos obrigatórios + os 4 itens extras (bônus de +1,0 pt).  
> - **Desejável / Evolução:** Recursos mais complexos que podem ser simplificados ou adicionados se houver tempo.

### Módulo 1 — Cadastro, Validação Institucional, Autenticação e Perfil
| ID | Requisito | Prioridade | Observações de Implementação |
| :--- | :--- | :--- | :--- |
| **RF01** | O sistema deve permitir o cadastro de alunos com nome, CPF, e-mail institucional, senha, curso, universidade/campus e **foto de perfil** opcional (sem necessidade de matrícula). | MVP | Validar campos obrigatórios, unicidade de CPF/e-mail, hash de senha e upload/caminho da foto de perfil (`/uploads`). |
| **RF02** | O sistema deve validar se o usuário é universitário verificando o **e-mail institucional** (estilo SheerID por domínio acadêmico). | MVP | Aceitar apenas e-mails institucionais válidos (por enquanto apenas `@discente.ufopa.edu.br`) registrados e validados pelo servidor próprio. |
| **RF03** | O sistema deve possuir **autenticação real** (login com e-mail institucional e senha, e logout). | MVP | Sessão/Token gerenciado pelo servidor. O seed inicial deve incluir contas de teste documentadas no `README.md` para avaliação do professor. |
| **RF04** | O perfil do aluno (e o card/detalhe do anunciante) deve exibir a **foto de perfil** e as **métricas de reputação**: quantidade de vendas/doações concluídas, quantidade de vendas canceladas, tempo médio de resposta nas mensagens e nota média de avaliação. | MVP (Extra) | Calculado via agregação no banco (`COUNT`, `AVG` e diferença de timestamps nas mensagens/transações). |

### Módulo 2 — Gestão de Anúncios e Categorias (Venda e Doação)
| ID | Requisito | Prioridade | Observações de Implementação |
| :--- | :--- | :--- | :--- |
| **RF05** | O sistema deve possuir **categorias de produtos** voltadas ao contexto universitário (ex.: *Livros e Apostilas*, *Eletrônicos e Informática*, *Materiais de Aula/Laboratório*, *Móveis e República*, *Transporte*, *Vestuário e Outros*) armazenadas em tabela própria relacionada aos anúncios. | MVP (Extra) | Tabela `categorias` vinculada por chave estrangeira (`categoria_id`) à tabela `anuncios` (`GET /api/categorias`). |
| **RF06** | O sistema deve permitir ao aluno autenticado **cadastrar** um anúncio informando: título, descrição, tipo (`venda` ou `doacao`), valor (0 se doação), **categoria (`categoria_id`)**, curso relacionado, campus/local de entrega, **dias/horários em que está na universidade** e upload de mídias. | MVP | Rota `POST /api/anuncios`. Recusar campos obrigatórios vazios. |
| **RF07** | O sistema deve permitir **listar** os anúncios cadastrados dinamicamente via `fetch` (trazendo o nome da categoria via `JOIN`), exibindo informações de local e disponibilidade de dias/horários para retirada. | MVP | Rota `GET /api/anuncios`. |
| **RF08** | O sistema deve permitir ao anunciante **editar** os dados de um anúncio existente (incluindo categoria, dias/horários e local de entrega). | MVP | Rota `PUT /api/anuncios/:id`. |
| **RF09** | O sistema deve permitir ao anunciante **excluir** um anúncio. | MVP | Rota `DELETE /api/anuncios/:id`. |
| **RF10** | O vendedor/doador deve poder **fazer upload de fotos e vídeos** do produto ao criar ou editar o anúncio. | MVP | O servidor recebe os arquivos enviados pelo anunciante, armazena em diretório/volume local (`/uploads`) e salva os caminhos/URLs no banco de dados. |
| **RF11** | O anúncio (e/ou perfil do aluno) deve informar a **disponibilidade no campus** (dias da semana, turno/horário de aula e ponto de referência na universidade) para facilitar o encontro entre comprador e vendedor. | MVP | Ex.: dias (`Seg, Qua, Sex`), horário/turno (`Manhã / 08h às 12h`) e local (`Campus Tapajós - Bloco B`). |

### Módulo 3 — Busca, Filtros, Detalhes e Relatórios (Itens Extras do PDF)
| ID | Requisito | Prioridade | Observações de Implementação |
| :--- | :--- | :--- | :--- |
| **RF12** | A listagem deve permitir **busca e filtros** enviados ao servidor: por palavra-chave, **categoria (`categoria_id`)**, universidade/campus, curso, dia disponível e tipo (`venda`/`doacao`). | MVP (Extra) | Ex.: `GET /api/anuncios?categoria_id=...&curso=...&campus=...&dia=...&busca=...`. |
| **RF13** | O sistema deve exibir uma **tela/modal de detalhe** de um anúncio específico (mostrando claramente a categoria, dias, horários, local no campus e o resumo de reputação/foto do anunciante). | MVP (Extra) | Rota `GET /api/anuncios/:id`. |
| **RF14** | A listagem deve suportar **paginação e ordenação** (ex.: por preço ou data). | Desejável (Extra) | Ex.: `?page=1&sort=valor`. |
| **RF15** | O sistema deve possuir **rotas de relatório/estatísticas com agregação no banco** (ex.: total de anúncios e valor médio por **categoria**, curso ou campus com `GROUP BY`, além das métricas de vendas/avaliações por usuário). | MVP (Extra) | Usando `JOIN`, `GROUP BY`, `COUNT` e `AVG` diretamente no PostgreSQL. |

### Módulo 4 — Favoritos, Compartilhamento e Contato com o Anunciante
| ID | Requisito | Prioridade | Observações de Implementação |
| :--- | :--- | :--- | :--- |
| **RF16** | O aluno deve poder **favoritar e desfavoritar** um anúncio e visualizar sua lista de favoritos. | MVP | Tabela relacionada `favoritos` (`aluno_id`, `anuncio_id`). |
| **RF17** | O aluno interessado deve poder **enviar mensagem/entrar em contato com o anunciante** diretamente pelo site (ex.: para confirmar o horário e local de entrega no campus), registrando os horários para cálculo do **tempo médio de resposta**. | MVP | Tabela `mensagens` vinculada ao anúncio e aos alunos (remetente/destinatário), com `criado_em` para medir o tempo até a resposta do anunciante. |
| **RF18** | O usuário deve poder **compartilhar um anúncio** copiando o link direto para a área de transferência ou enviando diretamente pelo **WhatsApp**. | MVP | Botões no card/detalhe do anúncio usando `navigator.clipboard.writeText` (com link direto ex.: `?anuncio=:id`) e deep link `https://wa.me/?text=...`. |

### Módulo 5 — Pagamento, Garantia contra Fraudes (QR Code) e Avaliação
| ID | Requisito | Prioridade | Observações de Implementação |
| :--- | :--- | :--- | :--- |
| **RF19** | O comprador deve poder iniciar uma compra escolhendo a forma de pagamento: **Pix, Cartão ou Dinheiro Físico** (ou cancelar a transação antes da entrega). | MVP | Registrar transação na tabela `transacoes` com status inicial (`retido` para Pix/Cartão ou `aguardando_entrega` para Dinheiro) ou `cancelado` se desistir. |
| **RF20** | O sistema deve **gerar um QR Code visual e um código de confirmação para o comprador** após o pagamento/reserva, e permitir que o **vendedor escaneie o QR Code ou digite o código** no seu dispositivo na entrega para liberar o valor retido. | MVP | Geração do QR Code + código alfanumérico na tela do comprador; na tela do vendedor, duas opções de confirmação: (1) escanear o QR Code pela câmera ou (2) digitar o código da transação. Ao validar, a API altera o status para `liberado` e o anúncio para `vendido`. |
| **RF21** | Após a conclusão da entrega (ou cancelamento), o comprador deve poder **avaliar o vendedor** com uma nota (1 a 5 estrelas) e comentário opcional, alimentando a reputação do perfil. | MVP | Campos de avaliação vinculados à transação, refletindo imediatamente na média do anunciante. |

### Módulo 6 — Conformidade Legal, Privacidade e Cookies (LGPD)
| ID | Requisito | Prioridade | Observações de Implementação |
| :--- | :--- | :--- | :--- |
| **RF22** | O sistema deve disponibilizar páginas/seções de **Política de Privacidade** e **Termos de Uso**, além de exigir o aceite no momento do cadastro do aluno. | MVP | Links fixos no rodapé e checkbox obrigatório no formulário de cadastro. |
| **RF23** | O sistema deve exibir um **banner de consentimento de Cookies** no primeiro acesso, permitindo ao usuário aceitar e salvando sua preferência. | MVP | Persistência da escolha do usuário (`localStorage`/cookie) para não exibir novamente após o aceite. |

---

## 5. Requisitos Não Funcionais (RNF)

| ID | Categoria | Requisito | Critério de Aceitação |
| :--- | :--- | :--- | :--- |
| **RNF01** | Front-end | A interface deve ser construída exclusivamente com `HTML`, `CSS` e `JavaScript` puro, consumindo dados apenas via `fetch`. | Nenhum framework (React/Vue) nem dado fixo no HTML. |
| **RNF02** | Back-end / API | O servidor HTTP local (Node.js + Express) deve responder sempre em formato `JSON` nas rotas da API e ter CORS configurado. | Todas as rotas `/api/*` (sucesso ou erro) retornam `Content-Type: application/json`. |
| **RNF03** | Estabilidade e Validação | O servidor deve validar campos obrigatórios e tratar exceções sem parar de funcionar diante de requisições inválidas. | Retorno de status HTTP adequado (`400`, `401`, `404`, `500`) com mensagem de erro em JSON. |
| **RNF04** | Banco de Dados e Persistência | Os dados devem ser armazenados em banco relacional (**PostgreSQL**) com integridade referencial e volume persistente. | Os registros permanecem salvos após atualizar a página ou reiniciar o servidor/container. |
| **RNF05** | Armazenamento e Otimização de Imagens/Mídias | O sistema deve validar formato e tamanho no upload, armazenar em volume (`/uploads`) e aplicar **otimização de imagens** no front-end e servidor. | Uso de `loading="lazy"`, atributos `width`/`height` e `alt`, suporte/conversão para formatos leves (`.webp`, `.jpg`, `.png`) e limite de tamanho para carregamento rápido. |
| **RNF06** | Segurança e Autenticação | As senhas dos alunos devem ser armazenadas com hash (ex.: `bcrypt` ou `scrypt`) e operações de criação/edição/exclusão/compra devem exigir usuário autenticado. | Nenhuma senha em texto puro no banco; bloqueio de edição/exclusão de anúncio por usuário que não seja o dono. |
| **RNF07** | Integridade da Entrega (Antifraude) | O código/QR Code de liberação do pagamento deve ser único por transação e invalidado imediatamente após o uso. | Impedir liberação duplicada ou confirmação por usuário diferente do vendedor do anúncio. |
| **RNF08** | Avisos de Carregamento, Sucesso e Erro | A interface deve exibir **estados de carregamento** durante requisições `fetch`, atualizar a tela sem F5 e mostrar **avisos visíveis de erro ou sucesso** após cada operação. | Botões em estado de `"Processando..."` desabilitados durante envio + toasts/alertas claros (`aria-live`) para erros de validação, falhas de rede e confirmações. |
| **RNF09** | Skeleton Screen | A listagem de anúncios, detalhes do produto e métricas de perfil devem exibir **Skeleton Screens** (blocos animados simulando o formato dos cards e textos) enquanto os dados são buscados no servidor via `fetch`. | Animação CSS (`shimmer`/`pulse`) exibida imediatamente antes da resposta da API e substituída suavemente pelos dados reais sem deslocamento brusco de layout (CLS). |
| **RNF10** | Responsividade (Mobile/Desktop) | A interface deve ser responsiva para uso tanto no computador quanto no celular (especialmente para o momento do encontro no campus para mostrar/escanear o QR Code ou digitar o código). | Layout adaptável para telas móveis e desktop via CSS. |
| **RNF11** | Containerização e Seed Automático | Todo o ambiente (servidor + banco + arquivos) deve subir via `docker compose up --build`, criando as tabelas e inserindo no mínimo 10 registros iniciais automaticamente. | Execução completa seguindo apenas o passo a passo do `README.md`. |
| **RNF12** | Independência de APIs Externas | Nenhuma funcionalidade (incluindo verificação institucional e geração/leitura de QR Code) pode depender de APIs externas de terceiros. | Sistema 100% funcional localmente conforme regra da disciplina. |
| **RNF13** | SEO On-Page (Títulos e Descrições) | Cada página (e visualização dinâmica de anúncio/categoria) deve ter **título de SEO (`<title>`)** e **meta descrição (`<meta name="description">`)** próprios e descritivos. | Tags `<title>`, `<meta name="description">` e Open Graph configuradas no HTML e atualizadas dinamicamente via JS ao abrir um anúncio. |
| **RNF14** | Indexação (`robots.txt` e `sitemap.xml`) | O sistema deve disponibilizar `/robots.txt` e `/sitemap.xml` na raiz pública. | `robots.txt` configura `Allow`/`Disallow: /api/` e aponta para `http://localhost:3000/sitemap.xml`; `sitemap.xml` lista as páginas públicas do sistema. |
| **RNF15** | Tratamento de Rota Inexistente (Página 404 Personalizada) | O servidor deve entregar uma **página `404.html` personalizada** para URLs de páginas não encontradas e um JSON `404` padronizado para rotas `/api/*` inexistentes. | Navegação para rota inválida exibe a página 404 com botão de retorno para a vitrine; chamada a `/api/rota-invalida` retorna `{ "erro": "Rota não encontrada" }` com status `404`. |

---

## 6. Modelagem Inicial Sugerida (Entidades)

* **`alunos`**: `id`, `nome`, `cpf`, `email`, `senha_hash`, `curso`, `campus`, `foto_perfil_url`, `dias_universidade`, `horario_aula`, `verificado` (boolean), `criado_em`.
* **`categorias`**: `id`, `nome`, `slug`, `descricao`, `criado_em`.
* **`anuncios`**: `id`, `aluno_id` (FK), `categoria_id` (FK), `titulo`, `descricao`, `tipo` (`venda`/`doacao`), `valor`, `curso`, `campus`, `local_entrega`, `dias_disponiveis`, `horario_disponivel`, `midias` (lista de caminhos de fotos/vídeos), `status` (`disponivel`/`reservado`/`vendido`), `criado_em`.
* **`favoritos`**: `id`, `aluno_id` (FK), `anuncio_id` (FK), `criado_em`.
* **`mensagens`**: `id`, `anuncio_id` (FK), `remetente_id` (FK), `destinatario_id` (FK), `conteudo`, `criado_em`, `respondido_em` (para cálculo do tempo médio de resposta).
* **`transacoes`**: `id`, `anuncio_id` (FK), `comprador_id` (FK), `vendedor_id` (FK), `forma_pagamento` (`pix`/`cartao`/`dinheiro`), `valor`, `codigo_qr`, `status` (`aguardando`/`retido`/`liberado`/`cancelado`), `avaliacao_nota` (1 a 5), `avaliacao_comentario`, `criado_em`, `liberado_em`.
