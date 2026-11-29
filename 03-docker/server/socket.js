const { Server } = require("socket.io");
const { Message } = require("./models");
const {
  SOCKET_EVENTS: {
    NEW_MESSAGE,
    NEW_MESSAGE_SUCCESS,
    NEW_MESSAGE_ERROR,
    ONLINE_COUNT,
    TYPING,
    DELETE_MESSAGE,
    DELETE_MESSAGE_SUCCESS,
  },
} = require("./constants");

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    // cors: { origin: "http://localhost:5173" },
    cors: { origin: process.env.CLIENT_URL ?? "http://localhost:5173" },
  });

  io.on("connection", (socket) => {
    console.log("connected:", socket.id);
    io.emit(ONLINE_COUNT, io.engine.clientsCount);

    socket.on(NEW_MESSAGE, async ({ author, body } = {}) => {
      try {
        const createdMessage = await Message.create({ author, body });
        io.emit(NEW_MESSAGE_SUCCESS, createdMessage);
      } catch (err) {
        socket.emit(NEW_MESSAGE_ERROR, { error: err.message ?? "Error" });
      }
    });

    socket.on(TYPING, (author) => {
      socket.broadcast.emit(TYPING, author);
    });

    socket.on(DELETE_MESSAGE, async (id) => {
      try {
        const deleted = await Message.findByIdAndDelete(id);
        if (!deleted) {
          return socket.emit(NEW_MESSAGE_ERROR, {
            error: "Message not found",
          });
        }
        io.emit(DELETE_MESSAGE_SUCCESS, id);
      } catch (err) {
        socket.emit(NEW_MESSAGE_ERROR, { error: err.message });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log("disconnected:", socket.id, reason);
      io.emit(ONLINE_COUNT, io.engine.clientsCount);
    });
  });
};

module.exports = initSocket;
