const { io } = require('socket.io-client');

// Simulate two separate players connecting to your server
const player1 = io('http://localhost:4000');
const player2 = io('http://localhost:4000');

let currentRoomId = '';

// 1. Player 1 creates a room
player1.on('connect', () => {
  console.log('✅ P1 connected:', player1.id);
  player1.emit('create_room');
});

// 2. When room is created, Player 2 joins it
player1.on('room_created', ({ roomId }) => {
  currentRoomId = roomId;
  console.log('🏠 Room created:', roomId);
  player2.emit('join_room', { roomId });
});

// 3. Both players receive their private cards
player1.on('round_start', (data) => {
  console.log(`🃏 P1 Card: ${data.myCard.name} | My Turn: ${data.isMyTurn}`);
  if (data.isMyTurn) {
    console.log('⚡ P1 plays "biteforce"...');
    player1.emit('play_stat', { roomId: currentRoomId, stat: 'biteforce' });
  }
});

player2.on('round_start', (data) => {
  console.log(`🃏 P2 Card: ${data.myCard.name} | My Turn: ${data.isMyTurn}`);
});

// 4. See the round result
player1.on('round_result', (res) => {
  console.log('🏆 Round Winner:', res.roundWinner, '| Scores:', res.scores);
  player1.disconnect();
  player2.disconnect();
});
