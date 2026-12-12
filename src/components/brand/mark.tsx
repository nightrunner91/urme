export function BrandMark({
  size = 26,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      fill="none"
    >
      <circle cx="16" cy="16" r="14.4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="10.6" stroke="currentColor" strokeWidth="0.7" strokeDasharray="1.6 3.4" opacity="0.55" />
      <circle cx="12.2" cy="19.4" r="1.5" fill="currentColor" />
      <circle cx="16.2" cy="16.2" r="2" fill="currentColor" />
      <circle cx="20.6" cy="12.4" r="2.5" fill="currentColor" />
    </svg>
  );
}
