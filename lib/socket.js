// lib/socket.js
import { io } from 'socket.io-client';

const URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'https://trumpcards.onrender.com';

export const socket = io(URL, {
  autoConnect: false // Connects manually when your component mounts
});
