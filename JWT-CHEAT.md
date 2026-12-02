# JWT (AccessToken) — шпаргалка за ситуаціями

Ситуації з `04-token_JWT`. Кожен блок: **що бачиш → чому → що робити**.
Проєкт працює в Docker (як тема 3), команди — з папки теми:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all/04-token_JWT
./start-dev.sh                    # client 5173, server 5000, mongo 27019
```

Docker-проблеми (порти, `Cannot find module`, логи) — у [DOCKER-CHEAT.md](DOCKER-CHEAT.md). Інтерсептори — у [AXIOS-CHEAT.md](AXIOS-CHEAT.md).

## Зміст

0. [Схема: шлях токена](#0-схема-шлях-токена)
1. [Який статус коли](#1-який-статус-коли)
2. [`401 Need token`](#2-401-need-token)
3. [`401 Invalid or expired token`](#3-401-invalid-or-expired-token)
4. [Після F5 знову форма логіну](#4-після-f5-знову-форма-логіну)
5. [`401 Invalid email or password`, а пароль правильний](#5-401-invalid-email-or-password-а-пароль-правильний)
6. [`409` при реєстрації](#6-409-при-реєстрації)
7. [Пароль видно у відповіді / в базі не хеш](#7-пароль-видно-у-відповіді--в-базі-не-хеш)
8. [Сокет: `connect_error: Unauthorized`](#8-сокет-connect_error-unauthorized)
9. [Змінив `JWT_SECRET` — усіх розлогінило](#9-змінив-jwt_secret--усіх-розлогінило)
10. [Що всередині токена](#10-що-всередині-токена)
11. [Перевірити без браузера (curl)](#11-перевірити-без-браузера-curl)
12. [Команди для перевірки](#12-команди-для-перевірки)
13. [Питання співбесіди](#13-питання-співбесіди)
14. [Перевірка знань: задачі](#14-перевірка-знань-задачі)

---

## 0. Схема: шлях токена

```
1. POST /api/auth/login { email, password }
       server: authController.login → jwt.sign({ userId, name, role }, JWT_SECRET, { expiresIn: "1h" })
       ◄── { user, token }
2. client: interceptors.response → localStorage.accessToken = token
3. GET /api/messages
       client: interceptors.request → headers.Authorization = token   (без "Bearer")
       server: checkToken → jwt.verify(token, JWT_SECRET) → req.tokenData = { userId, name, role }
4. сокет: io(SERVER_URL, { auth: (cb) => cb({ token }) })
       server: io.use → jwt.verify(socket.handshake.auth.token) → socket.data.user
```

| Файл                                  | Що робить                                   |
| ------------------------------------- | ------------------------------------------- |
| `server/constants.js`                 | `JWT_SECRET`, `ACCESS_TOKEN_TIME: "1h"`     |
| `server/controllers/authController.js` | `registration`, `login`, `me` + `createAccessToken` |
| `server/middleware/checkToken.js`     | пускає далі лише з валідним токеном         |
| `server/routes/index.js`              | `/messages` — через `checkToken`            |
| `server/socket.js`                    | `io.use(...)` — той самий `jwt.verify`      |
| `client/src/api/http.js`              | інтерсептори, `getAccessToken`, `removeAccessToken` |
| `client/src/api/ws.js`                | `autoConnect: false`, `auth` з токеном      |
| `client/src/App.jsx`                  | після F5 — `auth.me()`; сокет лише для залогіненого |

---

## 1. Який статус коли

| Ситуація                                          | Статус |
| ------------------------------------------------- | ------ |
| реєстрація OK                                     | 201 `{ user, token }` |
| логін OK                                          | 200 `{ user, token }` |
| логін без email або пароля                        | 400    |
| немає такого email **або** невірний пароль        | 401, однаковий текст — не підказуємо, що саме не так |
| email уже зайнятий                                | 409    |
| пароль < 6 символів, невалідний email             | 422    |
| запит без токена / токен зіпсований / прострочений | 401   |
| токен валідний, але прав немає (роль, не власник) | 403    |

---

## 2. `401 Need token`

**Чому.** У запиті немає заголовка `Authorization`.

| Де шукати                                         | Причина                                         |
| ------------------------------------------------- | ----------------------------------------------- |
| F12 → Application → Local Storage → `accessToken` порожньо | не залогінився або інтерсептор response не зберіг |
| F12 → Network → запит → Request Headers без `Authorization` | запит іде через голий `axios`, а не через `http` з `api/http.js` |
| curl / REST Client                                | забув `-H "Authorization: <token>"`             |

---

## 3. `401 Invalid or expired token`

**Чому.** `jwt.verify` кинув помилку:

| Причина                                    | Як відрізнити                                  |
| ------------------------------------------ | ---------------------------------------------- |
| минула година (`ACCESS_TOKEN_TIME: "1h"`)  | вчора логінився — сьогодні 401                 |
| токен підписаний іншим `JWT_SECRET`        | змінили секрет у compose (блок 9)              |
| зайвий текст: `Bearer xxx` або лапки       | у нас **без** `Bearer`: сервер читає `req.headers.authorization` як є |
| токен обрізаний при копіюванні             | має бути три частини через крапку: `xxx.yyy.zzz` |

**Що робити:** Logout → Login (новий токен). На клієнті при 401 інтерсептор сам видаляє старий токен.

---

## 4. Після F5 знову форма логіну

**Чому.** `user` у React-стані зникає при перезавантаженні. Токен лишається в `localStorage`, але хтось має спитати сервер, чий він.

**Як працює в проєкті** (`App.jsx`):

```js
const [isChecking, setIsChecking] = useState(Boolean(getAccessToken()));

