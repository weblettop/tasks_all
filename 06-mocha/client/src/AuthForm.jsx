import { useState } from "react";
import * as auth from "./api/auth";
import { getErrorMessage } from "./api/http";
import styles from "./Chat.module.css";

const initialValues = { name: "", email: "", password: "" };

const AuthForm = ({ onAuth }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState(null);

  const handleChange = (e) =>
    setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const user = isLogin
        ? await auth.login(values)
        : await auth.registration(values);
      onAuth(user);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleMode = () => {
    setIsLogin((prev) => !prev);
    setError(null);
  };

  return (
    <section className={styles.chat}>
      <h2 className={styles.title}>{isLogin ? "Login" : "Registration"}</h2>
      {error && <p className={styles.error}>{error}</p>}

      <form className={styles.authForm} onSubmit={handleSubmit}>
        {!isLogin && (
          <input
            className={styles.input}
            name="name"
            placeholder="Name"
            value={values.name}
            onChange={handleChange}
          />
        )}
        <input
          className={styles.input}
          name="email"
          type="email"
          placeholder="Email"
          value={values.email}
          onChange={handleChange}
        />
        <input
          className={styles.input}
          name="password"
          type="password"
          placeholder="Password (min 6)"
          value={values.password}
          onChange={handleChange}
        />
        <button className={styles.button} type="submit">
          {isLogin ? "Login" : "Sign up"}
        </button>
      </form>

      <button className={styles.link} type="button" onClick={toggleMode}>
        {isLogin ? "No account? Sign up" : "Have an account? Login"}
      </button>
    </section>
  );
};

export default AuthForm;
