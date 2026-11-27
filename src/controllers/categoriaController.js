const db = require('../config/db');

async function listar(req, res, next) {
  try {
    const result = await db.query(
      'SELECT id, nome, slug, descricao FROM categorias ORDER BY nome ASC'
    );
    return res.json({ categorias: result.rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listar };
