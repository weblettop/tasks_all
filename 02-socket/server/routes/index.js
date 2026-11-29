const { Router } = require("express");

const messageRouter = require("./messageRouter.js");
const router = Router();

router.use("/messages", messageRouter);

module.exports = router;
