# English for Developers: Chat (Socket.io)

Англійська з файлів чату `02-socket` (сервер + клієнт) і теми 2 з `МОДУЛЬ-8-ПІДГОТОВКА.md`.

Як працювати:

1. **Словник** — прочитати слово вголос за транскрипцією, знайти його в коді (колонка «Де в коді»).
2. **Теми** — прочитати англійський блок, сказати своїми словами, потім звірити з перекладом нижче.
3. **Фрази для співбесіди** — вивчити напам'ять 2–3 за раз.
4. **Повідомлення про помилки** — їх ти бачиш у терміналі й консолі щодня.

Файл оновлюється разом з кодом чату. Що додано — у розділі «Оновлення» внизу.

---

## Частина 1. Словник

### 1.1 Загальні слова чату

| Word          | Transcription  | Переклад                        | Де в коді                                   |
| ------------- | -------------- | ------------------------------- | ------------------------------------------- |
| chat          | /tʃæt/         | чат, переписка                  | `Chat.jsx`, `<h2>Chat</h2>`                 |
| message       | /ˈmesɪdʒ/      | повідомлення                    | `Message`, `messages`, `getMessages`        |
| author        | /ˈɔːθər/       | автор                           | `author` у моделі й формі                   |
| body          | /ˈbɒdi/        | тіло, текст (повідомлення)      | `body` у моделі й формі                     |
| send          | /send/         | надіслати                       | кнопка `Send`, `handleSend`                 |
| new           | /njuː/         | новий                           | `NEW_MESSAGE`, `onNewMessage`               |
| success       | /səkˈses/      | успіх                           | `NEW_MESSAGE_SUCCESS`                       |
| error         | /ˈerər/        | помилка                         | `NEW_MESSAGE_ERROR`, `setError`             |
| history       | /ˈhɪstəri/     | історія                         | історія повідомлень (`GET /api/messages`)   |
| client        | /ˈklaɪənt/     | клієнт                          | папка `client`, `tests/client.js`           |
| server        | /ˈsɜːrvər/     | сервер                          | папка `server`, `new Server(...)`           |
| real-time     | /ˌrɪəl ˈtaɪm/  | у реальному часі                | тема 2                                      |
| tab           | /tæb/          | вкладка (браузера)              | «відкрий дві вкладки»                       |
| bot           | /bɒt/          | бот                             | `process.argv[2] ?? "Bot"`                  |
| reason        | /ˈriːzn/       | причина                         | `socket.on("disconnect", (reason) => ...)`  |
| payload       | /ˈpeɪləʊd/     | корисні дані (що передаємо)     | `createMessage = (payload) => ...`          |
| data          | /ˈdeɪtə/       | дані                            | `res.data`, `process.stdin.on("data")`      |
| limit         | /ˈlɪmɪt/       | обмеження, ліміт                | `?limit=20`, `.limit(limit)`                |
| reverse       | /rɪˈvɜːrs/     | розвернути (порядок)            | `messages.reverse()`                        |
| sort          | /sɔːrt/        | сортувати                       | `.sort({ createdAt: -1 })`                  |
| prev (previous)| /ˈpriːviəs/   | попередній                      | `setMessages((prev) => [...prev, msg])`     |

### 1.2 Socket.io і мережа

