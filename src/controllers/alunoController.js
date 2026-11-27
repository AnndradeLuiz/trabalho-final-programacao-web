const db = require('../config/db');
const { removerArquivos } = require('../config/upload');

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
  return undefined;
}

async function atualizarPerfil(req, res, next) {
  const cleanup = () => {
    if (req.file) removerArquivos([req.file]);
  };

  try {
    const { nome, curso, campus, dias_universidade, horario_aula } = req.body;

    if (!nome || !curso || !campus) {
      cleanup();
      return res.status(400).json({ erro: 'Campos obrigatórios: nome, curso e campus.' });
    }

    const atual = await db.query('SELECT foto_perfil_url FROM alunos WHERE id = $1', [req.user.id]);
    if (atual.rows.length === 0) {
      cleanup();
      return res.status(404).json({ erro: 'Aluno não encontrado.' });
    }

    const novaFoto = req.file ? `/uploads/${req.file.filename}` : atual.rows[0].foto_perfil_url;
    const dias = parseDias(dias_universidade);

    const result = await db.query(
      `UPDATE alunos
       SET nome = $1,
           curso = $2,
           campus = $3,
           foto_perfil_url = $4,
           dias_universidade = COALESCE($5, dias_universidade),
           horario_aula = $6
       WHERE id = $7
       RETURNING id, nome, cpf, email, curso, campus, foto_perfil_url, dias_universidade, horario_aula, verificado, criado_em`,
      [
        String(nome).trim(),
        String(curso).trim(),
        String(campus).trim(),
        novaFoto,
        dias || null,
        horario_aula ? String(horario_aula).trim() : null,
        req.user.id,
      ]
    );

    return res.json({
      mensagem: 'Perfil atualizado com sucesso.',
      aluno: result.rows[0],
    });
  } catch (err) {
    cleanup();
    return next(err);
  }
}

async function reputacao(req, res, next) {
  try {
    const alunoId = Number(req.params.id);
    if (!Number.isInteger(alunoId) || alunoId <= 0) {
      return res.status(400).json({ erro: 'ID de aluno inválido.' });
    }

    const alunoRes = await db.query(
      `SELECT id, nome, curso, campus, foto_perfil_url, dias_universidade, horario_aula, verificado, criado_em
       FROM alunos
       WHERE id = $1`,
      [alunoId]
    );

    if (alunoRes.rows.length === 0) {
      return res.status(404).json({ erro: 'Aluno não encontrado.' });
    }

    const [transacoesRes, mensagensRes] = await Promise.all([
      db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'liberado')::int AS vendas_concluidas,
           COUNT(*) FILTER (WHERE status = 'cancelado')::int AS vendas_canceladas,
           ROUND(AVG(avaliacao_nota)::numeric, 2) AS nota_media,
           COUNT(avaliacao_nota)::int AS total_avaliacoes
         FROM transacoes
         WHERE vendedor_id = $1`,
        [alunoId]
      ),
      db.query(
        `SELECT
           ROUND(AVG(EXTRACT(EPOCH FROM (respondido_em - criado_em)) / 60.0)::numeric, 1) AS tempo_medio_resposta_min
         FROM mensagens
         WHERE destinatario_id = $1 AND respondido_em IS NOT NULL`,
        [alunoId]
      ),
    ]);

    const t = transacoesRes.rows[0];
    const m = mensagensRes.rows[0];

    return res.json({
      aluno: alunoRes.rows[0],
      metricas: {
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

module.exports = { atualizarPerfil, reputacao };
