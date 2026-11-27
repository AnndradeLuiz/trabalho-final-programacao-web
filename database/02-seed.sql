-- 02-seed.sql
-- Popula dados iniciais: 6 categorias, 4 alunos (3 com 5 anúncios cada e 1 sem anúncios = 15 itens),
-- favoritos, troca de mensagens e compra no Pix do aluno sem anúncios.
-- Senha padrão das contas de teste: Senha@123

INSERT INTO categorias (nome, slug, descricao) VALUES
  ('Livros e Apostilas', 'livros-e-apostilas', 'Livros didáticos, apostilas de disciplinas e guias de estudo.'),
  ('Eletrônicos e Informática', 'eletronicos-e-informatica', 'Notebooks, calculadoras científicas, periféricos e acessórios.'),
  ('Materiais de Aula e Laboratório', 'materiais-de-aula-e-laboratorio', 'Jalecos, pranchetas, kits de desenho e equipamentos acadêmicos.'),
  ('Móveis e República', 'moveis-e-republica', 'Escrivaninhas, cadeiras, eletrodomésticos e itens para moradia estudantil.'),
  ('Transporte', 'transporte', 'Bicicletas, capacetes, cadeados e acessórios de mobilidade no campus.'),
  ('Vestuário e Outros', 'vestuario-e-outros', 'Camisetas de curso, mochilas, garrafas e itens gerais.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO alunos (nome, cpf, email, senha_hash, curso, campus, dias_universidade, horario_aula, verificado, aceite_termos, aceite_termos_em) VALUES
  ('Ana Beatriz Tapajós', '111.444.777-35', 'ana.beatriz@discente.ufopa.edu.br', crypt('Senha@123', gen_salt('bf', 10)), 'Sistemas de Informação', 'UFOPA Tapajós', ARRAY['Seg', 'Qua', 'Sex'], 'Seg:Manhã, Qua:Manhã, Sex:Manhã', TRUE, TRUE, NOW()),
  ('Carlos Eduardo Santarém', '222.555.888-46', 'carlos.eduardo@discente.ufopa.edu.br', crypt('Senha@123', gen_salt('bf', 10)), 'Ciência da Computação', 'UFOPA Tapajós', ARRAY['Ter', 'Qui'], 'Ter:Tarde, Qui:Tarde', TRUE, TRUE, NOW()),
  ('Mariana Silva Amazônia', '333.666.999-57', 'mariana.silva@discente.ufopa.edu.br', crypt('Senha@123', gen_salt('bf', 10)), 'Biotecnologia', 'UFOPA Tapajós', ARRAY['Seg', 'Ter', 'Qua', 'Qui'], 'Seg:Manhã, Ter:Manhã, Qua:Manhã, Qui:Manhã', TRUE, TRUE, NOW()),
  ('Pedro Henrique Rondon', '444.777.111-07', 'pedro.henrique@discente.ufopa.edu.br', crypt('Senha@123', gen_salt('bf', 10)), 'Engenharia Florestal', 'UFOPA Rondon', ARRAY['Seg', 'Qua', 'Sex'], 'Seg:Tarde, Qua:Tarde, Sex:Tarde', TRUE, TRUE, NOW())
ON CONFLICT (email) DO NOTHING;

INSERT INTO anuncios (
  aluno_id, categoria_id, titulo, descricao, tipo, valor,
  curso, campus, local_entrega, dias_disponiveis, horario_disponivel,
  midias, formas_pagamento, aceita_parcelamento, max_parcelas, parcelamento_com_juros, taxa_juros_mensal, status
) VALUES
  -- Aluno 1: Ana Beatriz Tapajós (5 anúncios)
  (1, 1, 'Livro Estruturas de Dados e Algoritmos em C', 'Edição bem conservada, sem grifos de caneta. Ideal para quem está pagando Estrutura de Dados I.', 'venda', 65.00, 'Sistemas de Informação', 'UFOPA Tapajós', 'Bloco B - Hall de Entrada', ARRAY['Seg', 'Qua', 'Sex'], 'Seg:Manhã, Qua:Manhã, Sex:Manhã', ARRAY['/img/seed/estrutura-de-dados.jpg'], ARRAY['pix', 'cartao', 'dinheiro'], TRUE, 3, FALSE, 0.00, 'disponivel'),
  (1, 2, 'Calculadora Científica Casio fx-82MS', 'Funcionando perfeitamente, acompanha capa protetora. Pouquíssimo uso.', 'venda', 45.00, 'Sistemas de Informação', 'UFOPA Tapajós', 'Biblioteca Central', ARRAY['Seg', 'Qua'], 'Seg:Manhã, Qua:Manhã', ARRAY['/img/seed/calculadora.jpg'], ARRAY['pix', 'dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),
  (1, 6, 'Mochila Impermeável para Notebook 15.6"', 'Possui compartimento acolchoado e bolso lateral para garrafa.', 'venda', 85.00, 'Sistemas de Informação', 'UFOPA Tapajós', 'Bloco B - Hall de Entrada', ARRAY['Seg', 'Sex'], 'Seg:Manhã, Sex:Manhã', ARRAY['/img/seed/mochila.jpg'], ARRAY['pix', 'cartao', 'dinheiro'], TRUE, 2, FALSE, 0.00, 'reservado'),
  (1, 2, 'Suporte Dobrável para Notebook', 'Base ergonômica em alumínio com 6 níveis de ajuste de altura.', 'venda', 35.00, 'Sistemas de Informação', 'UFOPA Tapajós', 'Bloco B - Hall de Entrada', ARRAY['Seg', 'Qua'], 'Seg:Manhã, Qua:Manhã', ARRAY['/img/seed/suporte-notebook.jpg'], ARRAY['pix', 'dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),
  (1, 3, 'Caderno Universitário 10 Matérias + Marca-textos', 'Material novo sem uso sobrando do início do semestre.', 'doacao', 0.00, 'Sistemas de Informação', 'UFOPA Tapajós', 'Cantina UFOPA Tapajós', ARRAY['Qua', 'Sex'], 'Qua:Manhã, Sex:Manhã', ARRAY['/img/seed/caderno-10-materias.jpeg'], ARRAY['dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),

  -- Aluno 2: Carlos Eduardo Santarém (5 anúncios)
  (2, 2, 'Mouse Logitech M170 Sem Fio', 'Mouse ergonômico com receptor USB original. Bateria dura meses.', 'venda', 50.00, 'Ciência da Computação', 'UFOPA Tapajós', 'Laboratório de Informática II', ARRAY['Ter', 'Qui'], 'Ter:Tarde, Qui:Tarde', ARRAY['/img/seed/mouse.jpg'], ARRAY['pix', 'cartao', 'dinheiro'], TRUE, 2, FALSE, 0.00, 'disponivel'),
  (2, 1, 'Apostila Impressa de Cálculo I e II', 'Material completo encadernado com listas de exercícios resolvidas.', 'doacao', 0.00, 'Ciência da Computação', 'UFOPA Tapajós', 'Cantina UFOPA Tapajós', ARRAY['Ter', 'Qui'], 'Ter:Tarde, Qui:Tarde', ARRAY['/img/seed/livros-calculo.jpg'], ARRAY['dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),
  (2, 2, 'Teclado Mecânico Compacto 60% USB-C', 'Switch brown silencioso, ideal para programar sem barulho.', 'venda', 160.00, 'Ciência da Computação', 'UFOPA Tapajós', 'Auditório Tapajós', ARRAY['Ter', 'Qui'], 'Ter:Tarde, Qui:Tarde', ARRAY['/img/seed/teclado.jpg'], ARRAY['pix', 'cartao'], TRUE, 4, TRUE, 2.50, 'vendido'),
  (2, 2, 'Pendrive SanDisk 64GB USB 3.0', 'Alta velocidade de transferência, pouco tempo de uso.', 'venda', 40.00, 'Ciência da Computação', 'UFOPA Tapajós', 'Laboratório de Informática II', ARRAY['Ter', 'Qui'], 'Ter:Tarde, Qui:Tarde', ARRAY['/img/seed/pen-drive.webp'], ARRAY['pix', 'dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),
  (2, 2, 'Fone de Ouvido Headphone Bluetooth', 'Bateria de longa duração com cabo auxiliar incluso.', 'venda', 95.00, 'Ciência da Computação', 'UFOPA Tapajós', 'Auditório Tapajós', ARRAY['Ter', 'Qui'], 'Ter:Tarde, Qui:Tarde', ARRAY['/img/seed/headset.jpg'], ARRAY['pix', 'cartao', 'dinheiro'], TRUE, 3, TRUE, 2.00, 'disponivel'),

  -- Aluno 3: Mariana Silva Amazônia (5 anúncios)
  (3, 3, 'Jaleco Branco Manga Longa Tamanho M', 'Tecido gabardine grosso, usado apenas um semestre em aulas de microbiologia.', 'venda', 55.00, 'Biotecnologia', 'UFOPA Tapajós', 'Portaria Principal', ARRAY['Seg', 'Qua', 'Qui'], 'Seg:Manhã, Qua:Manhã, Qui:Manhã', ARRAY['/img/seed/jaleco.jpg'], ARRAY['pix', 'dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),
  (3, 3, 'Kit Vidraria Básica para Estudo (Pipetas e Béquer)', 'Kit acadêmico pessoal em ótimo estado para treinos de bancada.', 'doacao', 0.00, 'Biotecnologia', 'UFOPA Tapajós', 'Bloco de Laboratórios', ARRAY['Ter', 'Qui'], 'Ter:Manhã, Qui:Manhã', ARRAY['/img/seed/kit-vidraria.jpg'], ARRAY['dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel'),
  (3, 1, 'Livro Biologia Molecular da Célula (Alberts)', 'Capa dura, ótimo estado de conservação para disciplinas básicas.', 'venda', 140.00, 'Biotecnologia', 'UFOPA Tapajós', 'Biblioteca Central', ARRAY['Seg', 'Qua'], 'Seg:Manhã, Qua:Manhã', ARRAY['/img/seed/livro-biologia.jpg'], ARRAY['pix', 'cartao'], TRUE, 4, FALSE, 0.00, 'disponivel'),
  (3, 4, 'Escrivaninha Compacta para Quarto/Kitnet', 'Mesa de 90x50cm em MDF, desmontada fácil para levar de carro ou moto.', 'venda', 120.00, 'Biotecnologia', 'UFOPA Tapajós', 'Estacionamento Tapajós', ARRAY['Seg', 'Sex'], 'Seg:Manhã, Sex:Manhã', ARRAY['/img/seed/escrivaninhas.jpg'], ARRAY['pix', 'cartao', 'dinheiro'], TRUE, 3, TRUE, 1.99, 'disponivel'),
  (3, 4, 'Ventilador de Mesa 40cm 110V', 'Funcionando nas 3 velocidades, ideal para república estudantil.', 'doacao', 0.00, 'Biotecnologia', 'UFOPA Tapajós', 'Portaria Principal', ARRAY['Qua', 'Qui'], 'Qua:Manhã, Qui:Manhã', ARRAY['/img/seed/ventilador.jpg'], ARRAY['dinheiro'], FALSE, 1, FALSE, 0.00, 'disponivel');

INSERT INTO favoritos (aluno_id, anuncio_id) VALUES
  (4, 1),
  (4, 13),
  (1, 6),
  (2, 11)
ON CONFLICT (aluno_id, anuncio_id) DO NOTHING;

-- Troca de mensagens entre o aluno sem anúncios (Pedro, id=4) e a vendedora (Ana, id=1) sobre o item 3
INSERT INTO mensagens (anuncio_id, remetente_id, destinatario_id, conteudo, criado_em, respondido_em) VALUES
  (3, 4, 1, 'Olá Ana! Acabei de realizar a compra da mochila no Pix. Podemos combinar a entrega amanhã às 10h no Bloco B?', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour 40 minutes'),
  (3, 1, 4, 'Oi Pedro! Vi seu pedido aqui, tudo certo! Te espero amanhã às 10h no Hall do Bloco B.', NOW() - INTERVAL '1 hour 40 minutes', NULL),
  (6, 4, 2, 'Esse mouse ainda está disponível para retirar na terça à tarde?', NOW() - INTERVAL '1 day', NOW() - INTERVAL '23 hours 10 minutes');

-- Compra no Pix do aluno sem anúncios (Pedro, id=4) no item 3 (Mochila da Ana, id=1)
INSERT INTO transacoes (anuncio_id, comprador_id, vendedor_id, forma_pagamento, valor, codigo_qr, status, avaliacao_nota, avaliacao_comentario, criado_em, liberado_em) VALUES
  (8, 1, 2, 'pix', 160.00, 'UFOPA-SEED-0008', 'liberado', 5, 'Teclado impecável e entrega super pontual no Campus Tapajós!', NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days'),
  (3, 4, 1, 'pix', 85.00, 'UFOPA-SEED-0003', 'retido', NULL, NULL, NOW() - INTERVAL '2 hours', NULL)
ON CONFLICT (codigo_qr) DO NOTHING;
