# Docker — шпаргалка за ситуаціями

Ситуації з `tasks_all` і з чату. Кожен блок: **що бачиш → чому → що робити**.
Усі `docker compose` команди — **з папки проєкту**, де лежить `docker-compose-dev.yaml`:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all/04-token_JWT
```

## Зміст

0. [Схема: що де лежить](#0-схема-що-де-лежить)
1. [Щоденний цикл](#1-щоденний-цикл)
2. [`docker-compose-dev.yaml: no such file or directory`](#2-docker-compose-devyaml-no-such-file-or-directory)
3. [`docker ps` порожній](#3-docker-ps-порожній)
4. [`port is already allocated`](#4-port-is-already-allocated)
5. [Змінив код — чи перезапускати](#5-змінив-код--чи-перезапускати)
6. [Додав npm-пакет — `Cannot find module`](#6-додав-npm-пакет--cannot-find-module)
7. [Змінив `environment` у compose](#7-змінив-environment-у-compose)
8. [Сервер не відповідає — дивимось логи](#8-сервер-не-відповідає--дивимось-логи)
9. [Виконати команду всередині контейнера](#9-виконати-команду-всередині-контейнера)
10. [Подивитись базу Mongo](#10-подивитись-базу-mongo)
11. [Очистити базу / почати з нуля](#11-очистити-базу--почати-з-нуля)
12. [Звідки назви контейнерів і томів](#12-звідки-назви-контейнерів-і-томів)
13. [`start-dev.sh`: `Permission denied` і зайві рядки](#13-start-devsh-permission-denied-і-зайві-рядки)
14. [`permission denied ... docker.sock`](#14-permission-denied--dockersock)
15. [Місце на диску](#15-місце-на-диску)
16. [Команди для перевірки](#16-команди-для-перевірки)
17. [`mongo-learn` для тем 1 і 2: конфлікт імені](#17-mongo-learn-для-тем-1-і-2-конфлікт-імені)
18. [Питання співбесіди](#18-питання-співбесіди)
19. [Перевірка знань: задачі](#19-перевірка-знань-задачі)

---

## 0. Схема: що де лежить

```
04-token_JWT/
├── docker-compose-dev.yaml   ← які контейнери, порти, env, томи
├── start-dev.sh              ← up --build -d + ps
├── server/Dockerfile         ← як зібрати образ сервера
└── client/Dockerfile         ← як зібрати образ клієнта
```

| Сервіс       | Порт на ПК → у контейнері | Звідки відкривати          |
| ------------ | ------------------------- | -------------------------- |
| `client-dev` | `5173 → 5173`             | http://localhost:5173      |
| `server-dev` | `5000 → 5000`             | http://localhost:5000      |
| `mongo-dev`  | `27019 → 27017`           | Compass: `mongodb://localhost:27019` |

Усередині мережі compose сервіси бачать один одного **за назвою**: сервер ходить у `mongodb://mongo-dev:27017`, а не в `localhost`.

---

## 1. Щоденний цикл

```bash
./start-dev.sh                                   # зібрати й запустити у фоні
docker compose -f docker-compose-dev.yaml ps     # що запущено
docker compose -f docker-compose-dev.yaml logs -f server-dev   # логи (Ctrl+C — вийти з логів)
docker compose -f docker-compose-dev.yaml down   # зупинити й видалити контейнери (база лишається)
```

| Команда   | Що робить                                                   |
| --------- | ----------------------------------------------------------- |
| `up -d`   | створити й запустити контейнери у фоні                      |
| `--build` | перед запуском перезібрати образи (Dockerfile, package.json) |
| `ps`      | контейнери **цього** проєкту                                |
| `logs -f` | стежити за виводом (`console.log`, помилки)                 |
| `stop`    | зупинити, контейнери лишаються                              |
| `down`    | зупинити і видалити контейнери; томи (база) лишаються       |

Щоб не писати `-f docker-compose-dev.yaml` щоразу:

```bash
export COMPOSE_FILE=docker-compose-dev.yaml      # діє до закриття терміналу
docker compose ps
```

---

## 2. `docker-compose-dev.yaml: no such file or directory`

**Що бачиш**

