const express = require('express');
const multer = require('multer');
const contatosController = require('../controllers/contatosController');
const campanhasController = require('../controllers/campanhasController');
const fluxosController = require('../controllers/fluxosController');

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

// Rotas de contatos
router.post('/contatos/importar', upload.single('csv'), contatosController.importarCSV);
router.get('/contatos', contatosController.listar);
router.post('/contatos', contatosController.criar);

// Rotas de campanhas
router.post('/campanhas', campanhasController.criar);
router.get('/campanhas', campanhasController.listar);
router.post('/campanhas/:id/disparar', campanhasController.disparar);

// Rotas de fluxos
router.post('/fluxos', fluxosController.criar);
router.get('/fluxos', fluxosController.listar);
router.get('/fluxos/:id', fluxosController.detalhes);
router.post('/fluxos/:id/adicionar-contatos', fluxosController.adicionarContatos);

module.exports = router;
