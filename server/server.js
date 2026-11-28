// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: 'http://localhost:3000' } });

// 1. YOUR EXACT DECK & HELPER
const deck = [
  { name: "Saltwater Crocodile", power: 94, strength: 92, biteforce: 99, life: 70, agility: 45, speed: 35 },
  { name: "Siberian Tiger", power: 90, strength: 88, biteforce: 82, life: 20, agility: 92, speed: 78 },
  { name: "African Elephant", power: 98, strength: 99, biteforce: 40, life: 65, agility: 30, speed: 42 },
  { name: "Cheetah", power: 55, strength: 50, biteforce: 52, life: 15, agility: 98, speed: 99 },
  { name: "Grizzly Bear", power: 91, strength: 94, biteforce: 85, life: 25, agility: 60, speed: 58 },
  { name: "Hippopotamus", power: 95, strength: 96, biteforce: 98, life: 45, agility: 32, speed: 48 },
  { name: "Great White Shark", power: 93, strength: 90, biteforce: 96, life: 70, agility: 84, speed: 68 },
  { name: "Killer Whale (Orca)", power: 97, strength: 95, biteforce: 94, life: 80, agility: 86, speed: 74 },
  { name: "White Rhinoceros", power: 96, strength: 97, biteforce: 35, life: 50, agility: 35, speed: 55 },
  { name: "Silverback Gorilla", power: 86, strength: 89, biteforce: 78, life: 40, agility: 76, speed: 45 },
  { name: "Komodo Dragon", power: 72, strength: 68, biteforce: 64, life: 35, agility: 58, speed: 30 },
  { name: "Jaguar", power: 84, strength: 80, biteforce: 88, life: 18, agility: 93, speed: 80 },
  { name: "Polar Bear", power: 93, strength: 95, biteforce: 86, life: 30, agility: 62, speed: 56 },
  { name: "Galapagos Tortoise", power: 42, strength: 55, biteforce: 30, life: 100, agility: 10, speed: 12 },
  { name: "Peregrine Falcon", power: 38, strength: 30, biteforce: 32, life: 18, agility: 99, speed: 100 },
  { name: "King Cobra", power: 68, strength: 42, biteforce: 55, life: 22, agility: 88, speed: 36 },
  { name: "Wolverine", power: 74, strength: 72, biteforce: 75, life: 16, agility: 82, speed: 54 },
  { name: "Hyena", power: 76, strength: 74, biteforce: 87, life: 20, agility: 79, speed: 65 },
  { name: "Moose", power: 87, strength: 89, biteforce: 25, life: 24, agility: 52, speed: 60 },
  { name: "Harpy Eagle", power: 62, strength: 58, biteforce: 54, life: 35, agility: 94, speed: 82 },
  { name: "Greenland Shark", power: 82, strength: 84, biteforce: 76, life: 99, agility: 25, speed: 20 },
  { name: "honey Badger", power: 66, strength: 64, biteforce: 70, life: 24, agility: 85, speed: 46 },
  { name: "Cape Buffalo", power: 91, strength: 93, biteforce: 32, life: 26, agility: 48, speed: 58 },
  { name: "Snow Leopard", power: 79, strength: 76, biteforce: 72, life: 18, agility: 97, speed: 76 },
  { name: "Alligator Snapping Turtle", power: 60, strength: 62, biteforce: 89, life: 85, agility: 20, speed: 18 },
];

function getTwoRandomCards() {
  const firstIndex = Math.floor(Math.random() * deck.length);
  let secondIndex = Math.floor(Math.random() * deck.length);
  while (secondIndex === firstIndex) {
    secondIndex = Math.floor(Math.random() * deck.length);
  }
  return [deck[firstIndex], deck[secondIndex]];
}

const rooms = new Map();

io.on('connection', (socket) => {

  // P1 creates room
  socket.on('create_room', () => {
    const roomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    rooms.set(roomId, {
      roomId,
      players: [socket.id], // [P1_socketId, P2_socketId]
      scores: 0,
      round: 1,
      turnIndex: 0, // 0 = P1 picks stat, 1 = P2 picks stat
      currentCards: null,
    });
    socket.join(roomId);
    socket.emit('room_created', { roomId });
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
    const [p1Card, p2Card] = getTwoRandomCards();
    room.currentCards = [p1Card, p2Card];

    // Send each player ONLY their own card!
    io.to(room.players).emit('round_start', {
      round: room.round,
      myCard: p1Card,
      isMyTurn: true,
      scores: room.scores,
    });
    io.to(room.players).emit('round_start', {
      round: room.round,
      myCard: p2Card,
      isMyTurn: false,
      scores: room.scores,
    });
  });

  // Active player clicks a stat (e.g. 'biteforce')
  socket.on('play_stat', async ({ roomId, stat }) => {
    const room = rooms.get(roomId);
    if (!room) return;

    // Verify it is actually this player's turn
    const activeSocketId = room.players[room.turnIndex];
    if (socket.id !== activeSocketId) return;

    const [p1Card, p2Card] = room.currentCards;
    let roundWinner = 'TIE';

    // YOUR EXACT COMPARISON LOGIC
    if (p1Card[stat] > p2Card[stat]) {
      room.scores += 1;
      roundWinner = 'P1';
    } else if (p1Card[stat] < p2Card[stat]) {
      room.scores += 1;
      roundWinner = 'P2';
    } else {
      roundWinner = 'TIE';
    }

    // Reveal BOTH cards & round result to both players
    io.to(roomId).emit('round_result', {
      stat,
      p1Card,
      p2Card,
      roundWinner,
      scores: room.scores,
    });
  });

  // Move to next round (or finish at round 5)
  socket.on('next_round', async ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room) return;

    if (room.round >= 5) {
      // SAVE FINAL MATCH TO YOUR DATABASE HERE!
      // await MatchModel.create({ roomId, p1Score: room.scores, p2Score: room.scores });
      io.to(roomId).emit('game_over', { scores: room.scores });
      rooms.delete(roomId);
      return;
    }

    room.round += 1;
    room.turnIndex = room.turnIndex === 0 ? 1 : 0; // Switch turns between P1 and P2!
    const [p1Card, p2Card] = getTwoRandomCards();
    room.currentCards = [p1Card, p2Card];

    io.to(room.players).emit('round_start', {
      round: room.round,
      myCard: p1Card,
      isMyTurn: room.turnIndex === 0,
      scores: room.scores,
    });
    io.to(room.players).emit('round_start', {
      round: room.round,
      myCard: p2Card,
      isMyTurn: room.turnIndex === 1,
      scores: room.scores,
    });
  });
});

server.listen(4000, () => console.log('Game server running on port 4000'));
