const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const { uploadsDir, removerArquivos } = require('../config/upload');

function parseDias(valor) {
  if (Array.isArray(valor)) {
    return valor.map((d) => String(d).trim()).filter(Boolean);
  }
  if (typeof valor === 'string') {
    return valor
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
  }
  return [];
}

function parseFormasPagamento(valor) {
  const validas = ['pix', 'cartao', 'dinheiro'];
  let lista = [];
  if (Array.isArray(valor)) {
    lista = valor.map((v) => String(v).trim().toLowerCase());
  } else if (typeof valor === 'string' && valor.trim()) {
    lista = valor.split(',').map((v) => v.trim().toLowerCase());
  }
  const filtradas = [...new Set(lista.filter((v) => validas.includes(v)))];
  return filtradas.length > 0 ? filtradas : ['pix', 'cartao', 'dinheiro'];
}

function validarTipoEValor(tipo, valorBruto) {
  if (tipo !== 'venda' && tipo !== 'doacao') {
    return { erro: 'O campo tipo deve ser "venda" ou "doacao".' };
  }
  if (tipo === 'doacao') {
    return { valor: 0 };
  }
  const valorNum = Number(valorBruto);
  if (!Number.isFinite(valorNum) || valorNum <= 0) {
    return { erro: 'Para anúncios de venda, informe um valor maior que zero.' };
  }
  return { valor: Number(valorNum.toFixed(2)) };
}

function removerArquivosPorUrl(urls = []) {
  for (const url of urls) {
    if (typeof url === 'string' && url.startsWith('/uploads/')) {
      const nomeArquivo = path.basename(url);
      const caminho = path.join(uploadsDir, nomeArquivo);
      if (fs.existsSync(caminho)) {
        fs.unlink(caminho, () => {});
      }
    }
  }
}

