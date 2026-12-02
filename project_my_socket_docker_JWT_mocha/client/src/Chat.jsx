import { useState, useEffect } from "react";
import { getMessages } from "./api/messages";
import * as ws from "./api/ws";
import styles from "./Chat.module.css";

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState(null);
  const [online, setOnline] = useState(0);
  const [typing, setTyping] = useState(null);

  // історія — один раз при відкритті
  useEffect(() => {
    getMessages()
      .then(setMessages)
      .catch((err) => setError(err.message));
  }, []);

  // нові / видалені / помилки — через сокет; return = відписка
  useEffect(() => {
    return ws.subscribeToChat({
      onNewMessage: (msg) => setMessages((prev) => [...prev, msg]),
      onDeleted: (id) =>
        setMessages((prev) => prev.filter((m) => m._id !== id)),
      onError: ({ error }) => setError(error),
    });
  }, []);
  useEffect(() => ws.subscribeToOnLine(setOnline), []);

  const handleSend = (e) => {
    e.preventDefault();
    if (!author.trim() || !body.trim()) return;
    ws.createMessage({ author, body });
    setBody("");
    setError(null);
  };

  // «друкує...» ховається через 2 с після останньої події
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
              <button onClick={() => ws.deleteMessage(m._id)}>X</button>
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
            placeholder="Author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
          <input
            className={styles.input}
            placeholder="Body"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              ws.sendTyping(author);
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
