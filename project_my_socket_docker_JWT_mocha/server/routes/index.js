const { Router } = require("express");
const messageRouter = require("./messageRoute");
const userRouter = require("./userRoute");
const router = Router();

router.use("/messages", messageRouter);
router.use("/users", userRouter);

module.exports = router;
