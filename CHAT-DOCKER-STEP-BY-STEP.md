# Чат на Socket.io у Docker — покроково з чистого листа

Тут з нуля пишемо той самий проєкт, що в `02-socket`, і одразу запускаємо його в Docker, як у `03-docker`:

- **server**: Express + Socket.io + MongoDB (Mongoose). Історію віддає REST, нові повідомлення приходять через сокет. Плюс **користувачі з ролями** `admin` і `visitor` (REST `/api/users`) — заготовка для входу;
- **client**: React (Vite) + axios + socket.io-client;
- **Docker**: три контейнери (клієнт, сервер, база) піднімаються однією командою.

Порядок роботи: **git → папки → бібліотеки → код → Docker → запуск → перевірка → коміт**.

Нова папка проєкту — `chat-docker`, нова гілка — `chat-docker`. Якщо потрібна інша назва, заміни її скрізь.

## Зміст

0. [Що вийде в кінці](#0-що-вийде-в-кінці)
1. [Git: нова гілка](#1-git-нова-гілка)
2. [Сервер: папки і бібліотеки](#2-сервер-папки-і-бібліотеки)
3. [Сервер: код](#3-сервер-код)
4. [Клієнт: Vite і бібліотеки](#4-клієнт-vite-і-бібліотеки)
5. [Клієнт: код](#5-клієнт-код)
6. [Docker: файли](#6-docker-файли)
7. [Запуск](#7-запуск)
8. [Перевірка](#8-перевірка)
9. [Git: коміт і push](#9-git-коміт-і-push)
10. [Додатково: production-збірка](#10-додатково-production-збірка)
11. [Злити в `dev`](#11-злити-в-dev)
12. [Якщо щось не так](#12-якщо-щось-не-так)

---

## 0. Що вийде в кінці

```
tasks_all/chat-docker/
├── docker-compose-dev.yaml        ← 3 контейнери: client-dev, server-dev, mongo-dev
├── start-dev.sh                   ← зібрати й запустити однією командою
├── server/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   ├── index.js                   ← http-сервер + mongoose.connect + сокети
│   ├── app.js                     ← Express: cors, json, /api, помилки
│   ├── socket.js                  ← усі події Socket.io
│   ├── constants.js               ← назви подій і ролі
│   ├── models/        index.js, messageModel.js, userModel.js
│   ├── controllers/   index.js, messageController.js, userController.js
│   ├── routes/        index.js, messageRouter.js, userRouter.js
│   └── middleware/    index.js, errorHandlers.js
└── client/
    ├── Dockerfile
    ├── .dockerignore
    ├── package.json
    └── src/
        ├── main.jsx, App.jsx, Chat.jsx, Chat.module.css, constants.js
        └── api/       index.js, messages.js, ws.js
```

| Контейнер    | Порт на ПК → у контейнері | Відкривати                       |
| ------------ | ------------------------- | -------------------------------- |
| `client-dev` | `5173 → 5173`             | http://localhost:5173            |
| `server-dev` | `5000 → 5000`             | http://localhost:5000            |
| `mongo-dev`  | `27019 → 27017`           | Compass: `mongodb://localhost:27019` |

---

## 1. Git: нова гілка

Нова тема завжди починається від свіжої `dev`:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
git status                         # має бути чисто; якщо ні — закоміть або сховай зміни
git switch dev
git pull
git switch -c chat-docker          # нова гілка від dev
```

Порти 5000, 5173 і 27019 займають і інші теми з Docker (`03-docker`, `04-token_JWT`, `06-mocha`). Перед запуском їх треба зупинити:

```bash
docker ps                          # що зараз запущено
cd 06-mocha && docker compose -f docker-compose-dev.yaml down && cd ..   # приклад
```

---

## 2. Сервер: папки і бібліотеки

**Термінал:**

```bash
mkdir -p chat-docker/server
cd chat-docker/server

npm init -y                                   # створює package.json
npm i express cors mongoose socket.io http-errors   # бібліотеки для роботи
npm i -D nodemon prettier                     # лише для розробки

mkdir models controllers routes middleware
touch index.js app.js socket.js constants.js \
  models/index.js models/messageModel.js models/userModel.js \
  controllers/index.js controllers/messageController.js controllers/userController.js \
  routes/index.js routes/messageRouter.js routes/userRouter.js \
  middleware/index.js middleware/errorHandlers.js
```

| Бібліотека   | Для чого                                                  |
| ------------ | --------------------------------------------------------- |
| `express`    | HTTP-сервер і маршрути (`GET /api/messages`)              |
| `cors`       | дозволити браузеру з `localhost:5173` звертатися до `:5000` |
| `mongoose`   | схеми й запити до MongoDB                                 |
| `socket.io`  | сокет-сервер для подій у реальному часі                   |
| `http-errors` | помилка з потрібним статусом: `createError(404, "User not found")` |
| `nodemon`    | перезапуск сервера після збереження файлу                 |
| `prettier`   | форматування коду                                         |

**`server/package.json`** — у блоці `"scripts"` **замінити** вміст на:

```json
"scripts": {
  "dev": "nodemon index.js",
  "start": "node index.js",
  "format": "prettier --write ."
},
```

`"type": "commonjs"` не чіпай: на сервері пишемо через `require`.

---

## 3. Сервер: код

Порядок такий: від того, що ні від чого не залежить (константи, модель), до того, що збирає все разом (`index.js`).

**`server/constants.js`** — назви подій (клієнт матиме точно такі самі) і ролі користувачів:

```js
const CONSTANTS = {
  SOCKET_EVENTS: {
    NEW_MESSAGE: "NEW_MESSAGE",
    NEW_MESSAGE_SUCCESS: "NEW_MESSAGE_SUCCESS",
    NEW_MESSAGE_ERROR: "NEW_MESSAGE_ERROR",
    ONLINE_COUNT: "ONLINE_COUNT",
    TYPING: "TYPING",
    DELETE_MESSAGE: "DELETE_MESSAGE",
    DELETE_MESSAGE_SUCCESS: "DELETE_MESSAGE_SUCCESS",
  },
  ROLES: {
    ADMIN: "admin",
    VISITOR: "visitor",
  },
};

module.exports = CONSTANTS;
```

Ролі — в одному місці: модель бере з них `enum` і `default`, а пізніше їх використає перевірка доступу (`ROLES.ADMIN`), без рядків `"admin"` по коду.

**`server/models/messageModel.js`** — як виглядає повідомлення в базі:

```js
const { Schema, model } = require("mongoose");

const messageSchema = new Schema(
  {
    author: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 30,
    },
    body: { type: String, required: true, trim: true, maxLength: 500 },
  },
  { timestamps: true },
);

module.exports = model("Message", messageSchema);
```

**`server/models/userModel.js`** — користувач з роллю. Пароля поки немає: він з'явиться разом із входом (див. [«Ролі: що далі»](#ролі-що-далі)):

```js
const { Schema, model } = require("mongoose");
const { ROLES } = require("../constants");

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 30,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email"],
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.VISITOR,
    },
  },
  { timestamps: true },
);

module.exports = model("User", userSchema);
```

| Поле / опція                       | Пояснення                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| `email`: `unique: true`            | два користувачі з однією поштою → помилка `11000` → `409 Already exists` (`errorHandlers.js`)    |
| `email`: `lowercase: true`         | `Ann@Chat.com` і `ann@chat.com` — одна пошта: зберігається в нижньому регістрі                   |
| `email`: `match: [regex, "..."]`   | проста перевірка формату; другий елемент — текст помилки (`422 Invalid email`)                    |
| `role`: `enum: Object.values(ROLES)` | дозволені лише `["admin", "visitor"]`. Інше → `422 ... is not a valid enum value for path role` |
| `role`: `default: ROLES.VISITOR`   | роль не передали → `visitor`. Адміна треба вказати явно                                          |

**`server/models/index.js`** — одна точка імпорту моделей:

```js
module.exports.Message = require("./messageModel");
module.exports.User = require("./userModel");
```

**`server/controllers/messageController.js`** — останні N повідомлень, старі зверху:

```js
const { Message } = require("../models");

module.exports.getAll = async (req, res, next) => {
  const limit = Number(req.query.limit) || 50;
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).limit(limit);
    res.json(messages.reverse());
  } catch (err) {
    next(err);
  }
};
```

**`server/controllers/userController.js`** — CRUD користувачів і зміна ролі:

```js
const createError = require("http-errors");
const { User } = require("../models");

module.exports.createUser = async (req, res, next) => {
  const { name, email, role } = req.body;
  try {
    const createdUser = await User.create({ name, email, role });
    res.status(201).send(createdUser);
  } catch (err) {
    next(err);
  }
};

module.exports.getUsers = async (req, res, next) => {
  const { role } = req.query;
  try {
    const users = await User.find(role ? { role } : {}).sort({ createdAt: -1 });
    res.send(users);
  } catch (err) {
    next(err);
  }
};

module.exports.getUserById = async (req, res, next) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id);
    if (!user) {
      return next(createError(404, "User not found"));
    }
    res.send(user);
  } catch (err) {
    next(err);
  }
};

module.exports.updateUserRole = async (req, res, next) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role) {
    return next(createError(400, "Role is required"));
  }
  try {
    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true },
    );
    if (!user) {
      return next(createError(404, "User not found"));
    }
    res.send(user);
  } catch (err) {
    next(err);
  }
};

