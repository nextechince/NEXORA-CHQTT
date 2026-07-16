'use client';

import { useState, useEffect, useRef } from 'react';
import { useMessages } from '@/hooks/useMessages';
import { ChatHeader } from './ChatHeader';
import { ChatMessages } from './ChatMessages';
import { ChatInput } from './ChatInput';
import { ChatInfo } from './ChatInfo';

interface ChatContainerProps {
  chat: any;
}

export function ChatContainer({ chat }: ChatContainerProps) {
  const { messages, sendMessage, loadMore, hasMore, isLoading } = useMessages(chat.id);
  const [showInfo, setShowInfo] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSendMessage = async (content: string, type: string = 'text', media?: any[]) => {
    await sendMessage(content, type, media);
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col min-w-0">
        <ChatHeader chat={chat} onInfoToggle={() => setShowInfo(!showInfo)} />
        
        <div className="flex-1 overflow-y-auto">
          <ChatMessages
            messages={messages}
            chatId={chat.id}
            onLoadMore={loadMore}
            hasMore={hasMore}
            isLoading={isLoading}
          />
          <div ref={messagesEndRef} />
        </div>

        <ChatInput onSend={handleSendMessage} />
      </div>

      {showInfo && (
        <div className="w-80 border-l border-border p-4 overflow-y-auto">
          <ChatInfo chat={chat} />
        </div>
      )}
    </div>
  );
}