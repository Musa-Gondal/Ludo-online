# Ludo Online - A Real-Time Multiplayer Ludo Game

A full-stack MERN application for playing Ludo online with real-time multiplayer support, authentication, and comprehensive game statistics.

## 🎮 Features

- **Real-Time Multiplayer Gaming**: Play Ludo with up to 4 players simultaneously using WebSocket connections
- **User Authentication**: Secure login and signup with HTTP-only cookie-based sessions
- **Game Lobby System**: Create and join game rooms with friends
- **Turn Management**: Automatic turn management with timers and AI fallback for disconnected players
- **Game Logic**: Complete implementation of Ludo rules including:
  - Safe cells and home positions
  - Piece capturing mechanics
  - Legal move validation
  - Automatic finishing and ranking
- **Player Statistics**: Track wins, losses, and overall performance
- **Game History**: View and analyze past games
- **Leaderboard**: Global rankings based on player statistics
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## 🏗️ Architecture

### Frontend (Client)
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State Management**: React Context API (AuthContext, SocketContext)
- **Real-Time Communication**: Socket.IO Client
- **Styling**: CSS with responsive design

### Backend (Server)
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Real-Time Framework**: Socket.IO
- **Database**: MongoDB with Mongoose
- **Authentication**: Session-based with HTTP-only cookies

### Database Schema
- **User Model**: Stores user credentials, profile info, session tokens, and statistics
- **Game Model**: Tracks completed games, player rankings, and game outcomes

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB instance (local or remote)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd ludo-online
```

2. **Setup Environment Variables**
Create a `config.env` file in the `server/` directory:
```env
MONGODB_URI=mongodb://localhost:27017/ludo
PORT=5000
```

3. **Install Dependencies**

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Running the Application

**Development Mode**:
```bash
# Terminal 1: Start the server (from server/ directory)
npm run dev

# Terminal 2: Start the client (from client/ directory)
npm run dev
```

**Production Build**:
```bash
# Build the server
cd server
npm run build

# Build the client
cd client
npm run build

# Start production server
cd ../server
npm start
```

## 📁 Project Structure

```
ludo-online/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── pages/         # Page components
│   │   ├── context/       # React Context providers
│   │   ├── api/           # API client utilities
│   │   ├── types/         # TypeScript type definitions
│   │   ├── utils/         # Utility functions
│   │   └── styles/        # CSS stylesheets
│   ├── vite.config.ts     # Vite configuration
│   └── package.json
│
├── server/                 # Node.js/Express backend
│   ├── controllers/       # Route controllers
│   ├── models/            # Mongoose schemas
│   ├── routes/            # API routes
│   ├── utils/             # Utility functions (auth, game logic)
│   ├── app.ts             # Express app setup
│   ├── server.ts          # Entry point with Socket.IO setup
│   └── package.json
│
├── design/                 # UI/UX mockups and designs
├── .gitignore
├── README.md
└── VIVA_PREP.md           # Project preparation documentation
```

## 🔐 Authentication Flow

1. User signs up/logs in with email and password
2. Server generates a unique session token (UUID)
3. Token is stored in MongoDB user document and sent as HTTP-only cookie
4. Protected routes use `requireAuth` middleware to validate token
5. Socket.IO connection only established for authenticated users

## 🎲 Game Logic Highlights

- **Legal Moves**: Validates piece movements based on dice roll and Ludo rules
- **Safe Cells**: Pieces are safe from capture in designated cells
- **Capturing**: Opponent pieces can be captured when landing on occupied cells
- **Finishing**: Automatic detection and ranking when pieces reach home
- **Turn Management**: Automatic turn advancement with 30-second timeout
- **Dice Roll**: Server-side dice generation for fairness

## 🔄 Real-Time Communication

### HTTP Endpoints
- `POST /auth/signup` - User registration
- `POST /auth/login` - User authentication
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user info
- `PUT /auth/profile` - Update user profile
- `GET /stats` - Get player statistics

### Socket.IO Events
- `join_lobby` - Player joins game lobby
- `create_room` - Create a new game room
- `join_room` - Join an existing room
- `game_ready` - All players ready to start
- `roll_dice` - Roll dice during game
- `move_piece` - Move a game piece
- `game_end` - Game has ended
- `player_disconnect` - Handle player disconnection

## 📊 Key Features Implementation

### Authentication & Sessions
- Session tokens stored in MongoDB
- HTTP-only cookies for secure session management
- Automatic session refresh mechanism

### State Management
- **AuthContext**: Manages user authentication state and methods
- **SocketContext**: Manages WebSocket connection and events

### Protected Routes
- Routes wrapped with ProtectedRoute component
- Automatic redirects for unauthenticated users

## 🛠️ Technologies Used

### Frontend
- React 18.3.1
- TypeScript 5.4.5
- Vite 5.4.2
- React Router DOM 6.26.2
- Socket.IO Client 4.7.5

### Backend
- Express 4.19.2
- TypeScript 5.3.3
- Mongoose 8.2.4
- Socket.IO 4.7.5
- Node.js runtime

### Database
- MongoDB with Mongoose ODM

## 📈 Future Enhancements

- AI players for single-player mode
- Tournament system
- Chat functionality in lobby
- Game replay feature
- Mobile app with React Native
- Advanced analytics dashboard
- Rating/ELO system

## 🤝 Contributing

This project is part of a university assignment. Contributions and suggestions are welcome for improvements and optimizations.

## 📝 License

ISC License - See package.json for details

## 👨‍💻 Author

Created as a MERN Stack assignment project

---

**Note**: This is a showcase project demonstrating full-stack development with real-time multiplayer game architecture. For production use, additional security measures, testing, and scalability improvements would be required.