module.exports.deleteUser = async (req, res, next) => {
  const { id } = req.params;
  try {
    const deletedUser = await User.findByIdAndDelete(id);
    if (!deletedUser) {
      return next(createError(404, "User not found"));
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};
```

| Рядок                                   | Пояснення                                                                                     |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| `const { name, email, role } = req.body` | беремо лише потрібні поля: зайве з тіла запиту (`_id`, `createdAt`) у базу не потрапить     |
| `res.status(201)`                       | створено новий ресурс                                                                         |
| `role ? { role } : {}`                  | `GET /api/users?role=admin` — лише адміни; без `?role` — усі                                  |
| `createError(404, ...)` → `next(...)`   | `errorHandler` віддасть `{ errors: [{ status: 404, title: "User not found" }] }`               |
| `runValidators: true`                   | без нього `findByIdAndUpdate` **не** перевіряє `enum`, і в базу запишеться `role: "boss"`     |
| `new: true`                             | повернути документ **після** оновлення, а не до                                               |
| `if (!role)`                            | порожнє тіло не має «тихо» нічого не змінювати → `400 Role is required`                       |
| `res.status(204).end()`                 | видалено, тіла відповіді немає                                                                |

**`server/controllers/index.js`**

```js
module.exports.messageController = require("./messageController");
module.exports.userController = require("./userController");
```

**`server/routes/messageRouter.js`**

```js
const { Router } = require("express");

const { messageController } = require("../controllers");

const messageRouter = Router();
messageRouter.get("/", messageController.getAll);

module.exports = messageRouter;
```

**`server/routes/userRouter.js`**

```js
const { Router } = require("express");

const { userController } = require("../controllers");

const userRouter = Router();

userRouter
  .route("/")
  .post(userController.createUser)
  .get(userController.getUsers);

userRouter
  .route("/:id")
  .get(userController.getUserById)
  .delete(userController.deleteUser);

userRouter.patch("/:id/role", userController.updateUserRole);

module.exports = userRouter;
```

| Метод і шлях                  | Що робить                       | Успіх |
| ----------------------------- | ------------------------------- | ----- |
| `POST /api/users`             | створити користувача            | 201   |
| `GET /api/users`              | усі; `?role=admin` — лише адміни | 200   |
| `GET /api/users/:id`          | один                            | 200   |
| `PATCH /api/users/:id/role`   | змінити роль `{ "role": "admin" }` | 200 |
| `DELETE /api/users/:id`       | видалити                        | 204   |

**`server/routes/index.js`** — усі маршрути під `/api`:

```js
const { Router } = require("express");

const messageRouter = require("./messageRouter.js");
const userRouter = require("./userRouter.js");
const router = Router();

router.use("/messages", messageRouter);
router.use("/users", userRouter);

module.exports = router;
```

**`server/middleware/errorHandlers.js`** — помилки Mongoose перетворюються на зрозумілі статуси:

```js
const mongoose = require("mongoose");

module.exports.mongooseErrorHandler = (err, req, res, next) => {
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      status: 422,
      title: e.message,
    }));
    return res.status(422).send({ errors });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res
      .status(400)
      .send({ errors: [{ status: 400, title: `Invalid ${err.path}` }] });
  }

  if (err.code === 11000) {
    return res
      .status(409)
      .send({ errors: [{ status: 409, title: `Already exists` }] });
  }

  next(err);
};

