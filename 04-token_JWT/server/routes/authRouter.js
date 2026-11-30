const { Router } = require("express");

const { authController } = require("../controllers");
const { checkToken } = require("../middleware");

const authRouter = Router();

authRouter.post("/registration", authController.registration);
authRouter.post("/login", authController.login);
authRouter.get("/me", checkToken, authController.me);

module.exports = authRouter;
