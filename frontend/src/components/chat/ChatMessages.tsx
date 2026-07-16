'use client';

import { useEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { Loader2 } from 'lucide-react';

interface ChatMessagesProps {
  messages: any[];
  chatId: string;
  onLoadMore: () => void;
  hasMore: boolean;
  isLoading: boolean;
}

export function ChatMessages({ messages, chatId, onLoadMore, hasMore, isLoading }: ChatMessagesProps) {
  const [isTyping, setIsTyping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => 80,
    reverse: true,
    overscan: 5,
  });

  useEffect(() => {
    const virtualItems = virtualizer.getVirtualItems();
    if (virtualItems.length > 0 && virtualItems[0].index === 0 && hasMore && !isLoading) {
      onLoadMore();
    }
  }, [virtualizer.getVirtualItems(), hasMore, isLoading]);

  const groupMessagesByDate = () => {
    const groups: { [key: string]: any[] } = {};
    messages.forEach((message) => {
      const date = format(new Date(message.createdAt), 'yyyy-MM-dd');
      if (!groups[date]) groups[date] = [];
      groups[date].push(message);
    });
    return groups;
  };

  const messageGroups = groupMessagesByDate();

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
      {isLoading && (
        <div className="flex justify-center p-4">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {Object.entries(messageGroups).map(([date, messages]) => (
        <div key={date} className="space-y-2">
          <div className="flex justify-center">
            <span className="text-xs text-muted-foreground bg-background/50 px-3 py-1 rounded-full">
              {format(new Date(date), 'MMMM d, yyyy')}
            </span>
          </div>
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} chatId={chatId} />
          ))}
        </div>
      ))}

      {isTyping && <TypingIndicator />}
    </div>
  );
}