```
$ docker compose -f docker-compose-dev.yaml ps
open /.../tasks_all/docker-compose-dev.yaml: no such file or directory
```

**Чому.** Команда запущена з `tasks_all`, а файл лежить у `tasks_all/04-token_JWT`. `docker compose` шукає файл у **поточній** папці.
`docker ps` при цьому працює — він показує всі контейнери на ПК і файл йому не потрібен.

**Що робити**

```bash
cd 04-token_JWT
docker compose -f docker-compose-dev.yaml ps
# або без cd:
docker compose -f 04-token_JWT/docker-compose-dev.yaml ps
```

---

## 3. `docker ps` порожній

**Чому.** Контейнери не запущені: після `down`, після перезавантаження ПК або `up` впав з помилкою.

```bash
docker ps -a                       # + зупинені: STATUS Exited (1) — впав
./start-dev.sh                     # запустити
docker compose -f docker-compose-dev.yaml logs server-dev   # якщо Exited — чому
```

---

## 4. `port is already allocated`

**Що бачиш**

```
Bind for 0.0.0.0:5000 failed: port is already allocated
```

**Чому.** Порт уже зайнятий. Типово:

| Хто зайняв                                 | Що робити                                                    |
| ------------------------------------------ | ------------------------------------------------------------ |
| запущений `03-docker` (ті самі 5000/5173/27019) | `cd ../03-docker && docker compose -f docker-compose-dev.yaml down` |
| `npm run dev` у звичайному терміналі       | `Ctrl+C` у тому терміналі                                    |
| невідомо                                   | `docker ps` (стовпчик PORTS) або `sudo ss -ltnp \| grep 5000` |

Одночасно може працювати лише один проєкт із тими самими портами.

---

## 5. Змінив код — чи перезапускати

**Ні.** У compose папки змонтовані в контейнер (`./server:/server`, `./client:/client`):

- сервер: nodemon бачить зміну і перезапускається сам;
- клієнт: Vite оновлює сторінку сам.

Перевірка: `logs -f server-dev` → `[nodemon] restarting due to changes...`.

Перезбирати (`--build`) треба лише після змін у `Dockerfile` або `package.json` (блок 6).

---

## 6. Додав npm-пакет — `Cannot find module`

**Що бачиш** (після `npm install jsonwebtoken` на ПК):

```
Error: Cannot find module 'jsonwebtoken'
```

**Чому.** `node_modules` у контейнері — окремий анонімний том (`/server/node_modules` у compose). Він лишився зі старого збирання і не бачить нового пакета.

**Що робити**

```bash
docker compose -f docker-compose-dev.yaml up --build -d -V
```

| Прапорець | Навіщо                                                 |
| --------- | ------------------------------------------------------ |
| `--build` | `npm install` в образі з новим `package.json`          |
| `-V`      | перестворити анонімні томи — старий `node_modules` іде |

Без `-V` образ новий, а `node_modules` у контейнері старий — помилка лишається.

---

## 7. Змінив `environment` у compose

Наприклад, додав `JWT_SECRET`. Образ перезбирати не треба — досить перестворити контейнер:

```bash
docker compose -f docker-compose-dev.yaml up -d
# → Container 04-token_jwt-server-dev-1  Recreated
```

Перевірити, що змінна дійшла:

```bash
docker compose -f docker-compose-dev.yaml exec server-dev printenv JWT_SECRET
```

---

## 8. Сервер не відповідає — дивимось логи

```bash
docker compose -f docker-compose-dev.yaml logs --tail 50 server-dev
```

| У логах                                  | Причина / що робити                                      |
| ---------------------------------------- | -------------------------------------------------------- |
| `Unable to start server ... ECONNREFUSED` | Mongo ще не піднялась або не той `DB_URL`: має бути `mongo-dev:27017` |
| `Cannot find module '...'`               | блок 6                                                   |
| `[nodemon] app crashed`                  | помилка в коді: виправити файл, nodemon перезапуститься  |

Клієнт: `logs client-dev` → має бути `Local: http://localhost:5173/`.

---

## 9. Виконати команду всередині контейнера

