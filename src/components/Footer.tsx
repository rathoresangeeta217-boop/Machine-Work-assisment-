import { SrkLogo } from './SrkLogo';

export function Footer() {
  return (
    <footer className="border-t border-[#E4E2DD] bg-white mt-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <SrkLogo size="sm" />
          <p className="text-xs text-[#52525B]">
            Machinery Skills Assessment · SRK Modular Furniture Co.
          </p>
        </div>

        <p className="text-xs text-[#71717A] whitespace-nowrap shrink-0">
          © {new Date().getFullYear()} SRK Modular Furniture Co.
        </p>
      </div>
    </footer>
  );
}
