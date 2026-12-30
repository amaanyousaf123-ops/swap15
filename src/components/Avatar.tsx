import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  alt: string;
  initials: string;
  toneClass?: string;
  sizeClass?: string;
  textClass?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  initials,
  toneClass = 'bg-slate-800 text-white',
  sizeClass = 'h-11 w-11',
  textClass = 'text-sm font-semibold',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover object-top shrink-0 border border-black/10`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={`${sizeClass} ${toneClass} ${textClass} rounded-full flex items-center justify-center shrink-0 select-none tracking-tight`}
    >
      {initials}
    </div>
  );
};
