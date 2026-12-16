import { Socket } from 'socket.io';

export function voiceHandler(socket: Socket): void {
  socket.on('voice:join', (data: { roomCode: string }) => {
    const code = data.roomCode?.trim().toUpperCase();
    if (!code) return;

    socket.to(code).emit('voice:peer-joined', {
      userId: socket.data.userId,
    });
  });

  socket.on('voice:offer', (data: { roomCode: string; offer: unknown }) => {
    const code = data.roomCode?.trim().toUpperCase();
    if (!code) return;
    socket.to(code).emit('voice:offer', {
      offer: data.offer,
      from: socket.data.userId,
    });
  });

  socket.on('voice:answer', (data: { roomCode: string; answer: unknown }) => {
    const code = data.roomCode?.trim().toUpperCase();
    if (!code) return;
    socket.to(code).emit('voice:answer', {
      answer: data.answer,
      from: socket.data.userId,
    });
  });

  socket.on('voice:ice-candidate', (data: { roomCode: string; candidate: unknown }) => {
    const code = data.roomCode?.trim().toUpperCase();
    if (!code) return;
    socket.to(code).emit('voice:ice-candidate', {
      candidate: data.candidate,
      from: socket.data.userId,
    });
  });

  socket.on('voice:leave', (data: { roomCode: string }) => {
    const code = data.roomCode?.trim().toUpperCase();
    if (!code) return;

    socket.to(code).emit('voice:peer-left', {
      userId: socket.data.userId,
    });
  });
}