module.exports.errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return;
  }
  const status = err.status || 500;
  res
    .status(status)
    .send({ errors: [{ status, title: err.message || "Server Error" }] });
};
```

**`server/middleware/index.js`**

```js
module.exports.errorHandlers = require("./errorHandlers");
```

**`server/app.js`** — Express без `listen`, щоб його можна було й тестувати:

```js
const express = require("express");
const cors = require("cors");
const router = require("./routes");
const {
  errorHandlers: { mongooseErrorHandler, errorHandler },
} = require("./middleware");

const app = express();

app.use(cors());
app.use(express.json());
app.get("/", (req, res) => res.send("Server works"));

app.use("/api", router);
app.use(mongooseErrorHandler, errorHandler);

module.exports = app;
```

**`server/socket.js`** — усі події чату:

```js
const { Server } = require("socket.io");
const { Message } = require("./models");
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
} = require("./constants");

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL ?? "http://localhost:5173" },
  });

  io.on("connection", (socket) => {
    console.log("connected:", socket.id);
    io.emit(ONLINE_COUNT, io.engine.clientsCount);

    // нове повідомлення: зберегти в базі → розіслати всім
    socket.on(NEW_MESSAGE, async ({ author, body } = {}) => {
      try {
        const createdMessage = await Message.create({ author, body });
        io.emit(NEW_MESSAGE_SUCCESS, createdMessage);
      } catch (err) {
        socket.emit(NEW_MESSAGE_ERROR, { error: err.message ?? "Error" }); // лише автору
      }
    });

    // «друкує...» — усім, крім того, хто друкує
    socket.on(TYPING, (author) => {
      socket.broadcast.emit(TYPING, author);
    });

    socket.on(DELETE_MESSAGE, async (id) => {
      try {
        const deleted = await Message.findByIdAndDelete(id);
        if (!deleted) {
          return socket.emit(NEW_MESSAGE_ERROR, {
            error: "Message not found",
          });
        }
        io.emit(DELETE_MESSAGE_SUCCESS, id);
      } catch (err) {
        socket.emit(NEW_MESSAGE_ERROR, { error: err.message });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log("disconnected:", socket.id, reason);
      io.emit(ONLINE_COUNT, io.engine.clientsCount);
    });
  });
};