```bash
docker compose -f docker-compose-dev.yaml exec server-dev sh          # оболонка; exit — вийти
docker compose -f docker-compose-dev.yaml exec server-dev ls node_modules | grep jsonweb
docker compose -f docker-compose-dev.yaml exec client-dev npx vite build   # перевірити збірку
```

`exec` — у запущений контейнер. Якщо контейнер впав, `exec` не спрацює: дивитись `logs`.

---

## 10. Подивитись базу Mongo

```bash
docker compose -f docker-compose-dev.yaml exec mongo-dev mongosh chat
```

```js
show collections
db.users.find({}, { password: 0 })
db.messages.countDocuments()
```

Або з ПК через Compass: `mongodb://localhost:27019/chat`.

---

## 11. Очистити базу / почати з нуля

```bash
docker compose -f docker-compose-dev.yaml down -v
./start-dev.sh
```

`-v` видаляє томи проєкту → **база стирається**. Без `-v` дані лишаються між запусками.

---

## 12. Звідки назви контейнерів і томів

Назва проєкту = назва папки малими літерами: `04-token_JWT` → `04-token_jwt`.

```
04-token_jwt-server-dev-1        ← <проєкт>-<сервіс>-<номер>
04-token_jwt_mongo-dev-data      ← том бази
```

Тому в `03-docker` і `04-token_JWT` **різні бази**: `03-docker_mongo-dev-data` і `04-token_jwt_mongo-dev-data`.
Скопіював проєкт у нову папку — у нього порожня база.

```bash
docker volume ls | grep mongo
```

---

## 13. `start-dev.sh`: `Permission denied` і зайві рядки

**`Permission denied`**

```bash
chmod +x start-dev.sh
./start-dev.sh
```

**Зайві рядки в кінці.** Якщо скрипт скопійовано з markdown разом із блоком інструкції, наприкінці файлу опиняються:

````
```

```bash
chmod +x start-dev.sh
./start-dev.sh
````

Скрипт тоді запускає сам себе знову. Останній рядок `start-dev.sh` має бути `echo "-----> Logs: ..."`. Перевірка: `tail -3 start-dev.sh`.

---

## 14. `permission denied ... docker.sock`

```
permission denied while trying to connect to the Docker daemon socket
```

Користувач не в групі `docker`:

```bash
sudo usermod -aG docker $USER
# вийти з системи і зайти знову (або: newgrp docker)
```

---

## 15. Місце на диску

```bash
docker system df                  # скільки займають образи / контейнери / томи
docker image prune                # видалити «висячі» образи після перезбирань
docker volume ls                  # усі томи; старі бази чужих проєктів
docker volume rm <назва>          # видалити конкретний том (дані зникнуть)
```

`docker system prune -a --volumes` видаляє **все** невикористане, зокрема бази зупинених проєктів. Тільки якщо точно не шкода.

---

## 16. Команди для перевірки

| Команда                                              | Що показує                                    |
| ---------------------------------------------------- | --------------------------------------------- |
| `docker ps`                                          | усі запущені контейнери на ПК                 |
| `docker ps -a`                                       | + зупинені (`Exited`)                         |
| `docker compose -f docker-compose-dev.yaml ps`       | контейнери цього проєкту                      |
| `docker compose -f docker-compose-dev.yaml logs -f <сервіс>` | вивід сервісу наживо                  |
| `docker compose -f docker-compose-dev.yaml config`   | compose-файл після підстановок (перевірка синтаксису) |
| `docker compose -f docker-compose-dev.yaml exec <сервіс> sh` | оболонка в контейнері                 |
| `docker volume ls`                                   | томи (бази)                                   |
| `docker images`                                      | образи                                        |
| `docker system df`                                   | місце на диску                                |

---

## 17. `mongo-learn` для тем 1 і 2: конфлікт імені

