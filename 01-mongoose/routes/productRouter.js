const { Router } = require('express');

const { productController } = require('../controllers');
const productRouter = Router();

productRouter.route('/').get(productController.getAll).post(productController.create);

productRouter
  .route('/:id')
  .get(productController.getById)
  .patch(productController.update)
  .delete(productController.remove);

module.exports = productRouter;
