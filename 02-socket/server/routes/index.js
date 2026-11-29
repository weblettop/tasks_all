const { Router } = require("express");

const messageRouter = require("./messageRouter.js");
const router = Router();

router.get("/messages", messageRouter);

module.exports = router;
