const express = require('express');
const alunoController = require('../controllers/alunoController');
const { autenticar } = require('../middlewares/auth');
const { uploadFotoPerfil } = require('../config/upload');

const router = express.Router();

router.put('/perfil', autenticar, uploadFotoPerfil.single('foto_perfil'), alunoController.atualizarPerfil);
router.get('/:id/reputacao', alunoController.reputacao);

module.exports = router;
