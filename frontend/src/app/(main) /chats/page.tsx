'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChat } from '@/hooks/useChat';
import { ChatList } from '@/components/chat/ChatList';
import { ChatContainer } from '@/components/chat/ChatContainer';
import { EmptyState } from '@/components/common/EmptyState';

export default function ChatsPage() {
  const router = useRouter();
  const { chats, selectedChat, setSelectedChat, isLoading } = useChat();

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
        {selectedChat ? (
          <ChatContainer chat={selectedChat} />
        ) : (
          <EmptyState
            title="No chat selected"
            description="Select a chat from the list or start a new conversation"
            icon="💬"
          />
        )}
      </div>
    </div>
  );
}