import { Server, Socket } from 'socket.io';
import { sanitizeMessage } from '../utils/roomCode';
import { Room } from '../models/Room';

interface ChatMessage {
  roomCode: string;
  message: string;
}

export function chatHandler(io: Server, socket: Socket): void {
  socket.on('chat:send', async (data: ChatMessage) => {
    const { roomCode, message } = data;
    if (!roomCode || !message) return;

    const sanitized = sanitizeMessage(message);
    if (!sanitized) return;

    const code = roomCode.trim().toUpperCase();
    const payload = {
      userId: socket.data.userId,
      username: socket.data.username,
      message: sanitized,
      timestamp: new Date().toISOString(),
    };

    io.to(code).emit('chat:message', payload);

    try {
      await Room.updateOne(
        { code },
        {
          $push: {
            messages: {
              $each: [payload],
              $slice: -50,
            },
          },
        }
      );
    } catch (err) {
      console.error('Failed to persist chat message:', err);
    }
  });

  socket.on('chat:typing', (data: { roomCode: string; typing: boolean }) => {
    const { roomCode, typing } = data;
    if (!roomCode) return;

    socket.to(roomCode.trim().toUpperCase()).emit('chat:typing', {
      userId: socket.data.userId,
      username: socket.data.username,
      typing,
    });
  });
}
