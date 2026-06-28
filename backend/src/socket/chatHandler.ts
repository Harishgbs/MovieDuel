import { Socket } from 'socket.io';
import { sanitizeMessage } from '../utils/roomCode';

interface ChatMessage {
  roomCode: string;
  message: string;
}

export function chatHandler(socket: Socket): void {
  socket.on('chat:send', (data: ChatMessage) => {
    const { roomCode, message } = data;
    if (!roomCode || !message) return;

    const sanitized = sanitizeMessage(message);
    if (!sanitized) return;

    const username = socket.data.username;
    const userId = socket.data.userId;

    socket.to(roomCode).emit('chat:message', {
      userId,
      username,
      message: sanitized,
      timestamp: new Date().toISOString(),
    });

    socket.emit('chat:message', {
      userId,
      username,
      message: sanitized,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on('chat:typing', (data: { roomCode: string; typing: boolean }) => {
    const { roomCode, typing } = data;
    if (!roomCode) return;

    socket.to(roomCode).emit('chat:typing', {
      userId: socket.data.userId,
      username: socket.data.username,
      typing,
    });
  });
}