useEffect(() => {
  if (!getAccessToken()) return;
  auth.me()                      // GET /api/auth/me з токеном
    .then(setUser)
    .catch(() => {})             // 401 → токен уже видалив інтерсептор
    .finally(() => setIsChecking(false));
}, []);
```

Якщо після F5 все одно форма:

- `accessToken` у Local Storage є? Якщо ні — його видалив інтерсептор після 401 (токен прострочений).
- Network → `me` → статус? 401 — блок 3, 404 — користувача видалили з бази (`down -v`).

---

## 5. `401 Invalid email or password`, а пароль правильний

| Причина                                         | Що робити                                     |
| ----------------------------------------------- | --------------------------------------------- |
| користувач у **іншій** базі: зареєстрований у `03-docker` або до `down -v` | у кожної папки свій том; зареєструватись знову |
| пароль у базі не хеш (додали користувача руками в mongosh) | реєструватись лише через `/registration` |
| у `login` немає `.select("+password")`          | у схемі `password: { select: false }` — без `+password` поле не приходить, `compare` завжди `false` |

---

## 6. `409` при реєстрації

**Чому.** Email уже є в базі: `unique: true` → помилка Mongo `11000` → `mongooseErrorHandler` → 409. Email зберігається в нижньому регістрі (`lowercase: true`), тому `Ann@Mail.com` = `ann@mail.com`.

**Що робити:** залогінитись цим email або взяти інший. Почати з чистої бази:

```bash
docker compose -f docker-compose-dev.yaml down -v && ./start-dev.sh
```

---

## 7. Пароль видно у відповіді / в базі не хеш

| Що бачиш                       | Що має бути в `models/userModel.js`                       |
| ------------------------------ | --------------------------------------------------------- |
| `password` у JSON відповіді    | `toJSON: { transform }` з `delete ret.password`           |
| у базі `"secret1"` відкритим текстом | `userSchema.pre("save", ...)` з `bcrypt.hash`; `isModified("password")` |
| `pre save` не спрацював        | створення через `User.create` / `save()`. `insertMany` і `updateOne` хук **не** запускають |

Перевірка:

```bash
docker compose -f docker-compose-dev.yaml exec mongo-dev mongosh chat --eval 'db.users.findOne()'
# password: '$2b$10$...'   ← хеш bcrypt
```

---

## 8. Сокет: `connect_error: Unauthorized`

**Що бачиш** у консолі браузера.

**Чому.** `io.use` на сервері не зміг перевірити `socket.handshake.auth.token`.

| Причина                                          | Що робити                                     |
| ------------------------------------------------ | --------------------------------------------- |
| сокет підключився **до** логіну                  | `autoConnect: false` у `ws.js`, `ws.connect()` лише коли є `user` (`App.jsx`) |
| `auth: { token: getAccessToken() }` — об'єкт     | токен прочитався один раз при старті (порожній). Потрібна функція: `auth: (cb) => cb({ token: getAccessToken() })` |
| токен прострочений                               | Logout → Login                                |

Повідомлення в чаті підписане не тим ім'ям? Автор береться **з токена** (`socket.data.user.name`), а не з форми. Залогінься іншим користувачем в іншому браузері.

---

## 9. Змінив `JWT_SECRET` — усіх розлогінило

**Чому.** Старі токени підписані старим секретом → `jwt.verify` їх не приймає → 401 → інтерсептор видаляє токен. Це нормально.

```bash
# змінити в docker-compose-dev.yaml → environment → JWT_SECRET
docker compose -f docker-compose-dev.yaml up -d                          # перестворити контейнер
docker compose -f docker-compose-dev.yaml exec server-dev printenv JWT_SECRET
```

Якщо змінної немає в compose, працює запасне значення з `constants.js`: `"dev-secret-change-me"`. Для prod (`docker-compose.yaml`) свій секрет треба додати в `environment` самому.

---

## 10. Що всередині токена

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9 . eyJ1c2VySWQiOiI2NjVm... . kq3n...
          header                              payload             signature
```

