const express = require('express');
const authController = require('../controllers/authController');
const { autenticar } = require('../middlewares/auth');
const { uploadFotoPerfil } = require('../config/upload');

const router = express.Router();

router.post('/cadastro', uploadFotoPerfil.single('foto_perfil'), authController.cadastro);
router.post('/login', authController.login);
router.get('/me', autenticar, authController.me);

module.exports = router;
