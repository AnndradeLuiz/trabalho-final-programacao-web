const db = require('../config/db');

async function listar(req, res, next) {
  try {
    const result = await db.query(
      `SELECT
         f.id AS favorito_id,
         f.criado_em AS favoritado_em,
         a.*,
         c.nome AS categoria_nome,
         al.nome AS anunciante_nome,
         al.foto_perfil_url AS anunciante_foto
       FROM favoritos f
       JOIN anuncios a ON a.id = f.anuncio_id
       JOIN categorias c ON c.id = a.categoria_id
       JOIN alunos al ON al.id = a.aluno_id
       WHERE f.aluno_id = $1
       ORDER BY f.criado_em DESC`,
      [req.user.id]
    );

    return res.json({ favoritos: result.rows });
  } catch (err) {
    return next(err);
  }
}

async function adicionar(req, res, next) {
  try {
    const anuncioId = Number(req.params.anuncioId);
    if (!Number.isInteger(anuncioId) || anuncioId <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    const anuncioRes = await db.query('SELECT id FROM anuncios WHERE id = $1', [anuncioId]);
    if (anuncioRes.rows.length === 0) {
      return res.status(404).json({ erro: 'Anúncio não encontrado.' });
    }

    await db.query(
      `INSERT INTO favoritos (aluno_id, anuncio_id)
       VALUES ($1, $2)
       ON CONFLICT (aluno_id, anuncio_id) DO NOTHING`,
      [req.user.id, anuncioId]
    );

    return res.status(201).json({ mensagem: 'Anúncio adicionado aos favoritos.' });
  } catch (err) {
    return next(err);
  }
}

async function remover(req, res, next) {
  try {
    const anuncioId = Number(req.params.anuncioId);
    if (!Number.isInteger(anuncioId) || anuncioId <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    await db.query(
      'DELETE FROM favoritos WHERE aluno_id = $1 AND anuncio_id = $2',
      [req.user.id, anuncioId]
    );

    return res.json({ mensagem: 'Anúncio removido dos favoritos.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listar, adicionar, remover };
