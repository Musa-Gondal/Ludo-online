# PA3 Viva Preparation (Ludo MERN Project)

## 1) Most Likely Viva Focus Areas (High Priority)

1. End-to-end architecture and request flow (React + Express + MongoDB + Socket.IO)
2. Authentication design (session token in HTTP-only cookie)
3. Real-time gameplay synchronization with Socket.IO events
4. Ludo core game logic (legal moves, captures, safe cells, finishing, ranking)
5. Turn management (timers, auto turns, AI fallback on disconnect)
6. Data modeling in MongoDB (User and Game schemas)
7. Leaderboard/history/statistics query logic
8. Frontend state management (AuthContext + SocketContext + protected routes)
9. Validation and error handling approach
10. Security tradeoffs and production improvements

---

## 2) System Understanding Questions (with answers)

### Q1. What is your project architecture? — Code: [server/server.ts](server/server.ts), [client/src/main.tsx](client/src/main.tsx)
**Answer:**
It is a full-stack TypeScript project with:
- Client: React + Vite + React Router
- Server: Node.js + Express + Socket.IO
- Database: MongoDB via Mongoose

HTTP routes are used for authentication/profile/stats. Socket.IO is used for real-time lobby and game actions.

### Q2. Why did you split HTTP and WebSocket responsibilities? — Code: [server/app.ts](server/app.ts), [server/server.ts](server/server.ts)
**Answer:**
HTTP is better for CRUD-like operations and authentication endpoints, while WebSocket is better for low-latency, bidirectional game events. This separation keeps each channel focused and scalable.

### Q3. How does the app boot on both sides? — Code: [client/src/main.tsx](client/src/main.tsx), [server/server.ts](server/server.ts)
**Answer:**
- Client bootstraps in client/src/main.tsx with BrowserRouter, AuthProvider, and SocketProvider wrappers.
- Server bootstraps in server/server.ts by loading env, connecting MongoDB, creating HTTP server, then attaching Socket.IO.

### Q4. What is the role of contexts on frontend? — Code: [client/src/context/AuthContext.tsx](client/src/context/AuthContext.tsx), [client/src/context/SocketContext.tsx](client/src/context/SocketContext.tsx)
**Answer:**
- AuthContext stores user and auth methods (login/signup/logout/refresh/updateProfile).
- SocketContext creates and manages Socket.IO connection only when user is authenticated.
This avoids prop drilling and centralizes global state.

---

## 3) Authentication and Session Questions

### Q5. How is authentication implemented? — Code: [server/controllers/authController.ts](server/controllers/authController.ts), [server/utils/auth.ts](server/utils/auth.ts)
**Answer:**
On login/signup, server generates a session token (UUID), stores it in user.sessionToken, and sets it in HTTP-only auth_token cookie. Protected routes use requireAuth middleware to parse cookie and find user by sessionToken.

### Q6. Why use HTTP-only cookies instead of localStorage tokens? — Code: [server/utils/auth.ts](server/utils/auth.ts)
**Answer:**
HTTP-only cookies cannot be read by JavaScript, reducing XSS token theft risk. Requests automatically include cookie when credentials are enabled.

### Q7. Where is auth checked for Socket.IO connections? — Code: [server/server.ts](server/server.ts), [server/utils/cookies.ts](server/utils/cookies.ts)
**Answer:**
In server-side io.use middleware, server reads token from socket handshake cookies, validates user, and stores userId/username in socket.data.

### Q8. What does ProtectedRoute do? — Code: [client/src/components/ProtectedRoute.tsx](client/src/components/ProtectedRoute.tsx)
**Answer:**
It blocks private pages until auth loading finishes. If no user exists, it redirects to login; otherwise it renders children.

### Q9. What happens on logout? — Code: [server/controllers/authController.ts](server/controllers/authController.ts), [client/src/context/AuthContext.tsx](client/src/context/AuthContext.tsx)
**Answer:**
Server clears sessionToken in DB and clears auth cookie. Client clears user in AuthContext and navigates to landing page.