module.exports = initSocket;
```

**`server/index.js`** — один http-сервер і для Express, і для сокетів:

```js
const http = require("node:http");
const mongoose = require("mongoose");
const app = require("./app");
const initSocket = require("./socket");

const PORT = process.env.PORT ?? 5000;
const DB_URL = process.env.DB_URL ?? "mongodb://localhost:27018/chat";

const httpServer = http.createServer(app);
initSocket(httpServer);

const startServer = async () => {
  await mongoose.connect(DB_URL);
  console.log("MongoDB connected");
  httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Unable to start server", error.message);
  process.exitCode = 1;
});
```

`DB_URL` у Docker прийде з `docker-compose-dev.yaml` (`mongo-dev:27017`). Значення після `??` — запасне, на випадок запуску без Docker.

### Ролі: що далі

Зараз користувачі — **лише дані з роллю**: їх можна створити, переглянути, змінити роль і видалити через REST. Входу ще немає, і роль поки нічого не обмежує. Чат працює як раніше: `author` у повідомленні — просто рядок, клієнт не змінюється.

| Роль      | Зараз                           | Коли з'явиться вхід (тема JWT, `04-token_JWT`)             |
| --------- | ------------------------------- | ---------------------------------------------------------- |
| `visitor` | роль за замовчуванням           | читає і пише повідомлення                                  |
| `admin`   | задається явно при створенні    | + видаляє будь-які повідомлення, змінює ролі, видаляє користувачів |

Що додасться для входу:

1. у `userModel.js` — поле `password` (`select: false`) і хешування через `bcryptjs` у `pre("save")`;
2. `POST /api/auth/register`, `POST /api/auth/login` → JWT з `{ id, role }` у payload;
3. middleware `checkToken` (хто ти) і `checkRole(ROLES.ADMIN)` (чи можна тобі): закрити ним `PATCH /:id/role` і `DELETE /:id`;
4. у сокетах — токен у `io(url, { auth: { token } })`, видалення повідомлень лише для `admin`;
5. у `messageModel.js` — `author` як посилання на користувача (`ref: "User"`) замість рядка.

Саме тому ролі вже зараз у `constants.js`: пункт 3 використає ту саму `ROLES.ADMIN`.

---

## 4. Клієнт: Vite і бібліотеки

**Термінал** (з папки `chat-docker`):

```bash
cd ..                                            # з server у chat-docker
npm create vite@latest client -- --template react
```

Якщо Vite спитає `Install with npm and start now?` — відповідай **No**: бібліотеки поставимо самі.

```bash
cd client
npm i                                            # бібліотеки з шаблону (react, vite)
npm i axios socket.io-client                     # наші

