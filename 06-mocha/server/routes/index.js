const { Router } = require("express");

const authRouter = require("./authRouter.js");
const messageRouter = require("./messageRouter.js");
const { checkToken } = require("../middleware");
const router = Router();

router.use("/auth", authRouter);
router.use("/messages", checkToken, messageRouter);

module.exports = router;
