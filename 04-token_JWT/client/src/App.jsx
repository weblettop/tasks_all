import { useState, useEffect } from "react";
import Chat from "./Chat";
import AuthForm from "./AuthForm";
import * as auth from "./api/auth";
import * as ws from "./api/ws";
import { getAccessToken } from "./api/http";

function App() {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(Boolean(getAccessToken()));

  // після F5: токен є → дізнатись, хто це (GET /api/auth/me)
  useEffect(() => {
    if (!getAccessToken()) return;
    auth
      .me()
      .then(setUser)
      .catch(() => {})
      .finally(() => setIsChecking(false));
  }, []);

  // сокет живе, лише поки користувач залогінений
  useEffect(() => {
    if (!user) return;
    ws.connect();
    return () => ws.disconnect();
  }, [user]);

  const handleLogout = () => {
    auth.logout();
    setUser(null);
  };

  if (isChecking) {
    return <p>Loading...</p>;
  }

  if (!user) {
    return <AuthForm onAuth={setUser} />;
  }

  return (
    <>
      <p>
        {user.name} ({user.role}){" "}
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </p>
      <Chat user={user} />
    </>
  );
}

export default App;
