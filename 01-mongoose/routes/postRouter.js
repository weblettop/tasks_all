const {Router} = require('express')
const postController = require('../controllers/postController')

const postRouter = Router()

postRouter.route('/').get(postController.getAll).post(postController.create)

module.exports = postRouter