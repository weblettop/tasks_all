const {Router} = require('express')
const userController = require('../controllers/userController')

const userRouter = Router()

userRouter.route('/').get(userController.getAll).post(userController.create)
userRouter.route('/:id')
.get(userController.getById)
.patch(userController.update)
.delete(userController.remove)

userRouter.route('/:id/posts', userController.getUserPosts)

module.exports = userRouter


