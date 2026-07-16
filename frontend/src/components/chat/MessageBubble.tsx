'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Avatar } from '@/components/common/Avatar';
import { MessageReactions } from './MessageReactions';
import { 
  Check, 
  CheckCheck, 
  MoreVertical, 
  Copy, 
  Reply, 
  Forward, 
  Pin, 
  Star, 
  Edit, 
  Trash,
  MessageSquare
} from 'lucide-react';
import { DropdownMenu } from '@/components/common/DropdownMenu';
import { useAuth } from '@/hooks/useAuth';

interface MessageBubbleProps {
  message: any;
  chatId: string;
}

export function MessageBubble({ message, chatId }: MessageBubbleProps) {
  const { user } = useAuth();
  const isOwn = message.senderId === user?.id;
  const [showReactions, setShowReactions] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const getStatusIcon = () => {
    if (!isOwn) return null;
    if (message.readAt) return <CheckCheck className="h-3 w-3 text-accent" />;
    if (message.deliveredAt) return <CheckCheck className="h-3 w-3 text-muted-foreground" />;
    return <Check className="h-3 w-3 text-muted-foreground" />;
  };

  return (
    <div
      className={cn(
        'flex gap-3 group',
        isOwn ? 'flex-row-reverse' : 'flex-row'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {!isOwn && (
        <Avatar
          src={message.sender?.profilePhoto}
          alt={message.sender?.displayName}
          size="sm"
        />
      )}

      <div className={cn(
        'max-w-[70%] space-y-1',
        isOwn ? 'items-end' : 'items-start'
      )}>
        {!isOwn && message.sender && (
          <span className="text-xs font-medium text-muted-foreground">
            {message.sender.displayName}
          </span>
        )}

        <div className="relative">
          <div
            className={cn(
              'rounded-2xl px-4 py-2 break-words',
              isOwn 
                ? 'bg-primary text-primary-foreground rounded-br-none' 
                : 'glass rounded-bl-none'
            )}
          >
            {message.replyTo && (
              <div className="text-xs opacity-70 mb-1 border-l-2 border-current pl-2">
                <span className="font-medium">@{message.replyTo.sender?.displayName}</span>
                <p className="truncate">{message.replyTo.content}</p>
              </div>
            )}
            <p className="text-sm">{message.content}</p>
            {message.media && message.media.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {message.media.map((media: any) => (
                  <div key={media.id} className="relative">
                    {media.type === 'image' && (
                      <img
                        src={media.url}
                        alt={media.fileName}
                        className="rounded-lg max-h-48 w-full object-cover"
                      />
                    )}
                    {media.type === 'video' && (
                      <video
                        src={media.url}
                        className="rounded-lg max-h-48 w-full"
                        controls
                      />
                    )}
                    {media.type === 'audio' && (
                      <audio src={media.url} controls className="w-full" />
                    )}
                    {media.type === 'file' && (
                      <div className="glass rounded-lg p-3 flex items-center gap-3">
                        <MessageSquare className="h-8 w-8 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate">{media.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {(media.fileSize / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Message actions - hover */}
          {isHovered && (
            <div className={cn(
              'absolute top-1/2 -translate-y-1/2 flex gap-1',
              isOwn ? '-left-16' : '-right-16'
            )}>
              <button
                onClick={() => setShowReactions(true)}
                className="p-1 rounded-full glass hover:bg-white/20 transition-colors"
              >
                <span className="text-sm">😊</span>
              </button>
              <DropdownMenu
                trigger={
                  <button className="p-1 rounded-full glass hover:bg-white/20 transition-colors">
                    <MoreVertical className="h-3 w-3" />
                  </button>
                }
                items={[
                  { label: 'Reply', icon: <Reply className="h-4 w-4" /> },
                  { label: 'Forward', icon: <Forward className="h-4 w-4" /> },
                  { label: 'Copy', icon: <Copy className="h-4 w-4" /> },
                  { label: 'Pin', icon: <Pin className="h-4 w-4" /> },
                  { label: 'Star', icon: <Star className="h-4 w-4" /> },
                  { label: 'Edit', icon: <Edit className="h-4 w-4" /> },
                  { label: 'Delete', icon: <Trash className="h-4 w-4" /> },
                ]}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{format(new Date(message.createdAt), 'h:mm a')}</span>
          {getStatusIcon()}
          {message.isEdited && <span className="italic">(edited)</span>}
        </div>

        {message.reactions && message.reactions.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {Object.entries(
              message.reactions.reduce((acc: any, r: any) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
              }, {})
            ).map(([emoji, count]) => (
              <span
                key={emoji}
                className="glass text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
              >
                {emoji} {count}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}