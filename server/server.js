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

// 1. YOUR EXACT DECK & HELPER
const deck = [
  { name: "Saltwater Crocodile", power: 94, strength: 92, biteforce: 99, life: 70, agility: 45, speed: 35, dangerScore: 100 },
  { name: "Siberian Tiger", power: 90, strength: 88, biteforce: 82, life: 20, agility: 92, speed: 78, dangerScore: 96 },
  { name: "African Elephant", power: 98, strength: 99, biteforce: 40, life: 65, agility: 30, speed: 42, dangerScore: 92 },
  { name: "Cheetah", power: 55, strength: 50, biteforce: 52, life: 15, agility: 98, speed: 99, dangerScore: 35 },
  { name: "Grizzly Bear", power: 91, strength: 94, biteforce: 85, life: 25, agility: 60, speed: 58, dangerScore: 94 },
  { name: "Hippopotamus", power: 95, strength: 96, biteforce: 98, life: 45, agility: 32, speed: 48, dangerScore: 98 },
  { name: "Great White Shark", power: 93, strength: 90, biteforce: 96, life: 70, agility: 84, speed: 68, dangerScore: 90 },
  { name: "Killer Whale (Orca)", power: 97, strength: 95, biteforce: 94, life: 80, agility: 86, speed: 74, dangerScore: 85 },
  { name: "White Rhinoceros", power: 96, strength: 97, biteforce: 35, life: 50, agility: 35, speed: 55, dangerScore: 88 },
  { name: "Silverback Gorilla", power: 86, strength: 89, biteforce: 78, life: 40, agility: 76, speed: 45, dangerScore: 78 },
  { name: "Komodo Dragon", power: 72, strength: 68, biteforce: 64, life: 35, agility: 58, speed: 30, dangerScore: 86 },
  { name: "Jaguar", power: 84, strength: 80, biteforce: 88, life: 18, agility: 93, speed: 80, dangerScore: 90 },
  { name: "Polar Bear", power: 93, strength: 95, biteforce: 86, life: 30, agility: 62, speed: 56, dangerScore: 99 },
  { name: "Galapagos Tortoise", power: 42, strength: 55, biteforce: 30, life: 100, agility: 10, speed: 12, dangerScore: 5 },
  { name: "Peregrine Falcon", power: 38, strength: 30, biteforce: 32, life: 18, agility: 99, speed: 100, dangerScore: 20 },
  { name: "King Cobra", power: 68, strength: 42, biteforce: 55, life: 22, agility: 88, speed: 36, dangerScore: 95 },
  { name: "Wolverine", power: 74, strength: 72, biteforce: 75, life: 16, agility: 82, speed: 54, dangerScore: 65 },
  { name: "Hyena", power: 76, strength: 74, biteforce: 87, life: 20, agility: 79, speed: 65, dangerScore: 85 },
  { name: "Moose", power: 87, strength: 89, biteforce: 25, life: 24, agility: 52, speed: 60, dangerScore: 82 },
  { name: "Harpy Eagle", power: 62, strength: 58, biteforce: 54, life: 35, agility: 94, speed: 82, dangerScore: 40 },
  { name: "Greenland Shark", power: 82, strength: 84, biteforce: 76, life: 99, agility: 25, speed: 20, dangerScore: 25 },
  { name: "honey Badger", power: 66, strength: 64, biteforce: 70, life: 24, agility: 85, speed: 46, dangerScore: 65 },
  { name: "Cape Buffalo", power: 91, strength: 93, biteforce: 32, life: 26, agility: 48, speed: 58, dangerScore: 93 },
  { name: "Snow Leopard", power: 79, strength: 76, biteforce: 72, life: 18, agility: 97, speed: 76, dangerScore: 70 },
  { name: "Alligator Snapping Turtle", power: 60, strength: 62, biteforce: 89, life: 85, agility: 20, speed: 18, dangerScore: 45 },
];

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
    const winner =
      room.p1Score > room.p2Score ? 'P1' :
        room.p2Score > room.p1Score ? 'P2' : 'TIE';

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

      const deck = await mongoose.connection.db
        .collection(collectionName)
        .find({})
        .toArray();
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
