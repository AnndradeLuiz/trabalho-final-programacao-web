const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { gerarToken } = require('../middlewares/auth');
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
  return [];
}

function validarDominioInstitucional(email) {
  const permitidos = (process.env.ALLOWED_EMAIL_DOMAINS || 'discente.ufopa.edu.br')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);

  const partes = email.split('@');
  if (partes.length !== 2 || !partes[0]) return false;
  return permitidos.includes(partes[1].toLowerCase());
}

function validarCPF(cpfBruto) {
  const digits = String(cpfBruto || '').replace(/\D/g, '');
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  let soma = 0;
  for (let i = 0; i < 9; i += 1) {
    soma += Number(digits[i]) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digits[9])) return false;

  soma = 0;
  for (let i = 0; i < 10; i += 1) {
    soma += Number(digits[i]) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(digits[10]);
}

function formatarCPF(cpfBruto) {
  const d = String(cpfBruto || '').replace(/\D/g, '');
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

function limparAluno(row) {
  const { senha_hash, ...aluno } = row;
  return aluno;
}

async function cadastro(req, res, next) {
  const cleanup = () => {
    if (req.file) removerArquivos([req.file]);
  };

  try {
    const {
      nome,
      cpf,
      email,
      senha,
      curso,
      campus,
      dias_universidade,
      horario_aula,
      aceite_termos,
    } = req.body;

    if (!nome || !cpf || !email || !senha || !curso || !campus) {
      cleanup();
      return res.status(400).json({
        erro: 'Campos obrigatórios: nome, CPF, e-mail institucional, senha, curso e campus.',
      });
    }

    const aceitou = aceite_termos === true || aceite_termos === 'true' || aceite_termos === 'on';
    if (!aceitou) {
      cleanup();
      return res.status(400).json({
        erro: 'É obrigatório aceitar os Termos de Uso e a Política de Privacidade.',
      });
    }

    const emailNormalizado = String(email).trim().toLowerCase();
    if (!validarDominioInstitucional(emailNormalizado)) {
      cleanup();
      return res.status(400).json({
        erro: 'E-mail inválido. Utilize seu e-mail institucional (@discente.ufopa.edu.br).',
      });
    }

    if (String(senha).length < 6) {
      cleanup();
      return res.status(400).json({ erro: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    if (!validarCPF(cpf)) {
      cleanup();
      return res.status(400).json({ erro: 'CPF inválido. Verifique os 11 dígitos informados.' });
    }

    const cpfLimpo = formatarCPF(cpf);
    const existente = await db.query(
      'SELECT id FROM alunos WHERE email = $1 OR cpf = $2 LIMIT 1',
      [emailNormalizado, cpfLimpo]
    );
    if (existente.rows.length > 0) {
      cleanup();
      return res.status(409).json({ erro: 'Já existe um aluno cadastrado com este e-mail ou CPF.' });
    }

    const senhaHash = await bcrypt.hash(String(senha), 10);
    const fotoUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const dias = parseDias(dias_universidade);

    const result = await db.query(
      `INSERT INTO alunos (
        nome, cpf, email, senha_hash, curso, campus, foto_perfil_url,
        dias_universidade, horario_aula, verificado, aceite_termos, aceite_termos_em
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, TRUE, NOW())
      RETURNING *`,
      [
        String(nome).trim(),
        cpfLimpo,
        emailNormalizado,
        senhaHash,
        String(curso).trim(),
        String(campus).trim(),
        fotoUrl,
        dias,
        horario_aula ? String(horario_aula).trim() : null,
      ]
    );

    const aluno = limparAluno(result.rows[0]);
    const token = gerarToken(aluno);

    return res.status(201).json({
      mensagem: 'Cadastro realizado e vínculo institucional verificado com sucesso.',
      token,
      aluno,
    });
  } catch (err) {
    cleanup();
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail institucional e senha.' });
    }

    const emailNormalizado = String(email).trim().toLowerCase();
    const result = await db.query('SELECT * FROM alunos WHERE email = $1 LIMIT 1', [emailNormalizado]);

    if (result.rows.length === 0) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const row = result.rows[0];
    const senhaValida = await bcrypt.compare(String(senha), row.senha_hash);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const aluno = limparAluno(row);
    const token = gerarToken(aluno);

    return res.json({
      mensagem: 'Login realizado com sucesso.',
      token,
      aluno,
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM alunos WHERE id = $1 LIMIT 1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Aluno não encontrado.' });
    }
    return res.json({ aluno: limparAluno(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { cadastro, login, me };
