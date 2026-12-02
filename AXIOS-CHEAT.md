# Axios interceptors — шпаргалка за ситуаціями

Ситуації з `04-token_JWT/client/src/api/http.js`. Окремої папки для теми немає: інтерсептори вже є в проєкті теми 4. Кожен блок: **що бачиш → чому → що робити**.

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all/04-token_JWT
./start-dev.sh                    # http://localhost:5173
```

## Зміст

0. [Схема: де стоять інтерсептори](#0-схема-де-стоять-інтерсептори)
1. [Чотири функції в `http.js`](#1-чотири-функції-в-httpjs)
2. [`Cannot destructure property 'data' of undefined`](#2-cannot-destructure-property-data-of-undefined)
3. [Невірний пароль, а на формі `Cannot destructure...`](#3-невірний-пароль-а-на-формі-cannot-destructure)
4. [`401 Need token`, хоча залогінений](#4-401-need-token-хоча-залогінений)
5. [Після логіну токен не зберігся](#5-після-логіну-токен-не-зберігся)
6. [Зіпсований токен не прибирається](#6-зіпсований-токен-не-прибирається)
7. [На формі `Request failed with status code 401` замість тексту сервера](#7-на-формі-request-failed-with-status-code-401-замість-тексту-сервера)
8. [`Network Error`](#8-network-error)
9. [Експерименти: зламати й подивитись](#9-експерименти-зламати-й-подивитись)
10. [Команди для перевірки](#10-команди-для-перевірки)
11. [Питання співбесіди](#11-питання-співбесіди)
12. [Перевірка знань: задачі](#12-перевірка-знань-задачі)

---

## 0. Схема: де стоять інтерсептори

```
Компонент → api/auth.js, api/messages.js
              │  http.get / http.post            (http = axios.create, НЕ голий axios)
              ▼
     interceptors.request   → додати headers.Authorization = token
              ▼
          сервер :5000
              ▼
     interceptors.response  → успіх: якщо в data є token → localStorage
                              помилка: 401 → прибрати токен; далі Promise.reject(err)
              ▼
Компонент: then(...) / catch(...)
```

Інтерсептори спрацьовують **лише** для запитів через `http` з `api/http.js`.

---

## 1. Чотири функції в `http.js`

| Інтерсептор                  | Що робить у проєкті                         | Обов'язково повернути         |
| ---------------------------- | ------------------------------------------- | ----------------------------- |
| request (успіх)              | `config.headers.Authorization = token`      | `return config`               |
| response (успіх)             | `response.data.token` → `localStorage`      | `return response`             |
| response (помилка)           | 401 → `removeAccessToken()`                 | `return Promise.reject(err)`  |

Request-помилку (друга функція в `request.use`) у проєкті не обробляємо — вона майже не трапляється.

Що далі отримає твій код, залежить від того, що повернув інтерсептор. Забув `return` — усе ламається (блоки 2, 3).

---

## 2. `Cannot destructure property 'data' of undefined`

**Що бачиш:** логін з правильним паролем → на формі ця помилка.

**Чому.** У response-інтерсепторі (успіх) немає `return response`. Функція повернула `undefined`, і в `auth.login` прийшло `undefined` замість відповіді:

```js
const { data } = await http.post("/auth/login", ...);   // data з undefined → помилка
```

**Що робити**

```js
(response) => {
  if (response.data.token) {
    localStorage.setItem(ACCESS_TOKEN, response.data.token);
  }
  return response;          // ← без цього рядка
},
```

Те саме з request: немає `return config` → запит не піде взагалі.

---

## 3. Невірний пароль, а на формі `Cannot destructure...`

**Чому.** У response-інтерсепторі (помилка) немає `return Promise.reject(err)`. Помилку «проковтнули»: замість `catch` спрацював звичайний шлях з `undefined`. Справжній текст «Invalid email or password» загубився.

**Що робити**

```js
(err) => {
  if (err.response?.status === 401) {
    removeAccessToken();
  }
  return Promise.reject(err);   // ← передати помилку далі в catch компонента
},
```

---

## 4. `401 Need token`, хоча залогінений

**Чому.** Запит іде не через `http`, а через голий `axios` — без інтерсептора, без заголовка.

```js
// ❌ api/messages.js
import axios from "axios";
axios.get("http://localhost:5000/api/messages");

