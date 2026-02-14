const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Настройка CORS для работы с Electron приложением
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Хранилище данных (в продакшене используйте базу данных)
const users = new Map(); // userId -> { socketId, name, avatar }
const chats = new Map(); // chatId -> { users: [userId1, userId2], messages: [] }
const userChats = new Map(); // userId -> [chatId1, chatId2, ...]

// Генерация ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// API для получения списка чатов пользователя
app.get('/api/chats/:userId', (req, res) => {
  const userId = req.params.userId;
  const chatIds = userChats.get(userId) || [];
  const chatList = chatIds.map(chatId => {
    const chat = chats.get(chatId);
    if (!chat) return null;
    
    const otherUserId = chat.users.find(id => id !== userId);
    const otherUser = users.get(otherUserId);
    const lastMessage = chat.messages[chat.messages.length - 1];
    
    return {
      id: chatId,
      name: otherUser?.name || 'Неизвестный',
      avatar: otherUser?.avatar || '?',
      lastMessage: lastMessage?.text || '',
      time: lastMessage?.time || '',
      unreadCount: chat.messages.filter(m => m.userId !== userId && !m.read).length
    };
  }).filter(Boolean);
  
  res.json(chatList);
});

// API для получения сообщений чата
app.get('/api/messages/:chatId', (req, res) => {
  const chatId = req.params.chatId;
  const chat = chats.get(chatId);
  
  if (!chat) {
    return res.status(404).json({ error: 'Чат не найден' });
  }
  
  res.json(chat.messages);
});

// API для создания нового чата
app.post('/api/chats', (req, res) => {
  const { userId1, userId2 } = req.body;
  
  // Проверяем, существует ли уже чат между этими пользователями
  const existingChat = Array.from(chats.entries()).find(([chatId, chat]) => {
    return chat.users.includes(userId1) && chat.users.includes(userId2);
  });
  
  if (existingChat) {
    return res.json({ chatId: existingChat[0] });
  }
  
  // Создаем новый чат
  const chatId = generateId();
  chats.set(chatId, {
    users: [userId1, userId2],
    messages: []
  });
  
  // Добавляем чат пользователям
  if (!userChats.has(userId1)) userChats.set(userId1, []);
  if (!userChats.has(userId2)) userChats.set(userId2, []);
  
  userChats.get(userId1).push(chatId);
  userChats.get(userId2).push(chatId);
  
  res.json({ chatId });
});

// Socket.io подключения
io.on('connection', (socket) => {
  console.log('Пользователь подключился:', socket.id);
  
  // Регистрация пользователя
  socket.on('register', (data) => {
    const { userId, name, avatar } = data;
    users.set(userId, {
      socketId: socket.id,
      name: name || `Пользователь ${userId.slice(0, 6)}`,
      avatar: avatar || userId[0].toUpperCase()
    });
    
    socket.userId = userId;
    socket.join(`user:${userId}`);
    
    console.log(`Пользователь ${name} (${userId}) зарегистрирован`);
  });
  
  // Отправка сообщения
  socket.on('sendMessage', (data) => {
    const { chatId, text, userId } = data;
    const chat = chats.get(chatId);
    
    if (!chat || !chat.users.includes(userId)) {
      return socket.emit('error', { message: 'Чат не найден или нет доступа' });
    }
    
    const message = {
      id: generateId(),
      text,
      userId,
      time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      timestamp: Date.now()
    };
    
    chat.messages.push(message);
    
    // Отправляем сообщение всем участникам чата
    chat.users.forEach(uId => {
      if (uId !== userId) {
        const otherUser = users.get(uId);
        if (otherUser) {
          io.to(otherUser.socketId).emit('newMessage', {
            chatId,
            message: {
              ...message,
              type: 'received'
            }
          });
        }
      }
    });
    
    // Подтверждение отправителю
    socket.emit('messageSent', {
      chatId,
      message: {
        ...message,
        type: 'sent'
      }
    });
  });
  
  // Отключение
  socket.on('disconnect', () => {
    if (socket.userId) {
      const user = users.get(socket.userId);
      if (user) {
        user.socketId = null; // Помечаем как отключенного, но не удаляем
      }
      console.log(`Пользователь ${socket.userId} отключился`);
    }
  });
});

// Порт из переменной окружения (для Render.com, Railway и др.) или 3000 по умолчанию
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на порту ${PORT}`);
  console.log(`📡 WebSocket готов к подключениям`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
});

