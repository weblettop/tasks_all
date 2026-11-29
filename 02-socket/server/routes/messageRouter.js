const { Router } = require("express");

const { messageController } = require("../controllers");

const messageRouter = Router();
messageRouter.get("/", messageController.getAll);

module.exports = messageRouter;
