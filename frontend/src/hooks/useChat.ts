import { useState, useCallback, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { ChatMessage } from '../types';

export function useChat(roomCode?: string) {
  const { socket } = useSocket();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<{ userId: string; username: string }[]>([]);

  useEffect(() => {
    if (!socket) return;

    socket.on('chat:message', (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on('chat:typing', (data: { userId: string; username: string; typing: boolean }) => {
      setTypingUsers((prev) => {
        if (data.typing) {
          const exists = prev.find((u) => u.userId === data.userId);
          if (!exists) return [...prev, { userId: data.userId, username: data.username }];
          return prev;
        }
        return prev.filter((u) => u.userId !== data.userId);
      });
    });

    return () => {
      socket.off('chat:message');
      socket.off('chat:typing');
    };
  }, [socket]);

  const sendMessage = useCallback(
    (message: string) => {
      if (!roomCode || !message.trim()) return;
      socket.emit('chat:send', { roomCode, message: message.trim() });
    },
    [socket, roomCode]
  );

  const emitTyping = useCallback(
    (typing: boolean) => {
      if (!roomCode) return;
      socket.emit('chat:typing', { roomCode, typing });
    },
    [socket, roomCode]
  );

  return { messages, typingUsers, sendMessage, emitTyping };
}
