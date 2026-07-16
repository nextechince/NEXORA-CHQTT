'use client';

import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { 
  Smile, 
  Paperclip, 
  Mic, 
  Send, 
  Image, 
  File, 
  X 
} from 'lucide-react';
import { EmojiPicker } from './EmojiPicker';
import { FileUpload } from './FileUpload';
import { VoiceRecorder } from './VoiceRecorder';
import { useSocket } from '@/hooks/useSocket';

interface ChatInputProps {
  onSend: (content: string, type?: string, media?: any[]) => void;
  className?: string;
}

export function ChatInput({ onSend, className }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttachment, setShowAttachment] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<any[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { emit } = useSocket();

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${inputRef.current.scrollHeight}px`;
    }
  }, [message]);

  const handleSend = () => {
    if (!message.trim() && mediaFiles.length === 0) return;

    onSend(message, 'text', mediaFiles);
    setMessage('');
    setMediaFiles([]);
    emit('user:typing', { chatId: 'current', isTyping: false });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    emit('user:typing', { chatId: 'current', isTyping: true });
    
    // Clear typing indicator after 2 seconds of no input
    clearTimeout((window as any).typingTimeout);
    (window as any).typingTimeout = setTimeout(() => {
      emit('user:typing', { chatId: 'current', isTyping: false });
    }, 2000);
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessage(prev => prev + emoji);
    setShowEmoji(false);
    inputRef.current?.focus();
  };

  const handleFileSelect = (files: any[]) => {
    setMediaFiles(prev => [...prev, ...files]);
    setShowAttachment(false);
  };

  const removeFile = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className={cn('border-t border-border p-3', className)}>
      {/* Media preview */}
      {mediaFiles.length > 0 && (
        <div className="flex gap-2 mb-2 overflow-x-auto pb-2">
          {mediaFiles.map((file, index) => (
            <div key={index} className="relative shrink-0">
              {file.type.startsWith('image/') ? (
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="h-20 w-20 object-cover rounded-lg"
                />
              ) : (
                <div className="h-20 w-20 glass rounded-lg flex items-center justify-center">
                  <File className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
              <button
                onClick={() => removeFile(index)}
                className="absolute -top-2 -right-2 p-0.5 rounded-full bg-destructive text-destructive-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <div className="flex gap-1">
          <button
            onClick={() => setShowEmoji(!showEmoji)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Smile className="h-5 w-5" />
          </button>
          <button
            onClick={() => setShowAttachment(!showAttachment)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Paperclip className="h-5 w-5" />
          </button>
          {!isRecording && (
            <button
              onClick={() => setIsRecording(true)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <Mic className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="flex-1 relative">
          {isRecording ? (
            <VoiceRecorder
              onStop={(audioBlob) => {
                setIsRecording(false);
                // Handle voice message
                onSend('', 'voice', [audioBlob]);
              }}
              onCancel={() => setIsRecording(false)}
            />
          ) : (
            <textarea
              ref={inputRef}
              value={message}
              onChange={handleTyping}
              onKeyDown={handleKeyPress}
              placeholder="Type a message..."
              className="w-full resize-none rounded-lg bg-background/50 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-[44px] max-h-[120px]"
              rows={1}
            />
          )}
        </div>

        <button
          onClick={handleSend}
          disabled={!message.trim() && mediaFiles.length === 0}
          className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:pointer-events-none"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>

      {/* Emoji Picker */}
      {showEmoji && (
        <div className="absolute bottom-20 left-4">
          <EmojiPicker onSelect={handleEmojiSelect} onClose={() => setShowEmoji(false)} />
        </div>
      )}

      {/* Attachment Picker */}
      {showAttachment && (
        <div className="absolute bottom-20 left-4">
          <FileUpload onSelect={handleFileSelect} onClose={() => setShowAttachment(false)} />
        </div>
      )}
    </div>
  );
}