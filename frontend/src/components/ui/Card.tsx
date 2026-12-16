import { ReactNode } from 'react';
import clsx from 'clsx';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className, hover = false }: CardProps) {
  return (
    <div
      className={clsx(
        'glass rounded-2xl p-6',
        hover && 'glass-hover transition-all duration-200',
        className
      )}
    >
      {children}
    </div>
  );
}
