export function LeafPlaceholder({ className }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center ${className ?? ''}`}
      style={{ background: 'var(--color-bg)' }}
    >
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M32 8C20 8 12 18 12 30C12 42 20 52 32 52C32 52 32 38 42 28C52 18 48 8 32 8Z"
          fill="#7B9E87"
          opacity="0.6"
        />
        <path
          d="M32 52C32 52 32 38 22 30"
          stroke="#7B9E87"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.8"
        />
        <line x1="32" y1="8" x2="32" y2="52" stroke="#5CA87A" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
      </svg>
    </div>
  );
}
