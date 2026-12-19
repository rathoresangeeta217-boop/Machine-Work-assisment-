import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { SrkLogo } from './SrkLogo';

interface HeaderProps {
  isAdminRoute: boolean;
  adminEmail?: string | null;
  onNavigate: (path: string) => void;
  onAdminSignOut?: () => void;
}

export function Header({
  isAdminRoute,
  adminEmail,
  onNavigate,
  onAdminSignOut,
}: HeaderProps) {
  if (!isAdminRoute) {
    return (
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E4E2DD]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-center">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B45309] rounded-md"
            aria-label="SRK Modular Furniture Co."
          >
            <SrkLogo size="md" />
          </a>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E4E2DD]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B45309] rounded-md shrink-0"
            aria-label="SRK Modular Furniture Co. Form"
          >
            <SrkLogo size="sm" />
          </a>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] border-l border-[#E4E2DD] pl-3 whitespace-nowrap">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Admin Responses</span>
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {adminEmail && (
            <span className="hidden md:inline text-xs font-mono text-[#52525B] truncate max-w-[220px]">
              {adminEmail}
            </span>
          )}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#18181B] bg-[#F8F7F4] border border-[#E4E2DD] hover:border-[#18181B] rounded-md whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Form</span>
          </a>
          {adminEmail && onAdminSignOut && (
            <button
              type="button"
              onClick={onAdminSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-md cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