База для `01-mongoose` і `02-socket` — теж через Compose, але файл лежить у корені `tasks_all`:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
docker compose up -d              # файл docker-compose.yaml — без -f
docker compose ps                 # → mongo-learn  Up  0.0.0.0:27018->27017/tcp
```

**Що бачиш**

```
Conflict. The container name "/mongo-learn" is already in use by container "..."
```

**Чому.** Контейнер `mongo-learn` колись створено через `docker run`, а не Compose. Compose не може створити свій з тим самим `container_name`. Дані старого лежать в **анонімному** томі (довга назва з цифр).

**Що робити** — перенести дані в том Compose і видалити старий контейнер:

```bash
# 1. назва анонімного тому (рядок з /data/db)
docker inspect mongo-learn --format '{{range .Mounts}}{{.Name}} {{.Destination}}{{"\n"}}{{end}}'

# 2. зупинити і скопіювати дані (OLD — назва з кроку 1)
docker stop mongo-learn
OLD=<назва_тому>
docker volume create tasks_all_mongo-learn-data
docker run --rm -v $OLD:/old:ro -v tasks_all_mongo-learn-data:/new alpine cp -a /old/. /new/

# 3. видалити старий контейнер (без -v: анонімний том лишається як резервна копія)
docker rm mongo-learn

# 4. підняти через Compose і перевірити
docker compose up -d
docker exec mongo-learn mongosh --quiet --eval 'show dbs'    # → learn, chat
```

Дані не потрібні — досить `docker rm -f mongo-learn` і `docker compose up -d`.

Резервну копію, коли переконався, що все на місці: `docker volume rm <OLD>`.

---

## 18. Питання співбесіди

Загальні питання про Docker і Compose, без прив'язки до проєкту. Відповідай коротко: **що це → для чого → приклад**.

**1. Що таке Docker і навіщо він?**

Інструмент, який запаковує застосунок разом з усім, що йому потрібно (Node потрібної версії, бібліотеки, налаштування), в образ і запускає його в ізольованому контейнері. Через це «у мене працює» стає «працює скрізь»: однаково на ПК розробника, у CI і на сервері.

**2. Чим контейнер відрізняється від віртуальної машини?**

| Віртуальна машина                        | Контейнер                                          |
| ---------------------------------------- | -------------------------------------------------- |
| своя повна ОС зі своїм ядром             | спільне ядро хоста, ізольовані лише процеси й файли |
| гігабайти, запуск — хвилини              | мегабайти, запуск — секунди                        |
| сильніша ізоляція                        | легший, на одному хості їх можна запустити сотні   |

**3. Чим образ (image) відрізняється від контейнера?**

**Образ** — незмінний шаблон: файли і команда запуску, як клас. **Контейнер** — запущений екземпляр образу зі своїм шаром для запису, як об'єкт класу. З одного образу можна запустити багато контейнерів.

**4. Основні інструкції Dockerfile?**

```dockerfile
FROM node:22-alpine          # базовий образ
WORKDIR /app                 # робоча папка
COPY package*.json ./        # скопіювати файли з ПК
RUN npm ci                   # виконати під час збирання
COPY . .
ENV NODE_ENV=production      # змінна середовища
EXPOSE 5000                  # документація: який порт слухає
CMD ["node", "index.js"]     # що запустити при старті контейнера
```

**5. Що таке шари і кеш? Чому `COPY package*.json` іде перед `COPY . .`?**

Кожна інструкція створює шар, і Docker кешує шари. Якщо файли для `COPY` не змінились, береться кеш, а з ним кеш і всіх наступних шарів. Код змінюється часто, а залежності рідко. Тож спершу копіюють лише `package.json`, роблять `npm ci`, і цей важкий крок кешується, а вже потім копіюють код.

**6. Чим відрізняються `RUN`, `CMD` і `ENTRYPOINT`?**

`RUN` виконується **під час збирання** образу (`npm ci`). `CMD` — команда **за замовчуванням під час старту** контейнера; її можна замінити: `docker run img sh`. `ENTRYPOINT` — фіксована команда, а `CMD` тоді стає її аргументами.

**7. Навіщо `.dockerignore`?**

Щоб не відправляти в контекст збирання зайве: `node_modules`, `.git`, `.env`, `dist`. Образ стає меншим, збирання швидшим, а секрети не потрапляють в образ.

**8. Які бувають томи (volumes)?**

| Вид             | Запис у compose                | Для чого                                    |
| --------------- | ------------------------------ | ------------------------------------------- |
| іменований том  | `db-data:/data/db`             | дані бази: переживуть видалення контейнера  |
| bind mount      | `./server:/app`                | dev: зміни коду на ПК одразу видно в контейнері |
| анонімний том   | `/app/node_modules`            | «захистити» папку контейнера від bind mount  |

Без тому все записане в контейнері зникає разом із ним.

**9. Що означає `ports: "8080:80"`?**

`ПОРТ_НА_ПК:ПОРТ_У_КОНТЕЙНЕРІ`. Запит на `localhost:8080` хоста потрапить на порт 80 всередині контейнера.

**10. Що таке Docker Compose?**

Опис кількох контейнерів (сервіси, порти, томи, змінні, мережа) в одному YAML-файлі. Усе піднімається однією командою `docker compose up` замість кількох довгих `docker run`.

**11. Як контейнери в Compose знаходять один одного?**

Compose створює спільну мережу, а ім'я сервісу стає DNS-ім'ям. Сервер звертається до бази як `mongodb://mongo:27017`, а не `localhost`. `localhost` у контейнері — це сам контейнер.

