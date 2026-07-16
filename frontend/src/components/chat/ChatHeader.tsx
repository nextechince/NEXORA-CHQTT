'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/common/Avatar';
import { Badge } from '@/components/common/Badge';
import { 
  MoreVertical, 
  Phone, 
  Video, 
  Search, 
  Pin, 
  Bell, 
  UserPlus,
  ChevronLeft,
  Info
} from 'lucide-react';
import { DropdownMenu } from '@/components/common/DropdownMenu';

interface ChatHeaderProps {
  chat: any;
  onInfoToggle: () => void;
}

export function ChatHeader({ chat, onInfoToggle }: ChatHeaderProps) {
  const router = useRouter();
  const [isTyping, setIsTyping] = useState(false);

  const getChatName = () => {
    if (chat.name) return chat.name;
    const otherUser = chat.participants?.find((p: any) => p.userId !== 'current');
    return otherUser?.user?.displayName || 'Unknown';
  };

  const getChatAvatar = () => {
    if (chat.avatar) return chat.avatar;
    const otherUser = chat.participants?.find((p: any) => p.userId !== 'current');
    return otherUser?.user?.profilePhoto;
  };

  const getOnlineStatus = () => {
    const otherUser = chat.participants?.find((p: any) => p.userId !== 'current');
    return otherUser?.user?.status === 'online';
  };

  const getLastSeen = () => {
    const otherUser = chat.participants?.find((p: any) => p.userId !== 'current');
    return otherUser?.user?.lastSeen;
  };

  return (
    <div className="flex items-center justify-between p-3 border-b border-border bg-background/50 backdrop-blur-lg">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => router.back()}
          className="lg:hidden p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        
        <button onClick={onInfoToggle} className="flex items-center gap-3 min-w-0">
          <Avatar src={getChatAvatar()} alt={getChatName()} size="md" />
          <div className="min-w-0 text-left">
            <div className="font-medium truncate">{getChatName()}</div>
            <div className="text-sm text-muted-foreground">
              {isTyping ? (
                <span className="text-accent">Typing...</span>
              ) : getOnlineStatus() ? (
                <span className="text-success">Online</span>
              ) : (
                <span>Last seen {new Date(getLastSeen()).toLocaleString()}</span>
              )}
            </div>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <Phone className="h-5 w-5" />
        </button>
        <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <Video className="h-5 w-5" />
        </button>
        <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <Search className="h-5 w-5" />
        </button>
        <button onClick={onInfoToggle} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <Info className="h-5 w-5" />
        </button>
        <DropdownMenu
          trigger={
            <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <MoreVertical className="h-5 w-5" />
            </button>
          }
          items={[
            { label: 'Pin Chat', icon: <Pin className="h-4 w-4" /> },
            { label: 'Mute Notifications', icon: <Bell className="h-4 w-4" /> },
            { label: 'Add Members', icon: <UserPlus className="h-4 w-4" /> },
            { label: 'Clear Chat', icon: <Bell className="h-4 w-4" /> },
            { label: 'Block User', icon: <Bell className="h-4 w-4" /> },
          ]}
        />
      </div>
    </div>
  );
}