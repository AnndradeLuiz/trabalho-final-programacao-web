const crypto = require('crypto');
const db = require('../config/db');

async function minhas(req, res, next) {
  try {
    const [comprasRes, vendasRes] = await Promise.all([
      db.query(
        `SELECT
           t.id, t.anuncio_id, t.comprador_id, t.vendedor_id, t.forma_pagamento,
           t.tipo_cartao, t.parcelas, t.valor,
           CASE WHEN t.status IN ('retido', 'aguardando_entrega') THEN t.codigo_qr ELSE NULL END AS codigo_qr,
           t.status, t.prazo_combinacao,
           (t.status IN ('retido', 'aguardando_entrega') AND NOW() > t.prazo_combinacao) AS atrasada,
           t.avaliacao_nota, t.avaliacao_comentario, t.criado_em, t.liberado_em,
           a.titulo AS anuncio_titulo, a.local_entrega, a.dias_disponiveis, a.horario_disponivel,
           v.nome AS vendedor_nome, v.foto_perfil_url AS vendedor_foto
         FROM transacoes t
         JOIN anuncios a ON a.id = t.anuncio_id
         JOIN alunos v ON v.id = t.vendedor_id
         WHERE t.comprador_id = $1
         ORDER BY t.criado_em DESC`,
        [req.user.id]
      ),
      db.query(
        `SELECT
           t.id, t.anuncio_id, t.comprador_id, t.vendedor_id, t.forma_pagamento,
           t.tipo_cartao, t.parcelas, t.valor,
           t.status, t.prazo_combinacao,
           (t.status IN ('retido', 'aguardando_entrega') AND NOW() > t.prazo_combinacao) AS atrasada,
           t.avaliacao_nota, t.avaliacao_comentario, t.criado_em, t.liberado_em,
           a.titulo AS anuncio_titulo, a.local_entrega, a.dias_disponiveis, a.horario_disponivel,
           c.nome AS comprador_nome, c.foto_perfil_url AS comprador_foto
         FROM transacoes t
         JOIN anuncios a ON a.id = t.anuncio_id
         JOIN alunos c ON c.id = t.comprador_id
         WHERE t.vendedor_id = $1
         ORDER BY t.criado_em DESC`,
        [req.user.id]
      ),
    ]);

    return res.json({
      compras: comprasRes.rows,
      vendas: vendasRes.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function criar(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { anuncio_id, forma_pagamento, tipo_cartao, parcelas } = req.body;
    const anuncioId = Number(anuncio_id);

    if (!Number.isInteger(anuncioId) || anuncioId <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    if (!['pix', 'cartao', 'dinheiro'].includes(forma_pagamento)) {
      return res.status(400).json({
        erro: 'Forma de pagamento inválida. Escolha "pix", "cartao" ou "dinheiro".',
      });
    }

    await client.query('BEGIN');

    const anuncioRes = await client.query(
      'SELECT * FROM anuncios WHERE id = $1 FOR UPDATE',
      [anuncioId]
    );

    if (anuncioRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ erro: 'Anúncio não encontrado.' });
    }

    const anuncio = anuncioRes.rows[0];
    if (anuncio.aluno_id === req.user.id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ erro: 'Você não pode comprar ou reservar seu próprio anúncio.' });
    }

    if (anuncio.status !== 'disponivel') {
      await client.query('ROLLBACK');
      return res.status(409).json({ erro: 'Este anúncio já está reservado ou foi vendido.' });
    }

    const formasAceitas = Array.isArray(anuncio.formas_pagamento)
      ? anuncio.formas_pagamento
      : ['pix', 'cartao', 'dinheiro'];

    if (!formasAceitas.includes(forma_pagamento)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        erro: `O vendedor não aceita "${forma_pagamento}" neste anúncio.`,
      });
    }

    let tipoCartaoFinal = null;
    let parcelasFinal = 1;

    if (forma_pagamento === 'cartao') {
      if (!['debito', 'credito'].includes(tipo_cartao)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ erro: 'Informe se o cartão é "debito" ou "credito".' });
      }
      tipoCartaoFinal = tipo_cartao;

      if (tipo_cartao === 'credito') {
        const qtd = Number(parcelas || 1);
        const maxP = anuncio.aceita_parcelamento ? Number(anuncio.max_parcelas || 1) : 1;
        if (!Number.isInteger(qtd) || qtd < 1 || qtd > maxP) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            erro: `Parcelamento inválido. Este anúncio permite até ${maxP}x.`,
          });
        }
        parcelasFinal = qtd;
      }
    }

    const statusInicial = forma_pagamento === 'dinheiro' ? 'aguardando_entrega' : 'retido';
    const codigoQr = `UFOPA-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    const transacaoRes = await client.query(
      `INSERT INTO transacoes (
         anuncio_id, comprador_id, vendedor_id, forma_pagamento, tipo_cartao, parcelas,
         valor, codigo_qr, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        anuncio.id,
        req.user.id,
        anuncio.aluno_id,
        forma_pagamento,
        tipoCartaoFinal,
        parcelasFinal,
        anuncio.valor,
        codigoQr,
        statusInicial,
      ]
    );

    await client.query(
      "UPDATE anuncios SET status = 'reservado', atualizado_em = NOW() WHERE id = $1",
      [anuncio.id]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      mensagem:
        statusInicial === 'retido'
          ? 'Pagamento retido com garantia! Apresente o QR Code ou código ao vendedor na entrega.'
          : 'Reserva confirmada para pagamento em dinheiro! Apresente o QR Code ou código na entrega.',
      transacao: transacaoRes.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}

