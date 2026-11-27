const express = require('express');
const anuncioController = require('../controllers/anuncioController');
const { autenticar } = require('../middlewares/auth');
const { uploadMidiasAnuncio, validarLimitesMidia } = require('../config/upload');

const router = express.Router();

// Rotas específicas antes de /:id para evitar conflito de parâmetro
router.get('/relatorio', anuncioController.relatorio);
router.get('/', anuncioController.listar);
router.get('/:id', anuncioController.detalhe);

router.post(
  '/',
  autenticar,
  uploadMidiasAnuncio.array('midias', 10),
  validarLimitesMidia,
  anuncioController.criar
);

router.put(
  '/:id',
  autenticar,
  uploadMidiasAnuncio.array('midias', 10),
  validarLimitesMidia,
  anuncioController.atualizar
);

router.delete('/:id', autenticar, anuncioController.remover);

module.exports = router;
