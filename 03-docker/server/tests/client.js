const { io } = require("socket.io-client");
const {
  SOCKET_EVENTS: { NEW_MESSAGE, NEW_MESSAGE_SUCCESS, NEW_MESSAGE_ERROR },
} = require("../constants");

const author = process.argv[2] ?? "Bot";
const socket = io("http://localhost:5000");

socket.on("connect", () => console.log(`[${author}] connected`, socket.id));
socket.on("disconnect", (reason) => console.log("disconnected:", reason));

socket.on(NEW_MESSAGE_SUCCESS, (m) => console.log(`${m.author}: ${m.body}`));
socket.on(NEW_MESSAGE_ERROR, ({ error }) => console.log("ERROR:", error));

// кожен рядок, введений у терміналі, — нове повідомлення
process.stdin.on("data", (buf) => {
  socket.emit(NEW_MESSAGE, { author, body: buf.toString().trim() });
});