rm src/App.css                                   # стилі шаблону не потрібні
mkdir src/api
touch src/constants.js src/Chat.jsx src/Chat.module.css \
  src/api/index.js src/api/messages.js src/api/ws.js
```

| Бібліотека          | Для чого                                          |
| ------------------- | ------------------------------------------------- |
| `axios`             | REST-запит за історією `GET /api/messages`        |
| `socket.io-client`  | підключення до сокет-сервера, `emit` / `on`       |

`src/main.jsx`, `src/index.css` і `vite.config.js` з шаблону **лишаються без змін**.

---

## 5. Клієнт: код

**`client/src/constants.js`** — ті самі назви подій, що на сервері:

```js
const CONSTANTS = {
  SOCKET_EVENTS: {
    NEW_MESSAGE: "NEW_MESSAGE",
    NEW_MESSAGE_SUCCESS: "NEW_MESSAGE_SUCCESS",
    NEW_MESSAGE_ERROR: "NEW_MESSAGE_ERROR",
    ONLINE_COUNT: "ONLINE_COUNT",
    TYPING: "TYPING",
    DELETE_MESSAGE: "DELETE_MESSAGE",
    DELETE_MESSAGE_SUCCESS: "DELETE_MESSAGE_SUCCESS",
  },
};

export default CONSTANTS;
```

**`client/src/api/messages.js`** — REST:

```js
import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:5000/api" });
export const getMessages = async (limit = 20) => {
  const res = await api.get(`/messages?limit=${limit}`);
  return res.data;
};
```

**`client/src/api/ws.js`** — усе про сокет в одному файлі. Кожна функція `subscribe...` повертає функцію відписки:

```js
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

export const subscribeToOnline = (onCount) => {
  socket.on(ONLINE_COUNT, onCount);
  return () => socket.off(ONLINE_COUNT, onCount);
};

export const sendTyping = (author) => socket.emit(TYPING, author);

export const subscribeToTyping = (onTyping) => {
  socket.on(TYPING, onTyping);
  return () => socket.off(TYPING, onTyping);
};

export const deleteMessage = (id) => socket.emit(DELETE_MESSAGE, id);
```

**`client/src/api/index.js`**

```js
export * as messages from "./messages";

export * as ws from "./ws";
```

**`client/src/Chat.jsx`**

```jsx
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
  useEffect(() => ws.subscribeToOnline(setOnline), []);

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
```

**`client/src/Chat.module.css`**

```css
.chat {
  min-width: 600px;
  margin: 0 auto;
  text-align: left;
}
.title {
  margin-bottom: 12px;
}

