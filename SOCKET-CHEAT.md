# Socket.io — шпаргалка за ситуаціями

Ситуації з `02-socket` (чат: історія через REST, нові повідомлення через сокет). Кожен блок: **що бачиш → чому → що робити**.
Три термінали:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
docker compose up -d                     # база mongo-learn (localhost:27018, база chat)
cd 02-socket/server && npm run dev       # термінал 1 → Server is running on port 5000
cd 02-socket/client && npm run dev       # термінал 2 → http://localhost:5173
```

## Зміст

0. [Схема: хто кому що шле](#0-схема-хто-кому-що-шле)
1. [Кому летить подія: `socket` / `io` / `broadcast`](#1-кому-летить-подія-socket--io--broadcast)
2. [`blocked by CORS policy`](#2-blocked-by-cors-policy)
3. [`ERR_CONNECTION_REFUSED` / сервер не стартує](#3-err_connection_refused--сервер-не-стартує)
4. [`Cannot GET /socket.io/`](#4-cannot-get-socketio)
5. [Повідомлення приходить двічі](#5-повідомлення-приходить-двічі)
6. [Історії немає, а нові повідомлення приходять](#6-історії-немає-а-нові-повідомлення-приходять)
7. [Відправив — нічого не сталось](#7-відправив--нічого-не-сталось)
8. [`ReferenceError: ONLINE_COUNT is not defined`](#8-referenceerror-online_count-is-not-defined)
9. [Помилка валідації — сервер мовчить або падає](#9-помилка-валідації--сервер-мовчить-або-падає)
10. [Видалення не працює](#10-видалення-не-працює)
11. [«is typing...» не зникає](#11-is-typing-не-зникає)
12. [Перевірити сокет без браузера](#12-перевірити-сокет-без-браузера)
13. [Команди для перевірки](#13-команди-для-перевірки)
14. [Питання співбесіди](#14-питання-співбесіди)
15. [Перевірка знань: задачі](#15-перевірка-знань-задачі)

---

## 0. Схема: хто кому що шле

```
client/src/api/messages.js   GET /api/messages ─────────► server: routes → messageController (історія)
client/src/api/ws.js         emit NEW_MESSAGE ──────────► server/socket.js → Message.create
                             ◄──── io.emit NEW_MESSAGE_SUCCESS (усім)
                             ◄──── socket.emit NEW_MESSAGE_ERROR (лише автору)
                             emit DELETE_MESSAGE ───────► findByIdAndDelete
                             ◄──── io.emit DELETE_MESSAGE_SUCCESS (усім)
                             emit TYPING ───────────────► socket.broadcast.emit TYPING (усім, крім себе)
                             ◄──── io.emit ONLINE_COUNT (при connect / disconnect)
```

Назви подій — у `constants.js` **двічі**: `server/constants.js` і `client/src/constants.js`. Мають збігатися літера в літеру.

---

## 1. Кому летить подія: `socket` / `io` / `broadcast`

| На сервері                     | Хто отримає                        | У чаті                         |
| ------------------------------ | ---------------------------------- | ------------------------------ |
| `socket.emit(...)`             | лише цей клієнт                    | `NEW_MESSAGE_ERROR`            |
| `io.emit(...)`                 | усі, включно з відправником        | `NEW_MESSAGE_SUCCESS`, `ONLINE_COUNT` |
| `socket.broadcast.emit(...)`   | усі, **крім** відправника          | `TYPING`                       |

Помилився з вибором — симптоми: «своє повідомлення не бачу» (`broadcast` замість `io`), «помилку бачать усі» (`io` замість `socket`), «бачу, що сам друкую» (`io` замість `broadcast`).

---

## 2. `blocked by CORS policy`

**Що бачиш** у консолі браузера (F12 → Console).

| Де помилка                  | Чому                                            | Що робити                                    |
| --------------------------- | ----------------------------------------------- | -------------------------------------------- |
| на `/api/messages`          | немає `app.use(cors())` в `app.js`              | `npm i cors`, `app.use(cors())`              |
| на `/socket.io/...`         | немає `cors` в опціях `new Server(...)`         | `new Server(httpServer, { cors: { origin: "http://localhost:5173" } })` |
| на `/socket.io/...`, а `cors` є | Vite запустився на іншому порту (`5174`)    | закрити зайвий `npm run dev` або додати порт в `origin` |

`app.use(cors())` діє лише на Express. На Socket.io — **свій** `cors`.

---

## 3. `ERR_CONNECTION_REFUSED` / сервер не стартує

| Що бачиш                                            | Чому                              | Що робити                              |
| --------------------------------------------------- | --------------------------------- | -------------------------------------- |
| браузер: `net::ERR_CONNECTION_REFUSED`              | сервер не запущений або впав      | термінал 1: помилка в коді? `npm run dev` |
| сервер: `Unable to start server ... ECONNREFUSED 127.0.0.1:27018` | база не запущена    | з `tasks_all`: `docker compose up -d`  |
| сервер: `EADDRINUSE: address already in use :::5000` | 5000 вже зайнятий (старий `npm run dev` або контейнер 03/04/06) | `Ctrl+C` у старому терміналі; `docker ps` → `docker compose -f docker-compose-dev.yaml down` у тій папці |

---

## 4. `Cannot GET /socket.io/`

**Перевірка:** відкрий http://localhost:5000/socket.io/?EIO=4&transport=polling.
Норма — рядок `0{"sid":"...","upgrades":["websocket"],...}`.

**Якщо `Cannot GET /socket.io/`** — сокети не під'єднані до того сервера, що слухає порт.

```js
// ❌ сокет на окремому сервері, а слухає app
const io = new Server(app);
app.listen(PORT);

