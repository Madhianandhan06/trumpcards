# TrumpCards 🃏

A real-time, two-player Top Trumps-style card game. Create a room, share its code with a friend, choose a card category, and compete by comparing card stats.

## Features

- **Online multiplayer:** create a room and invite another player with a room code.
- **Four card categories:** Animals, Ben-Aliens, Power Rangers, and WWE.
- **Custom match length:** choose 25, 35, or 50 rounds.
- **Turn-based gameplay:** the active player chooses a stat; the higher value wins the round.
- **Live scores:** both players receive round results and updated scores in real time.
- **Rematches:** request another match after the current game ends.
- **Sound controls:** toggle sound effects; your preference is saved in the browser.
- **Responsive interface:** designed for desktop and mobile screens.

## Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Real-time communication | Socket.IO |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Other dependencies | bcryptjs, jsonwebtoken, dotenv |

## How to Play

1. One player creates a room and selects a card category and match length.
2. Share the generated room code with another player.
3. The second player joins using that code.
4. Each player receives a card. The active player chooses one of the available stats.
5. The server compares the stat values and awards a point to the player with the higher value.
6. Play continues until all rounds are complete. The higher score wins; equal scores result in a tie.

## Getting Started

### Prerequisites

- Node.js and npm
- A MongoDB database (local MongoDB or MongoDB Atlas)

### 1. Clone the repository

```bash
git clone https://github.com/Madhianandhan06/trumpcards.git
cd trumpcards
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure MongoDB

Create a file named `server/.env`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/
PORT=4000
```

Replace the placeholder URI with your MongoDB connection string. The backend connects to a database named `trumpCards`.

The database must contain these collections, populated with card documents:

- `animals`
- `aliens` (used by the Ben-Aliens category)
- `rangers`
- `wwe`

Each card document needs a `name` and numeric stat fields. The game compares matching numeric stats between the two cards.

### 4. Start the backend

From the project root:

```bash
node server/server.js
```

The Socket.IO server runs on port `4000` by default.

### 5. Start the frontend

Open a second terminal at the project root:

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

During local development, the frontend connects to `http://localhost:4000` by default. To use a different backend URL, create a root-level `.env.local` file:

```env
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

Restart the Next.js development server after changing environment variables.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the frontend for production |
| `npm run start` | Start the production frontend server |
| `npm run lint` | Run ESLint |

Start the backend separately with `node server/server.js`.

## Project Structure

```
trumpcards/
├── app/
│   ├── page.tsx          # Main game interface and client-side game state
│   ├── layout.tsx        # Root layout and page metadata
│   └── globals.css       # Global styles
├── lib/
│   └── socket.js         # Socket.IO client configuration
├── server/
│   ├── server.js         # Express + Socket.IO game server
│   └── .env              # Backend environment variables (create locally)
├── package.json
└── README.md
```

## Deployment

The frontend and Socket.IO backend are separate processes and must both be deployed.

- Set `NEXT_PUBLIC_SOCKET_URL` to the publicly reachable Socket.IO server URL in the frontend environment.
- Set `MONGO_URI` in the backend environment.
- Set `PORT` if your hosting provider supplies a port.
- Update the allowed frontend origins in the Socket.IO CORS configuration in `server/server.js` to include your deployed frontend domain.

Never commit `.env`, `.env.local`, database credentials, or other secrets to Git.

## Contributing

Issues and pull requests are welcome. For substantial changes, open an issue first to discuss the proposed change.