Payload **не зашифрований**, лише закодований base64. Будь-хто прочитає:

```bash
TOKEN=<токен з localStorage>
echo $TOKEN | cut -d. -f2 | base64 -d 2>/dev/null; echo
# {"userId":"665f...","name":"Ann","role":"user","iat":1764500000,"exp":1764503600}
```

Тому в payload — лише `userId`, `name`, `role`. **Ніколи** пароль. Підробити не вийде: зміниш payload — не збіжеться signature, `jwt.verify` дасть 401.

| Функція      | Перевіряє підпис | Де                       |
| ------------ | ---------------- | ------------------------ |
| `jwt.sign`   | —                | `authController`         |
| `jwt.verify` | так              | `checkToken`, `socket.js` |
| `jwt.decode` | **ні**           | лише для дебагу          |

---

## 11. Перевірити без браузера (curl)

```bash
# реєстрація → 201, у відповіді token
curl -s -X POST localhost:5000/api/auth/registration \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ann","email":"ann@mail.com","password":"secret1"}'

# логін → зберегти токен у змінну
TOKEN=$(curl -s -X POST localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"ann@mail.com","password":"secret1"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl -s localhost:5000/api/auth/me -H "Authorization: $TOKEN"        # 200, Ann
curl -s -o /dev/null -w '%{http_code}\n' localhost:5000/api/messages # 401 — без токена
curl -s localhost:5000/api/messages -H "Authorization: $TOKEN"       # 200, масив
```

---

## 12. Команди для перевірки

| Що                         | Де / як                                                    |
| -------------------------- | ---------------------------------------------------------- |
| токен у браузері           | F12 → Application → Local Storage → `http://localhost:5173` → `accessToken` |
| чи пішов заголовок         | F12 → Network → запит → Headers → Request Headers → `Authorization` |
| чому 401                   | Network → Response: `Need token` або `Invalid or expired token` |
| сокет                      | F12 → Console: `connect_error: ...`                        |
| логи сервера               | `docker compose -f docker-compose-dev.yaml logs -f server-dev` |
| користувачі в базі         | `docker compose -f docker-compose-dev.yaml exec mongo-dev mongosh chat --eval 'db.users.find({}, {password: 0})'` |

---

## 13. Питання співбесіди

Загальні питання про автентифікацію і JWT, без прив'язки до проєкту. Відповідай коротко: **що це → для чого → приклад**.

**1. Чим автентифікація відрізняється від авторизації?**

**Автентифікація** відповідає на питання «хто ти?»: логін, пароль, перевірка токена. **Авторизація** — «що тобі можна?»: ролі, права, чи ти власник ресурсу. Спершу автентифікація, потім авторизація.

**2. Що таке JWT?**

JSON Web Token — рядок, у якому сервер записує дані про користувача і ставить свій підпис. Клієнт надсилає його з кожним запитом. Сервер перевіряє підпис і знає, хто прийшов, без звернення до бази й без сесій.

**3. З чого складається JWT?**

З трьох частин через крапку: `header.payload.signature`.

```
eyJhbGciOiJIUzI1NiJ9 . eyJ1c2VySWQiOiIxIiwicm9sZSI6InVzZXIifQ . 5mhBHqs...
   header: алгоритм        payload: дані                          підпис
```

**4. Чи зашифрований payload?**

Ні. Він лише закодований у base64url, тож будь-хто може його прочитати:

```js
JSON.parse(atob(token.split(".")[1]));   // { userId: "1", role: "user", iat, exp }
```

Тому в payload не кладуть паролі, номери карток та інші секрети.

**5. Чому JWT не можна підробити?**

Підпис рахується з header, payload і секрету, який знає лише сервер (`HMACSHA256(header.payload, secret)`). Зміниш у payload хоч одну літеру, наприклад `role: "admin"`, — підпис перестане збігатися, і `verify` відхилить токен.