// ✅ один http-сервер для Express і Socket.io
const httpServer = http.createServer(app);
initSocket(httpServer);          // усередині: new Server(httpServer, { cors })
httpServer.listen(PORT);
```

---

## 5. Повідомлення приходить двічі

**Чому.** Підписка `socket.on(...)` без відписки. React у dev-режимі (`StrictMode`) запускає `useEffect` двічі → два обробники.

**Що робити.** Функція підписки повертає відписку, а `useEffect` її повертає:

```js
// ws.js
export const subscribeToChat = ({ onNewMessage, onDeleted, onError }) => {
  socket.on(NEW_MESSAGE_SUCCESS, onNewMessage);
  ...
  return () => {
    socket.off(NEW_MESSAGE_SUCCESS, onNewMessage);
    ...
  };
};

// Chat.jsx
useEffect(() => ws.subscribeToChat({ ... }), []);   // return відписки — cleanup
```

---

## 6. Історії немає, а нові повідомлення приходять

**Чому.** Сокет працює, а HTTP-запит `GET /api/messages` — ні.

**Що робити.** F12 → Network → `messages`:

| Статус / помилка      | Причина                                                |
| --------------------- | ------------------------------------------------------ |
| CORS                  | блок 2                                                 |
| 404                   | немає `app.use("/api", router)` або `router.use("/messages", ...)` |
| 500                   | помилка в `messageController` — дивись термінал 1      |

Порядок історії: контролер бере **останні** (`sort({ createdAt: -1 }).limit(limit)`) і розвертає (`reverse()`), щоб старі були зверху.

---

## 7. Відправив — нічого не сталось

Перевір по черзі:

1. **Назва події** однакова в обох `constants.js`. `NEW_MESSAGE` ≠ `NEW_MESSAGES`.
2. **Сервер:** у терміналі 1 є `connected: <id>`? Якщо ні — блоки 2–4.
3. **Обробник** на сервері: `socket.on(NEW_MESSAGE, ...)` усередині `io.on("connection", ...)`.
4. **Клієнт підписаний** на `NEW_MESSAGE_SUCCESS` (блок 5).
5. **Форма:** `e.preventDefault()` у `handleSend`, інакше сторінка перезавантажується.

---

## 8. `ReferenceError: ONLINE_COUNT is not defined`

**Чому.** Нову подію додали в `constants.js`, але не в деструктуризацію:

```js
const {
  SOCKET_EVENTS: { NEW_MESSAGE, ..., ONLINE_COUNT },   // ← додати сюди
} = require("./constants");
```

Те саме в `client/src/api/ws.js`. Якщо додав лише в клієнтський `constants.js` — на сервері подія `undefined`.

---

## 9. Помилка валідації — сервер мовчить або падає

**Що бачиш:** порожнє повідомлення → у терміналі `UnhandledPromiseRejection` або нічого, клієнт не бачить помилки.

**Чому.** Помилка в обробнику сокета **не** йде в Express `errorHandler`. Без `try/catch` її ніхто не ловить.

**Що робити**

```js
socket.on(NEW_MESSAGE, async ({ author, body } = {}) => {
  try {
    const createdMessage = await Message.create({ author, body });
    io.emit(NEW_MESSAGE_SUCCESS, createdMessage);
  } catch (err) {
    socket.emit(NEW_MESSAGE_ERROR, { error: err.message ?? "Error" });  // лише автору
  }
});
```

`({ author, body } = {})` — беремо лише потрібні поля, клієнт не підсуне свій `_id`.

---

## 10. Видалення не працює

| Що бачиш                                 | Причина                                                     |
| ---------------------------------------- | ----------------------------------------------------------- |
| у себе зникло, в інших — ні              | сервер шле `socket.emit` замість `io.emit(DELETE_MESSAGE_SUCCESS, id)` |
| помилка `Message not found`              | повідомлення вже видалив хтось інший                        |
| `Cast to ObjectId failed`                | на сервер прийшов не `_id` (наприклад, весь об'єкт)         |
| нічого не зникає                         | клієнт фільтрує не за тим полем: `prev.filter((m) => m._id !== id)` |

---

## 11. «is typing...» не зникає

**Чому.** Сервер шле лише «друкує», «перестав» не шле. Ховає клієнт таймером.

```js
useEffect(() => {
  let timer;
  const unsubscribe = ws.subscribeToTyping((name) => {
    setTyping(name);
    clearTimeout(timer);                              // скинути попередній відлік
    timer = setTimeout(() => setTyping(null), 2000);  // сховати через 2 с
  });
  return () => {
    unsubscribe();
    clearTimeout(timer);
  };
}, []);
```

---

## 12. Перевірити сокет без браузера

```bash
cd 02-socket/server
node tests/client.js Bob        # кожен введений рядок — нове повідомлення від Bob
```

Відкрий другий термінал з `node tests/client.js Ann` — повідомлення видно в обох і в браузері. Порожній рядок → `ERROR: Message validation failed: body: ...` лише в того, хто відправив.

---

## 13. Команди для перевірки

| Що                                                       | Де / як                                        |
| -------------------------------------------------------- | ---------------------------------------------- |
| сервер живий                                             | `curl localhost:5000/api/messages`             |
| сокети під'єднані                                        | http://localhost:5000/socket.io/?EIO=4&transport=polling |
| хто підключився                                          | термінал 1: `connected: <id>` / `disconnected` |
| які події летять                                         | F12 → Network → `WS` → рядок `socket.io` → Messages |
| помилки клієнта                                          | F12 → Console                                  |
| дані в базі                                              | `docker exec -it mongo-learn mongosh chat` → `db.messages.find()` |

---

## 14. Питання співбесіди

Загальні питання про WebSocket і Socket.io, без прив'язки до проєкту. Відповідай коротко: **що це → для чого → приклад**.

**1. Чим WebSocket відрізняється від HTTP?**

| HTTP                                         | WebSocket                                           |
| -------------------------------------------- | --------------------------------------------------- |
| клієнт питає → сервер відповідає → кінець    | одне з'єднання лишається відкритим                  |
| сервер не може написати першим               | писати може будь-хто і будь-коли                    |
| кожен запит із заголовками                   | після підключення — легкі повідомлення              |
| підходить для CRUD, сторінок, файлів         | підходить для чатів, сповіщень, ігор, біржових котирувань |

**2. Які ще є способи отримувати оновлення з сервера?**

- **Polling** — клієнт питає кожні N секунд. Просто, але багато порожніх запитів.
- **Long polling** — сервер тримає запит, доки не з'являться дані.
- **SSE** (Server-Sent Events) — потік подій лише від сервера до клієнта, поверх HTTP.
- **WebSocket** — двосторонній канал.

**3. Чим Socket.io відрізняється від «чистого» WebSocket?**

Socket.io — бібліотека поверх WebSocket. Вона додає:
- іменовані події: `emit("chat", data)` замість ручного розбору рядків;
- автоматичне перепідключення;
- запасний транспорт (HTTP long polling), якщо WebSocket недоступний;
- кімнати, простори імен, підтвердження (ack), middleware.

Через власний протокол клієнт Socket.io **не** підключиться до звичайного WebSocket-сервера, і навпаки.

**4. Як встановлюється з'єднання?**

Клієнт робить звичайний HTTP-запит із заголовком `Upgrade: websocket`, сервер відповідає `101 Switching Protocols`, і далі той самий TCP-канал працює як WebSocket. Socket.io за замовчуванням спершу підключається через polling, а потім переходить на WebSocket.

**5. Що роблять `emit` і `on`?**

`emit(подія, дані)` надсилає подію. `on(подія, обробник)` підписується на неї. Однаково працюють і на клієнті, і на сервері.

```js
// клієнт
socket.emit("message", { text: "Hi" });
// сервер
socket.on("message", (data) => console.log(data.text));
```

**6. Кому дійде подія: `socket.emit`, `io.emit`, `socket.broadcast.emit`?**

| Виклик                       | Отримувачі                       |
| ---------------------------- | -------------------------------- |
| `socket.emit`                | лише цей клієнт                  |
| `io.emit`                    | усі підключені                   |
| `socket.broadcast.emit`      | усі, крім цього клієнта          |
| `io.to("room1").emit`        | усі в кімнаті                    |
| `socket.to("room1").emit`    | усі в кімнаті, крім цього клієнта |

**7. Що таке кімнати (rooms)?**

Групи сокетів на сервері: чат-кімната, документ, гра. Клієнт про кімнати не знає, приєднує його сервер.

```js
socket.join("room1");
io.to("room1").emit("message", msg);
socket.leave("room1");
```

Кожен сокет автоматично сидить у кімнаті зі своїм `socket.id`, тому особисте повідомлення шлють так: `io.to(id).emit(...)`.

**8. Що таке простори імен (namespaces)?**

Окремі «канали» на одному з'єднанні з різною логікою: `io.of("/admin")`, `io.of("/chat")`. Кожен має свої обробники, кімнати й middleware. Клієнт підключається так: `io("http://host/admin")`.

**9. Що таке acknowledgement (ack)?**

Підтвердження: відповідь на конкретний `emit`, як `return` у HTTP.

```js
// клієнт
socket.emit("create", data, (response) => console.log(response.status));
// сервер
socket.on("create", async (data, callback) => {
  callback({ status: "ok" });
});
```

**10. Як зробити автентифікацію в Socket.io?**

Клієнт передає токен під час підключення, сервер перевіряє його в middleware `io.use`. Без валідного токена з'єднання не відкриється.

```js
const socket = io(URL, { auth: { token } });

