import clsx from 'clsx';

interface MaskedAnswerProps {
  label: string;
  value: string;
  revealed?: boolean;
  className?: string;
}

export function MaskedAnswer({ label, value, revealed = false, className }: MaskedAnswerProps) {
  return (
    <div className={clsx('glass rounded-xl p-4', revealed && 'border-duel-success border', className)}>
      <p className="text-sm text-gray-400 mb-2">{label}</p>
      <p className={clsx(
        'mono text-2xl font-bold tracking-widest',
        revealed ? 'text-duel-success' : 'text-duel-purple-light'
      )}>
        {value || '------'}
      </p>
    </div>
  );
}