| Word            | Transcription     | Переклад                                  | Де в коді                                     |
| --------------- | ----------------- | ----------------------------------------- | --------------------------------------------- |
| socket          | /ˈsɒkɪt/          | сокет, «розетка» — точка з'єднання        | `socket.js`, `const socket = io(...)`         |
| connection      | /kəˈnekʃn/        | з'єднання, підключення                    | `io.on("connection", ...)`                    |
| connect         | /kəˈnekt/         | підключитися                              | `socket.on("connect")`, `mongoose.connect`    |
| connected       | /kəˈnektɪd/       | підключений                               | `console.log("connected:", socket.id)`        |
| disconnect      | /ˌdɪskəˈnekt/     | відключитися                              | `socket.on("disconnect")`                     |
| event           | /ɪˈvent/          | подія                                     | `SOCKET_EVENTS`                               |
| emit            | /ɪˈmɪt/           | випускати, надсилати (подію)              | `socket.emit(...)`, `io.emit(...)`            |
| on              | /ɒn/              | «при», слухати подію                      | `socket.on(EVENT, handler)`                   |
| off             | /ɒf/              | вимкнути, перестати слухати               | `socket.off(EVENT, handler)`                  |
| subscribe       | /səbˈskraɪb/      | підписатися                               | `subscribeToChat`                             |
| unsubscribe     | /ˌʌnsəbˈskraɪb/   | відписатися                               | функція, яку повертає `subscribeToChat`       |
| broadcast       | /ˈbrɔːdkɑːst/     | транслювати, розсилати всім               | `socket.broadcast.emit`                       |
| room            | /ruːm/            | кімната                                   | `socket.join("room1")`                        |
| reload          | /ˌriːˈləʊd/       | перезавантажити                           | форма без `preventDefault`                    |
| preserve        | /prɪˈzɜːrv/       | зберегти                                  | DevTools → Preserve log                       |
| get in the way  | /ɡet ɪn ðə weɪ/   | заважати                                  | сервер не заважає комітам                     |
| diff            | /dɪf/             | різниця між двома версіями файлу          | ` ```diff `, `git diff`                       |
| added / removed | /ˈædɪd/ /rɪˈmuːvd/ | додано / видалено                        | `+` / `-` у diff                              |
| unchanged       | /ʌnˈtʃeɪndʒd/     | без змін                                  | рядок без позначки                            |
| parenthesis     | /pəˈrenθəsɪs/     | кругла дужка `( )`                        | `io.on(...)`                                  |
| brace           | /breɪs/           | фігурна дужка `{ }`                       | `(socket) => { ... }`                         |
| argument list   | /ˈɑːɡjumənt lɪst/ | список аргументів                         | `missing ) after argument list`               |
| refused         | /rɪˈfjuːzd/       | відхилено                                 | `ECONNREFUSED`                                |
| crashed         | /kræʃt/           | впав (аварійно завершився)                | `[nodemon] app crashed`                       |
| list            | /lɪst/            | список; показати списком                  | `docker ps -a` — list all containers          |
| autocomplete    | /ˈɔːtəʊkəmpliːt/  | автодоповнення                            | підказки редактора                            |
| suggestion      | /səˈdʒestʃən/     | підказка, пропозиція                      | список у VS Code під курсором                 |
| accept          | /əkˈsept/         | прийняти                                  | Enter / Tab на підказці                       |
| pager           | /ˈpeɪdʒər/        | переглядач довгого виводу (сторінками)    | `less`, `(END)` після `git log`               |
| quit            | /kwɪt/            | вийти                                     | `q` у pager                                   |
| copy            | /ˈkɒpi/           | копіювати, копія                          | `cp -r`, `rsync`                              |
| exclude         | /ɪkˈskluːd/       | виключити, пропустити                     | `--exclude node_modules`                      |
| contents        | /ˈkɒntents/       | вміст                                     | `02-socket/` — вміст папки                    |
| restore         | /rɪˈstɔːr/        | відновити                                 | `npm install` відновлює `node_modules`        |
| extension       | /ɪkˈstenʃn/       | розширення файлу                          | `.yaml`, `.js`, `.conf`                       |
| by default      | /baɪ dɪˈfɔːlt/    | за замовчуванням                          | `docker build` шукає `Dockerfile`             |
| service         | /ˈsɜːrvɪs/        | сервіс (контейнер у Compose)              | `services: mongo:`                            |
| parent folder   | /ˈpeərənt ˈfəʊldər/ | батьківська папка                       | Compose шукає файл і там                      |
| role            | /rəʊl/            | роль                                      | `role: "admin"`                               |
| visitor         | /ˈvɪzɪtər/        | відвідувач                                | `ROLES.VISITOR`                               |
| allowed         | /əˈlaʊd/          | дозволений                                | `enum` — дозволені значення                   |
| enum (enumeration) | /ˈiːnʌm/       | перелік дозволених значень                | `enum: ["admin", "visitor"]`                  |
| login           | /ˈlɒɡɪn/          | вхід (у систему)                          | `POST /api/auth/login` (далі)                 |
| fetch           | /fetʃ/            | забрати, завантажити (без змін у файлах)  | `git fetch`                                   |
| behind / ahead  | /bɪˈhaɪnd/ /əˈhed/ | позаду / попереду                        | `[behind 2]`, `[ahead 1]`                     |
| switch          | /swɪtʃ/           | перемкнути                                | `git switch dev`                              |
| stash           | /stæʃ/            | сховати (на час)                          | `git stash`, `git stash pop`                  |
| overwrite       | /ˌəʊvərˈraɪt/     | перезаписати                              | `would be overwritten by checkout`            |
| abort           | /əˈbɔːrt/         | перервати, скасувати                      | `Aborting`                                    |
| shift           | /ʃɪft/            | зсуватися                                 | номери `stash@{N}` після `pop`                |
| nested          | /ˈnestɪd/         | вкладений                                 | `router.use("/messages", messageRouter)`      |
| provide         | /prəˈvaɪd/        | надавати                                  | `does not provide an export named ...`        |
| named export    | /neɪmd ˈekspɔːrt/ | іменований експорт                        | `export const getMessages`                    |
| destructure     | /dɪˈstrʌktʃər/    | деструктуризувати, «розпакувати»          | `const [messages, setMessages] = useState([])` |
| instance        | /ˈɪnstəns/        | екземпляр                                 | `axios.create(...)` → `apiInstance`           |
| namespace       | /ˈneɪmspeɪs/      | простір імен                              | `export * as http from './http'`              |
| persistent      | /pərˈsɪstənt/     | постійний, довготривалий                  | з'єднання Socket.io                           |
| branch          | /brɑːntʃ/         | гілка                                     | `git switch -c webSocket_io`                  |
| commit          | /kəˈmɪt/          | коміт, зафіксувати зміни                  | `git commit -m "..."`                         |
| stage           | /steɪdʒ/          | додати зміни до наступного коміту         | `git add .`                                   |
| snapshot        | /ˈsnæpʃɒt/        | знімок                                    | коміт = знімок файлів                         |
| merge           | /mɜːrdʒ/          | злити (гілки)                             | `git merge --no-ff webSocket_io`              |
| conflict        | /ˈkɒnflɪkt/       | конфлікт                                  | `CONFLICT (content): Merge conflict in ...`   |
| untracked       | /ʌnˈtrækt/        | не відстежується (git)                    | `??` у `git status`                           |
| remove          | /rɪˈmuːv/         | видалити                                  | `rm -rf`, `git rm -r`                         |
| move            | /muːv/            | перемістити (і перейменувати)             | `mv`, `git mv`                                |
| misspelled      | /ˌmɪsˈspeld/      | написаний з помилкою                      | `maxLangth`, `headersSend`                    |
| not defined     | /nɒt dɪˈfaɪnd/    | не оголошено                              | `ReferenceError: Socket is not defined`       |
| image           | /ˈɪmɪdʒ/          | образ (шаблон для контейнера)             | `mongo:8`                                     |
| container       | /kənˈteɪnər/      | контейнер (запущений образ)               | `mongo-learn`                                 |
| exited          | /ˈeksɪtɪd/        | завершився, зупинений                     | `docker ps -a` → `Exited (0)`                 |
| upstream        | /ˈʌpstriːm/       | віддалена гілка, з якою пов'язана локальна | `git push -u origin <branch>`                 |
| rename          | /ˌriːˈneɪm/       | перейменувати                             | `git branch -m old new`                       |
| typo            | /ˈtaɪpəʊ/         | одруківка                                 | `"conection"` замість `"connection"`          |
| silently        | /ˈsaɪləntli/      | мовчки, без помилки                       | обробник мовчки не спрацьовує                 |
| built-in        | /ˌbɪltˈɪn/        | вбудований                                | подія `connection`                            |
| join            | /dʒɔɪn/           | приєднатися                               | `socket.join(room)`                           |
| leave           | /liːv/            | вийти, покинути                           | `socket.leave(room)`                          |
| acknowledgement (ack) | /əkˈnɒlɪdʒmənt/ | підтвердження (отримання)           | `socket.emit(ev, data, (res) => ...)`         |
| handshake       | /ˈhændʃeɪk/       | рукостискання (початок з'єднання)         | `socket.handshake`, фрейм `0{"sid":...}`      |
| upgrade         | /ˈʌpɡreɪd/        | оновлення, перехід (HTTP → WebSocket)     | заголовок `Upgrade: websocket`                |
| polling         | /ˈpəʊlɪŋ/         | опитування (регулярні запити)             | `transport=polling`                           |
| transport       | /ˈtrænspɔːrt/     | транспорт, спосіб передачі                | `transport close`, `transport=websocket`      |
| frame           | /freɪm/           | кадр, фрейм (шматок даних у WS)           | DevTools → WS → Messages                      |
| origin          | /ˈɒrɪdʒɪn/        | джерело (протокол + домен + порт)         | `cors: { origin: "http://localhost:5173" }`   |
| port            | /pɔːrt/           | порт                                      | `PORT`, `5000`, `5173`                        |
| listen          | /ˈlɪsn/           | слухати                                   | `httpServer.listen(PORT)`                     |
| request (req)   | /rɪˈkwest/        | запит                                     | `(req, res, next)`                            |
| response (res)  | /rɪˈspɒns/        | відповідь                                 | `res.json(...)`, `res.status(...)`            |
| header          | /ˈhedər/          | заголовок                                 | `res.headersSent`                             |
| reconnect       | /ˌriːkəˈnekt/     | перепідключитися                          | автоперепідключення Socket.io                 |
| fallback        | /ˈfɔːlbæk/        | запасний варіант                          | long polling як fallback                      |

### 1.3 Сервер: Express, Mongoose, помилки

| Word           | Transcription    | Переклад                                  | Де в коді                                       |
| -------------- | ---------------- | ----------------------------------------- | ----------------------------------------------- |
| require        | /rɪˈkwaɪər/      | вимагати, підключити (модуль)             | `require("express")`                            |
| module         | /ˈmɒdjuːl/       | модуль                                    | `module.exports`                                |
| export         | /ˈekspɔːrt/      | експортувати                              | `module.exports = app`                          |
| router         | /ˈruːtər/        | маршрутизатор                             | `Router()`, `messageRouter`                     |
| route          | /ruːt/           | маршрут                                   | `routes/`                                       |
| controller     | /kənˈtrəʊlər/    | контролер (обробник запитів)              | `messageController`                             |
| middleware     | /ˈmɪdlweər/      | проміжний обробник                        | `middleware/`, `app.use(...)`                   |
| handler        | /ˈhændlər/       | обробник                                  | `errorHandler`, `mongooseErrorHandler`          |
| init (initialize) | /ɪˈnɪʃəlaɪz/  | ініціалізувати, запустити                 | `initSocket(httpServer)`                        |
| create         | /kriˈeɪt/        | створити                                  | `http.createServer`, `Message.create`           |
| find           | /faɪnd/          | знайти                                    | `Message.find()`                                |
| get all        | /ɡet ɔːl/        | отримати всі                              | `getAll`                                        |
| schema         | /ˈskiːmə/        | схема (опис структури)                    | `new Schema({...})`                             |
| model          | /ˈmɒdl/          | модель                                    | `model("Message", messageSchema)`               |
| required       | /rɪˈkwaɪərd/     | обов'язковий                              | `required: true`                                |
| trim           | /trɪm/           | обрізати (пробіли з країв)                | `trim: true`, `body.trim()`                     |
| min length     | /mɪn leŋθ/       | мінімальна довжина                        | `minLength: 2`                                  |
| max length     | /mæks leŋθ/      | максимальна довжина                       | `maxLength: 500`                                |
| timestamps     | /ˈtaɪmstæmps/    | позначки часу                             | `{ timestamps: true }` → `createdAt`, `updatedAt` |
| created at     | /kriˈeɪtɪd æt/   | створено о                                | `createdAt`                                     |
| updated at     | /ʌpˈdeɪtɪd æt/   | оновлено о                                | `updatedAt`                                     |
| validation     | /ˌvælɪˈdeɪʃn/    | перевірка (даних)                         | `ValidationError`                               |
| cast           | /kɑːst/          | перетворити тип                           | `CastError` (невалідний `_id`)                  |
| invalid        | /ɪnˈvælɪd/       | недійсний                                 | `` `Invalid ${err.path}` ``                     |
| already exists | /ɔːlˈredi ɪɡˈzɪsts/ | уже існує                              | `title: "Already exists"`                       |
| status         | /ˈsteɪtəs/       | статус, стан                              | `res.status(422)`                               |
| unable         | /ʌnˈeɪbl/        | не в змозі                                | `"Unable to start server"`                      |
| environment    | /ɪnˈvaɪrənmənt/  | оточення, середовище                      | `process.env`                                   |
| exit code      | /ˈeksɪt kəʊd/    | код завершення                            | `process.exitCode = 1`                          |
| argument (argv)| /ˈɑːrɡjumənt/    | аргумент                                  | `process.argv[2]`                               |
| buffer (buf)   | /ˈbʌfər/         | буфер (сирі байти)                        | `(buf) => buf.toString()`                       |
| dependencies   | /dɪˈpendənsiz/   | залежності                                | `dependencies`, `devDependencies`               |
| script         | /skrɪpt/         | скрипт                                    | `"scripts": { "dev": ... }`                     |
| created        | /kriˈeɪtɪd/      | створено                                  | `201 Created`, `res.status(201)`                |
| no content     | /nəʊ ˈkɒntent/   | немає вмісту                              | `204 No Content`, `res.sendStatus(204)`         |
| timeout        | /ˈtaɪmaʊt/       | час очікування вийшов                     | запит без `res.json` висить до timeout          |
| property       | /ˈprɒpərti/      | властивість                               | `module.exports.X` додає властивість            |
| reassign       | /ˌriːəˈsaɪn/     | перепризначити                            | `exports = X` лише перепризначає змінну         |
| mount          | /maʊnt/          | змонтувати, підключити (роутер на шлях)   | `router.use("/messages", messageRouter)`        |
| ignore         | /ɪɡˈnɔːr/        | ігнорувати                                | `.gitignore`, `git check-ignore`                |
| track          | /træk/           | відстежувати                              | файли, які git уже відстежує                    |
| pattern        | /ˈpætərn/        | шаблон                                    | `node_modules/` у `.gitignore`                  |

### 1.4 Клієнт: React

| Word            | Transcription     | Переклад                                  | Де в коді                                      |
| --------------- | ----------------- | ----------------------------------------- | ---------------------------------------------- |
| state           | /steɪt/           | стан                                      | `useState`                                     |
| effect          | /ɪˈfekt/          | ефект (побічна дія)                       | `useEffect`                                    |
| cleanup         | /ˈkliːnʌp/        | прибирання                                | `return () => {...}` в `useEffect`             |
| render          | /ˈrendər/         | відмалювати                               | `createRoot(...).render(...)`                  |
| root            | /ruːt/            | корінь                                    | `<div id="root">`, `createRoot`                |
| strict mode     | /strɪkt məʊd/     | суворий режим                             | `<StrictMode>`                                 |
| prevent default | /prɪˈvent dɪˈfɔːlt/ | скасувати стандартну дію               | `e.preventDefault()`                           |
| submit          | /səbˈmɪt/         | надіслати (форму)                         | `onSubmit`, `type="submit"`                    |
| placeholder     | /ˈpleɪshəʊldər/   | підказка в полі                           | `placeholder="ім'я"`                           |
| value           | /ˈvæljuː/         | значення                                  | `value={author}`                               |
| key             | /kiː/             | ключ                                      | `key={m._id}`                                  |
| styles          | /staɪlz/          | стилі                                     | `Chat.module.css`, `styles.chat`               |
| stale closure   | /steɪl ˈkləʊʒər/  | застаріле замикання                       | причина `prev => [...prev, m]`                 |
| base URL        | /beɪs juː ɑːr el/ | базова адреса                             | `axios.create({ baseURL })`                    |
| preview         | /ˈpriːvjuː/       | попередній перегляд                       | `"preview": "vite preview"`                    |
| build           | /bɪld/            | збірка                                    | `"build": "vite build"`                        |
| lint            | /lɪnt/            | перевірка коду лінтером                   | `"lint": "oxlint"`                             |

---

## Частина 2. Теми: англійською, переклад нижче

### 2.1 What is a real-time chat?

A real-time chat shows new messages to every open tab immediately, without reloading the page.

> Чат у реальному часі показує нові повідомлення в усіх відкритих вкладках одразу, без перезавантаження сторінки.

Our chat stores messages in MongoDB. The history comes over HTTP, new messages come over Socket.io.

> Наш чат зберігає повідомлення в MongoDB. Історія приходить через HTTP, нові повідомлення — через Socket.io.

### 2.2 HTTP vs WebSocket

In HTTP, the client always starts: it sends a request and waits for a response. The server cannot send data on its own.

> У HTTP завжди починає клієнт: надсилає запит і чекає на відповідь. Сервер не може надіслати дані сам.

WebSocket keeps one open connection. Both sides can send data at any time.

> WebSocket тримає одне відкрите з'єднання. Обидві сторони можуть надсилати дані будь-коли.

The connection starts as a normal HTTP request with the header `Upgrade: websocket`. The server answers `101 Switching Protocols`.

> З'єднання починається як звичайний HTTP-запит із заголовком `Upgrade: websocket`. Сервер відповідає `101 Switching Protocols`.

### 2.3 What Socket.io adds

Socket.io is a library on top of WebSocket. It adds named events, automatic reconnection, rooms and acknowledgements.

> Socket.io — бібліотека поверх WebSocket. Вона додає іменовані події, автоматичне перепідключення, кімнати й підтвердження.

If WebSocket is blocked, Socket.io falls back to HTTP long polling.

> Якщо WebSocket заблоковано, Socket.io переходить на запасний варіант — HTTP long polling.

A native `WebSocket` cannot connect to a Socket.io server, because the protocols are different.

> Нативний `WebSocket` не може підключитися до Socket.io-сервера, бо протоколи різні.

### 2.4 emit, on, off

`emit` sends an event. `on` listens for an event. `off` stops listening.

> `emit` надсилає подію. `on` слухає подію. `off` перестає слухати.

```js
socket.emit("NEW_MESSAGE", { author, body }); // send
socket.on("NEW_MESSAGE_SUCCESS", onNewMessage); // listen
socket.off("NEW_MESSAGE_SUCCESS", onNewMessage); // stop listening
```

You must pass the same function to `off` that you passed to `on`.

> В `off` треба передати ту саму функцію, яку передали в `on`.

### 2.5 Who receives the event?

`socket.emit` sends to this client only. `io.emit` sends to everyone, including the sender.

> `socket.emit` надсилає лише цьому клієнту. `io.emit` надсилає всім, разом з відправником.

`socket.broadcast.emit` sends to everyone except the sender.

> `socket.broadcast.emit` надсилає всім, крім відправника.

In our chat, a new message goes to everyone (`io.emit`), and an error goes only to the sender (`socket.emit`).

> У нашому чаті нове повідомлення йде всім (`io.emit`), а помилка — лише відправнику (`socket.emit`).

### 2.6 Rooms

A room is a group of sockets on the server. The client does not know about rooms; the server adds it.

> Кімната — група сокетів на сервері. Клієнт про кімнати не знає, його додає сервер.

```js
socket.join("js");
io.to("js").emit("NEW_MESSAGE_SUCCESS", message);
```

Every socket is automatically in a room with its own id.

> Кожен сокет автоматично перебуває в кімнаті зі своїм id.

### 2.7 Acknowledgement

An acknowledgement is a callback passed as the last argument of `emit`. The other side calls it to reply to this exact event.

> Підтвердження (ack) — це callback, переданий останнім аргументом `emit`. Інша сторона викликає його, щоб відповісти саме на цю подію.

It works like a response in HTTP: you know if your message was saved or not.

> Це працює як відповідь у HTTP: ти знаєш, збереглося твоє повідомлення чи ні.

### 2.8 Socket.io with Express

Socket.io needs a Node HTTP server, not an Express app. So we create the server explicitly.

> Socket.io потрібен HTTP-сервер Node, а не Express-додаток. Тому сервер створюємо явно.

```js
const httpServer = http.createServer(app);
initSocket(httpServer);
httpServer.listen(PORT);
```

If you call `app.listen` instead, Express creates a second server without sockets.

> Якщо замість цього викликати `app.listen`, Express створить другий сервер, без сокетів.

### 2.9 CORS

The browser blocks requests to another origin. An origin is protocol, domain and port together.

> Браузер блокує запити на інший origin. Origin — це протокол, домен і порт разом.

Our client runs on port 5173 and the server on port 5000, so they are different origins.

> Наш клієнт працює на порту 5173, а сервер — на 5000, тому це різні origin.

For REST we use the `cors` package. For Socket.io we set `cors` in the `Server` options.

> Для REST використовуємо пакет `cors`. Для Socket.io задаємо `cors` в опціях `Server`.

CORS is a browser rule. A Node client is not affected.

> CORS — правило браузера. Node-клієнта воно не стосується.

### 2.10 The Message model

The schema describes the fields: `author` and `body`. Both are required strings.

> Схема описує поля: `author` і `body`. Обидва — обов'язкові рядки.

`trim` removes spaces at the start and the end. `minLength` and `maxLength` limit the length.

> `trim` прибирає пробіли на початку й у кінці. `minLength` і `maxLength` обмежують довжину.

`timestamps: true` adds `createdAt` and `updatedAt` automatically.

> `timestamps: true` автоматично додає `createdAt` і `updatedAt`.

### 2.11 Message history over REST

The client asks for the history once, with `GET /api/messages?limit=20`.

> Клієнт один раз просить історію через `GET /api/messages?limit=20`.

The server sorts by `createdAt` descending, takes the last twenty and reverses them, so the oldest message comes first.

> Сервер сортує за `createdAt` за спаданням, бере останні двадцять і розвертає, тож найстаріше повідомлення йде першим.

### 2.12 Error handling

An error inside a socket handler does not go to the Express error handler. So every async socket handler needs `try/catch`.

> Помилка в обробнику сокета не потрапляє в Express error handler. Тому кожному async-обробнику сокета потрібен `try/catch`.

A validation error returns status 422, an invalid id returns 400, a duplicate returns 409.

> Помилка валідації повертає статус 422, невалідний id — 400, дублікат — 409.

### 2.13 Subscribing in React

We subscribe inside `useEffect` and return a cleanup function that unsubscribes.

> Підписуємось усередині `useEffect` і повертаємо функцію очищення, яка відписує.

In development, Strict Mode runs the effect twice. Without cleanup, every message would appear twice.

> У режимі розробки Strict Mode запускає ефект двічі. Без очищення кожне повідомлення з'являлося б двічі.

The socket is created once, outside the component, in `api/ws.js`.

> Сокет створюється один раз, поза компонентом, у `api/ws.js`.

### 2.14 Stale closure

An effect with an empty dependency array runs once. Inside it, `messages` is always the initial empty array.

> Ефект із порожнім масивом залежностей запускається один раз. Усередині нього `messages` — завжди початковий порожній масив.

So we use the updater function: `setMessages((prev) => [...prev, msg])`. `prev` is always the latest state.

> Тому використовуємо функцію-оновлювач: `setMessages((prev) => [...prev, msg])`. `prev` — завжди найсвіжіший стан.

### 2.15 We do not add our own message

The sender does not add the message to the state. The server sends it to everyone with `io.emit`, including the sender.

> Відправник не додає повідомлення в стан сам. Сервер надсилає його всім через `io.emit`, разом з відправником.

If we added it locally too, the sender would see it twice.

> Якби ми додали його ще й локально, відправник побачив би його двічі.

### 2.16 Testing without a browser

`tests/client.js` is a terminal client. Every line you type becomes a new message.

> `tests/client.js` — клієнт для терміналу. Кожен введений рядок стає новим повідомленням.

Run it in two terminals with different names and you will see the messages in both.

> Запусти його у двох терміналах з різними іменами — і побачиш повідомлення в обох.

### 2.17 Frames in DevTools

In DevTools, open Network, filter WS, and choose the Messages tab.

> У DevTools відкрий Network, фільтр WS, і вибери вкладку Messages.

`42` means an Engine.io message (4) that carries a Socket.io event (2). `2` and `3` are ping and pong.

> `42` означає повідомлення Engine.io (4), яке несе подію Socket.io (2). `2` і `3` — ping і pong.

### 2.18 `res.json` or `res.status(200).json`?

`res.json(data)` already sends status 200. Writing `res.status(200).json(data)` does the same thing, it is just longer.

> `res.json(data)` уже надсилає статус 200. `res.status(200).json(data)` робить те саме, просто довше.

You need `status()` only when the code is not 200.

> `status()` потрібен лише тоді, коли код не 200.

```js
res.json(messages);                  // 200 OK — read
res.status(201).json(createdUser);   // 201 Created — new resource
res.sendStatus(204);                 // 204 No Content — deleted, no body
res.status(422).json({ errors });    // 422 — validation failed
```

After a successful POST, the REST convention is 201 Created, not 200.

> Після успішного POST за домовленістю REST повертають 201 Created, а не 200.

The order matters: first `status`, then `json`. `res.json(data).status(201)` has no effect, because the response is already sent.

> Порядок важливий: спершу `status`, потім `json`. `res.json(data).status(201)` нічого не змінить, бо відповідь уже надіслана.

`res.status(201)` alone sends nothing. The request hangs until it times out.

> `res.status(201)` сам по собі нічого не надсилає. Запит висить, поки не спливе таймаут.

### 2.19 `module.exports = X` or `module.exports.X = X`?

`module.exports = CONSTANTS` exports the object itself. `require` returns `{ SOCKET_EVENTS }`.

> `module.exports = CONSTANTS` експортує сам об'єкт. `require` повертає `{ SOCKET_EVENTS }`.

`module.exports.CONSTANTS = CONSTANTS` adds a property. `require` returns `{ CONSTANTS: { SOCKET_EVENTS } }` — one extra level.

> `module.exports.CONSTANTS = CONSTANTS` додає властивість. `require` повертає `{ CONSTANTS: { SOCKET_EVENTS } }` — на один рівень більше.

```js
module.exports = CONSTANTS;
const { SOCKET_EVENTS } = require("./constants"); // works

