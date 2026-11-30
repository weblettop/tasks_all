import { useState, useEffect } from "react";
import { getMessages } from "./api/messages";
import { getErrorMessage } from "./api/http";
import * as ws from "./api/ws";
import styles from "./Chat.module.css";

const Chat = ({ user }) => {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState(null);
  const [online, setOnline] = useState(0);
  const [typing, setTyping] = useState(null);

  useEffect(() => {
    getMessages()
      .then(setMessages)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    return ws.subscribeToChat({
      onNewMessage: (msg) => setMessages((prev) => [...prev, msg]),
      onDeleted: (id) =>
        setMessages((prev) => prev.filter((m) => m._id !== id)),
      onError: ({ error }) => setError(error),
    });
  }, []);
  useEffect(() => ws.subscribeToOnline(setOnline), []);

  // автора сервер бере з токена — шлемо лише текст
  const handleSend = (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    ws.createMessage({ body });
    setBody("");
    setError(null);
  };

  useEffect(() => {
    let timer;
    const unsubscribe = ws.subscribeToTyping((name) => {
      setTyping(name);
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(null), 2000);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  // кнопка видалення — лише для своїх повідомлень або для admin (сервер перевіряє теж)
  const canDelete = (m) => m.userId === user._id || user.role === "admin";

  return (
    <>
      <section className={styles.chat}>
        <h2 className={styles.title}>Chat</h2>
        <p>Online: {online}</p>
        {error && <p className={styles.error}>{error}</p>}

        <ul className={styles.messages}>
          {messages.map((m) => (
            <li key={m._id}>
              {new Date(m.createdAt).toLocaleTimeString()} <b>{m.author} </b>:{" "}
              {m.body}
              {canDelete(m) && (
                <button onClick={() => ws.deleteMessage(m._id)}>X</button>
              )}
            </li>
          ))}
        </ul>
        {typing && (
          <p>
            <i>{typing} is typing...</i>
          </p>
        )}
        <form className={styles.form} onSubmit={handleSend}>
          <input
            className={styles.input}
            placeholder="Message"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              ws.sendTyping();
            }}
          />

          <button className={styles.button} type="submit">
            Send
          </button>
        </form>
      </section>
    </>
  );
};

export default Chat;
