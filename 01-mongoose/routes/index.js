const { Router } = require('express');
const userRouter = require('./userRouter');
const postRouter = require('./postRouter');
const productRouter = require('./productRouter');
const router = Router();

router.use('/users', userRouter);
router.use('/posts', postRouter);
router.use('/products', productRouter);

module.exports = router;
