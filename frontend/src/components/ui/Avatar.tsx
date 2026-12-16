import clsx from 'clsx';

interface AvatarProps {
  src?: string;
  username: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Avatar({ src, username, size = 'md', className }: AvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
  };

  if (src) {
    return (
      <img
        src={src}
        alt={username}
        className={clsx('rounded-full object-cover', sizeClasses[size], className)}
      />
    );
  }

  return (
    <div
      className={clsx(
        'rounded-full bg-gradient-to-br from-duel-purple to-duel-accent flex items-center justify-center font-bold text-white',
        sizeClasses[size],
        className
      )}
    >
      {username[0]?.toUpperCase()}
    </div>
  );
}
