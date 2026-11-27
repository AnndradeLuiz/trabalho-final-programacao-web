const express = require('express');
const mensagemController = require('../controllers/mensagemController');
const { autenticar } = require('../middlewares/auth');

const router = express.Router();

router.use(autenticar);
router.get('/minhas', mensagemController.minhasConversas);
router.get('/anuncio/:anuncioId', mensagemController.listarPorAnuncio);
router.post('/', mensagemController.enviar);

module.exports = router;
