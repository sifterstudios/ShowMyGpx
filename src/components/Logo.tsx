/** A stretch of centre line running away from you. Same drawing as public/icon.svg. */
export const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    <rect width="32" height="32" rx="5" fill="#33363a" />
    <path d="M12.7 4h6.6l.5 6h-7.6zM11.6 13h8.8l.7 7H10.9zM10.4 23h11.2l.6 6H9.8z" fill="#ffc81e" />
  </svg>
);
