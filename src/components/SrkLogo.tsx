import { useState } from 'react';

const LOGO_SRC = '/assets/aistudio/Untitled_Design__1__6497e89d.png';

export function SrkLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const [imgFailed, setImgFailed] = useState(false);

  const frameClass =
    size === 'lg'
      ? 'w-48 h-[68px]'
      : size === 'sm'
        ? 'w-32 h-11'
        : 'w-40 h-14';

  if (imgFailed) {
    return (
      <span className="font-display font-bold tracking-tight text-[#18181B] text-lg whitespace-nowrap shrink-0">
        SRK Modular Furniture Co.
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden rounded-md bg-white shrink-0 ${frameClass}`}
    >
      <img
        src={LOGO_SRC}
        alt="SRK Modular Furniture Co."
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-center"
      />
    </span>
  );
}
