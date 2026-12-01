// server.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'https://trumpcards-ruby.vercel.app'],
  },
});

const collectionByCategory = {
  animals: 'animals',
  ben10: 'aliens',
  rangers: 'rangers',
  wwe: 'wwe',
};

function getTwoRandomCards(activeDeck) {
  const firstIndex = Math.floor(Math.random() * activeDeck.length);
  let secondIndex = Math.floor(Math.random() * activeDeck.length);
  while (secondIndex === firstIndex) {
    secondIndex = Math.floor(Math.random() * activeDeck.length);
  }
  return [activeDeck[firstIndex], activeDeck[secondIndex]];
}

function startNextRound(roomId, room) {
  if (room.round >= 5) {
    const winner = room.p1Score > room.p2Score ? 'P1' : room.p2Score > room.p1Score ? 'P2' : 'TIE';
    io.to(roomId).emit('game_over', {
      winner,
      p1Score: room.p1Score,
      p2Score: room.p2Score,
    });
    rooms.delete(roomId);
    return;
  }

  room.round += 1;
  room.turnIndex = room.turnIndex === 0 ? 1 : 0;
  room.isResolving = false;

  room.currentCards = getTwoRandomCards(room.deck);

  emitRoundStart(room);
}
const rooms = new Map();

function emitRoundStart(room) {
  room.players.forEach((playerId, index) => {
    const isP1 = index === 0;
    io.to(playerId).emit('round_start', {
      round: room.round,
      playerIndex: index,
      myCard: room.currentCards[index],
      isMyTurn: room.turnIndex === index,
      myScore: isP1 ? room.p1Score : room.p2Score,
      opponentScore: isP1 ? room.p2Score : room.p1Score,
    });
  });
}

io.on('connection', (socket) => {

  // P1 creates room
  socket.on('create_room', async ({ category } = {}) => {
    try {
      if (typeof category !== 'string' || !category.trim()) {
        socket.emit('error_msg', 'Choose a valid card category.');
        return;
      }

      const normalizedCategory = category.trim().toLowerCase();
      const collectionName = collectionByCategory[normalizedCategory];
      if (!collectionName) {
        socket.emit('error_msg', 'That card category is not supported.');
        return;
      }

      const deck = await mongoose.connection.db.collection(collectionName).find({}).toArray();
      if (deck.length < 2) {
        socket.emit('error_msg', `The "${category}" collection needs at least two cards.`);
        return;
      }

      const roomId = Math.random().toString(36).substring(2, 6).toUpperCase();
      rooms.set(roomId, {
        roomId,
        category: normalizedCategory,
        deck,
        players: [socket.id], // [P1_socketId, P2_socketId]
        p1Score: 0,
        p2Score: 0,
        round: 1,
        turnIndex: 0, // 0 = P1 picks stat, 1 = P2 picks stat
        currentCards: null,
        isResolving: false,
      });
      socket.join(roomId);
      socket.emit('room_created', { roomId });
    } catch (error) {
      console.error(`Failed to load the "${category}" deck:`, error);
      socket.emit('error_msg', 'Could not load that deck from the database.');
    }
  });

  // P2 accepts invite & joins
  socket.on('join_room', ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.players.length >= 2) {
      return socket.emit('error_msg', 'Room not found or full');
    }

    room.players.push(socket.id);
    socket.join(roomId);

    // Deal first round
    room.currentCards = getTwoRandomCards(room.deck);

    emitRoundStart(room);
  });

  // Active player clicks a stat (e.g. 'biteforce')
  socket.on('play_stat', async ({ roomId, stat }) => {
    const room = rooms.get(roomId);
    if (!room || room.isResolving || !room.currentCards) return;

    // Verify it is actually this player's turn
    const activeSocketId = room.players[room.turnIndex];
    if (socket.id !== activeSocketId) return;

    room.isResolving = true;
    const [p1Card, p2Card] = room.currentCards;
    if (!Number.isFinite(p1Card[stat]) || !Number.isFinite(p2Card[stat])) {
      room.isResolving = false;
      socket.emit('error_msg', 'That stat is missing from one or both cards.');
      return;
    }
    let roundWinner = 'TIE';

    // YOUR EXACT COMPARISON LOGIC
    if (p1Card[stat] > p2Card[stat]) {
      room.p1Score += 1;
      roundWinner = 'P1';
    } else if (p1Card[stat] < p2Card[stat]) {
      room.p2Score += 1;
      roundWinner = 'P2';
    } else {
      roundWinner = 'TIE';
    }

    const result = {
      stat,
      p1Card,
      p2Card,
      round: room.round,
      roundWinner,
    };

    room.players.forEach((playerId, index) => {
      const isP1 = index === 0;
      io.to(playerId).emit('round_result', {
        ...result,
        playerIndex: index,
        myScore: isP1 ? room.p1Score : room.p2Score,
        opponentScore: isP1 ? room.p2Score : room.p1Score,
      });
    });

    setTimeout(() => {
      if (rooms.get(roomId) === room) {
        startNextRound(roomId, room);
      }
    }, 5000);
  });
});

async function startServer() {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error('MONGO_URI in server/.env must start with mongodb:// or mongodb+srv://.');
  }

  await mongoose.connect(mongoUri, { dbName: 'trumpCards' });
  console.log(`Connected to MongoDB database "${mongoose.connection.name}".`);

  const port = process.env.PORT || 4000;
  server.listen(port, () => console.log(`Game server running on port ${port}`));
}

startServer().catch((error) => {
  console.error('Failed to start game server:', error);
  process.exitCode = 1;
});
