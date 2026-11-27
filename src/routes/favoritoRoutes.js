const express = require('express');
const favoritoController = require('../controllers/favoritoController');
const { autenticar } = require('../middlewares/auth');

const router = express.Router();

router.use(autenticar);
router.get('/', favoritoController.listar);
router.post('/:anuncioId', favoritoController.adicionar);
router.delete('/:anuncioId', favoritoController.remover);

module.exports = router;