io.use((socket, next) => {
  try {
    socket.data.user = jwt.verify(socket.handshake.auth.token, SECRET);
    next();
  } catch {
    next(new Error("Unauthorized"));   // на клієнті — подія connect_error
  }
});
```

**11. Чому з'являється помилка CORS і як її виправити?**

Сторінка відкрита з одного origin (`localhost:5173`), а сокет-сервер на іншому (`localhost:5000`). Origin, з якого дозволено підключатися, вказують в опціях сервера:

```js
new Server(httpServer, { cors: { origin: "http://localhost:5173" } });
```

`app.use(cors())` з Express на Socket.io не діє.

**12. Як запустити Express і Socket.io на одному порту?**

Створити один HTTP-сервер і передати його обом:

```js
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { ... } });
httpServer.listen(5000);     // не app.listen
```

**13. Які є системні події?**

На сервері — `connection` і `disconnect` (з причиною: `transport close`, `client namespace disconnect` тощо). На клієнті — `connect`, `disconnect`, `connect_error`.

**14. Що відбувається, коли зв'язок обривається?**

Клієнт Socket.io сам перепідключається з паузами, що зростають. Після перепідключення `socket.id` **новий**, а кімнати на сервері порожні, тому `join` треба робити знову в обробнику `connection`. Події, надіслані поки з'єднання не було, за замовчуванням губляться.

**15. Як правильно підписуватися на події в React?**

У `useEffect` з відпискою в cleanup. Інакше при кожному монтуванні додається ще один обробник, і повідомлення дублюються.

```js
useEffect(() => {
  const handler = (msg) => setMessages((prev) => [...prev, msg]);
  socket.on("message", handler);
  return () => socket.off("message", handler);
}, []);
```

**16. Де зберігати історію повідомлень?**

У базі даних. Сокет лише доставляє подію тим, хто зараз онлайн. Типова схема: історію віддає REST-запит, нові повідомлення приходять через сокет.

**17. Як масштабувати Socket.io на кілька серверів?**

Клієнти розподіляються між серверами, і `io.emit` на одному не дійде до клієнтів іншого. Потрібні:
- **adapter** (Redis, Mongo), який пересилає події між серверами;
- **sticky sessions** на балансувальнику, бо polling має приходити на той самий сервер.

**18. Що таке `socket.data`?**

Об'єкт для своїх даних про з'єднання. Наприклад, у middleware кладуть туди користувача з токена, а потім читають в обробниках.

**19. Чи можна довіряти даним з `emit`?**

Ні, як і тілу HTTP-запиту. Клієнт може надіслати що завгодно, тож дані треба валідувати, а автора брати з перевіреного токена, а не з `data.author`.

**20. Як обробити помилку в асинхронному обробнику події?**

`try/catch` усередині обробника, а помилку надіслати клієнту подією або через ack. Express `errorHandler` сюди не дістає: без `catch` буде unhandled rejection.

---

## 15. Перевірка знань: задачі

Спершу дай відповідь сам, потім розгорни.

**1. Користувач надіслав повідомлення, і всі його бачать, окрім нього самого. Чому?**

<details><summary>Відповідь</summary>

Сервер шле через `socket.broadcast.emit`, а цей виклик пропускає відправника. Для чату потрібен `io.emit`. `broadcast` підходить для «X друкує...».

</details>

**2. Знайди помилку.**

```js
const app = express();
const io = new Server(app);
app.listen(5000);
```

<details><summary>Відповідь</summary>

`Server` очікує HTTP-сервер, а не Express-додаток. Треба `const httpServer = http.createServer(app); new Server(httpServer, { cors }); httpServer.listen(5000)`.

</details>

**3. Кожне нове повідомлення в React-чаті з'являється двічі. Чому?**

<details><summary>Відповідь</summary>

Підписка `socket.on` у `useEffect` без `socket.off` у cleanup. У dev-режимі StrictMode монтує компонент двічі, тож обробників два. Те саме буде при повторному монтуванні компонента.

</details>

**4. Знайди помилку.**

```js
socket.on("message", async (data) => {
  const msg = await Message.create(data);
  io.emit("message", msg);
});
```

<details><summary>Відповідь</summary>

1. Немає `try/catch`. Невалідні дані дадуть unhandled rejection, і клієнт так і не дізнається про помилку.
2. `Message.create(data)` бере все, що надіслав клієнт: можна підсунути `_id`, `author`, `createdAt`. Треба брати лише потрібні поля: `const { text } = data`.

</details>

**5. Надішли подію лише одному користувачу, знаючи його `socket.id`.**

<details><summary>Відповідь</summary>

```js
io.to(targetSocketId).emit("private", { from: socket.id, text });
```

Кожен сокет автоматично сидить у кімнаті зі своїм id.

</details>

**6. Напиши кімнати: клієнт приєднується до кімнати і пише лише в неї.**

<details><summary>Відповідь</summary>

```js
io.on("connection", (socket) => {
  socket.on("join", (room) => socket.join(room));
  socket.on("message", ({ room, text }) => {
    io.to(room).emit("message", { text, from: socket.id });
  });
});
```

</details>

**7. Клієнт має дізнатися, що повідомлення збережене, або отримати помилку. Напиши через ack.**

<details><summary>Відповідь</summary>

```js
// клієнт
socket.emit("message", { text }, (res) => {
  if (res.error) alert(res.error);
});

