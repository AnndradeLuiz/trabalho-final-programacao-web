const db = require('../config/db');

async function listarPorAnuncio(req, res, next) {
  try {
    const anuncioId = Number(req.params.anuncioId);
    if (!Number.isInteger(anuncioId) || anuncioId <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    const params = [anuncioId, req.user.id];
    let filtroOutro = '';

    if (req.query.outro_usuario_id) {
      const outroId = Number(req.query.outro_usuario_id);
      if (!Number.isInteger(outroId) || outroId <= 0) {
        return res.status(400).json({ erro: 'Parâmetro outro_usuario_id inválido.' });
      }
      params.push(outroId);
      filtroOutro = `AND (m.remetente_id = $3 OR m.destinatario_id = $3)`;
    }

    const result = await db.query(
      `SELECT
         m.id, m.anuncio_id, m.remetente_id, m.destinatario_id, m.conteudo, m.criado_em, m.respondido_em,
         r.nome AS remetente_nome, r.foto_perfil_url AS remetente_foto,
         d.nome AS destinatario_nome
       FROM mensagens m
       JOIN alunos r ON r.id = m.remetente_id
       JOIN alunos d ON d.id = m.destinatario_id
       WHERE m.anuncio_id = $1
         AND (m.remetente_id = $2 OR m.destinatario_id = $2)
         ${filtroOutro}
       ORDER BY m.criado_em ASC`,
      params
    );

    return res.json({ mensagens: result.rows });
  } catch (err) {
    return next(err);
  }
}

async function minhasConversas(req, res, next) {
  try {
    const result = await db.query(
      `SELECT DISTINCT ON (m.anuncio_id, outro_id)
         m.anuncio_id,
         a.titulo AS anuncio_titulo,
         a.status AS anuncio_status,
         CASE WHEN m.remetente_id = $1 THEN m.destinatario_id ELSE m.remetente_id END AS outro_id,
         outro.nome AS outro_nome,
         outro.foto_perfil_url AS outro_foto,
         m.conteudo AS ultima_mensagem,
         m.criado_em AS ultima_mensagem_em,
         (m.remetente_id = $1) AS ultima_mensagem_minha
       FROM mensagens m
       JOIN anuncios a ON a.id = m.anuncio_id
       JOIN alunos outro ON outro.id = (CASE WHEN m.remetente_id = $1 THEN m.destinatario_id ELSE m.remetente_id END)
       WHERE m.remetente_id = $1 OR m.destinatario_id = $1
       ORDER BY m.anuncio_id, outro_id, m.criado_em DESC`,
      [req.user.id]
    );

    return res.json({ conversas: result.rows });
  } catch (err) {
    return next(err);
  }
}

async function enviar(req, res, next) {
  try {
    const { anuncio_id, destinatario_id, conteudo } = req.body;

    const anuncioId = Number(anuncio_id);
    if (!Number.isInteger(anuncioId) || anuncioId <= 0) {
      return res.status(400).json({ erro: 'ID de anúncio inválido.' });
    }

    if (!conteudo || !String(conteudo).trim()) {
      return res.status(400).json({ erro: 'Escreva uma mensagem antes de enviar.' });
    }

    const anuncioRes = await db.query('SELECT id, aluno_id FROM anuncios WHERE id = $1', [anuncioId]);
    if (anuncioRes.rows.length === 0) {
      return res.status(404).json({ erro: 'Anúncio não encontrado.' });
    }

    const anuncio = anuncioRes.rows[0];
    let destId;

    if (req.user.id !== anuncio.aluno_id) {
      destId = anuncio.aluno_id;
    } else {
      destId = Number(destinatario_id);
      if (!Number.isInteger(destId) || destId <= 0 || destId === req.user.id) {
        return res.status(400).json({
          erro: 'Informe um destinatário válido para responder à conversa.',
        });
      }
    }

    const destExiste = await db.query('SELECT id FROM alunos WHERE id = $1', [destId]);
    if (destExiste.rows.length === 0) {
      return res.status(404).json({ erro: 'Destinatário não encontrado.' });
    }

    // Marca mensagens anteriores do destinatário para o remetente como respondidas (métrica de tempo de resposta)
    await db.query(
      `UPDATE mensagens
       SET respondido_em = NOW()
       WHERE anuncio_id = $1
         AND remetente_id = $2
         AND destinatario_id = $3
         AND respondido_em IS NULL`,
      [anuncioId, destId, req.user.id]
    );

    const insertRes = await db.query(
      `INSERT INTO mensagens (anuncio_id, remetente_id, destinatario_id, conteudo)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [anuncioId, req.user.id, destId, String(conteudo).trim()]
    );

    return res.status(201).json({
      mensagem: 'Mensagem enviada com sucesso.',
      dados: insertRes.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listarPorAnuncio, minhasConversas, enviar };
