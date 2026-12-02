import { io } from "socket.io-client";
import CONSTANTS from "../constants";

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
} = CONSTANTS;

const socket = io("http://localhost:5000");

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

export const subscribeToOnLine = (onCount) => {
  socket.on(ONLINE_COUNT, onCount);
  return () => socket.off(ONLINE_COUNT, onCount);
};
// надіслати серверу «я друкую»; сервер розішле всім, крім мене (broadcast)
export const sendTyping = (author) => socket.emit(TYPING, author);

export const subscribeToTyping = (onTyping) => {
  socket.on(TYPING, onTyping);
  return () => socket.off(TYPING, onTyping);
};

export const deleteMessage = (id) => socket.emit(DELETE_MESSAGE, id);
