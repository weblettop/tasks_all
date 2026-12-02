const http = require("node:http");
const mongoose = require("mongoose");
const app = require("./app");
const initSocket = require("./socket");

const PORT = process.env.PORT ?? 5000;
const DB_URL = process.env.DB_URL ?? "mongodb://localhost:27018/chat";

const httpServer = http.createServer(app);
initSocket(httpServer);

const startServer = async () => {
  await mongoose.connect(DB_URL);
  console.log("MongoDB connected");
  httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Unable to start server", error.message);
  process.exitCode = 1;
});