### Q10. Security weakness in current auth? — Code: [server/models/User.ts](server/models/User.ts), [server/controllers/authController.ts](server/controllers/authController.ts)
**Answer:**
Passwords are stored and compared in plaintext. In production, passwords must be hashed (for example bcrypt/argon2) and compared using secure hash verification.

---

## 4) Core Game Logic Questions

### Q11. How do you represent token position? — Code: [server/utils/gameLogic.ts](server/utils/gameLogic.ts), [server/utils/gameConstants.ts](server/utils/gameConstants.ts)
**Answer:**
Each token has progress:
- null: at home
- 0 to 51: on outer track
- 52 to 56: in home path
- 57: finished

### Q12. What are legal move rules in your implementation? — Code: [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
A move is legal if:
- Token is not already finished
- Token at home requires roll = 6
- Token on board must not exceed FINISH_PROGRESS (57)

### Q13. How is capture implemented? — Code: [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
After movement, if token lands on shared track (progress <= 51) and cell is not safe, all opponent tokens on same board index are sent back home (progress = null).

### Q14. Why are safe cells used? — Code: [server/utils/gameConstants.ts](server/utils/gameConstants.ts), [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
To prevent captures on specific indices and match Ludo rules. Safe indices are predefined and checked before capture logic.

### Q15. How is turn switching handled? — Code: [server/server.ts](server/server.ts) (see `advanceTurn`, `scheduleTurnTimer`)
**Answer:**
After each move:
- If player rolled 6 and is not fully finished, same player gets another turn.
- Otherwise turnIndex advances to next unfinished player.

### Q16. How do you decide game completion? — Code: [server/server.ts](server/server.ts) (see `finalizeGame`), [server/utils/gameLogic.ts](server/utils/gameLogic.ts) (`assignFinishRank`)
**Answer:**
When every player has a finishedRank. Rank is assigned when a player finishes all 4 tokens, then game is finalized and persisted.

### Q17. How are rewards calculated? — Code: [server/utils/gameLogic.ts](server/utils/gameLogic.ts) (`coinsForRank`)
**Answer:**
coinsForRank uses player count and rank:
- 4 players: 100/50/25/0
- 3 players: 50/25/0
- 2 players: 25/0

### Q18. Why keep game rules on server instead of client? — Code: [server/utils/gameLogic.ts](server/utils/gameLogic.ts), [server/server.ts](server/server.ts)
**Answer:**
Server authority prevents cheating and keeps a single source of truth. Clients only request actions; server validates and broadcasts updated state.

---

## 5) Real-time and Multiplayer Questions

### Q19. What key Socket.IO events are used? — Code: [server/server.ts](server/server.ts), [client/src/pages/Game.tsx](client/src/pages/Game.tsx)
**Answer:**
Lobby events:
- room:join-lobby
- room:leave-lobby
- room:start
- lobby:update

Game events:
- game:join
- game:roll
- game:move
- game:state
- game:over
- game:leave

Chat:
- chat:send

### Q20. How do players rejoin a running game? — Code: `game:join` handler in [server/server.ts](server/server.ts)
**Answer:**
game:join checks room and membership, updates socketId, marks player connected and not AI, joins socket room, then emits latest game state.

### Q21. How do you handle disconnects during game? — Code: `disconnect` / `game:leave` handlers in [server/server.ts](server/server.ts)
**Answer:**
On disconnect/game:leave:
- player isConnected = false
- player isAI = true
Then game continues with AI auto turns.

### Q22. Explain your turn timer logic. — Code: `scheduleTurnTimer`, `scheduleNoMoveAdvance`, `handleAutoTurn` in [server/server.ts](server/server.ts)
**Answer:**
scheduleTurnTimer sets a 20-second deadline and timeout. If timer expires, handleAutoTurn performs roll/move automatically. For AI players, auto-turn is triggered quickly with short delay.

### Q23. What happens if a player rolls but has no valid move? — Code: checks in [server/server.ts](server/server.ts) where `getLegalMoves` returns empty
**Answer:**
Server logs system message and schedules delayed automatic turn advance (NO_MOVE_PAUSE_MS), then emits game state.