.messages {
  list-style: none;
  padding: 0;
  height: 60vh;
  overflow-y: auto;
  border: 5px solid #ebdddd;
}
.messages li {
  padding: 6px 10px;
}

.error {
  color: tomato;
}
.form {
  display: flex;
  gap: 8px;
}
.input:last-of-type {
  flex: 1;
}
.input,
.button {
  padding: 6px 10px;
}
```

**`client/src/App.jsx`** — **замінити** весь вміст шаблону:

```jsx
import Chat from "./Chat";

function App() {
  return (
    <>
      <Chat />
    </>
  );
}

export default App;
```

---

## 6. Docker: файли

**Термінал** (з папки `chat-docker`):

```bash
cd ..                                  # з client у chat-docker
touch server/Dockerfile server/.dockerignore \
  client/Dockerfile client/.dockerignore \
  docker-compose-dev.yaml start-dev.sh
chmod +x start-dev.sh
```

**`server/.dockerignore`** — що не копіювати в образ:

```
node_modules
npm-debug.log
.git
```

**`client/.dockerignore`**

```
node_modules
dist
.git
```

**`server/Dockerfile`** — образ сервера для розробки:

```dockerfile
ARG VERSION=22-alpine

FROM node:$VERSION

WORKDIR /server

# спершу лише package*.json: npm install закешується, поки залежності ті самі
COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 5000

CMD ["npm", "run", "dev"]
```

**`client/Dockerfile`**

```dockerfile
ARG VERSION=22-alpine

FROM node:$VERSION

WORKDIR /client

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 5173

# --host: Vite слухає не лише localhost контейнера, інакше з ПК не відкриється
CMD ["npm", "run", "dev", "--", "--host"]
```

**`docker-compose-dev.yaml`**

```yaml
services:
  client-dev:
    build: ./client
    ports:
      - "5173:5173"
    volumes:
      - ./client:/client            # код з ПК → у контейнер: Vite бачить зміни
      - /client/node_modules        # node_modules — свій, з образу
    depends_on:
      - server-dev

  server-dev:
    build: ./server
    environment:
      DB_URL: mongodb://mongo-dev:27017/chat   # mongo-dev — ім'я сервісу нижче
    ports:
      - "5000:5000"
    volumes:
      - ./server:/server            # nodemon бачить зміни
      - /server/node_modules
    depends_on:
      - mongo-dev

  mongo-dev:
    image: mongo:8
    ports:
      - "27019:27017"               # з ПК (Compass) — localhost:27019
    volumes:
      - mongo-dev-data:/data/db     # дані переживуть down

volumes:
  mongo-dev-data:
```

**`start-dev.sh`**

```bash
#!/usr/bin/env bash

#################################
## Run application in DEV mode ##
#################################

started_at=$(date +"%s")

echo "-----> Provisioning containers"
docker compose --file docker-compose-dev.yaml up --build -d
echo ""
docker compose --file docker-compose-dev.yaml ps

