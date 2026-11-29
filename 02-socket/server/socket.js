const { Server } = require("socket.io");
const { Message } = require("./models");
const {
  SOCKET_EVENTS: { NEW_MESSAGE, NEW_MESSAGE_SUCCESS, NEW_MESSAGE_ERROR },
} = require("./constants");

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: "http://localhost:5173" },
  });

  io.on("connection", (socket) => {
    console.log("connected:", socket.id);

    socket.on(NEW_MESSAGE, async ({ author, body } = {}) => {
      try {
        const createdMessage = await Message.create({ author, body });
        io.emit(NEW_MESSAGE_SUCCESS, createdMessage);
      } catch (err) {
        socket.emit(NEW_MESSAGE_ERROR, { error: err.message ?? "Error" });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log("disconnected:", socket.id, reason);
    });
  });
};

module.exports = initSocket;
