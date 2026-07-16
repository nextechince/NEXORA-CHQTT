import { cn } from '@/lib/utils';
import Image from 'next/image';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallback?: string;
}

const sizeMap = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

export function Avatar({ src, alt = '', size = 'md', className, fallback }: AvatarProps) {
  const getInitials = () => {
    if (fallback) return fallback.toUpperCase().slice(0, 2);
    return alt.slice(0, 2).toUpperCase();
  };

  if (src) {
    return (
      <div className={cn('relative shrink-0 overflow-hidden rounded-full', sizeMap[size], className)}>
        <Image src={src} alt={alt} fill className="object-cover" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-full bg-primary/20 text-primary flex items-center justify-center font-medium',
        sizeMap[size],
        className
      )}
    >
      {getInitials()}
    </div>
  );
}