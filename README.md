# Онлайн-аптека: сповіщення в реальному часі та email (NestJS)

Практична робота №10, **варіант 5** — *Онлайн-аптека*.
Реалізовано всі три рівні: WebSocket-шлюз (Socket.IO) із кімнатами, потік Server-Sent Events, відправка HTML-листів через `nodemailer` та Mailpit.

| Параметр варіанта | Значення |
|---|---|
| Кімната (Room) | `prescription_<rxId>` (наприклад, `prescription_101`) |
| WebSocket-подія | `prescriptionApproved` (для відхиленого рецепта — `prescriptionRejected`) |
| Email-нотифікація | Верифікація рецепта фармацевтом та готовність ліків |
| REST-ендпоінт сценарію | `PATCH /prescriptions/:id/status` |

## Технології

NestJS 10, `@nestjs/websockets` + `@nestjs/platform-socket.io` (Socket.IO 4), RxJS, `nodemailer`, Mailpit (Docker), `class-validator`.
База даних не потрібна: рецепти зберігаються в пам'яті (3 демонстраційні рецепти з id `101`, `102`, `103`).

## Запуск

```bash
npm install
docker compose up -d        # Mailpit: SMTP 1025, Web UI http://localhost:8025
cp .env.example .env        # за потреби змініть налаштування
npm run start:dev
```

Після старту:

* клієнт: <http://localhost:3000/client.html> (відкрийте у двох вкладках);
* пошта (Mailpit): <http://localhost:8025>;
* SSE-потік: <http://localhost:3000/notifications/events/stream>.

## Перевірка сценарію

1. Відкрийте `client.html` у двох вкладках, у кожній натисніть **«Приєднатися»** до кімнати `prescription_101`.
2. Підключіть SSE-потік у третьому блоці: кожні 5 секунд приходять метрики.
3. У блоці «Зміна статусу рецепта» натисніть **«Змінити статус»** (або виконайте запит із `requests.http` / `bash scripts/demo.sh`).
4. У обох вкладках миттєво з'являється подія `prescriptionApproved`, а в Mailpit — HTML-лист пацієнтові.

Приклад виведення сервера:

```text
[Nest] LOG [EventsGateway] EventsGateway initialized
[Nest] LOG [RoutesResolver] NotificationsController {/notifications}:
[Nest] LOG [RoutesResolver] PrescriptionsController {/prescriptions}:
[Nest] LOG [NestApplication] Nest application successfully started
[Nest] LOG [EventsGateway] Клієнт підключився: s8A1fk29LmPq0192AB
[Nest] LOG [EventsGateway] Клієнт s8A1fk29LmPq0192AB приєднався до кімнати: prescription_101
[Nest] LOG [EventsGateway] Сповіщення надіслано в кімнату prescription_101: {"event":"prescriptionApproved","prescriptionId":"101","status":"APPROVED",...} (підписників: 1)
[Nest] LOG [MailService] Лист успішно надіслано на адресу client@example.com (Message ID: <...>)
```

## Що реалізовано

### Рівень 1. Базовий
* `EventsGateway` з `@WebSocketGateway({ cors: { origin: '*' } })`, хуки `handleConnection` / `handleDisconnect` (логи з `socket.id`).
* `@SubscribeMessage('ping')` → у відповідь подія `pong` із таймстемпом.
* `@SubscribeMessage('broadcastNotification')` → `this.server.emit('globalAlert', data)` усім сокетам.
* `public/client.html`: поле вводу, кнопка, список `<ul>` з подіями без перезавантаження сторінки.

### Рівень 2. Середній
* `joinRoom` / `leaveRoom` (`client.join()` / `client.leave()`; назва кімнати валідується).
* `emitToRoom(roomId, event, data)` → `this.server.to(roomId).emit(...)`, повертає кількість підписників.
* `NotificationsController` з `@Sse('events/stream')`: RxJS `interval(5000)` + `map()` повертає `MessageEvent` (стан сервера, кількість підключень, час, uptime).
* У `client.html` — кімнати та `EventSource`.

### Рівень 3. Просунутий
* Mailpit у `docker-compose.yml` (порти `1025` та `8025`).
* `MailService` на `nodemailer.createTransport` (`localhost:1025`), метод `sendNotificationEmail(to, subject, htmlContent)`.
* Адаптивний HTML-шаблон листа (`src/notifications/templates/prescription-email.template.ts`): шапка з логотипом, статус-бейдж, таблиця препаратів, дані рецепта, коментар фармацевта, кнопка переходу. Вигляд змінюється для статусів `APPROVED`, `READY_FOR_PICKUP`, `REJECTED`.
* `PATCH /prescriptions/:id/status`: оновлює статус, надсилає подію в кімнату `prescription_<id>` і лист на пошту.

