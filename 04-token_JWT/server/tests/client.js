// Запуск: TOKEN=<accessToken з /api/auth/login> node tests/client.js
const { io } = require("socket.io-client");
const {
  SOCKET_EVENTS: { NEW_MESSAGE, NEW_MESSAGE_SUCCESS, NEW_MESSAGE_ERROR },
} = require("../constants");

const socket = io("http://localhost:5000", {
  auth: { token: process.env.TOKEN },
});

socket.on("connect", () => console.log("connected", socket.id));
socket.on("connect_error", (err) => console.log("connect_error:", err.message));
socket.on("disconnect", (reason) => console.log("disconnected:", reason));

socket.on(NEW_MESSAGE_SUCCESS, (m) => console.log(`${m.author}: ${m.body}`));
socket.on(NEW_MESSAGE_ERROR, ({ error }) => console.log("ERROR:", error));

// кожен рядок, введений у терміналі, — нове повідомлення (автора бере сервер з токена)
process.stdin.on("data", (buf) => {
  socket.emit(NEW_MESSAGE, { body: buf.toString().trim() });
});