ended_at=$(date +"%s")
echo "-----> Done in $((ended_at - started_at))s"
echo "-----> Logs: docker compose -f docker-compose-dev.yaml logs -f"
```

Останній рядок файлу — `echo "-----> Logs: ..."`. Більше нічого після нього бути не повинно.

---

## 7. Запуск

**Термінал** (з папки `chat-docker`):

```bash
./start-dev.sh
```

Очікуваний результат — три контейнери `Up`:

```
NAME                       SERVICE      STATUS   PORTS
chat-docker-client-dev-1   client-dev   Up       0.0.0.0:5173->5173/tcp
chat-docker-server-dev-1   server-dev   Up       0.0.0.0:5000->5000/tcp
chat-docker-mongo-dev-1    mongo-dev    Up       0.0.0.0:27019->27017/tcp
```

Логи сервера:

```bash
docker compose -f docker-compose-dev.yaml logs -f server-dev
# → MongoDB connected
# → Server is running on port 5000
```

Далі просто редагуєш код: nodemon і Vite самі підхоплюють зміни. Перезбирати (`./start-dev.sh`) треба лише після змін у `Dockerfile` або `package.json`. Якщо додав бібліотеку: `docker compose -f docker-compose-dev.yaml up --build -d -V`.

---

## 8. Перевірка

| Що                         | Як                                                              | Має бути                              |
| -------------------------- | --------------------------------------------------------------- | ------------------------------------- |
| сервер живий               | http://localhost:5000                                           | `Server works`                        |
| REST                       | http://localhost:5000/api/messages                              | `[]` або масив повідомлень            |
| сокети                     | http://localhost:5000/socket.io/?EIO=4&transport=polling        | рядок `0{"sid":...}`                  |
| чат                        | http://localhost:5173 у **двох** вкладках                       | повідомлення з'являється в обох       |
| «онлайн»                   | відкрити й закрити вкладку                                      | лічильник змінюється                  |
| «друкує»                   | друкувати в одній вкладці                                       | в іншій `Ann is typing...`            |
| валідація                  | Author з однієї літери                                          | червона помилка лише у себе           |
| видалення                  | кнопка `X`                                                      | зникає в обох вкладках                |
| база                       | `docker compose -f docker-compose-dev.yaml exec mongo-dev mongosh chat --eval 'db.messages.find()'` | збережені повідомлення |
| історія після F5           | перезавантажити сторінку                                        | повідомлення на місці                 |
| користувачі                | `curl` нижче                                                    | 201 / 200 / 422 / 409 / 404 / 204     |

**Користувачі з ролями** (термінал на ПК; сервер у Docker на `localhost:5000`):

```bash
# створити адміна (роль явно) → 201
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@chat.com","role":"admin"}'

# створити відвідувача (без role → visitor) → 201
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Ann","email":"ann@chat.com"}'

# усі / лише адміни → 200
curl http://localhost:5000/api/users
curl "http://localhost:5000/api/users?role=admin"

# змінити роль (підстав _id з відповіді вище) → 200
curl -X PATCH http://localhost:5000/api/users/<id>/role \
  -H "Content-Type: application/json" \
  -d '{"role":"admin"}'

# видалити → 204
curl -X DELETE http://localhost:5000/api/users/<id>
```

| Запит                                          | Відповідь                                                              |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| `"role":"boss"`                                | `422` `` `boss` is not a valid enum value for path `role`. ``         |
| та сама пошта вдруге (`Ann@Chat.com` теж)      | `409 Already exists`                                                   |
| `"email":"bob"`                                | `422 Invalid email`                                                    |
| `PATCH .../role` з `{}`                         | `400 Role is required`                                                 |
| `GET /api/users/123`                           | `400 Invalid _id`                                                      |
| `GET` видаленого                               | `404 User not found`                                                   |

У базі: `docker compose -f docker-compose-dev.yaml exec mongo-dev mongosh chat --eval 'db.users.find()'`.

---

## 9. Git: коміт і push

**Термінал** (з `tasks_all`):

```bash
cd ..
git status                         # лише chat-docker/; node_modules не має бути
git add chat-docker
git commit -m "Chat-docker: socket chat with users and roles in Docker from scratch"
git push -u origin chat-docker     # -u лише для першого push нової гілки
```

`node_modules` не потрапить у коміт, бо його ігнорує `.gitignore` у корені (`node_modules/`). Перевірка: `git check-ignore -v chat-docker/server/node_modules`.

Контейнери перед комітом зупиняти не обов'язково: git працює з файлами, а не з контейнерами.

---

## 10. Додатково: production-збірка

Для розробки це не потрібно. Production відрізняється тим, що клієнт збирається в статичні файли і роздається через nginx, а сервер запускається через `node`, а не nodemon.

**Термінал** (з `chat-docker`):

```bash
docker compose -f docker-compose-dev.yaml down      # звільнити порт 5000
touch server/Dockerfile-production client/Dockerfile-production \
  client/nginx.conf docker-compose.yaml
```

**`server/Dockerfile-production`**

```dockerfile
FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /server

COPY package*.json ./

RUN npm ci --omit=dev

COPY . .

USER node

