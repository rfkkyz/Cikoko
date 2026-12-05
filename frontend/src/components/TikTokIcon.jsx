import React from 'react';

export default function TikTokIcon({ className = 'w-4 h-4', ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...props}
    >
      <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-5.201 1.743 2.9 2.9 0 0 1 2.314-4.644c.314 0 .619.051.905.144V9.421a6.34 6.34 0 0 0-.905-.065 6.348 6.348 0 1 0 6.346 6.348V8.75a8.21 8.21 0 0 0 5.201 1.83v-3.45a4.78 4.78 0 0 1-1.44-.444z" />
    </svg>
  );
}
