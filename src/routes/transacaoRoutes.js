const express = require('express');
const transacaoController = require('../controllers/transacaoController');
const { autenticar } = require('../middlewares/auth');

const router = express.Router();

router.use(autenticar);
router.get('/minhas', transacaoController.minhas);
router.post('/', transacaoController.criar);
router.post('/:id/confirmar', transacaoController.confirmar);
router.patch('/:id/cancelar', transacaoController.cancelar);
router.post('/:id/avaliar', transacaoController.avaliar);

module.exports = router;
