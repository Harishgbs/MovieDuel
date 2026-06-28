import { Socket } from 'socket.io';

export function voiceHandler(socket: Socket): void {
  socket.on('voice:join', (data: { roomCode: string }) => {
    const { roomCode } = data;
    if (!roomCode) return;

    socket.to(roomCode).emit('voice:peer-joined', {
      userId: socket.data.userId,
    });
  });

  socket.on('voice:offer', (data: { roomCode: string; offer: any; targetUserId: string }) => {
    const { roomCode, offer, targetUserId } = data;
    socket.to(roomCode).emit('voice:offer', {
      offer,
      from: socket.data.userId,
    });
  });

  socket.on('voice:answer', (data: { roomCode: string; answer: any; targetUserId: string }) => {
    const { roomCode, answer, targetUserId } = data;
    socket.to(roomCode).emit('voice:answer', {
      answer,
      from: socket.data.userId,
    });
  });

  socket.on('voice:ice-candidate', (data: { roomCode: string; candidate: any }) => {
    const { roomCode, candidate } = data;
    socket.to(roomCode).emit('voice:ice-candidate', {
      candidate,
      from: socket.data.userId,
    });
  });

  socket.on('voice:leave', (data: { roomCode: string }) => {
    const { roomCode } = data;
    if (!roomCode) return;

    socket.to(roomCode).emit('voice:peer-left', {
      userId: socket.data.userId,
    });
  });
}