## Структура

```
src/
├── main.ts                                  CORS, ValidationPipe, статичні файли
├── app.module.ts
├── notifications/
│   ├── events.gateway.ts                    WebSocket-шлюз (ping, broadcast, кімнати, emitToRoom)
│   ├── notifications.controller.ts          SSE-ендпоінт
│   ├── mail.service.ts                      nodemailer
│   ├── notifications.module.ts
│   └── templates/prescription-email.template.ts
└── prescriptions/                           рецепти та сценарій оповіщення
public/client.html                           тестовий клієнт
docker-compose.yml                           Mailpit
requests.http, scripts/demo.sh               перевірка API
```

### Рішення, які варто пояснити під час захисту

* Якщо SMTP недоступний, WebSocket-сповіщення все одно доставляється, а відповідь API повідомляє, що лист не надіслано (`email.sent: false`), помилка логується.
* Назви кімнат перевіряються регулярним виразом: клієнт не може створити «сміттєві» кімнати довільного вигляду.
* У листі всі значення екрануються (`escapeHtml`), у `client.html` текст вставляється через `textContent`: захист від XSS.
* Приєднання до кімнат виконує сервер (`client.join()`), а не клієнт, тому сервер контролює, хто на що підписаний.

## Відповіді на контрольні питання

1. **HTTP та WebSocket.** HTTP — модель «запит-відповідь»: клієнт ініціює кожен обмін, з'єднання (у класичному вигляді) короткочасне, у кожному запиті передаються заголовки. WebSocket — одне постійне повнодуплексне з'єднання, у якому і клієнт, і сервер можуть надсилати повідомлення в будь-який момент із мінімальними накладними витратами.
2. **Переваги Socket.IO.** Автоматичне перепідключення, резервні транспорти (long polling, якщо WebSocket недоступний), іменовані події замість «сирих» рядків, кімнати та простори імен, широкомовлення, підтвердження доставки (acknowledgements), heartbeat.
3. **Broadcasting.** Надсилання події багатьом клієнтам одразу: `server.emit()` — усім підключеним, `socket.broadcast.emit()` — усім, крім відправника. Відправка конкретному сокету (`client.emit()`) адресується лише одному клієнту.
4. **Кімнати.** Кімната — іменована група сокетів на сервері; один сокет може бути у багатьох кімнатах, а `server.to(room).emit()` доставляє подію лише членам кімнати. Приєднання виконується на сервері (`client.join()`), бо саме сервер має визначати, хто має право підписатися, і клієнт не може довільно підписати себе на чужі канали.
5. **SSE.** Server-Sent Events — односторонній потік від сервера до браузера поверх звичайного HTTP (`EventSource`), із вбудованим автоматичним перепідключенням. Доцільніший за WebSocket для новин, стрічок, індикаторів прогресу, метрик і дашбордів, де клієнт лише отримує дані.
6. **Формат `text/event-stream`.** Це текст у UTF-8, події розділяються порожнім рядком. Поля: `data:` (корисне навантаження, може займати кілька рядків), `id:` (ідентифікатор для відновлення через заголовок `Last-Event-ID`), `event:` (тип події; за замовчуванням `message`), `retry:` (інтервал перепідключення, мс). Рядки з `:` на початку — коментарі (keep-alive).
7. **RxJS у NestJS.** `Observable` — абстракція потоку подій у часі. Для `@Sse()` обробник повертає `Observable<MessageEvent>`: Nest підписується на потік і пише кожне значення у відповідь, а оператори (`interval`, `map`, `filter` тощо) дозволяють декларативно будувати й перетворювати потік; при розриві з'єднання підписка скасовується.
8. **SMTP-пастка.** Локальний SMTP-сервер (Mailpit, Mailtrap), який приймає листи, але нікому їх не доставляє, а лише показує у веб-інтерфейсі. Вона потрібна, щоб під час розробки не надсилати тестові листи реальним користувачам, не витрачати ліміти поштових сервісів і мати змогу переглянути вигляд листа та заголовки.
9. **WebSocket + email.** WebSocket дає миттєве сповіщення в активній вкладці, але працює лише коли користувач онлайн. Email надійно доходить тоді, коли застосунок закритий, лишається в історії та підходить для важливих підтверджень. Разом вони покривають обидва сценарії: швидкий інтерактивний відгук і гарантоване довготривале повідомлення.
