type CardVariant = 'default' | 'hover' | 'flat' | 'inset' | 'brand' | 'accent' | 'glass';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: CardVariant;
  onClick?: () => void;
  padding?: boolean;
}

const variantClass: Record<CardVariant, string> = {
  default: 'card',
  hover:   'card-hover',
  flat:    'card-flat',
  inset:   'card-inset',
  brand:   'card-brand',
  accent:  'card-accent',
  glass:   'glass rounded-2xl',
};

export default function Card({ children, className = '', variant = 'default', onClick, padding = true }: CardProps) {
  return (
    <div
      className={`${variantClass[variant]} ${padding ? 'p-5' : ''} ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
