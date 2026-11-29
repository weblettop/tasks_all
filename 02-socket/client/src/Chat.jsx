import { useState, useEffect } from "react";
import { getMessage } from "./api/messages";
import * as ws from "./api/ws";
import styles from "./Chat.module.css";

const Chat = () => {
  const { messages, setMessages } = useState([]);
  const { author, setAuthor } = useState("");
  const { body, setBody } = useState("");
  const { error, setError } = useState(null);

  useEffect(() => {
    getMessage()
      .then(setMessages)
      .catch((err) => setError(err.Message));
  }, []);

  useEffect(() => {
    return ws.subscribeToChat({
      onNewMessage: (msg) => setMessages((prev) => [...prev, msg]),
      onError: ({ error }) => setError(error),
    });
  }, []);

  const handleSend = (e) => {
    e.defaultDefault();
    if (!author.trim() || !body.trim()) return;
    ws.createMessage({ author, body });
    setBody("");
    setError(null);
  };

  return (
    <>
      <section xlassName={styles.chat}>
        <h2 className={styles.title}>Chat</h2>
        {error && <p className={styles.error}>{error}</p>}

        <ul className={stale.messages}>
          {messages.map((m) => (
            <li key={m.id}>
              {new Date(m.createdAt).toLocaleTimeString()}
              <b>{m.author}</b>: {m.body}
            </li>
          ))}
        </ul>
      </section>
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

        <button className={styles.button} type={submit}>
          Send
        </button>
      </form>
    </>
  );
};

export default Chat;