**6. Що роблять `jwt.sign`, `jwt.verify`, `jwt.decode`?**

| Функція      | Що робить                                      | Перевіряє підпис |
| ------------ | ---------------------------------------------- | ---------------- |
| `sign`       | створює токен з payload і секрету              | —                |
| `verify`     | перевіряє підпис і термін, повертає payload або кидає помилку | так |
| `decode`     | просто читає payload                           | **ні**           |

Довіряти можна тільки `verify`.

**7. Що класти в payload?**

Мінімум для ідентифікації і прав: `userId`, `role`, іноді `name`. Не класти секрети, бо payload читається. Не класти дані, що часто змінюються, бо токен не оновиться, доки не прострочиться.

**8. Що таке `iat` і `exp`?**

`iat` (issued at) — коли токен видано. `exp` (expiration) — до якого моменту він дійсний. Обидва — секунди з 1970 року. `exp` ставиться через `expiresIn`:

```js
jwt.sign({ userId }, SECRET, { expiresIn: "15m" });
```

**9. Сесії чи JWT: у чому різниця?**

| Сесія (stateful)                                  | JWT (stateless)                                   |
| ------------------------------------------------- | ------------------------------------------------- |
| сервер зберігає сесію (пам'ять, Redis, БД)        | сервер нічого не зберігає, усе в токені           |
| клієнт має лише id сесії в cookie                 | клієнт має весь токен                             |
| вийти легко: видалив сесію                        | токен дійсний до `exp`, відкликати складно        |
| кілька серверів мусять мати спільне сховище        | будь-який сервер з тим самим секретом перевірить токен |

**10. Де зберігати токен у браузері?**

| Де                  | Плюс                                   | Мінус                                       |
| ------------------- | -------------------------------------- | ------------------------------------------- |
| `localStorage`      | просто, JS сам додає заголовок         | вразливий до XSS: шкідливий скрипт прочитає токен |
| `httpOnly` cookie   | JS не бачить, XSS не вкраде           | браузер шле cookie сам → потрібен захист від CSRF (`SameSite`) |
| пам'ять (змінна)    | найбезпечніше від XSS                  | зникає після F5 → потрібен refresh у cookie |

**11. Як токен передають на сервер?**

Найчастіше в заголовку: `Authorization: Bearer <token>`. `Bearer` означає «той, хто пред'являє». Сервер відрізає `Bearer ` і перевіряє решту.

**12. Чим 401 відрізняється від 403?**

**401 Unauthorized** — сервер не знає, хто ти: токена немає, він зіпсований або прострочений. **403 Forbidden** — сервер знає, хто ти, але тобі не можна (не та роль, не твій ресурс).

**13. Що таке access і refresh токени?**

Access живе коротко (хвилини) і йде в кожен запит. Refresh живе довго (дні), зберігається надійніше і потрібен лише для того, щоб отримати новий access. Якщо access украдуть, він швидко стане недійсним.

**14. Як зробити logout з JWT?**

На клієнті видалити токен. Але сам токен лишається дійсним до `exp`. Щоб відкликати його раніше:
- короткий `exp` для access;
- refresh-токени зберігати в БД і видаляти їх при logout;
- чорний список відкликаних токенів (тоді сервер знову щось зберігає).

**15. Як зберігати паролі?**

Лише як хеш, через повільну хеш-функцію з сіллю: `bcrypt`, `argon2`. Хеш незворотний: пароль з нього не отримати. Сіль (випадкові байти) робить хеші однакових паролів різними і не дає скористатися готовими таблицями.

```js
const hash = await bcrypt.hash("secret1", 10);   // 10 — складність (salt rounds)
await bcrypt.compare("secret1", hash);           // true
```

**16. Чому при невдалому логіні одне повідомлення «Invalid email or password»?**

Щоб не підказувати зловмиснику. Окреме «такого email немає» дозволило б перебором дізнатися, які email зареєстровані.

**17. Як перевіряти токен в Express?**

Через middleware перед захищеними маршрутами. Воно дістає токен із заголовка, робить `verify`, кладе payload у `req` і викликає `next()`. Якщо токен поганий — `401`.

**18. Як обмежити доступ за роллю?**

Ще одним middleware після перевірки токена:

```js
const checkRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).send("Forbidden");

router.delete("/users/:id", checkToken, checkRole("admin"), remove);
```

**19. HS256 чи RS256?**

**HS256** — симетричний: один секрет і підписує, і перевіряє. Підходить, коли все робить один сервер. **RS256** — асиметричний: приватний ключ підписує (лише сервер авторизації), публічний перевіряє (будь-які сервіси). Підходить для мікросервісів.

**20. Де тримати `JWT_SECRET`?**

У змінних середовища (`process.env.JWT_SECRET`), у `.env`, який не потрапляє в git, або в менеджері секретів. Не в коді. Якщо секрет витік, будь-хто може випускати валідні токени, тож його міняють, і всі старі токени стають недійсними.

---

## 14. Перевірка знань: задачі

Спершу дай відповідь сам, потім розгорни.

**1. Тобі дали токен. Чи можна дізнатися `role` без секрету?**

<details><summary>Відповідь</summary>

Так. Payload — це base64url, а не шифрування: `JSON.parse(atob(token.split(".")[1])).role`. Секрет потрібен, щоб **перевірити** підпис або **створити** токен, а не щоб прочитати.

</details>

**2. Знайди помилку.**

```js
const checkToken = (req, res, next) => {
  req.user = jwt.decode(req.headers.authorization);
  next();
};
```

<details><summary>Відповідь</summary>

`decode` не перевіряє підпис і термін. Будь-хто може підробити payload з `role: "admin"`, і middleware його пропустить. Треба `jwt.verify(token, SECRET)` у `try/catch`, а при помилці відповідати 401.

</details>

**3. Що станеться?**

```js
const token = jwt.sign({ userId: 1 }, "s", { expiresIn: "1s" });
setTimeout(() => console.log(jwt.verify(token, "s")), 2000);
```

<details><summary>Відповідь</summary>

`verify` кине `TokenExpiredError: jwt expired`. Payload не повернеться, тому виклик треба обгортати в `try/catch`.

</details>

**4. Знайди помилку.**

```js
const token = jwt.sign({ userId: user._id, email: user.email, password: user.password }, SECRET);
```

<details><summary>Відповідь</summary>

У payload потрапив пароль, нехай навіть як хеш. Payload читає будь-хто, хто має токен. Досить `userId` і `role`.

</details>

**5. Сервер змінив `JWT_SECRET`. Що буде з користувачами, які вже залогінились?**

<details><summary>Відповідь</summary>

Їхні токени підписані старим секретом, тому `verify` дасть `invalid signature` і сервер відповість 401. Усім доведеться залогінитися знову. Іноді секрет міняють саме для того, щоб відкликати всі токени одразу.

</details>

**6. 401 чи 403?**

а) запит без токена; б) токен прострочений; в) користувач з роллю `user` видаляє чужий пост; г) у токені підпис не збігається.