async function listar(req, res, next) {
  try {
    const {
      busca,
      categoria_id,
      campus,
      curso,
      dia,
      tipo,
      status,
      aluno_id,
      sort = 'recentes',
      page = '1',
      limit = '12',
    } = req.query;

    const filtros = [];
    const params = [];
    const addParam = (valor) => {
      params.push(valor);
      return `$${params.length}`;
    };

    if (busca && String(busca).trim()) {
      const p = addParam(`%${String(busca).trim()}%`);
      filtros.push(`(a.titulo ILIKE ${p} OR a.descricao ILIKE ${p})`);
    }

    if (categoria_id) {
      const catId = Number(categoria_id);
      if (!Number.isInteger(catId) || catId <= 0) {
        return res.status(400).json({ erro: 'Parâmetro categoria_id inválido.' });
      }
      filtros.push(`a.categoria_id = ${addParam(catId)}`);
    }

    if (campus && String(campus).trim()) {
      filtros.push(`a.campus ILIKE ${addParam(`%${String(campus).trim()}%`)}`);
    }

    if (curso && String(curso).trim()) {
      filtros.push(`a.curso ILIKE ${addParam(`%${String(curso).trim()}%`)}`);
    }

    if (dia && String(dia).trim()) {
      filtros.push(`${addParam(String(dia).trim())} = ANY(a.dias_disponiveis)`);
    }

    if (tipo && String(tipo).trim()) {
      if (tipo !== 'venda' && tipo !== 'doacao') {
        return res.status(400).json({ erro: 'Filtro tipo deve ser "venda" ou "doacao".' });
      }
      filtros.push(`a.tipo = ${addParam(tipo)}`);
    }

    if (status && status !== 'todos') {
      if (!['disponivel', 'reservado', 'vendido'].includes(status)) {
        return res.status(400).json({ erro: 'Filtro status inválido.' });
      }
      filtros.push(`a.status = ${addParam(status)}`);
    }

    if (aluno_id) {
      const aId = Number(aluno_id);
      if (!Number.isInteger(aId) || aId <= 0) {
        return res.status(400).json({ erro: 'Parâmetro aluno_id inválido.' });
      }
      filtros.push(`a.aluno_id = ${addParam(aId)}`);
    }

    const whereSql = filtros.length > 0 ? `WHERE ${filtros.join(' AND ')}` : '';

    const ordenacoes = {
      recentes: 'a.criado_em DESC',
      valor_asc: 'a.valor ASC, a.criado_em DESC',
      valor_desc: 'a.valor DESC, a.criado_em DESC',
      titulo: 'a.titulo ASC',
    };
    const orderBy = ordenacoes[sort] || ordenacoes.recentes;

    const pagina = Math.max(1, parseInt(page, 10) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pagina - 1) * limite;

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM anuncios a ${whereSql}`,
      params
    );
    const total = countRes.rows[0].total;

    const limitParam = addParam(limite);
    const offsetParam = addParam(offset);

    const dataRes = await db.query(
      `SELECT
         a.id, a.aluno_id, a.categoria_id, a.titulo, a.descricao, a.tipo, a.valor,
         a.curso, a.campus, a.local_entrega, a.dias_disponiveis, a.horario_disponivel,
         a.midias, a.status, a.criado_em, a.atualizado_em,
         c.nome AS categoria_nome, c.slug AS categoria_slug,
         al.nome AS anunciante_nome, al.foto_perfil_url AS anunciante_foto,
         al.verificado AS anunciante_verificado
       FROM anuncios a
       JOIN categorias c ON c.id = a.categoria_id
       JOIN alunos al ON al.id = a.aluno_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      params
    );

    return res.json({
      anuncios: dataRes.rows,
      paginacao: {
        total,
        pagina,
        limite,
        total_paginas: Math.max(1, Math.ceil(total / limite)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function relatorio(req, res, next) {
  try {
    const [porCategoria, porCampus, porTipo] = await Promise.all([
      db.query(
        `SELECT
           c.id, c.nome,
           COUNT(a.id)::int AS total,
           COALESCE(ROUND(AVG(a.valor)::numeric, 2), 0) AS valor_medio
         FROM categorias c
         LEFT JOIN anuncios a ON a.categoria_id = c.id
         GROUP BY c.id, c.nome
         ORDER BY total DESC, c.nome ASC`
      ),
      db.query(
        `SELECT
           campus,
           COUNT(*)::int AS total,
           COALESCE(ROUND(AVG(valor)::numeric, 2), 0) AS valor_medio
         FROM anuncios
         GROUP BY campus
         ORDER BY total DESC`
      ),
      db.query(
        `SELECT tipo, COUNT(*)::int AS total
         FROM anuncios
         GROUP BY tipo
         ORDER BY total DESC`
      ),
    ]);

    return res.json({
      por_categoria: porCategoria.rows,
      por_campus: porCampus.rows,
      por_tipo: porTipo.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function detalhe(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    const result = await db.query(
      `SELECT
         a.*,
         c.nome AS categoria_nome, c.slug AS categoria_slug,
         al.nome AS anunciante_nome, al.curso AS anunciante_curso,
         al.campus AS anunciante_campus, al.foto_perfil_url AS anunciante_foto,
         al.verificado AS anunciante_verificado
       FROM anuncios a
       JOIN categorias c ON c.id = a.categoria_id
       JOIN alunos al ON al.id = a.aluno_id
       WHERE a.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Anúncio não encontrado.' });
    }

    const anuncio = result.rows[0];

    const [transacoesRes, mensagensRes] = await Promise.all([
      db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'liberado')::int AS vendas_concluidas,
           COUNT(*) FILTER (WHERE status = 'cancelado')::int AS vendas_canceladas,
           ROUND(AVG(avaliacao_nota)::numeric, 2) AS nota_media,
           COUNT(avaliacao_nota)::int AS total_avaliacoes
         FROM transacoes
         WHERE vendedor_id = $1`,
        [anuncio.aluno_id]
      ),
      db.query(
        `SELECT
           ROUND(AVG(EXTRACT(EPOCH FROM (respondido_em - criado_em)) / 60.0)::numeric, 1) AS tempo_medio_resposta_min
         FROM mensagens
         WHERE destinatario_id = $1 AND respondido_em IS NOT NULL`,
        [anuncio.aluno_id]
      ),
    ]);

    const t = transacoesRes.rows[0];
    const m = mensagensRes.rows[0];

    return res.json({
      anuncio,
      reputacao_anunciante: {
        vendas_concluidas: t.vendas_concluidas,
        vendas_canceladas: t.vendas_canceladas,
        nota_media: t.nota_media !== null ? Number(t.nota_media) : null,
        total_avaliacoes: t.total_avaliacoes,
        tempo_medio_resposta_min:
          m.tempo_medio_resposta_min !== null ? Number(m.tempo_medio_resposta_min) : null,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function criar(req, res, next) {
  const cleanup = () => removerArquivos(req.files || []);

  try {
    const {
      titulo,
      descricao,
      tipo,
      valor,
      categoria_id,
      curso,
      campus,
      local_entrega,
      dias_disponiveis,
      horario_disponivel,
      formas_pagamento,
      aceita_parcelamento,
      max_parcelas,
      parcelamento_com_juros,
      taxa_juros_mensal,
    } = req.body;

    if (
      !titulo ||
      !descricao ||
      !tipo ||
      !categoria_id ||
      !curso ||
      !campus ||
      !local_entrega ||
      !horario_disponivel
    ) {
      cleanup();
      return res.status(400).json({
        erro: 'Campos obrigatórios: título, descrição, tipo, categoria, curso, campus, local de entrega e horário disponível.',
      });
    }

    const dias = parseDias(dias_disponiveis);
    if (dias.length === 0) {
      cleanup();
      return res.status(400).json({
        erro: 'Informe pelo menos um dia disponível na universidade para entrega.',
      });
    }

    const validacaoValor = validarTipoEValor(tipo, valor);
    if (validacaoValor.erro) {
      cleanup();
      return res.status(400).json({ erro: validacaoValor.erro });
    }

    const catId = Number(categoria_id);
    if (!Number.isInteger(catId) || catId <= 0) {
      cleanup();
      return res.status(400).json({ erro: 'Categoria inválida.' });
    }

    const catExiste = await db.query('SELECT id FROM categorias WHERE id = $1', [catId]);
    if (catExiste.rows.length === 0) {
      cleanup();
      return res.status(400).json({ erro: 'Categoria não encontrada.' });
    }

    const midias = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const ehDoacao = tipo === 'doacao';
    const formasPgto = ehDoacao ? ['dinheiro'] : parseFormasPagamento(formas_pagamento);
    if (!ehDoacao && formasPgto.length === 0) {
      cleanup();
      return res.status(400).json({
        erro: 'Selecione pelo menos uma forma de pagamento aceita (Pix, Cartão ou Dinheiro).',
      });
    }

    const aceitaCartao = !ehDoacao && formasPgto.includes('cartao');
    const aceitaParc = aceitaCartao && (aceita_parcelamento === true || aceita_parcelamento === 'true');
    const maxParcNum = aceitaParc ? Number(max_parcelas) : 1;
    if (aceitaParc && (!Number.isInteger(maxParcNum) || maxParcNum < 1 || maxParcNum > 12)) {
      cleanup();
      return res.status(400).json({
        erro: 'Número máximo de parcelas deve ser entre 1 e 12.',
      });
    }
    const comJuros = aceitaParc && (parcelamento_com_juros === true || parcelamento_com_juros === 'true');
    const taxaJurosNum = comJuros ? Number(taxa_juros_mensal) : 0;
    if (comJuros && (Number.isNaN(taxaJurosNum) || taxaJurosNum <= 0 || taxaJurosNum > 100)) {
      cleanup();
      return res.status(400).json({
        erro: 'Informe a porcentagem de juros ao mês (entre 0.01% e 100%).',
      });
    }

    const result = await db.query(
      `INSERT INTO anuncios (
         aluno_id, categoria_id, titulo, descricao, tipo, valor,
         curso, campus, local_entrega, dias_disponiveis, horario_disponivel, midias,
         formas_pagamento, aceita_parcelamento, max_parcelas, parcelamento_com_juros, taxa_juros_mensal
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       RETURNING *`,
      [
        req.user.id,
        catId,
        String(titulo).trim(),
        String(descricao).trim(),
        tipo,
        validacaoValor.valor,
        String(curso).trim(),
        String(campus).trim(),
        String(local_entrega).trim(),
        dias,
        String(horario_disponivel).trim(),
        midias,
        formasPgto,
        aceitaParc,
        maxParcNum,
        comJuros,
        taxaJurosNum,
      ]
    );

    return res.status(201).json({
      mensagem: 'Anúncio cadastrado com sucesso.',
      anuncio: result.rows[0],
    });
  } catch (err) {
    cleanup();
    return next(err);
  }
}

async function atualizar(req, res, next) {
  const cleanup = () => removerArquivos(req.files || []);

  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      cleanup();
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    const atualRes = await db.query('SELECT * FROM anuncios WHERE id = $1', [id]);
    if (atualRes.rows.length === 0) {
      cleanup();
      return res.status(404).json({ erro: 'Anúncio não encontrado.' });
    }

    const atual = atualRes.rows[0];
    if (atual.aluno_id !== req.user.id) {
      cleanup();
      return res.status(403).json({ erro: 'Você só pode editar seus próprios anúncios.' });
    }

    if (atual.status === 'vendido') {
      cleanup();
      return res.status(409).json({ erro: 'Anúncios já vendidos não podem ser editados.' });
    }

    const {
      titulo,
      descricao,
      tipo,
      valor,
      categoria_id,
      curso,
      campus,
      local_entrega,
      dias_disponiveis,
      horario_disponivel,
      substituir_midias,
      formas_pagamento,
      aceita_parcelamento,
      max_parcelas,
      parcelamento_com_juros,
      taxa_juros_mensal,
    } = req.body;

    if (
      !titulo ||
      !descricao ||
      !tipo ||
      !categoria_id ||
      !curso ||
      !campus ||
      !local_entrega ||
      !horario_disponivel
    ) {
      cleanup();
      return res.status(400).json({
        erro: 'Campos obrigatórios: título, descrição, tipo, categoria, curso, campus, local de entrega e horário disponível.',
      });
    }

    const dias = parseDias(dias_disponiveis);
    if (dias.length === 0) {
      cleanup();
      return res.status(400).json({
        erro: 'Informe pelo menos um dia disponível na universidade para entrega.',
      });
    }

    const validacaoValor = validarTipoEValor(tipo, valor);
    if (validacaoValor.erro) {
      cleanup();
      return res.status(400).json({ erro: validacaoValor.erro });
    }

    const catId = Number(categoria_id);
    if (!Number.isInteger(catId) || catId <= 0) {
      cleanup();
      return res.status(400).json({ erro: 'Categoria inválida.' });
    }

    const catExiste = await db.query('SELECT id FROM categorias WHERE id = $1', [catId]);
    if (catExiste.rows.length === 0) {
      cleanup();
      return res.status(400).json({ erro: 'Categoria não encontrada.' });
    }

    const novasMidias = (req.files || []).map((f) => `/uploads/${f.filename}`);
    let midiasFinais = atual.midias || [];

    if (novasMidias.length > 0) {
      if (substituir_midias === true || substituir_midias === 'true') {
        removerArquivosPorUrl(atual.midias);
        midiasFinais = novasMidias;
      } else {
        const combinado = [...midiasFinais, ...novasMidias];
        if (combinado.length > 10) {
          cleanup();
          return res.status(400).json({
            erro: 'O anúncio pode ter no máximo 10 arquivos de mídia no total.',
          });
        }
        midiasFinais = combinado;
      }
    }

    const ehDoacao = tipo === 'doacao';
    const formasPgto = ehDoacao ? ['dinheiro'] : parseFormasPagamento(formas_pagamento);
    if (!ehDoacao && formasPgto.length === 0) {
      cleanup();
      return res.status(400).json({
        erro: 'Selecione pelo menos uma forma de pagamento aceita (Pix, Cartão ou Dinheiro).',
      });
    }

    const aceitaCartao = !ehDoacao && formasPgto.includes('cartao');
    const aceitaParc = aceitaCartao && (aceita_parcelamento === true || aceita_parcelamento === 'true');
    const maxParcNum = aceitaParc ? Number(max_parcelas) : 1;
    if (aceitaParc && (!Number.isInteger(maxParcNum) || maxParcNum < 1 || maxParcNum > 12)) {
      cleanup();
      return res.status(400).json({
        erro: 'Número máximo de parcelas deve ser entre 1 e 12.',
      });
    }
    const comJuros = aceitaParc && (parcelamento_com_juros === true || parcelamento_com_juros === 'true');
    const taxaJurosNum = comJuros ? Number(taxa_juros_mensal) : 0;
    if (comJuros && (Number.isNaN(taxaJurosNum) || taxaJurosNum <= 0 || taxaJurosNum > 100)) {
      cleanup();
      return res.status(400).json({
        erro: 'Informe a porcentagem de juros ao mês (entre 0.01% e 100%).',
      });
    }

    const result = await db.query(
      `UPDATE anuncios
       SET categoria_id = $1,
           titulo = $2,
           descricao = $3,
           tipo = $4,
           valor = $5,
           curso = $6,
           campus = $7,
           local_entrega = $8,
           dias_disponiveis = $9,
           horario_disponivel = $10,
           midias = $11,
           formas_pagamento = $12,
           aceita_parcelamento = $13,
           max_parcelas = $14,
           parcelamento_com_juros = $15,
           taxa_juros_mensal = $16,
           atualizado_em = NOW()
       WHERE id = $17
       RETURNING *`,
      [
        catId,
        String(titulo).trim(),
        String(descricao).trim(),
        tipo,
        validacaoValor.valor,
        String(curso).trim(),
        String(campus).trim(),
        String(local_entrega).trim(),
        dias,
        String(horario_disponivel).trim(),
        midiasFinais,
        formasPgto,
        aceitaParc,
        maxParcNum,
        comJuros,
        taxaJurosNum,
        id,
      ]
    );

    return res.json({
      mensagem: 'Anúncio atualizado com sucesso.',
      anuncio: result.rows[0],
    });
  } catch (err) {
    cleanup();
    return next(err);
  }
}

async function remover(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    const atualRes = await db.query('SELECT * FROM anuncios WHERE id = $1', [id]);
    if (atualRes.rows.length === 0) {
      return res.status(404).json({ erro: 'Anúncio não encontrado.' });
    }

    const atual = atualRes.rows[0];
    if (atual.aluno_id !== req.user.id) {
      return res.status(403).json({ erro: 'Você só pode excluir seus próprios anúncios.' });
    }

    if (atual.status !== 'disponivel') {
      return res.status(409).json({
        erro: 'Anúncios reservados ou vendidos não podem ser excluídos para preservar o histórico de transações.',
      });
    }

    await db.query('DELETE FROM anuncios WHERE id = $1', [id]);
    removerArquivosPorUrl(atual.midias);

    return res.json({ mensagem: 'Anúncio excluído com sucesso.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listar,
  relatorio,
  detalhe,
  criar,
  atualizar,
  remover,
};