### Q24. Why compute movableTokenIds on server? — Code: `buildGameState` in [server/server.ts](server/server.ts) using `getLegalMoves` from [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
Client uses this for UI highlighting, but legality is still server-computed. This improves UX while preserving server-side rule enforcement.

---

## 6) Database and Models Questions

### Q25. Why separate User and Game collections? — Code: [server/models/User.ts](server/models/User.ts), [server/models/Game.ts](server/models/Game.ts)
**Answer:**
User stores account/session and aggregated profile counters. Game stores match-level historical snapshots (participants, rank, reward). This supports history and analytics without overloading user document.

### Q26. What is stored in game history? — Code: schema in [server/models/Game.ts](server/models/Game.ts) and `finalizeGame` in [server/server.ts](server/server.ts)
**Answer:**
For each finished game:
- total players
- each player user_id, username, color, rank, coins_earned
- status, started_at, finished_at

### Q27. How is leaderboard computed? — Code: [server/controllers/statsController.ts](server/controllers/statsController.ts) (`getLeaderboard`)
**Answer:**
Users are queried (optional username regex filter), sorted by coins descending then total_played ascending, then mapped with calculated rank index.

### Q28. How is home dashboard overview computed? — Code: [server/controllers/statsController.ts](server/controllers/statsController.ts) (`getOverview`)
**Answer:**
From user’s games:
- totalGames = count
- wins = rank 1 occurrences
- winRate = rounded wins/totalGames percentage
- coins from user profile

### Q29. What consistency issue can occur in finalizeGame? — Code: `finalizeGame` in [server/server.ts](server/server.ts) (game save + multiple `User.updateOne` calls)
**Answer:**
Game save and multiple user coin updates are separate operations. Without transaction, partial failures can create inconsistent data. MongoDB transaction would improve atomicity.

---

## 7) Frontend Design Questions

### Q30. How is routing organized? — Code: [client/src/App.tsx](client/src/App.tsx)
**Answer:**
Public routes: landing, login, signup.
Protected routes: home, lobby, game, history, leaderboard, update profile.
A wildcard route renders NotFound.

### Q31. How does Game page stay synced? — Code: [client/src/pages/Game.tsx](client/src/pages/Game.tsx) (socket listeners for `game:state` / `game:over`)
**Answer:**
It listens to game:state and game:over socket events and updates local React state. Rendering derives active player, timer, roll history, logs, chat, and standings from server state.

### Q32. How does board rendering work? — Code: [client/src/components/LudoBoard.tsx](client/src/components/LudoBoard.tsx), [client/src/utils/board.ts](client/src/utils/board.ts)
**Answer:**
Board grid is generated in LudoBoard. Token coordinates are computed from token progress using helper mapping in board.ts. Movable tokens are highlighted and clickable only for active current user.

### Q33. Why maintain API helper apiFetch? — Code: [client/src/api/api.ts](client/src/api/api.ts)
**Answer:**
Centralized fetch logic ensures:
- base URL handling
- JSON headers
- credentials include for cookies
- consistent error parsing

### Q34. How does lobby host control work? — Code: `getLobbyHostId` / `createRoomFromLobby` in [server/utils/roomStore.ts](server/utils/roomStore.ts) and `room:start` in [server/server.ts](server/server.ts)
**Answer:**
Server host is first lobby player. Only host can trigger room:start. Frontend disables Start button for non-hosts and when players are fewer than 2.

---

## 8) Conceptual Viva Questions (Very Common)

### Q35. Why use in-memory room store instead of DB-backed live rooms? — Code: [server/utils/roomStore.ts](server/utils/roomStore.ts)
**Answer:**
In-memory store is simpler and low-latency for assignment scope. Tradeoff: room state is lost on server restart and difficult to scale horizontally without shared state (Redis/message broker).

### Q36. How would you scale this to multiple server instances? — Code: see in-memory store in [server/utils/roomStore.ts](server/utils/roomStore.ts) (note: needs Redis/adapter to scale)
**Answer:**
Use shared pub/sub and adapter (for example Socket.IO Redis adapter), move room state to distributed store, and use sticky sessions or centralized session/token verification.