**12. Що робить `depends_on`?**

Задає порядок **запуску** контейнерів, але не чекає, поки сервіс буде **готовий** приймати з'єднання. Щоб чекати готовності, додають `healthcheck` і `depends_on: { db: { condition: service_healthy } }`, або застосунок сам повторює спробу підключення.

**13. Як передати налаштування й секрети?**

Через `environment:` або `env_file: .env` у compose, а в коді читати `process.env.X`. Секрети не пишуть у Dockerfile (вони залишаться в шарах образу) і не комітять `.env`.

**14. Основні команди Compose?**

| Команда              | Що робить                                             |
| -------------------- | ----------------------------------------------------- |
| `up -d`              | створити й запустити у фоні                           |
| `up --build`         | спершу перезібрати образи                             |
| `ps`, `logs -f`      | стан і логи                                           |
| `exec <сервіс> sh`   | оболонка в запущеному контейнері                      |
| `stop` / `start`     | зупинити / запустити, контейнери лишаються            |
| `down`               | видалити контейнери й мережу; томи лишаються          |
| `down -v`            | разом з томами (дані бази зникнуть)                   |

**15. Що таке multi-stage build?**

Кілька `FROM` в одному Dockerfile. Перший етап збирає (повний Node, devDependencies), а в останній копіюється лише результат. Підсумковий образ малий і без зайвих інструментів.

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN npm ci && npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
```

**16. Чи відкриває `EXPOSE` порт?**

Ні. Це лише документація: «застосунок слухає цей порт». Відкриває порт назовні `-p` або `ports:`.

**17. Навіщо образи `alpine`?**

Alpine — мінімальний Linux на кілька мегабайтів. Образи менші, завантажуються швидше і містять менше вразливостей. Мінус: інша стандартна бібліотека (musl), тож деякі нативні пакети треба збирати.

**18. Як дебажити контейнер?**

`docker compose logs -f <сервіс>` — вивід застосунку. `docker compose exec <сервіс> sh` — зайти всередину. `docker ps -a` — статус і код виходу. `docker inspect <контейнер>` — усі налаштування: томи, мережа, змінні.

**19. Навіщо в dev-compose рядок `/app/node_modules`?**

Bind mount `./server:/app` накриває папку контейнера папкою з ПК, а там `node_modules` може не бути зовсім або він зібраний під іншу ОС. Анонімний том на `/app/node_modules` залишає в контейнері ту папку, яку створив `npm install` під час збирання.

**20. Що таке restart policy?**

Що робити, коли контейнер зупинився: `no` (за замовчуванням), `always`, `on-failure`, `unless-stopped` — перезапускати завжди, крім випадку, коли його зупинили вручну. Ця політика піднімає контейнер і після перезавантаження ПК.

---

## 19. Перевірка знань: задачі

Спершу дай відповідь сам, потім розгорни.

**1. Знайди проблему в Dockerfile.**

```dockerfile
FROM node:22
WORKDIR /app
COPY . .
RUN npm install
CMD ["node", "index.js"]
```

<details><summary>Відповідь</summary>

1. `COPY . .` стоїть перед `npm install`, тож будь-яка зміна коду скидає кеш, і залежності ставляться заново щоразу. Спершу `COPY package*.json ./` → `RUN npm ci`, потім `COPY . .`.
2. Без `.dockerignore` в образ потрапить локальний `node_modules`.
3. `node:22` важкий; для production краще `node:22-alpine` і `npm ci --omit=dev`.

</details>

**2. Сервер у контейнері не може підключитися до бази.**

```yaml
services:
  api:
    environment:
      DB_URL: mongodb://localhost:27017/app
  mongo:
    image: mongo:8
