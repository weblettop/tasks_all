const { Router } = require('express');
const { orderController } = require('../controllers');

const orderRouter = Router();

orderRouter.get('/:id', orderController.getById);

module.exports = orderRouter;