module.exports.CONSTANTS = CONSTANTS;
const { SOCKET_EVENTS } = require("./constants"); // undefined!
```

Use `module.exports = X` for one thing. Use `module.exports.a = ...` for several separate things, like controller functions.

> `module.exports = X` — коли експортуєш одну річ. `module.exports.a = ...` — коли кілька окремих, як функції контролера.

`exports = X` without `module.` does not work. It only reassigns a local variable; `require` still returns the empty `module.exports`.

> `exports = X` без `module.` не працює. Це лише перезаписує локальну змінну; `require` і далі повертає порожній `module.exports`.

### 2.20 `index.js` in a folder

When you `require` a folder, Node looks for `index.js` inside it.

> Коли робиш `require` папки, Node шукає в ній `index.js`.

```js
require("../models"); // = require("../models/index.js")
```

`models/index.js` collects all models into one object. A controller imports what it needs in one line.

> `models/index.js` збирає всі моделі в один об'єкт. Контролер імпортує потрібне одним рядком.

```js
// models/index.js
module.exports.Message = require("./messageModel");

// controller
const { Message } = require("../models");
```

If you rename a model file, you change only `index.js`, not every controller.

> Якщо перейменуєш файл моделі, правиш лише `index.js`, а не кожен контролер.

`routes/index.js` is different: it is the main router. It mounts sub-routers on paths and exports one function.

> `routes/index.js` інший: це головний роутер. Він монтує під-роутери на шляхи й експортує одну функцію.

An empty `index.js` returns `{}`. Then `const { Message } = require("../models")` is `undefined`, and the error appears only on the first request.

> Порожній `index.js` повертає `{}`. Тоді `const { Message } = require("../models")` — це `undefined`, і помилка з'явиться лише при першому запиті.

### 2.21 Why `git check-ignore` if there is `.gitignore`?

`.gitignore` is the rule. `git check-ignore -v <path>` checks that the rule really applies to this path.

> `.gitignore` — це правило. `git check-ignore -v <шлях>` перевіряє, що правило справді діє на цей шлях.

```bash
git check-ignore -v 02-socket/server/node_modules
# .gitignore:1:node_modules/   02-socket/server/node_modules
```

It shows which file and which line ignore the path. Empty output means the path is not ignored.

> Команда показує, який файл і який рядок ігнорують шлях. Порожній вивід означає, що шлях не ігнорується.

Common reasons: `.gitignore` is in the wrong folder, the pattern starts with `/`, or the files were committed before.

> Типові причини: `.gitignore` не в тій папці, шаблон починається з `/`, або файли вже закомітили раніше.

`.gitignore` does not affect files that git already tracks.

> `.gitignore` не впливає на файли, які git уже відстежує.

---

### 2.22 A typo in an event name: `"conection"`

Socket.io does not check event names. If you write `"conection"` instead of `"connection"`, the server just waits for an event that never comes.

> Socket.io не перевіряє назви подій. Якщо написати `"conection"` замість `"connection"`, сервер просто чекає подію, яка ніколи не настане.

```js
io.on("conection", (socket) => { ... }); // ❌ typo, the handler never runs
io.on("connection", (socket) => { ... }); // ✅
```

There is no error in the terminal. The client connects, but messages are not saved and nothing comes back.

> У терміналі немає помилки. Клієнт підключається, але повідомлення не зберігаються і нічого не повертається.

How to find it: add `console.log("connected:", socket.id)` inside the handler. If the log does not appear, the problem is in the event name.

> Як знайти: додай `console.log("connected:", socket.id)` всередині обробника. Якщо лог не з'являється, проблема в назві події.

Built-in events (`connection`, `disconnect`, `connect`) are plain strings. Custom events are safer to keep in constants.

> Вбудовані події (`connection`, `disconnect`, `connect`) — звичайні рядки. Власні події безпечніше тримати в константах.

---

### 2.23 No upstream branch and renaming a branch

`git push` fails with "has no upstream branch" when the branch is new and git does not know where to push it. The first push needs `-u`.

> `git push` падає з "has no upstream branch", коли гілка нова і git не знає, куди її пушити. Перший пуш потребує `-u`.

```bash
git push -u origin webSocket_io   # first time: links the local branch to origin
git push                          # after that
```

To fix a typo in a branch name, rename it with `git branch -m`. The new name must not be taken by another branch.

> Щоб виправити одруківку в назві гілки, перейменуй її через `git branch -m`. Нова назва не має бути зайнята іншою гілкою.

```bash
git branch -m wenSocket_io webSocket_io
# fatal: a branch named 'webSocket_io' already exists  -> delete or rename the old one first
```

---

### 2.24 Docker without a Dockerfile

You don't need a Dockerfile to run MongoDB. A Dockerfile builds your own image. MongoDB already has a ready image on Docker Hub: `mongo:8`.

> Щоб запустити MongoDB, Dockerfile не потрібен. Dockerfile збирає твій власний образ. Для MongoDB вже є готовий образ на Docker Hub: `mongo:8`.

```bash
docker run -d --name mongo-learn -p 27018:27017 mongo:8   # once: create and start
docker start mongo-learn                                  # every next time
```

The container lives in Docker, not in the project folder. It stays after a reboot, but it is stopped (`Exited`).

> Контейнер живе в Docker, а не в папці проєкту. Він лишається після перезавантаження, але зупинений (`Exited`).

The Node server runs on your computer and connects to `localhost:27018`, the port published by the container.

> Node-сервер працює на твоєму комп'ютері й підключається до `localhost:27018` — порту, який відкрив контейнер.

---

### 2.25 Loud bugs and silent bugs

Some typos crash the app at once: `new Socket(...)` gives `ReferenceError: Socket is not defined`. They are easy to find, because the terminal shows the file and the line.

> Деякі одруківки одразу кладуть застосунок: `new Socket(...)` дає `ReferenceError: Socket is not defined`. Їх легко знайти, бо термінал показує файл і рядок.

Other typos are silent. Mongoose ignores an unknown option like `maxLangth`, so the limit just doesn't work.

> Інші одруківки тихі. Mongoose ігнорує невідому опцію на кшталт `maxLangth`, тому обмеження просто не працює.

```js
body: { type: String, maxLangth: 500 }  // ❌ no error, no limit
body: { type: String, maxLength: 500 }  // ✅
```

Silent bugs are found only by testing: send a value that must fail and check that it really fails.

> Тихі баги знаходять лише тестуванням: надішли значення, яке має не пройти, і перевір, що воно справді не проходить.

---

### 2.26 Delete or rename a folder

If git does not track the folder yet (`??` in `git status`), use plain shell commands. Git has nothing to change.

> Якщо git ще не відстежує папку (`??` у `git status`), використовуй звичайні команди терміналу. Git тут нічого не змінює.

```bash
rm -rf 02-socket/clkient                 # delete the folder with everything inside
mv 02-socket/clkient 02-socket/client    # rename (move) the folder
```

If the folder is already committed, use the git versions, so the change goes into the next commit.

> Якщо папку вже закомітили, використовуй git-версії, щоб зміна потрапила в наступний коміт.

```bash
git rm -r 02-socket/clkient
git mv 02-socket/clkient 02-socket/client
```

`rm -rf` does not ask and does not use the trash. Check the path before you press Enter.

> `rm -rf` не питає і не кладе в кошик. Перевір шлях, перш ніж натиснути Enter.

---

### 2.27 The git workflow in short

I work in a topic branch created from `dev`. I commit small steps and push them. When the topic is finished, I merge it into `dev` with `--no-ff`.

> Я працюю в гілці теми, створеній від `dev`. Комічу маленькими кроками й пушу їх. Коли тема закінчена, зливаю її в `dev` з `--no-ff`.

`git add` stages changes, `git commit` saves a snapshot locally, `git push` sends commits to GitHub.

> `git add` додає зміни до наступного коміту, `git commit` зберігає знімок локально, `git push` надсилає коміти на GitHub.

A merge conflict means both branches changed the same lines. I choose the right version, then `git add` and `git commit`.

> Конфлікт злиття означає, що обидві гілки змінили ті самі рядки. Я вибираю правильну версію, потім `git add` і `git commit`.

---

### 2.28 `http.js`, `ws.js` and `index.js` in `api/`

`http.js` talks to the server over REST with axios. The client asks, the server answers once, and the connection is closed.

> `http.js` спілкується із сервером через REST за допомогою axios. Клієнт питає, сервер один раз відповідає, і з'єднання закривається.

`ws.js` keeps one open connection with Socket.io. The server can send data at any moment, without a request.

> `ws.js` тримає одне відкрите з'єднання через Socket.io. Сервер може надіслати дані будь-коли, без запиту.

`index.js` collects both files into namespaces: `http.getEvents()`, `ws.something()`.

> `index.js` збирає обидва файли в простори імен: `http.getEvents()`, `ws.something()`.

```js
export * as http from './http';  // all exports of http.js as one object
import { http } from '../../api';
await http.getEvents();
```

REST uses `/api` in the URL. Socket.io connects to the server root on the same port, and its own path is `/socket.io`.

> REST використовує `/api` в адресі. Socket.io підключається до кореня сервера на тому ж порту, а його власний шлях — `/socket.io`.

---

### 2.29 "does not provide an export named ..."

The browser says the file has no export with this name. The name in `import { ... }` must match the name after `export const` exactly, letter by letter.

> Браузер каже, що у файлі немає експорту з такою назвою. Назва в `import { ... }` має точно, літера в літеру, збігатися з назвою після `export const`.

```js
export const getMessages = ...            // api/messages.js
import { getMessage } from "./api/messages";  // ❌ no "s"
import { getMessages } from "./api/messages"; // ✅
```

`useState` returns an array, so you destructure it with square brackets. Curly braces take properties by name, and an array has no `messages` property.

> `useState` повертає масив, тому деструктуризують його квадратними дужками. Фігурні дужки беруть властивості за назвою, а в масиву немає властивості `messages`.

```js
const { messages, setMessages } = useState([]); // ❌ both undefined
const [messages, setMessages] = useState([]);   // ✅
```

---

### 2.30 404 because of `router.get` instead of `router.use`

A nested router is mounted with `use`. `use` cuts the matched part of the path, so the inner router sees `/`.

> Вкладений роутер підключають через `use`. `use` відрізає частину шляху, яка збіглася, тому внутрішній роутер бачить `/`.

```js
router.get("/messages", messageRouter); // ❌ inner router sees "/messages" → 404
router.use("/messages", messageRouter); // ✅ inner router sees "/"
```

`get` is for a handler of one route. `use` is for middleware and routers.

> `get` — для обробника одного маршруту. `use` — для middleware і роутерів.

If `GET /` works but `GET /api/messages` returns 404, the server is fine, and the problem is in the routes.

> Якщо `GET /` працює, а `GET /api/messages` повертає 404, сервер у порядку, а проблема в маршрутах.

---

### 2.31 The message is not saved: `e.preventDefault()`

By default, a form submit reloads the page. `e.preventDefault()` stops the reload, so React can send the data itself.

> За замовчуванням відправка форми перезавантажує сторінку. `e.preventDefault()` зупиняє перезавантаження, щоб React сам відправив дані.

```js
const handleSend = (e) => {
  e.defaultDefault();   // ❌ TypeError: e.defaultDefault is not a function
  e.preventDefault();   // ✅
  ...
};
```

If the first line throws, the code after it never runs: `emit` is not called, and the page reloads. The error flashes in the console and disappears.

> Якщо перший рядок кидає помилку, код після нього не виконується: `emit` не викликається, а сторінка перезавантажується. Помилка блимає в консолі й зникає.

Tip: turn on "Preserve log" in DevTools, so the console is not cleared after a reload.

> Порада: увімкни "Preserve log" у DevTools, щоб консоль не очищалась після перезавантаження.

---

### 2.32 Do I stop the server before a commit?

No. `git add`, `git commit` and `git push` only read files, so a running server does not get in the way.

> Ні. `git add`, `git commit` і `git push` лише читають файли, тому запущений сервер не заважає.

Stop it before `git switch`, `merge` or `pull`. These commands change files on disk, and nodemon or Vite may restart in the middle and crash.

> Зупини його перед `git switch`, `merge` або `pull`. Ці команди змінюють файли на диску, і nodemon чи Vite можуть перезапуститись посередині й упасти.

---

### 2.33 Reading a diff: `+` and `-`

A diff shows what changed in a file. A line with `+` is added, a line with `-` is removed, and a line without a mark stays the same.

> Diff показує, що змінилося у файлі. Рядок з `+` додано, рядок з `-` видалено, а рядок без позначки лишається без змін.

```diff
   io.on("connection", (socket) => {
     console.log("connected:", socket.id);
+    io.emit(ONLINE_COUNT, io.engine.clientsCount);
```

You don't copy the marks into the file. They only show where to type.

> Самі позначки у файл не копіюють. Вони лише показують, де писати.

`git diff` shows your own changes in the same format.

> `git diff` показує твої власні зміни в такому самому форматі.

---

### 2.34 `SyntaxError: missing ) after argument list`

Every opening bracket needs a closing one. `io.on(` opens a parenthesis, and the callback `{` opens a brace. At the end you need both: `});`.

> Кожна відкрита дужка потребує закритої. `io.on(` відкриває круглу дужку, а callback `{` — фігурну. Наприкінці потрібні обидві: `});`.

```js
const initSocket = (httpServer) => {   // {  #1
  io.on("connection", (socket) => {    // (  and  { #2
    ...
  });                                  // } #2  and  )
};                                     // } #1
```

Format the file with Prettier (`npm run format` or Shift+Alt+F). If the indentation looks wrong after formatting, a bracket is missing.

> Відформатуй файл Prettier (`npm run format` або Shift+Alt+F). Якщо після форматування відступи виглядають неправильно, бракує дужки.

---

### 2.35 `connect ECONNREFUSED 127.0.0.1:27018`

ECONNREFUSED means "connection refused": nothing is listening on this port. Here port 27018 is MongoDB in the `mongo-learn` container, so the container is stopped.

> ECONNREFUSED означає «з'єднання відхилено»: на цьому порту ніхто не слухає. Тут порт 27018 — це MongoDB у контейнері `mongo-learn`, отже контейнер зупинений.

```bash
docker ps -a --filter name=mongo-learn   # Exited → stopped
docker start mongo-learn
```

The port in the error tells you which service is down: 27018 is the database, 5000 is your server.

> Порт у помилці підказує, який сервіс не працює: 27018 — база, 5000 — твій сервер.

---

### 2.36 Where to find the container name

`docker ps -a` lists all containers, also the stopped ones. The name is in the last column, NAMES.

> `docker ps -a` показує всі контейнери, також зупинені. Назва — в останній колонці, NAMES.

```bash
docker ps -a
# CONTAINER ID   IMAGE     ...   STATUS                  PORTS   NAMES
# 3f2a...        mongo:8   ...   Exited (0) 1 hour ago           mongo-learn
```

Without `-a` you see only running containers, so a stopped one seems to be missing.

> Без `-a` видно лише запущені контейнери, тому зупинений ніби зникає.

---

### 2.37 Autocomplete traps

The editor suggests names while you type. If you press Enter too fast, you get a different name that also exists, so there is no red underline.

> Редактор пропонує назви, поки ти пишеш. Якщо натиснути Enter надто швидко, підставиться інша назва, яка теж існує, тому червоного підкреслення немає.

```js
socket.emit(DELETE_MESSAGE, id);                  // ✅ what you meant
ServiceWorkerContainer.emit(DELETE_MESSAGE, id);  // ❌ a browser built-in
(req, resizeBy, next)                             // ❌ window.resizeBy instead of res
onChangeCapture={...}                             // ❌ instead of onChange
```

Always read the line after you accept a suggestion.

> Завжди перечитуй рядок після того, як прийняв підказку.

---

### 2.38 `X is not defined` inside `try`

A `ReferenceError` inside `try` does not crash the server. It goes to `catch`, and here `catch` sends `err.message` to the client. So a typo in the code shows up as an error in the browser.

> `ReferenceError` усередині `try` не кладе сервер. Він потрапляє в `catch`, а тут `catch` надсилає `err.message` клієнту. Тому одруківка в коді з'являється як помилка в браузері.

```js
try {
  return socket.emit(DELETE_MESSAGE_ERROR, ...); // ❌ no such constant
} catch (err) {
  socket.emit(NEW_MESSAGE_ERROR, { error: err.message }); // → "DELETE_MESSAGE_ERROR is not defined"
}
```

`Invalid Date` means `new Date(undefined)`: the item in the list has no `createdAt`, so it is not a real message.

> `Invalid Date` означає `new Date(undefined)`: в елемента списку немає `createdAt`, отже це не справжнє повідомлення.

---

### 2.39 `(END)` in the terminal: press `q`

Git opens long output in a pager called `less`. `(END)` means you reached the end of the output. Press `q` to quit.

> Git відкриває довгий вивід у переглядачі `less`. `(END)` означає, що ти дійшов до кінця виводу. Натисни `q`, щоб вийти.

`git --no-pager log` prints everything at once, without the pager.

> `git --no-pager log` виводить усе одразу, без переглядача.

---

### 2.40 Copy a folder without `node_modules`

`rsync` copies files and can skip folders with `--exclude`. `node_modules` is heavy, and `npm install` can always restore it.

> `rsync` копіює файли й уміє пропускати папки через `--exclude`. `node_modules` важка, а `npm install` завжди може її відновити.

```bash
rsync -a --exclude node_modules --exclude dist --exclude .vite 02-socket/ 03-docker/
```

The slash at the end of `02-socket/` matters: it copies the contents of the folder, not the folder itself.

> Слеш у кінці `02-socket/` важливий: він копіює вміст папки, а не саму папку.

---

### 2.41 `Dockerfile` has no extension

`Dockerfile` is not a YAML file. It has its own syntax and no extension at all. Only Compose files are YAML: `docker-compose.yaml`.

> `Dockerfile` — не YAML-файл. У нього свій синтаксис і взагалі немає розширення. YAML — лише файли Compose: `docker-compose.yaml`.

```
server/Dockerfile          ✅  docker build finds it by default
server/Dockerfile.yaml     ❌  failed to read dockerfile: open Dockerfile: no such file or directory
docker-compose.yaml        ✅  YAML
```

`.dockerignore` starts with a dot and also has no extension, like `.gitignore`.

> `.dockerignore` починається з крапки і теж не має розширення, як `.gitignore`.

---

### 2.42 Compose from the start

Even for one container, a Compose file is better than a long `docker run` command. The settings live in a file, so you don't have to remember them, and the file goes into git.

> Навіть для одного контейнера файл Compose кращий за довгу команду `docker run`. Налаштування лежать у файлі, тому їх не треба пам'ятати, і файл потрапляє в git.

```bash
docker compose up -d     # create, start, or do nothing if it is already running
docker compose ps        # check the state
docker compose down      # stop and remove (the named volume stays)
```

Compose looks for `docker-compose.yaml` in the current folder and then in the parent folders.

> Compose шукає `docker-compose.yaml` у поточній папці, а потім у батьківських.

A service name (`mongo`) is used in Compose commands. A container name (`mongo-learn`) is used in plain `docker` commands.

> Ім'я сервісу (`mongo`) використовують у командах Compose. Ім'я контейнера (`mongo-learn`) — у звичайних командах `docker`.
### 2.43 Users with roles: `admin` and `visitor`

A role says what a user is allowed to do. The model allows only two values with `enum`, and a new user gets `visitor` by default.

> Роль визначає, що користувачу дозволено робити. Модель дозволяє лише два значення через `enum`, а новий користувач за замовчуванням отримує `visitor`.

```js
role: {
  type: String,
  enum: Object.values(ROLES),   // ["admin", "visitor"]
  default: ROLES.VISITOR,
},
```

`findByIdAndUpdate` skips validation unless you pass `runValidators: true`. Without it, `role: "boss"` would be saved.

> `findByIdAndUpdate` пропускає валідацію, якщо не передати `runValidators: true`. Без цього збережеться `role: "boss"`.

Right now the roles are only data. Later, after login, a middleware will check the role and allow admin-only actions.

> Зараз ролі — лише дані. Пізніше, після входу, middleware перевірятиме роль і дозволятиме дії лише для адміна.

---

### 2.44 Start of work: check, update, branch

First check where you are: `git status` and `git branch`. Then update with `git pull` if GitHub has new commits. Then work on the current branch, switch to another one, or create a new one.

> Спершу перевір, де ти: `git status` і `git branch`. Потім онови через `git pull`, якщо на GitHub є нові коміти. Далі працюй у поточній гілці, перейди на іншу або створи нову.

```bash
git fetch && git status -sb    # [behind 2] → git pull
git switch dev_game            # switch to an existing branch
git switch -c game_board       # create a new branch from the current one and switch to it
```

`git fetch` only downloads information. `git pull` also changes your files.

> `git fetch` лише завантажує інформацію. `git pull` ще й змінює твої файли.

A branch named `dev_game/board` cannot exist next to `dev_game`. Use `game_board` instead.

> Гілка з назвою `dev_game/board` не може існувати поруч із `dev_game`. Використай `game_board`.

---

### 2.45 "Your local changes would be overwritten by checkout"

Git refuses to switch branches because your uncommitted changes would be lost. Commit them or stash them first.

> Git відмовляється перемикати гілки, бо твої незакомічені зміни загубилися б. Спершу закоміть їх або сховай у stash.

You can stash one folder at a time, and then restore each folder in its own branch:

> Можна сховати по одній папці, а потім відновити кожну папку у своїй гілці:

```bash
git stash push -u -m "01" -- 01-mongoose   # -u: untracked files too
git stash list                             # stash@{0}: On 04-token_JWT: 01
git switch mongoDB
git stash pop stash@{0}                    # the changes come back here
```

The numbers in `stash@{N}` shift after every `pop`, so check `git stash list` each time.

> Номери в `stash@{N}` зсуваються після кожного `pop`, тому щоразу дивись `git stash list`.

---

## Частина 3. Фрази для співбесіди

| English                                                                                         | Українською                                                                                |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| I built a real-time chat with Socket.io, Express and MongoDB.                                   | Я зробив чат у реальному часі на Socket.io, Express і MongoDB.                             |
| The history is loaded over REST, and new messages are pushed over WebSocket.                    | Історія завантажується через REST, а нові повідомлення надходять через WebSocket.          |
| The server broadcasts a new message to all connected clients.                                   | Сервер розсилає нове повідомлення всім підключеним клієнтам.                               |
| Validation errors are sent only to the sender.                                                  | Помилки валідації надсилаються лише відправнику.                                           |
| I attach Socket.io to the HTTP server, not to the Express app.                                  | Я під'єдную Socket.io до HTTP-сервера, а не до Express-додатка.                            |
| I subscribe in `useEffect` and unsubscribe in the cleanup function.                             | Я підписуюсь у `useEffect` і відписуюсь у функції очищення.                                |
| The socket is created once, outside the component.                                              | Сокет створюється один раз, поза компонентом.                                              |
| I use the functional update to avoid a stale closure.                                           | Я використовую функціональне оновлення, щоб уникнути застарілого замикання.                |
| Event names are stored in constants, the same on the server and the client.                     | Назви подій зберігаються в константах, однакових на сервері й клієнті.                     |
| Socket.io reconnects automatically, but events sent while offline are lost.                     | Socket.io перепідключається сам, але події, надіслані поки клієнт офлайн, губляться.       |
| To scale to several servers, you need the Redis adapter.                                        | Щоб масштабувати на кілька серверів, потрібен Redis-адаптер.                               |
| The client sends a token in `auth`, and the server checks it in middleware.                     | Клієнт надсилає токен в `auth`, а сервер перевіряє його в middleware.                      |
| After a successful POST, I return 201 Created.                                                  | Після успішного POST я повертаю 201 Created.                                               |
| `res.json` sends 200 by default, so I set the status only when it is different.                 | `res.json` за замовчуванням надсилає 200, тому статус я задаю лише коли він інший.         |
| Each folder has an `index.js` that re-exports its modules.                                      | У кожній папці є `index.js`, який реекспортує її модулі.                                   |
| A typo in an event name fails silently, so I log inside the handler first.                      | Помилка в назві події не дає жодної помилки, тому спершу я ставлю лог в обробнику.          |
| The first push of a new branch needs `-u` to set the upstream.                                  | Перший пуш нової гілки потребує `-u`, щоб задати upstream.                                  |
| I run MongoDB from the official image, so I don't need my own Dockerfile.                       | Я запускаю MongoDB з офіційного образу, тому власний Dockerfile не потрібен.                |
| I test the error cases too, because some typos fail silently.                                   | Я тестую й випадки з помилками, бо деякі одруківки не дають жодної помилки.                 |
| For an untracked folder I use `mv`, for a tracked one `git mv`.                                 | Для невідстежуваної папки я використовую `mv`, для відстежуваної `git mv`.                  |
| I create a topic branch from `dev` and merge it back when the feature is done.                  | Я створюю гілку теми від `dev` і зливаю назад, коли функціонал готовий.                     |
| REST is request–response, and WebSocket keeps a persistent two-way connection.                  | REST — це запит–відповідь, а WebSocket тримає постійне двостороннє з'єднання.               |
| A named import must match the export name exactly.                                              | Іменований імпорт має точно збігатися з назвою експорту.                                    |
| I mount nested routers with `use`, not with `get`.                                              | Вкладені роутери я підключаю через `use`, а не через `get`.                                 |
| I call `preventDefault` in the submit handler, so the page does not reload.                     | Я викликаю `preventDefault` в обробнику submit, щоб сторінка не перезавантажувалась.         |
| I describe containers in a Compose file instead of long `docker run` commands.                  | Я описую контейнери у файлі Compose замість довгих команд `docker run`.                      |
| Roles are stored in constants, so the model and the access check use the same values.           | Ролі зберігаються в константах, тому модель і перевірка доступу використовують ті самі значення. |
| I pass `runValidators: true` to `findByIdAndUpdate`, otherwise enum is not checked.             | Я передаю `runValidators: true` у `findByIdAndUpdate`, інакше `enum` не перевіряється.       |
| Before I create a branch, I switch to the base branch and pull.                                 | Перед створенням гілки я переходжу на базову гілку і роблю pull.                            |
| Could you repeat the question, please?                                                          | Чи не могли б ви повторити питання?                                                         |
| Let me think for a second.                                                                      | Дозвольте секунду подумати.                                                                 |
| I haven't used it in production, but I know how it works.                                       | Я не використовував це в продакшені, але знаю, як воно працює.                              |

---

## Частина 4. Повідомлення в терміналі й консолі

| English                                                         | Що означає                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `MongoDB connected`                                             | MongoDB підключено                                                        |
| `Server is running on port 5000`                                | сервер працює на порту 5000                                               |
| `Unable to start server`                                        | не вдається запустити сервер                                              |
| `connected: <id>` / `disconnected: <id> transport close`        | клієнт підключився / відключився: транспорт закрито                       |
| `Message validation failed: body: Path 'body' is required.`     | валідація повідомлення не пройшла: поле `body` обов'язкове                |
| `... is shorter than the minimum allowed length (2).`           | ... коротше за мінімально дозволену довжину (2)                           |
| `Already exists`                                                | уже існує                                                                 |
| `Invalid _id`                                                   | недійсний `_id`                                                           |
| `blocked by CORS policy`                                        | заблоковано політикою CORS                                                |
| `net::ERR_CONNECTION_REFUSED`                                   | з'єднання відхилено (сервер не запущений)                                 |
| `Cannot GET /socket.io/`                                        | не можу обробити GET `/socket.io/` (сокети не під'єднані до сервера)      |
| `MongooseServerSelectionError: connect ECONNREFUSED`            | Mongoose не знайшов сервер бази: підключення відхилено                    |
| `Cannot find module './routes'`                                 | не можу знайти модуль `./routes`                                          |
| `Cannot read properties of undefined (reading 'find')`          | не можу прочитати властивість `find` у `undefined`                        |
| `[nodemon] restarting due to changes...`                        | nodemon перезапускається через зміни                                      |
| `Found another Vite dev process for this project`               | знайдено інший процес Vite dev для цього проєкту                          |
| `The requested module '...' does not provide an export named 'X'` | у модулі немає експорту з назвою X (одруківка в імпорті)                |
| `TypeError: X is not a function`                                | X не функція (одруківка в назві методу)                                   |
| `SyntaxError: missing ) after argument list`                    | бракує `)` — не закрито виклик функції, напр. `io.on(...`                 |
| `[nodemon] app crashed - waiting for file changes`              | застосунок упав, nodemon чекає змін у файлах (або `rs`)                   |
| `failed to read dockerfile: open Dockerfile: no such file or directory` | не знайдено `Dockerfile` (неправильна назва або розширення)  |
| `Conflict. The container name "/X" is already in use`           | контейнер з таким ім'ям уже є (напр. створений через `docker run`)        |
| `no configuration file provided: not found`                     | Compose не знайшов `docker-compose.yaml` тут і в папках вище              |
| `(END)`                                                         | кінець виводу в pager `less`; вийти — `q`                                 |
| `Invalid Date`                                                  | недійсна дата: `new Date(undefined)` або з неправильного рядка            |
| `ReferenceError: X is not defined`                              | змінну X не оголошено (одруківка або забутий `require`)                   |
| `The current branch X has no upstream branch.`                  | поточна гілка X не має віддаленої гілки (потрібен `push -u`)              |
| `fatal: a branch named 'X' already exists`                      | гілка з назвою X уже існує                                                |

---

## Оновлення

| Дата       | Що додано                                                                  |
| ---------- | -------------------------------------------------------------------------- |
| 2026-11-29 | Перша версія: словник з файлів `02-socket`, 17 тем, фрази, повідомлення     |
| 2026-11-29 | Теми 2.18–2.21: `res.json` vs `res.status`, `module.exports`, `index.js` у папці, `git check-ignore`; 9 слів, 3 фрази |
| 2026-11-29 | Тема 2.22: одруківка `"conection"` у назві події; 3 слова, 1 фраза |
| 2026-11-29 | Тема 2.23: no upstream, перейменування гілки; 2 слова, 1 фраза, 2 повідомлення |
| 2026-11-29 | Тема 2.24: Docker без Dockerfile (готовий образ `mongo:8`); 3 слова, 1 фраза |
| 2026-11-29 | Тема 2.25: гучні й тихі баги (перевірка `02-socket`); 2 слова, 1 фраза, 1 повідомлення |
| 2026-11-29 | Тема 2.26: видалити чи перейменувати папку (`rm -rf`, `mv`, `git mv`); 3 слова, 1 фраза |
| 2026-11-29 | Тема 2.27: git workflow коротко (до шпаргалки `GIT-CHEAT.md`); 6 слів, 1 фраза |
| 2026-11-29 | Тема 2.28: `http.js` vs `ws.js` vs `index.js` в `api/` (events-manager); 3 слова, 1 фраза |
| 2026-11-29 | Тема 2.29: `does not provide an export named`, `useState` з `[ ]`; 3 слова, 1 фраза, 1 повідомлення |
| 2026-11-29 | Тема 2.30: 404 через `router.get` замість `router.use`; 1 слово, 1 фраза |
| 2026-11-29 | Тема 2.31: повідомлення не зберігається, `e.preventDefault()`; 2 слова, 1 фраза, 1 повідомлення |
| 2026-11-29 | Тема 2.32: чи зупиняти сервер перед комітом; 1 вираз |
| 2026-11-29 | Тема 2.33: як читати diff (`+` / `-`); 3 слова |
| 2026-11-29 | Тема 2.34: `missing ) after argument list`, дужки; 3 слова, 1 повідомлення |
| 2026-11-29 | Тема 2.35: `ECONNREFUSED` — контейнер бази зупинений; 2 слова, 1 повідомлення |
| 2026-11-29 | Тема 2.36: де побачити назву контейнера (`docker ps -a`) |
| 2026-11-29 | Тема 2.37: пастки автодоповнення (перевірка `02-socket`, завдання 4); 3 слова |
| 2026-11-29 | Тема 2.38: `is not defined` усередині `try`, `Invalid Date`; 1 повідомлення |
| 2026-11-29 | Тема 2.39: `(END)` — вийти з pager через `q`; 2 слова, 1 повідомлення |
| 2026-11-29 | Тема 2.40: копія папки без `node_modules` (`rsync --exclude`); 4 слова |
| 2026-11-29 | Тема 2.41: `Dockerfile` без розширення, YAML лише Compose; 2 слова, 1 повідомлення |
| 2026-11-29 | Тема 2.42: Compose із самого початку; 2 слова, 1 фраза, 2 повідомлення |
| 2026-12-01 | Тема 2.43: користувачі з ролями `admin` / `visitor`, `enum`, `runValidators`; 5 слів, 2 фрази, 1 повідомлення |
| 2026-12-02 | Тема 2.44: початок роботи з git (fetch, pull, switch, `dev_game`); 4 слова, 1 фраза, 3 повідомлення |
| 2026-12-02 | Тема 2.45: «would be overwritten by checkout», stash по папках; 3 слова, 1 повідомлення |
