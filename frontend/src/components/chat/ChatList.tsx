'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/common/Avatar';
import { Badge } from '@/components/common/Badge';
import { Search } from 'lucide-react';
import { Input } from '@/components/common/Input';
import { Skeleton } from '@/components/common/Skeleton';

interface ChatListProps {
  chats: any[];
  selectedId?: string;
  onSelect: (chat: any) => void;
  isLoading?: boolean;
}

export function ChatList({ chats, selectedId, onSelect, isLoading }: ChatListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChats = chats.filter(chat => {
    const name = chat.name || chat.participants?.find((p: any) => p.userId !== 'current')?.user?.displayName || '';
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const getChatName = (chat: any) => {
    if (chat.name) return chat.name;
    const otherUser = chat.participants?.find((p: any) => p.userId !== 'current');
    return otherUser?.user?.displayName || 'Unknown';
  };

  const getChatAvatar = (chat: any) => {
    if (chat.avatar) return chat.avatar;
    const otherUser = chat.participants?.find((p: any) => p.userId !== 'current');
    return otherUser?.user?.profilePhoto;
  };

  if (isLoading) {
    return (
      <div className="h-full p-4 space-y-4">
        <Skeleton className="h-10 w-full" />
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-4 text-center text-muted-foreground">
            <p>No chats found</p>
          </div>
        ) : (
          filteredChats.map((chat) => {
            const isSelected = chat.id === selectedId;
            const unreadCount = chat.unreadCount || 0;
            const lastMessage = chat.lastMessage;
            const name = getChatName(chat);
            const avatar = getChatAvatar(chat);

            return (
              <button
                key={chat.id}
                onClick={() => onSelect(chat)}
                className={cn(
                  'w-full flex items-center gap-3 p-3 hover:bg-white/5 transition-colors border-b border-border/50',
                  isSelected && 'bg-primary/10 border-r-2 border-primary'
                )}
              >
                <Avatar src={avatar} alt={name} size="md" />
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <span className="font-medium truncate">{name}</span>
                    {lastMessage && (
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatDistanceToNow(new Date(lastMessage.createdAt), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground truncate">
                      {lastMessage?.content || 'Start chatting...'}
                    </p>
                    {unreadCount > 0 && (
                      <Badge variant="default" className="shrink-0">
                        {unreadCount}
                      </Badge>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}