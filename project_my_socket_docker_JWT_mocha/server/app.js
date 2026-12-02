const express = require("express");
const cors = require("cors");
const router = require("./routes");

const {
  errorHandler: { mongooseErrorHandler, errorHandler },
} = require("./middleware");

const app = express();
app.use(cors());
app.use(express.json());
app.get("/", (req, res) => {
  res.send(`Server works`);
});

app.use("/api", router);
app.use(mongooseErrorHandler, errorHandler);

module.exports = app;
