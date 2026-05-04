# Attentra - Focus Tracking App

A focus training app with gamification, missions, and AI-powered insights.

## 🚀 Quick Start

### 1. Start Backend
```bash
cd backend
npm install
npm run dev
```

### 2. Start Frontend
```bash
cd frontend
npm install
npm start
```

Open `http://localhost:8081` in your browser.

## 📱 Features

- **Focus Sessions** - Track your focus time manually
- **Missions** - Complete tasks to earn XP
- **Gamification** - Level up and grow your plant
- **Insights** - See your focus patterns and analytics
- **AI Analysis** - Get personalized focus insights

## 🛠️ Tech Stack

- **Frontend:** React Native (Expo)
- **Backend:** Node.js + Express
- **Database:** MongoDB
- **AI:** Custom JavaScript module

## 📁 Project Structure

```
attentra/
├── backend/          # Node.js API
├── frontend/         # React Native app
└── AI/              # AI logic module
```

## 🔧 Environment Setup

Create `.env` file in `backend/`:
```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
PORT=5000
```

## 📝 License

MIT
