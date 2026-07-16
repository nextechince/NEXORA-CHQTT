'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useChat } from '@/hooks/useChat';
import { ChatContainer } from '@/components/chat/ChatContainer';
import { ChatList } from '@/components/chat/ChatList';

export default function ChatPage() {
  const params = useParams();
  const { chats, selectedChat, setSelectedChat, isLoading, loadChat } = useChat();

  useEffect(() => {
    if (params.chatId) {
      loadChat(params.chatId as string);
    }
  }, [params.chatId]);

  return (
    <div className="flex h-full">
      <div className="w-80 min-w-[20rem] border-r border-border">
        <ChatList
          chats={chats}
          selectedId={selectedChat?.id}
          onSelect={setSelectedChat}
          isLoading={isLoading}
        />
      </div>
      <div className="flex-1">
        {selectedChat && <ChatContainer chat={selectedChat} />}
      </div>
    </div>
  );
}