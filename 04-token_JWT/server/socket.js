const { Server } = require("socket.io");
const { Message } = require("./models");
const jwt = require("jsonwebtoken");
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
  ROLES,
  JWT_SECRET,
} = require("./constants");

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL ?? "http://localhost:5173" },
  });

  // без валідного AccessToken з'єднання не відкриється
  io.use((socket, next) => {
    try {
      socket.data.user = jwt.verify(socket.handshake.auth.token, JWT_SECRET);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { userId, name, role } = socket.data.user;
    console.log("connected:", socket.id, name);
    io.emit(ONLINE_COUNT, io.engine.clientsCount);

    // автор — з токена, а не з того, що надіслав клієнт
    socket.on(NEW_MESSAGE, async ({ body } = {}) => {
      try {
        const createdMessage = await Message.create({
          author: name,
          userId,
          body,
        });
        io.emit(NEW_MESSAGE_SUCCESS, createdMessage);
      } catch (err) {
        socket.emit(NEW_MESSAGE_ERROR, { error: err.message ?? "Error" });
      }
    });

    socket.on(TYPING, () => {
      socket.broadcast.emit(TYPING, name);
    });

    // авторизація: видалити може лише автор або admin
    socket.on(DELETE_MESSAGE, async (id) => {
      try {
        const message = await Message.findById(id);
        if (!message) {
          return socket.emit(NEW_MESSAGE_ERROR, {
            error: "Message not found",
          });
        }
        if (String(message.userId) !== userId && role !== ROLES.ADMIN) {
          return socket.emit(NEW_MESSAGE_ERROR, {
            error: "Forbidden: not your message",
          });
        }
        await message.deleteOne();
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
