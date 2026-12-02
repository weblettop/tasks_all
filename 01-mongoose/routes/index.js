const { Router } = require('express');
const userRouter = require('./userRouter');
const postRouter = require('./postRouter');
const productRouter = require('./productRouter');
const orderRouter = require('./orderRouter');
const router = Router();

router.use('/users', userRouter);
router.use('/posts', postRouter);
router.use('/products', productRouter);
router.use('/orders', orderRouter);

module.exports = router;