async function confirmar(req, res, next) {
  const client = await db.pool.connect();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID de transação inválido.' });
    }

    const { codigo_qr } = req.body;
    if (!codigo_qr || !String(codigo_qr).trim()) {
      return res.status(400).json({ erro: 'Informe ou escaneie o código QR de confirmação.' });
    }

    await client.query('BEGIN');

    const transRes = await client.query('SELECT * FROM transacoes WHERE id = $1 FOR UPDATE', [id]);
    if (transRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ erro: 'Transação não encontrada.' });
    }

    const t = transRes.rows[0];
    if (t.vendedor_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ erro: 'Apenas o vendedor deste anúncio pode confirmar a entrega.' });
    }

    if (!['retido', 'aguardando_entrega'].includes(t.status)) {
      await client.query('ROLLBACK');
      return res.status(409).json({ erro: 'Esta transação já foi finalizada ou cancelada.' });
    }

    if (String(codigo_qr).trim().toUpperCase() !== t.codigo_qr) {
      await client.query('ROLLBACK');
      return res.status(400).json({ erro: 'Código QR inválido para esta transação.' });
    }

    const atualizada = await client.query(
      `UPDATE transacoes
       SET status = 'liberado', liberado_em = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    await client.query(
      "UPDATE anuncios SET status = 'vendido', atualizado_em = NOW() WHERE id = $1",
      [t.anuncio_id]
    );

    await client.query('COMMIT');

    return res.json({
      mensagem: 'Entrega confirmada! Valor liberado e anúncio marcado como concluído.',
      transacao: atualizada.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}

async function cancelar(req, res, next) {
  const client = await db.pool.connect();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID de transação inválido.' });
    }

    await client.query('BEGIN');

    const transRes = await client.query('SELECT * FROM transacoes WHERE id = $1 FOR UPDATE', [id]);
    if (transRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ erro: 'Transação não encontrada.' });
    }

    const t = transRes.rows[0];
    if (t.comprador_id !== req.user.id && t.vendedor_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ erro: 'Sem permissão para cancelar esta transação.' });
    }

    if (!['retido', 'aguardando_entrega'].includes(t.status)) {
      await client.query('ROLLBACK');
      return res.status(409).json({ erro: 'Esta transação já foi concluída ou cancelada.' });
    }

    const atualizada = await client.query(
      "UPDATE transacoes SET status = 'cancelado' WHERE id = $1 RETURNING *",
      [id]
    );

    await client.query(
      "UPDATE anuncios SET status = 'disponivel', atualizado_em = NOW() WHERE id = $1",
      [t.anuncio_id]
    );

    await client.query('COMMIT');

    return res.json({
      mensagem: 'Transação cancelada e anúncio disponibilizado novamente.',
      transacao: atualizada.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}

async function avaliar(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'ID de transação inválido.' });
    }

    const nota = Number(req.body.avaliacao_nota);
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
      return res.status(400).json({ erro: 'A nota de avaliação deve ser um número inteiro entre 1 e 5.' });
    }

    const comentario = req.body.avaliacao_comentario
      ? String(req.body.avaliacao_comentario).trim()
      : null;

    const transRes = await db.query('SELECT * FROM transacoes WHERE id = $1', [id]);
    if (transRes.rows.length === 0) {
      return res.status(404).json({ erro: 'Transação não encontrada.' });
    }

    const t = transRes.rows[0];
    if (t.comprador_id !== req.user.id) {
      return res.status(403).json({ erro: 'Apenas o comprador pode avaliar esta transação.' });
    }

    if (t.status !== 'liberado') {
      return res.status(409).json({ erro: 'Só é possível avaliar após a conclusão da entrega.' });
    }

    if (t.avaliacao_nota !== null) {
      return res.status(409).json({ erro: 'Esta transação já foi avaliada.' });
    }

    const atualizada = await db.query(
      `UPDATE transacoes
       SET avaliacao_nota = $1, avaliacao_comentario = $2
       WHERE id = $3
       RETURNING *`,
      [nota, comentario, id]
    );

    return res.json({
      mensagem: 'Avaliação registrada com sucesso.',
      transacao: atualizada.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { minhas, criar, confirmar, cancelar, avaliar };