<details><summary>Відповідь</summary>

а) 401; б) 401; в) 403 — він відомий, але прав немає; г) 401.

</details>

**7. Знайди помилку.**

```js
const user = await User.findOne({ email });
if (user.password === password) { /* видати токен */ }
```

<details><summary>Відповідь</summary>

Дві помилки. У базі лежить хеш, тому `===` з введеним паролем ніколи не дасть `true`; порівнювати треба через `await bcrypt.compare(password, user.password)`. До того ж, якщо користувача не знайдено, `user` дорівнює `null` і `user.password` кине TypeError. Потрібна перевірка `if (!user) → 401`.

</details>

**8. Напиши middleware, яке приймає `Authorization: Bearer <token>`.**

<details><summary>Відповідь</summary>

```js
const checkToken = (req, res, next) => {
  const [type, token] = (req.headers.authorization ?? "").split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).send({ error: "Need token" });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).send({ error: "Invalid or expired token" });
  }
};
```

</details>

**9. Напиши `login`.**

<details><summary>Відповідь</summary>

```js
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).send({ error: "Invalid email or password" });
    }
    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });
    res.send({ token });
  } catch (err) {
    next(err);
  }
};
```

</details>

**10. Чому не можна просто перевіряти на сервері `req.body.role === "admin"`?**

<details><summary>Відповідь</summary>

Тіло запиту формує клієнт, тож він напише туди що завгодно. Роль треба брати лише з перевіреного джерела: з payload після `jwt.verify` або з бази за `userId` з токена.

</details>

---

## Оновлення

| Дата       | Що додано                                  |
| ---------- | ------------------------------------------ |
| 2026-11-30 | Перша версія: 12 блоків за `04-token_JWT`  |
| 2026-11-30 | Блок 13: 20 питань співбесіди; блок 14: 10 задач для перевірки |