```

<details><summary>Відповідь</summary>

`localhost` у контейнері `api` вказує на сам `api`, а не на базу. Треба ім'я сервісу: `mongodb://mongo:27017/app`.

</details>

**3. `ports: "3001:3000"`. На якому порту слухає застосунок і яку адресу відкривати в браузері?**

<details><summary>Відповідь</summary>

Застосунок у контейнері слухає 3000. У браузері на ПК — `http://localhost:3001`.

</details>

**4. Виконали `docker compose down`, потім `up`. Чи залишились дані бази? А після `down -v`?**

<details><summary>Відповідь</summary>

Після `down` дані на місці, якщо база на іменованому томі, бо `down` томи не видаляє. Після `down -v` томи видалено, і база порожня.

</details>

**5. Додали пакет у `package.json`, `docker compose up --build`, а в логах `Cannot find module`. Чому?**

<details><summary>Відповідь</summary>

`node_modules` у контейнері лежить в анонімному томі, і Compose підключає старий том до нового контейнера. Образ новий, а папка стара. Треба `docker compose up --build -V`: прапорець `-V` перестворює анонімні томи.

</details>

**6. Сервер стартує раніше за базу і падає з `ECONNREFUSED`, хоча є `depends_on: [mongo]`. Чому і що робити?**

<details><summary>Відповідь</summary>

`depends_on` лише запускає `mongo` першим, але не чекає, поки база прийматиме з'єднання. Варіанти: `healthcheck` для mongo і `condition: service_healthy`, або повторні спроби підключення в коді, або `restart: on-failure` для сервера.

</details>

**7. Чим відрізняються ці два записи?**

```yaml
volumes:
  - ./data:/data/db
  - db-data:/data/db
```

<details><summary>Відповідь</summary>

Перший — bind mount: папка `./data` поруч із compose-файлом, її видно на ПК. Другий — іменований том, яким керує Docker (`docker volume ls`), і на ПК він лежить у службовій папці Docker. Для бази зазвичай беруть іменований том.

</details>

**8. Напиши Dockerfile для Node-сервера (production): маленький образ, лише production-залежності, не від root.**

<details><summary>Відповідь</summary>

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 5000
CMD ["node", "index.js"]
```

</details>

**9. Напиши compose: сервер з `./server` і MongoDB з постійними даними. Сервер на 5000, база доступна з ПК на 27018.**

<details><summary>Відповідь</summary>

```yaml
services:
  server:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      DB_URL: mongodb://mongo:27017/app
    depends_on:
      - mongo
  mongo:
    image: mongo:8
    ports:
      - "27018:27017"
    volumes:
      - mongo-data:/data/db

volumes:
  mongo-data:
```

</details>

**10. Контейнер одразу завершується: `docker ps` порожньо, `docker ps -a` показує `Exited (1)`. Як знайти причину?**

<details><summary>Відповідь</summary>

`docker logs <контейнер>` або `docker compose logs <сервіс>` — там буде помилка застосунку. `Exited (0)` означає, що процес просто завершився, бо команда не була довготривалою. `exec` не допоможе: контейнер не запущений. Можна запустити його з оболонкою: `docker compose run <сервіс> sh`.

</details>

---

## Оновлення

| Дата       | Що додано                                                       |
| ---------- | --------------------------------------------------------------- |
| 2026-11-30 | Перша версія: 16 блоків, зокрема `no such file` при `compose ps` |
| 2026-11-30 | Блок 17: `mongo-learn` через Compose, перенесення даних зі старого контейнера |
| 2026-11-30 | Блок 18: 20 питань співбесіди; блок 19: 10 задач для перевірки |
