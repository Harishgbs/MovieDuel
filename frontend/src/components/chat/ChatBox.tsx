import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { useChat } from '../../hooks/useChat';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Send, MessageSquare } from 'lucide-react';

interface ChatBoxProps {
  roomCode: string;
}

export function ChatBox({ roomCode }: ChatBoxProps) {
  const { messages, typingUsers, sendMessage, emitTyping } = useChat(roomCode);
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput('');
    emitTyping(false);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    emitTyping(value.length > 0);
  };

  return (
    <div className="glass rounded-xl flex flex-col h-full">
      <div className="flex items-center gap-2 p-3 border-b border-duel-border">
        <MessageSquare size={16} className="text-duel-purple-light" />
        <span className="font-semibold text-sm">Chat</span>
        <span className="text-xs text-gray-500 ml-auto">{messages.length} messages</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[200px] max-h-[300px]">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            No messages yet. Start chatting!
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2 animate-fade-in ${msg.userId === user?.id ? 'flex-row-reverse' : ''}`}
          >
            <Avatar
              username={msg.username}
              size="sm"
              className="mt-0.5"
            />
            <div
              className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                msg.userId === user?.id
                  ? 'bg-duel-purple/20 border border-duel-purple/30'
                  : 'bg-duel-dark border border-duel-border'
              }`}
            >
              {msg.userId !== user?.id && (
                <p className="text-xs text-duel-purple-light font-medium mb-0.5">{msg.username}</p>
              )}
              <p className="text-gray-200 break-words">{msg.message}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        {typingUsers.length > 0 && (
          <div className="text-xs text-gray-500 italic animate-pulse">
            {typingUsers.map((u) => u.username).join(', ')} typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-duel-border">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 bg-duel-dark border border-duel-border rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-duel-purple transition-colors"
            maxLength={500}
          />
          <Button onClick={handleSend} disabled={!input.trim()} size="sm">
            <Send size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
