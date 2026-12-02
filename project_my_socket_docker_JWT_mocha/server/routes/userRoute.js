const { Router } = require("express");

const { userController } = require("../controllers");

const userRouter = Router();
userRouter
  .route("/")
  .post(userController.createUser)
  .get(userController.getUsers);

userRouter
  .route("/:id")
  .get(userController.getUserById)
  .delete(userController.deleteUser);

userRouter.route("/:id/role").patch(userController.updateUserRole);

module.exports = userRouter;