// сервер
socket.on("message", async ({ text }, callback) => {
  try {
    const msg = await Message.create({ text });
    io.emit("message:new", msg);
    callback({ ok: true });
  } catch (err) {
    callback({ error: err.message });
  }
});
```

</details>

**8. Підрахуй «онлайн»: усім показувати кількість підключених.**

<details><summary>Відповідь</summary>

```js
io.on("connection", (socket) => {
  io.emit("online", io.engine.clientsCount);
  socket.on("disconnect", () => io.emit("online", io.engine.clientsCount));
});
```

</details>

**9. У консолі браузера `connect_error: Unauthorized`. Які можливі причини?**

<details><summary>Відповідь</summary>

Відмовив серверний `io.use`. Можливі причини:
- токен не передано в `auth`;
- токен прострочений або підписаний іншим секретом;
- сокет підключився ще до логіну (`autoConnect: true`), коли токена ще не було;
- `auth` переданий об'єктом, а не функцією, тому використовується токен, прочитаний ще при створенні сокета.

</details>

**10. Чому після перезапуску сервера користувачі «випали» з кімнат, хоча клієнт перепідключився сам?**

<details><summary>Відповідь</summary>

Кімнати зберігаються в пам'яті сервера і зникають разом із нею. Перепідключений клієнт отримує новий `socket.id` і порожній список кімнат. Тому `join` роблять заново: сервер у `connection` за даними з токена, або клієнт у події `connect`.

</details>

---

## Оновлення

| Дата       | Що додано                              |
| ---------- | -------------------------------------- |
| 2026-11-30 | Перша версія: 13 блоків за `02-socket` |
| 2026-11-30 | Блок 14: 20 питань співбесіди; блок 15: 10 задач для перевірки |