// ✅
import http from "./http";
http.get("/messages");          // baseURL уже в http
```

Перевір: F12 → Network → `messages` → Request Headers. Немає `Authorization` → запит не через `http`.

---

## 5. Після логіну токен не зберігся

**Що бачиш:** логін OK, але в Local Storage немає `accessToken`, далі всі запити 401.

| Причина                                         | Перевір                                         |
| ----------------------------------------------- | ----------------------------------------------- |
| сервер повертає токен під іншим ім'ям (`accessToken`, `tokenPair`) | Network → `login` → Response: має бути `{ user, token }` |
| інтерсептор шукає `response.token` замість `response.data.token` | у відповіді axios тіло лежить у `data`  |
| ключ різний: зберігаєш `"token"`, читаєш `"accessToken"` | обидва місця беруть `CONSTANTS.ACCESS_TOKEN` |

---

## 6. Зіпсований токен не прибирається

**Що бачиш:** у Local Storage старий токен, кожен F5 — 401, форма логіну працює, але щось «залипло».

**Чому.** Немає обробки 401 у response-інтерсепторі (помилка). Видаляти токен треба в одному місці, а не в кожному `catch`.

**Перевірка:** F12 → Application → Local Storage → допиши в кінець `accessToken` букву `x` → F5. Має бути: `me` → 401 → `accessToken` зник → форма Login.

---

## 7. На формі `Request failed with status code 401` замість тексту сервера

**Чому.** `err.message` — текст від axios. Текст від сервера лежить глибше: `err.response.data.errors[0].title`.

**Як у проєкті** (`http.js`):

```js
export const getErrorMessage = (err) =>
  err.response?.data?.errors?.[0]?.title ?? err.message;
