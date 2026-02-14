# Pasan Messenger Server

Backend сервер для мессенджера на Node.js + Socket.io

## Установка

```bash
npm install
```

## Запуск

### Режим разработки
```bash
npm run dev
```

### Продакшен
```bash
npm start
```

## API Endpoints

### GET /api/chats/:userId
Получить список чатов пользователя

### GET /api/messages/:chatId
Получить сообщения чата

### POST /api/chats
Создать новый чат
```json
{
  "userId1": "user1",
  "userId2": "user2"
}
```

## Socket.io Events

### Клиент -> Сервер

- `register` - Регистрация пользователя
- `sendMessage` - Отправка сообщения

### Сервер -> Клиент

- `newMessage` - Новое сообщение
- `messageSent` - Подтверждение отправки
- `error` - Ошибка

## Структура данных

### Пользователь
```javascript
{
  socketId: "socket_id",
  name: "Имя",
  avatar: "А"
}
```

### Чат
```javascript
{
  users: ["userId1", "userId2"],
  messages: [...]
}
```

### Сообщение
```javascript
{
  id: "message_id",
  text: "Текст сообщения",
  userId: "user_id",
  time: "12:30",
  timestamp: 1234567890
}
```