### Q37. What are key production hardening improvements? — Code areas: password handling in [server/controllers/authController.ts](server/controllers/authController.ts) / [server/models/User.ts](server/models/User.ts); env in [server/config.env](server/config.env)
**Answer:**
- Hash passwords
- Add input validation library on server
- Rate-limit auth endpoints
- Remove plaintext secrets from repo
- Use HTTPS and secure cookie in production
- Add DB transactions for game finalization
- Add structured logging and monitoring

### Q38. What race conditions are possible in multiplayer systems? — Code: defensive checks in [server/server.ts](server/server.ts) and centralized rules in [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
Simultaneous events can conflict (double roll, invalid move after state changed). This code mitigates by validating turn/player/currentRoll before action. Further safety can include per-room mutex/queue processing.

### Q39. Why can client-side validation never be enough? — Code: validation and checks enforced in [server/server.ts](server/server.ts) and [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
Client can be modified by attacker. All critical checks (auth, move legality, turn order, reward assignment) must be enforced server-side.

### Q40. How do you ensure fairness in dice rolling? — Code: [server/utils/dice.ts](server/utils/dice.ts) and usages in [server/server.ts](server/server.ts)
**Answer:**
Dice is generated server-side using Math.random in rollDice. This avoids client tampering, though cryptographically secure RNG could be used if stronger fairness guarantees are needed.

---

## 9) “Defend Your Code” Questions (Examiner Traps)

### Q41. Why is sameSite set to lax for cookie? — Code: `setAuthCookie` in [server/utils/auth.ts](server/utils/auth.ts)
**Answer:**
Lax balances usability and CSRF reduction for normal navigation patterns. For stricter security, CSRF tokens and stricter cookie policy can be considered depending on deployment needs.

### Q42. Why does socket connect only when user exists? — Code: socket created in [client/src/context/SocketContext.tsx](client/src/context/SocketContext.tsx) and validated in `io.use` middleware [server/server.ts](server/server.ts)
**Answer:**
It avoids unauthenticated socket usage and unnecessary connection overhead. It also aligns socket lifecycle with auth state.

### Q43. Why keep a short rollHistory? — Code: roll history updates (slicing) in [server/server.ts](server/server.ts)
**Answer:**
UI only needs recent rolls. Limiting to last 5 avoids unbounded state growth and keeps payload smaller.

### Q44. Why do you trim and cap chat text length? — Code: `chat:send` handler in [server/server.ts](server/server.ts) (text trimming and slice)
**Answer:**
To prevent empty spam and control payload size. It helps performance and basic abuse reduction.

### Q45. Why are move validations repeated in server handlers? — Code: per-event checks in [server/server.ts](server/server.ts) and `getLegalMoves` in [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
**Answer:**
Defensive checks make the server resilient to malformed/out-of-order events and clients trying invalid actions.

---

## 10) Known Limitations You Should Admit in Viva

1. Plaintext password storage is insecure and should be replaced with hashing.
2. MONGO_URI with credentials is currently in config file and should be moved to secret management.
3. No automated tests are present.
4. In-memory room store is not persistent/scalable.
5. No database transaction around game finalization updates.
6. Some HTTP routes have minimal validation beyond required fields.

If examiner asks “what would you improve first?”, best answer: password hashing + secret management + validation + tests.

---

## 11) Quick Revision Script (1-minute flow)

Use this short explanation in viva opening:

“My project is a real-time multiplayer Ludo game built with React and Express in TypeScript, MongoDB for persistence, and Socket.IO for live gameplay. Authentication is session-token based using HTTP-only cookies. HTTP APIs handle account/profile/statistics, while Socket.IO handles lobby and gameplay events. The server is authoritative for game rules: dice roll, legal move validation, capture logic, turn progression, and game finalization. At game end, results are stored in Game history and coins are credited in User stats. Frontend uses AuthContext and SocketContext to manage auth/session state and live connection, with protected routes for private pages.”

---

## 12) Extra Technical Questions You Can Practice

### Q46. Why is game state emission centralized? — Code: `emitGameState` in [server/server.ts](server/server.ts)
**Answer:**
emitGameState ensures a consistent single payload shape and avoids duplicated event formatting across handlers.

