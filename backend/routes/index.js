const express = require('express');
const router = express.Router();

router.use('/auth',     require('./auth'));
router.use('/home',     require('./home'));
router.use('/sessions', require('./sessions'));
router.use('/missions', require('./missions'));
router.use('/focus',    require('./focus'));
router.use('/insights', require('./insights'));
router.use('/contact',  require('./contact'));
router.use('/teams',    require('./teams'));
router.use('/ai',       require('./ai'));
router.use('/demo',     require('./demo'));

module.exports = router;
