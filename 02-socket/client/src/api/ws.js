import { io } from "socket.io-client";
import CONSTANTS from "../constants";

const {
  SOCKET_EVENTS: { NEW_MESSAGE, NEW_MESSAGE_SUCCESS, NEW_MESSAGE_ERROR },
} = CONSTANTS;

const socket = io("http://localhost:5000");

export const createMessage = (payload) => socket.emit(NEW_MESSAGE, payload);

export const subscribeToChat = ({ onNewMessage, onError }) => {
  socket.on(NEW_MESSAGE_SUCCESS, onNewMessage);
  socket.on(NEW_MESSAGE_ERROR, onError);

  return () => {
    socket.off(NEW_MESSAGE_SUCCESS, onNewMessage);
    socket.off(NEW_MESSAGE_ERROR, onError);
  };
};
