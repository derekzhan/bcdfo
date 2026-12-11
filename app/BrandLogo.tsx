export default function BrandLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 38 38"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 20.5L14.5 9.5L21 17L25.5 12.2L33 20.5Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path d="M14.5 9.5L17.2 13L14.5 11.8L11.8 13Z" fill="currentColor" fillOpacity="0.45" />
      <line
        x1="5.5"
        y1="23.5"
        x2="32.5"
        y2="23.5"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M11 28.8C15.8 25.1 23.2 25.1 28.2 28.8C23.2 32.5 15.8 32.5 11 28.8Z"
        fill="currentColor"
      />
      <path d="M11.6 28.8L7.4 25.8L8.4 28.8L7.4 31.8Z" fill="currentColor" />
      <circle cx="24.2" cy="28.4" r="1.15" fill="#d7ebe4" />
    </svg>
  );
}