### Q47. Why convert mongoose docs to lean objects in stats endpoints? — Code: `.lean()` usage in [server/controllers/statsController.ts](server/controllers/statsController.ts)
**Answer:**
lean improves read performance by returning plain objects when document methods are unnecessary.

### Q48. How do you prevent players not in room from sending moves? — Code: `findRoomByUserId` and per-turn checks in [server/server.ts](server/server.ts)
**Answer:**
findRoomByUserId resolves room by authenticated user ID, and handler checks active turn user matches socket user before accepting roll/move.

### Q49. Explain token ID strategy. — Code: `createTokens` in [server/utils/gameLogic.ts](server/utils/gameLogic.ts) and `COLOR_PREFIX` in [server/utils/gameConstants.ts](server/utils/gameConstants.ts)
**Answer:**
Token IDs use color prefix plus number (R1..R4 etc), making logs/UI/action targeting simple and deterministic.

### Q50. How is game timer shown on client? — Code: `turnDeadline` emitted in [server/server.ts](server/server.ts) and used in [client/src/pages/Game.tsx](client/src/pages/Game.tsx)
**Answer:**
Server sends turnDeadline timestamp. Client computes remaining seconds with interval refresh every 500ms.

---

## 13) If Examiner Asks “Show Me One Complete Flow”

Signup/Login flow:
1. Client form calls AuthContext method.
2. AuthContext calls apiFetch to /api/auth/signup or /api/auth/login.
3. Server validates input, creates/verifies user, sets sessionToken and HTTP-only cookie.
4. Response returns sanitized user object.
5. Client stores user in AuthContext and navigates to home.

Gameplay move flow:
1. Active player emits game:roll.
2. Server validates turn, rolls dice, computes legal moves, emits game:state.
3. Player clicks highlighted token and emits game:move.
4. Server validates token legality, applies move, handles capture/finish/rank/turn.
5. Server emits updated game:state to room; emits game:over when complete.

---

## 14) Final Viva Tips

1. Always start answers with design intent, then implementation details.
2. Explicitly mention tradeoffs (assignment simplicity vs production readiness).
3. For every limitation, suggest one concrete fix.
4. Emphasize that server enforces game rules to prevent cheating.
5. Be ready to explain at least one full journey: login or game turn lifecycle.

**Code locations (per question)**

