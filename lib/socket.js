// lib/socket.js
import { io } from 'socket.io-client';

const URL = process.env.NEXT_PUBLIC_SOCKET_URL || (
              process.env.NODE_ENV === 'development'
                ? 'http://localhost:4000'
                : 'https://trumpcards.onrender.com'
);

export const socket = io(URL, {
  autoConnect: false // Connects manually when your component mounts
});
