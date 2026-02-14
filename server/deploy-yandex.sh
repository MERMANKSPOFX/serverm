#!/bin/bash

# Скрипт для развертывания на Yandex Cloud
# Использование: ./deploy-yandex.sh

echo "🚀 Начинаем развертывание на Yandex Cloud..."

# Обновление системы
echo "📦 Обновление системы..."
sudo apt update
sudo apt upgrade -y

# Установка Node.js
echo "📦 Установка Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Проверка версии
node --version
npm --version

# Установка PM2
echo "📦 Установка PM2..."
sudo npm install -g pm2

# Создание директории
echo "📁 Создание директории проекта..."
mkdir -p ~/pasan-messenger-server
cd ~/pasan-messenger-server

# Копирование файлов (предполагается, что файлы уже загружены)
echo "📋 Копирование файлов..."
# Если файлы в текущей директории:
# cp server.js package.json ./

# Установка зависимостей
echo "📦 Установка зависимостей..."
npm install

# Настройка файрвола
echo "🔥 Настройка файрвола..."
sudo ufw allow 3000/tcp
sudo ufw allow 22/tcp
sudo ufw --force enable

# Запуск сервера
echo "🚀 Запуск сервера..."
pm2 start server.js --name messenger-server

# Автозапуск
pm2 startup
pm2 save

echo "✅ Развертывание завершено!"
echo "📡 Сервер запущен на порту 3000"
echo "🌐 Проверьте доступность: http://ваш-ip:3000"