EXPOSE 5000

CMD ["node", "index.js"]
```

**`client/Dockerfile-production`** — два етапи: зібрати, потім роздати:

```dockerfile
# 1) збірка: потрібен Node
FROM node:22-alpine AS build-stage

WORKDIR /client

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# 2) роздача: потрібен лише nginx і готова папка dist
FROM nginx:1.27-alpine AS production-stage

COPY --from=build-stage /client/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**`client/nginx.conf`**

```nginx
server {
  listen 80;
  server_name localhost;

  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

**`docker-compose.yaml`**

```yaml
services:
  client-prod:
    build:
      context: ./client
      dockerfile: Dockerfile-production
    ports:
      - "8080:80"
    depends_on:
      - server-prod

  server-prod:
    build:
      context: ./server
      dockerfile: Dockerfile-production
    environment:
      DB_URL: mongodb://mongo-prod:27017/chat
      CLIENT_URL: http://localhost:8080      # CORS для сокетів: клієнт тепер на 8080
    ports:
      - "5000:5000"
    depends_on:
      - mongo-prod
    restart: unless-stopped

  mongo-prod:
    image: mongo:8
    volumes:
      - mongo-prod-data:/data/db
    restart: unless-stopped

volumes:
  mongo-prod-data:
```

**Запуск і перевірка:**

```bash
docker compose up --build -d          # файл docker-compose.yaml — без -f
docker compose ps
# http://localhost:8080 — той самий чат, але зібраний
docker compose down                   # зупинити prod
```

**Коміт:**

```bash
cd ..
git add chat-docker
git commit -m "Chat-docker: production build with nginx"
git push
```

---

## 11. Злити в `dev`

Коли все працює і закомічено:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
git status                         # чисто
git switch dev
git pull
git merge --no-ff chat-docker -m "Merge topic chat-docker into dev"
git push
git log --oneline --graph -5       # видно коміт злиття
```

---

## 12. Якщо щось не так

| Що бачиш                                            | Де шукати                                           |
| --------------------------------------------------- | --------------------------------------------------- |
| `port is already allocated`                         | [DOCKER-CHEAT.md, блок 4](DOCKER-CHEAT.md#4-port-is-already-allocated): зупинити іншу тему |
| `Cannot find module '...'` у контейнері             | [DOCKER-CHEAT.md, блок 6](DOCKER-CHEAT.md#6-додав-npm-пакет--cannot-find-module): `up --build -d -V` |
| `./start-dev.sh: Permission denied`                 | `chmod +x start-dev.sh`                             |
| сторінка 5173 не відкривається                      | у `client/Dockerfile` немає `--host`                |
| `blocked by CORS policy`                            | [SOCKET-CHEAT.md, блок 2](SOCKET-CHEAT.md#2-blocked-by-cors-policy) |
| `Unable to start server ... ECONNREFUSED`           | `DB_URL` має бути `mongo-dev:27017`, а не `localhost` |
| повідомлення двічі                                  | [SOCKET-CHEAT.md, блок 5](SOCKET-CHEAT.md#5-повідомлення-приходить-двічі) |
| `ReferenceError: ONLINE_COUNT is not defined`       | подію не додано в деструктуризацію `SOCKET_EVENTS`  |
| `has no upstream branch` при push                   | `git push -u origin chat-docker`                    |
| `Cannot find module 'http-errors'`                  | `npm i http-errors` у `server/`, потім `up --build -d -V` |
| `PATCH .../role` записав `"boss"` без помилки       | немає `runValidators: true` у `findByIdAndUpdate`   |
| `/api/users` → 404                                  | немає `router.use("/users", userRouter)` у `routes/index.js` |
| `User is not defined` / `Cannot read ... 'create'`  | `User` не додано в `models/index.js`                |

---

**Одним реченням:** створили гілку, написали сервер (Express + Socket.io + Mongoose, плюс користувачі з ролями `admin` / `visitor` для майбутнього входу) і клієнт (React + axios + socket.io-client), описали три контейнери в `docker-compose-dev.yaml` і запустили все командою `./start-dev.sh`.
