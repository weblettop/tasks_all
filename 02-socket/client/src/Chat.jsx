import { useState, useEffect } from "react";
import { getMessages } from "./api/messages";
import * as ws from "./api/ws";
import styles from "./Chat.module.css";

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    getMessages()
      .then(setMessages)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    return ws.subscribeToChat({
      onNewMessage: (msg) => setMessages((prev) => [...prev, msg]),
      onError: ({ error }) => setError(error),
    });
  }, []);

  const handleSend = (e) => {
    e.preventDefault();
    if (!author.trim() || !body.trim()) return;
    ws.createMessage({ author, body });
    setBody("");
    setError(null);
  };

  return (
    <>
      <section className={styles.chat}>
        <h2 className={styles.title}>Chat</h2>
        {error && <p className={styles.error}>{error}</p>}

        <ul className={styles.messages}>
          {messages.map((m) => (
            <li key={m._id}>
              {new Date(m.createdAt).toLocaleTimeString()}
              <b>{m.author}</b>: {m.body}
            </li>
          ))}
        </ul>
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
            onChange={(e) => setBody(e.target.value)}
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