```

У компоненті: `catch (err) { setError(getErrorMessage(err)); }`. `?.` — бо при `Network Error` `err.response` немає.

---

## 8. `Network Error`

**Чому.** Відповіді немає взагалі: сервер не запущений, впав, або CORS.

```bash
docker compose -f docker-compose-dev.yaml ps                   # server-dev Up?
docker compose -f docker-compose-dev.yaml logs --tail 30 server-dev
```

У консолі браузера `blocked by CORS policy` — дивись [SOCKET-CHEAT.md, блок 2](SOCKET-CHEAT.md#2-blocked-by-cors-policy).

---

## 9. Експерименти: зламати й подивитись

Кожен — змінити рядок у `http.js`, подивитись, повернути назад (`git restore client/src/api/http.js`).

| Що зробити                                  | Що побачиш                                                    |
| ------------------------------------------- | ------------------------------------------------------------- |
| прибрати `return response`                  | логін: `Cannot destructure property 'data'...` (блок 2)       |
| прибрати `return Promise.reject(err)`       | невірний пароль: `Cannot destructure...` замість тексту (блок 3) |
| прибрати рядок `config.headers.Authorization = token` | після логіну чат: 401 «Need token»                  |
| у `messages.js` замінити `http` на `axios`  | чат: 401 «Need token» (блок 4)                                |
| дописати `x` у токен у Local Storage, F5    | токен зник, форма Login (блок 6)                              |

---

## 10. Команди для перевірки

| Що                        | Де / як                                                      |
| ------------------------- | ------------------------------------------------------------ |
| токен                     | F12 → Application → Local Storage → `accessToken`            |
| заголовок пішов           | F12 → Network → запит → Request Headers → `Authorization`    |
| що відповів сервер        | F12 → Network → запит → Response                             |
| помилка в коді клієнта    | F12 → Console                                                |
| логи клієнта (Vite)       | `docker compose -f docker-compose-dev.yaml logs -f client-dev` |

---

## 11. Питання співбесіди

Загальні питання про Axios та інтерсептори, без прив'язки до проєкту. Відповідай коротко: **що це → для чого → приклад**.

**1. Що таке Axios?**

HTTP-клієнт для браузера і Node.js, побудований на промісах. Шле запити і повертає відповідь з уже розібраним JSON.

```js
const res = await axios.get("/api/users");
console.log(res.data);
```

**2. Чим Axios відрізняється від `fetch`?**

| `fetch`                                         | Axios                                       |
| ----------------------------------------------- | ------------------------------------------- |
| вбудований у браузер, ставити не треба          | окрема бібліотека                           |
| JSON треба розбирати самому: `await res.json()` | JSON уже лежить у `res.data`                |
| 404 і 500 **не** вважає помилкою, треба перевіряти `res.ok` | статус не 2xx — проміс відхиляється, спрацьовує `catch` |
| інтерсепторів немає                             | є інтерсептори request і response           |
| тіло треба самому перетворити: `JSON.stringify` | об'єкт сам перетворюється на JSON           |

**3. Що таке `axios.create`?**

Створює окремий екземпляр зі своїми налаштуваннями: базова адреса, заголовки, таймаут, свої інтерсептори. Так не треба повторювати одне й те саме в кожному запиті.

```js
const api = axios.create({ baseURL: "https://api.example.com", timeout: 5000 });
api.get("/users");            // → https://api.example.com/users
```

**4. Що таке interceptor?**

Функція, яку Axios викликає автоматично для **кожного** запиту перед відправкою або для кожної відповіді до того, як вона потрапить у `then` чи `catch`. Схоже на middleware в Express, тільки на клієнті.

**5. Які бувають інтерсептори і що вони отримують?**

```js
api.interceptors.request.use(
  (config) => config,               // перед відправкою: налаштування запиту
  (error) => Promise.reject(error), // запит не вдалося підготувати
);
api.interceptors.response.use(
  (response) => response,           // статус 2xx
  (error) => Promise.reject(error), // не 2xx, мережа, таймаут
);
```

**6. Навіщо в інтерсепторі `return config` і `return response`?**

Те, що поверне інтерсептор, піде далі по ланцюжку. Забув `return config` — запит не відправиться, бо налаштувань немає. Забув `return response` — у твій `then` прийде `undefined`.

**7. Навіщо `return Promise.reject(error)` в обробнику помилки?**

Щоб помилка дійшла до `catch` у коді, який робив запит. Якщо повернути щось інше або нічого, Axios вважатиме помилку обробленою: спрацює `then` з цим значенням, а `catch` ні.

**8. У якому порядку спрацьовують кілька інтерсепторів?**

Request-інтерсептори спрацьовують у **зворотному** порядку: останній доданий першим. Response-інтерсептори — у порядку **додавання**.

**9. Як прибрати інтерсептор?**

`use` повертає id. Його передають в `eject`:

```js
const id = api.interceptors.request.use(addToken);
api.interceptors.request.eject(id);
```

**10. Що лежить в об'єкті відповіді?**

```js
{ data, status, statusText, headers, config, request }
```

`data` — тіло відповіді, `status` — код (200), `config` — з якими налаштуваннями пішов запит.

**11. Що лежить в об'єкті помилки?**

| Поле             | Коли є                                                                 |
| ---------------- | ---------------------------------------------------------------------- |
| `error.response` | сервер відповів зі статусом не 2xx: є `status` і `data`                |
| `error.request`  | запит пішов, але відповіді немає: мережа, CORS, сервер лежить          |
| `error.message`  | завжди: `"Request failed with status code 404"`, `"Network Error"`     |
| `error.config`   | налаштування запиту: його можна повторити                              |
| `error.code`     | `ERR_NETWORK`, `ECONNABORTED` (таймаут), `ERR_CANCELED`                |

Тому статус беруть безпечно: `error.response?.status`.

**12. Які статуси Axios вважає помилкою?**

За замовчуванням усе, що не 2xx. Змінити можна через `validateStatus`:

```js
axios.get(url, { validateStatus: (s) => s < 500 });   // 404 прийде в then
```

**13. Для чого інтерсептори використовують на практиці?**

- додати токен у кожен запит;
- обробити 401 в одному місці: вийти з акаунта або оновити токен;
- показати й сховати лоадер;
- логувати запити;
- показувати однакові повідомлення про помилки;
- одразу повертати `response.data`.

**14. Як через інтерсептор оновити токен (refresh)?**

На 401 response-інтерсептор отримує новий accessToken, а потім повторює запит, який упав, через `error.config`. Прапорець `_retry` потрібен, щоб не потрапити в нескінченний цикл, якщо refresh теж поверне 401.

**15. Як скасувати запит?**

Через `AbortController`. Старий `CancelToken` застарів.

```js
const controller = new AbortController();
axios.get("/search", { signal: controller.signal });
controller.abort();     // у catch: axios.isCancel(err) === true
```

**16. Що таке `timeout`?**

Скільки мілісекунд чекати відповідь. Якщо час минув, запит обривається з `error.code === "ECONNABORTED"`. За замовчуванням `0`, тобто чекати без кінця.

**17. Чим `params` відрізняється від `data`?**

`params` — це query-рядок в URL. `data` — тіло запиту для POST, PUT і PATCH. Об'єкт у `data` Axios сам перетворить на JSON і поставить заголовок `Content-Type: application/json`.

```js
axios.get("/users", { params: { page: 2 } });       // /users?page=2
axios.post("/users", { name: "Ann" });              // тіло JSON
```

**18. Що таке `defaults` і який пріоритет налаштувань?**

Пріоритет від найслабшого до найсильнішого: налаштування бібліотеки за замовчуванням → `instance.defaults` → `config` конкретного запиту. Перемагає те, що вказано в самому запиті.

```js
api.defaults.headers.common["Accept-Language"] = "uk";
```

**19. Як зробити кілька запитів паралельно?**

Через `Promise.all`. Старий `axios.all` застарів.

```js
const [users, posts] = await Promise.all([api.get("/users"), api.get("/posts")]);
```

Якщо впаде хоча б один запит, впаде весь `Promise.all`. Якщо потрібні всі результати, навіть з помилками, — бери `Promise.allSettled`.

**20. Чому інтерсептори вішають на екземпляр, а не на глобальний `axios`?**

Глобальний інтерсептор спрацює на **всі** запити: до чужих API, до сервісу refresh, у сторонніх бібліотеках. Екземпляр обмежує дію одним API. Ще одна причина: запит refresh роблять голим `axios`, щоб він не пройшов через той самий інтерсептор 401.

---

## 12. Перевірка знань: задачі

Спершу дай відповідь сам, потім розгорни.

**1. Що виведе в консоль?**

```js
const api = axios.create();
api.interceptors.request.use((c) => { console.log("A"); return c; });
api.interceptors.request.use((c) => { console.log("B"); return c; });
api.interceptors.response.use((r) => { console.log("C"); return r; });
api.interceptors.response.use((r) => { console.log("D"); return r; });
await api.get("/ok");
```

<details><summary>Відповідь</summary>

`B A C D`. Request-інтерсептори йдуть у зворотному порядку, response — у порядку додавання.

</details>

**2. Знайди помилку.**

```js
api.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${localStorage.getItem("token")}`;
});
```

