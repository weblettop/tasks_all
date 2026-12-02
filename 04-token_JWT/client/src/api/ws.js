import { io } from "socket.io-client";
import CONSTANTS from "../constants";
import { getAccessToken } from "./http";

const {
  SERVER_URL,
  SOCKET_EVENTS: {
    NEW_MESSAGE,
    NEW_MESSAGE_SUCCESS,
    NEW_MESSAGE_ERROR,
    ONLINE_COUNT,
    TYPING,
    DELETE_MESSAGE,
    DELETE_MESSAGE_SUCCESS,
  },
} = CONSTANTS;

// токен читається при кожному підключенні; підключаємось лише після логіну
const socket = io(SERVER_URL, {
  autoConnect: false,
  auth: (cb) => cb({ token: getAccessToken() }),
});

socket.on("connect_error", (err) => console.log("connect_error:", err.message));

export const connect = () => socket.connect();
export const disconnect = () => socket.disconnect();

export const createMessage = (payload) => socket.emit(NEW_MESSAGE, payload);

export const subscribeToChat = ({ onNewMessage, onDeleted, onError }) => {
  socket.on(NEW_MESSAGE_SUCCESS, onNewMessage);
  socket.on(DELETE_MESSAGE_SUCCESS, onDeleted);
  socket.on(NEW_MESSAGE_ERROR, onError);

  return () => {
    socket.off(NEW_MESSAGE_SUCCESS, onNewMessage);
    socket.off(DELETE_MESSAGE_SUCCESS, onDeleted);
    socket.off(NEW_MESSAGE_ERROR, onError);
  };
};

export const subscribeToOnline = (onCount) => {
  socket.on(ONLINE_COUNT, onCount);
  return () => socket.off(ONLINE_COUNT, onCount);
};

// ім'я того, хто друкує, сервер бере з токена
export const sendTyping = () => socket.emit(TYPING);

export const subscribeToTyping = (onTyping) => {
  socket.on(TYPING, onTyping);
  return () => socket.off(TYPING, onTyping);
};

export const deleteMessage = (id) => socket.emit(DELETE_MESSAGE, id);
