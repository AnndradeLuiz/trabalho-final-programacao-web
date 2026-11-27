const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');
const authRoutes = require('./routes/authRoutes');
const alunoRoutes = require('./routes/alunoRoutes');
const categoriaRoutes = require('./routes/categoriaRoutes');
const anuncioRoutes = require('./routes/anuncioRoutes');
const favoritoRoutes = require('./routes/favoritoRoutes');
const mensagemRoutes = require('./routes/mensagemRoutes');
const transacaoRoutes = require('./routes/transacaoRoutes');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const publicDir = path.join(__dirname, '..', 'public');
const uploadsDir = path.join(__dirname, '..', 'uploads');

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Arquivos estáticos e mídias enviadas
app.use(express.static(publicDir));
app.use('/uploads', express.static(uploadsDir));

// Rota de saúde para verificação do Docker e monitoramento
app.get('/api/health', async (req, res, next) => {
  try {
    await db.query('SELECT 1');
    return res.json({ status: 'ok', banco: 'conectado' });
  } catch (err) {
    return next(err);
  }
});

// Rotas da API
app.use('/api/auth', authRoutes);
app.use('/api/alunos', alunoRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/anuncios', anuncioRoutes);
app.use('/api/favoritos', favoritoRoutes);
app.use('/api/mensagens', mensagemRoutes);
app.use('/api/transacoes', transacaoRoutes);

// Rota 404 padronizada em JSON para endpoints de API inexistentes
app.use('/api', (req, res) => {
  return res.status(404).json({ erro: 'Rota da API não encontrada.' });
});

// Página 404 personalizada para rotas web inexistentes
app.use((req, res) => {
  const notFoundPage = path.join(publicDir, '404.html');
  return res.status(404).sendFile(notFoundPage);
});

// Middleware global de tratamento de erros (evita queda do servidor)
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

module.exports = app;