<details><summary>Відповідь</summary>

Немає `return config`. Інтерсептор повертає `undefined`, Axios падає з помилкою ще до відправки, і запит не йде на сервер.

</details>

**3. Що прийде в `then`, а що в `catch`?**

```js
api.interceptors.response.use(
  (r) => r,
  (err) => err,
);
api.get("/not-found").then((r) => console.log("then", r)).catch(() => console.log("catch"));
```

<details><summary>Відповідь</summary>

Спрацює `then`, і в `r` буде об'єкт помилки AxiosError. Обробник повернув помилку як звичайне значення, а не `Promise.reject(err)`, тому проміс вважається успішним.

</details>

**4. Сервер повернув 404. Що виведе?**

```js
try {
  const res = await axios.get("/missing");
  console.log("ok", res.status);
} catch (err) {
  console.log("err", err.response.status);
}
```

<details><summary>Відповідь</summary>

`err 404`. Статус не 2xx, тому проміс відхилено. Для порівняння: `fetch` у такій ситуації пішов би в «ok».

</details>

**5. Сервер вимкнений. Що буде в цьому коді?**

```js
catch (err) {
  console.log(err.response.status);
}
```

<details><summary>Відповідь</summary>

`TypeError: Cannot read properties of undefined`. Відповіді немає, тому `err.response` дорівнює `undefined`. Правильно так: `err.response?.status`, а `err.message` у браузері буде `"Network Error"`.

</details>

**6. Що зміниться у викликах після цього інтерсептора?**

```js
api.interceptors.response.use((response) => response.data);
```

<details><summary>Відповідь</summary>

Скрізь, де писали `const { data } = await api.get(...)`, тепер `const data = await api.get(...)`. Старий код отримає `undefined`, бо в тілі відповіді немає поля `data`. Ще наслідок: `status` і `headers` у `then` більше не доступні.

</details>

**7. Напиши інтерсептор, який додає токен, лише якщо він є.**

<details><summary>Відповідь</summary>

```js
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

</details>

**8. Напиши обробку 401: прибрати токен і перейти на `/login`, а помилку не загубити.**

<details><summary>Відповідь</summary>

```js
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);
```

</details>

**9. Пошук: кожна нова літера шле запит. Як скасувати попередній?**

<details><summary>Відповідь</summary>

```js
let controller;

const search = async (q) => {
  controller?.abort();                       // скасувати попередній
  controller = new AbortController();
  try {
    const { data } = await api.get("/search", { params: { q }, signal: controller.signal });
    return data;
  } catch (err) {
    if (axios.isCancel(err)) return;         // скасований — це не помилка
    throw err;
  }
};
```

</details>

**10. Напиши refresh: на 401 один раз оновити токен і повторити запит.**

<details><summary>Відповідь</summary>

```js
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;                                   // не зациклитись
      const { data } = await axios.post("/api/auth/refresh", {  // голий axios, без інтерсептора
        refreshToken: localStorage.getItem("refreshToken"),
      });
      localStorage.setItem("token", data.accessToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);                                     // повторити запит
    }
    return Promise.reject(error);
  },
);
```

</details>

---

## Оновлення

| Дата       | Що додано                                         |
| ---------- | ------------------------------------------------- |
| 2026-11-30 | Перша версія: 10 блоків за `04-token_JWT/client`  |
| 2026-11-30 | Блок 11: 20 питань співбесіди; блок 12: 10 задач для перевірки |