1. Architecture and request flow: [server/server.ts](server/server.ts), [client/src/main.tsx](client/src/main.tsx)
2. HTTP vs WebSocket responsibilities: [server/app.ts](server/app.ts), [server/server.ts](server/server.ts)
3. Boot sequence (client & server): [client/src/main.tsx](client/src/main.tsx), [server/server.ts](server/server.ts)
4. Frontend contexts (`AuthContext`, `SocketContext`): [client/src/context/AuthContext.tsx](client/src/context/AuthContext.tsx), [client/src/context/SocketContext.tsx](client/src/context/SocketContext.tsx)
5. Authentication implementation (session token + cookie): [server/controllers/authController.ts](server/controllers/authController.ts), [server/utils/auth.ts](server/utils/auth.ts)
6. HTTP-only cookie rationale & use: [server/utils/auth.ts](server/utils/auth.ts)
7. Socket.IO auth middleware (handshake cookie): [server/server.ts](server/server.ts), [server/utils/cookies.ts](server/utils/cookies.ts)
8. `ProtectedRoute` behavior: [client/src/components/ProtectedRoute.tsx](client/src/components/ProtectedRoute.tsx)
9. Logout flow: [server/controllers/authController.ts](server/controllers/authController.ts), [client/src/context/AuthContext.tsx](client/src/context/AuthContext.tsx)
10. Password storage weakness (plaintext): [server/models/User.ts](server/models/User.ts), [server/controllers/authController.ts](server/controllers/authController.ts)
11. Token/position representation: [server/utils/gameLogic.ts](server/utils/gameLogic.ts), [server/utils/gameConstants.ts](server/utils/gameConstants.ts)
12. Legal move rules: [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
13. Capture implementation: [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
14. Safe cells: [server/utils/gameConstants.ts](server/utils/gameConstants.ts), [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
15. Turn switching logic: [server/server.ts](server/server.ts) (see `advanceTurn`, `scheduleTurnTimer`)
16. Game completion/checks: [server/server.ts](server/server.ts) (see `finalizeGame`), [server/utils/gameLogic.ts](server/utils/gameLogic.ts) (`assignFinishRank`)
17. Rewards calculation: [server/utils/gameLogic.ts](server/utils/gameLogic.ts) (`coinsForRank`)
18. Why rules are server-side (authority): enforced in [server/utils/gameLogic.ts](server/utils/gameLogic.ts) and used from [server/server.ts](server/server.ts)
19. Key Socket.IO events (lobby/game/chat): implemented in [server/server.ts](server/server.ts) and consumed in [client/src/pages/Game.tsx](client/src/pages/Game.tsx)
20. Rejoin logic: `game:join` handler in [server/server.ts](server/server.ts)
21. Disconnect handling & AI fallback: `disconnect` / `game:leave` handlers in [server/server.ts](server/server.ts)
22. Turn timer implementation: `scheduleTurnTimer` / `scheduleNoMoveAdvance` / `handleAutoTurn` in [server/server.ts](server/server.ts)
23. No-move handling: checks in [server/server.ts](server/server.ts) where `getLegalMoves` returns empty
24. Movable token computation for UI: `buildGameState` in [server/server.ts](server/server.ts) uses `getLegalMoves` from [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
25. DB models separation (User vs Game): [server/models/User.ts](server/models/User.ts), [server/models/Game.ts](server/models/Game.ts)
26. What is stored in game history: schema in [server/models/Game.ts](server/models/Game.ts) and `finalizeGame` in [server/server.ts](server/server.ts)
27. Leaderboard query logic: [server/controllers/statsController.ts](server/controllers/statsController.ts) (`getLeaderboard`)
28. Home dashboard overview: [server/controllers/statsController.ts](server/controllers/statsController.ts) (`getOverview`)
29. Consistency issues in finalizeGame: operations in [server/server.ts](server/server.ts) (`finalizeGame`) and updates to `User` documents
30. Routing organization (public vs protected): [client/src/App.tsx](client/src/App.tsx)
31. Game page sync (socket events): [client/src/pages/Game.tsx](client/src/pages/Game.tsx)
32. Board rendering & coordinates: [client/src/components/LudoBoard.tsx](client/src/components/LudoBoard.tsx), [client/src/utils/board.ts](client/src/utils/board.ts)
33. `apiFetch` helper: [client/src/api/api.ts](client/src/api/api.ts)
34. Lobby host control: `getLobbyHostId` and `createRoomFromLobby` in [server/utils/roomStore.ts](server/utils/roomStore.ts) and `room:start` in [server/server.ts](server/server.ts)
35. In-memory room store tradeoffs: [server/utils/roomStore.ts](server/utils/roomStore.ts)
36. Scaling to multiple instances (note location of in-memory state): [server/utils/roomStore.ts](server/utils/roomStore.ts)
37. Production hardening notes (where to change): password handling in [server/controllers/authController.ts](server/controllers/authController.ts) / [server/models/User.ts](server/models/User.ts); env in [server/config.env](server/config.env)
38. Race condition mitigations: request validation and turn checks in [server/server.ts](server/server.ts) and central rules in [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
39. Server-side validation enforcement: checks in [server/server.ts](server/server.ts) and rule functions in [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
40. Dice roll generation (server-side): [server/utils/dice.ts](server/utils/dice.ts) and usages in [server/server.ts](server/server.ts)
41. Cookie `sameSite` and options: [server/utils/auth.ts](server/utils/auth.ts) (`setAuthCookie`)
42. Socket connect only when user exists (client/server): connection created in [client/src/context/SocketContext.tsx](client/src/context/SocketContext.tsx) and validated in [server/server.ts](server/server.ts) (`io.use`)
43. Short `rollHistory` implementation: slicing in [server/server.ts](server/server.ts) when adding rolls
44. Chat trimming & limits: `chat:send` handler in [server/server.ts](server/server.ts)
45. Move validation repetition (defensive checks): explicit checks in [server/server.ts](server/server.ts) and `getLegalMoves` in [server/utils/gameLogic.ts](server/utils/gameLogic.ts)
46. Centralized `emitGameState`: [server/server.ts](server/server.ts) (`emitGameState`)
47. Use of `.lean()` in stats endpoints: [server/controllers/statsController.ts](server/controllers/statsController.ts)
48. Preventing unauthorized moves: lookup and checks in [server/server.ts](server/server.ts) (`findRoomByUserId`, per-turn checks)
49. Token ID naming strategy: `createTokens` + `COLOR_PREFIX` in [server/utils/gameLogic.ts](server/utils/gameLogic.ts) and [server/utils/gameConstants.ts](server/utils/gameConstants.ts)
50. Turn timer shown on client: `turnDeadline` emitted from server ([server/server.ts](server/server.ts)) and consumed in [client/src/pages/Game.tsx](client/src/pages/Game.tsx)

If you want exact line ranges for any specific question, tell me which Q numbers and I'll add precise `#Lstart-Lend` links into the file.
**Project Files Overview**

**Server (core)**
- `server/server.ts`: Entry — boots Express, connects to MongoDB, attaches Socket.IO, and starts the server.
- `server/app.ts`: Express app setup (middleware, routes, error handling).
- `server/config.env`: Environment variables (PORT, MONGO_URI, CLIENT_ORIGIN).
- `server/package.json`: Server scripts and dependencies.

**Server controllers & routes**
- `server/controllers/authController.ts`: Signup, login, logout, session token handling.
- `server/controllers/roomsController.ts`: Room lifecycle (create/join/start/leave).
- `server/controllers/statsController.ts`: Leaderboard, history, and stats endpoints.
- `server/routes/*`: Map HTTP routes to controllers.

**Server models & utilities**
- `server/models/User.ts`, `server/models/Game.ts`: Mongoose schemas for users and persisted game history.
- `server/utils/auth.ts`: Auth middleware and cookie/session helpers.
- `server/utils/roomStore.ts`: In-memory room store and helpers.
- `server/utils/gameLogic.ts`: Authoritative game rules (moves, captures, turns, ranking).
- `server/utils/dice.ts`: Dice/roll helper.

**Client (core)**
- `client/src/main.tsx`: React bootstrap, `AuthProvider`, `SocketProvider`, and router.
- `client/src/App.tsx`: Top-level routes and layout.
- `client/package.json`: Client scripts and dependencies.

**Client pages & components**
- `client/src/pages/*`: Page views — `Game`, `Lobby`, `Login`, `Signup`, `Home`, `Leaderboard`, `History`, `UpdateProfile`, `Landing`, `NotFound`.
- `client/src/components/LudoBoard.tsx`: Board rendering and token interactions.
- `client/src/components/ProtectedRoute.tsx`: Route guard for authenticated pages.
- `client/src/components/Navbar.tsx`, `VictoryOverlay.tsx`: Navigation and end-game UI.

**Client state, API & helpers**
- `client/src/context/AuthContext.tsx`: Auth state, login/signup/logout, user updates.
- `client/src/context/SocketContext.tsx`: Socket.IO connection lifecycle and event wiring.
- `client/src/api/api.ts`: `apiFetch` wrapper (credentials, base URL, error parsing).
- `client/src/types/game.ts`, `client/src/utils/board.ts`: Shared types and board-coordinate helpers.

**Styles & design**
- `client/src/styles/*` and `design/`: CSS for the React app and static prototypes/examples.

Notes:
- The **server is authoritative** for all game rules and persistence.
- The **client** handles UI, routing, and emits/receives Socket.IO events for real-time interaction.
- Run locally: start the server with `npm run dev` in `server/` and the client with `npm run dev` in `client/`.

**Additional Practice Questions (Q51–Q62)**

### Q51. How is Socket.IO authentication enforced and where is the handshake validated? — Code: [server/server.ts](server/server.ts#L84-L104)
**Answer:** `io.use` middleware reads `auth_token` from `socket.handshake.headers.cookie` via `getTokenFromCookie`, looks up `User.findOne({ sessionToken })` and rejects unauthorized connections.

### Q52. Where are safe cells and START indices defined for both client and server? — Code: [server/utils/gameConstants.ts](server/utils/gameConstants.ts), [client/src/utils/board.ts](client/src/utils/board.ts)
**Answer:** `SAFE_INDICES` and `START_INDEX_BY_COLOR` live in `gameConstants.ts`; the client mirrors these in `TRACK_POSITIONS` and `START_INDEX_BY_COLOR` to align visualization with server logic.

### Q53. Where is turn timing and auto-play implemented? — Code: [server/server.ts](server/server.ts#L10-L40) (`scheduleTurnTimer`, `handleAutoTurn`)
**Answer:** Server schedules a timeout per room; on expiry it auto-rolls and applies moves with `handleAutoTurn` to keep the game progressing.

### Q54. Where are HTTP protected endpoints enforced? — Code: [server/utils/auth.ts](server/utils/auth.ts) `requireAuth`, routes in [server/app.ts](server/app.ts)
**Answer:** `requireAuth` extracts cookie token and populates `req.user`; controllers assume `req.user` exists for protected routes like `/api/stats` and `/api/auth/profile`.

### Q55. How are games persisted and coins credited? — Code: [server/server.ts](server/server.ts#L144-L176) (`finalizeGame`)
**Answer:** On finalize, server constructs a `Game` document (`Game` model) and saves it, then updates each `User` with `$inc` to add coins and increment `total_played`.

### Q56. Where is capture logic that resets opponent tokens implemented? — Code: [server/utils/gameLogic.ts](server/utils/gameLogic.ts#L34-L84)
**Answer:** `applyMove` computes landed track index and, if not safe, iterates opponents' tokens to set `progress = null` for captured tokens.

### Q57. How does the client compute which tokens are movable and highlight them? — Code: [server/server.ts](server/server.ts#L60-L88) (`buildGameState`) and [client/src/components/LudoBoard.tsx](client/src/components/LudoBoard.tsx#L58-L66)
**Answer:** Server uses `getLegalMoves` to include `movableTokenIds` in the emitted `game:state`; client reads `movableTokenIds` and toggles `.token--active` for those token buttons.

### Q58. Where are API calls that set/clear the auth cookie implemented? — Code: [server/controllers/authController.ts](server/controllers/authController.ts), [server/utils/auth.ts](server/utils/auth.ts)
**Answer:** After signup/login the server calls `setAuthCookie(res, token)` to set `auth_token`; logout clears it with `clearAuthCookie(res)`.

### Q59. Where is the in-memory room state stored and how are rooms created? — Code: [server/utils/roomStore.ts](server/utils/roomStore.ts) (`createRoomFromLobby`)
**Answer:** `roomStore` keeps `lobbyState.players` and a `rooms` Map; `createRoomFromLobby` constructs a `RoomState`, assigns tokens via `createTokens`, and moves players into a new room.

### Q60. How are token coordinates computed for rendering? — Code: [client/src/utils/board.ts](client/src/utils/board.ts#L120-L152) (`getTokenCoord`)
**Answer:** `getTokenCoord` maps `token.progress` to `HOME_COORDS`, `TRACK_POSITIONS` (via start index + progress), `HOME_PATHS`, or `CENTER_COORD` depending on progress range.

### Q61. Where does the client create the Socket.IO connection and what options are used? — Code: [client/src/context/SocketContext.tsx](client/src/context/SocketContext.tsx#L8-L18)
**Answer:** `io(getApiUrl(), { withCredentials: true, transports: ['websocket'] })` is used so cookies are sent with the handshake.

### Q62. Where would you add logging, monitoring, or metrics hooks? — Code suggestions: instrument `server/server.ts` event handlers and `finalizeGame`; add middleware in [server/app.ts](server/app.ts) for request logging.
**Answer:** Add centralized logging in `emitGameState`, `finalizeGame`, and `io.on('connection')`/event handlers; add request logging middleware in `server/app.ts` (e.g., morgan) and consider metrics around `scheduleTurnTimer` and `handleAutoTurn`.
