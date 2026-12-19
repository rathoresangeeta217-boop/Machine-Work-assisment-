import {
  CAPABILITY_COLUMNS,
  type CapabilityColumn,
} from '../formConfig/skillsFormData';
import type { MachineMatrixState } from '../utils/applicationValidation';

interface MachineMatrixTableProps {
  sectionLabel: string;
  helpText: string;
  machines: string[];
  matrix: MachineMatrixState;
  onToggle: (machineName: string, capability: CapabilityColumn) => void;
}

export function MachineMatrixTable({
  sectionLabel,
  helpText,
  machines,
  matrix,
  onToggle,
}: MachineMatrixTableProps) {
  const activeInSection = machines.filter(
    (name) => (matrix[name]?.length ?? 0) > 0
  ).length;

  return (
    <section className="bg-white border border-[#E4E2DD] rounded-lg overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[#E4E2DD] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-[#FCFBF9]">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#18181B]">
            {sectionLabel}
          </h2>
          <p className="text-xs text-[#52525B] mt-0.5">{helpText}</p>
        </div>
        <p className="text-xs font-mono text-[#52525B] shrink-0">
          Ticked: <span className="font-semibold text-[#18181B]">{activeInSection}</span> /{' '}
          {machines.length}
        </p>
      </div>

      {/* Desktop Column Headers */}
      <div className="hidden sm:grid sm:grid-cols-12 bg-[#F8F7F4] border-b border-[#E4E2DD] px-6 py-2.5 text-xs font-semibold text-[#52525B]">
        <div className="col-span-6">Machine Name</div>
        {CAPABILITY_COLUMNS.map((col) => (
          <div key={col} className="col-span-2 text-center">
            {col}
          </div>
        ))}
      </div>

      <div className="divide-y divide-[#E4E2DD]">
        {machines.map((machineName) => {
          const selectedCaps = matrix[machineName] ?? [];
          const hasAny = selectedCaps.length > 0;

          return (
            <div
              key={machineName}
              className={`px-5 sm:px-6 py-3 grid grid-cols-1 sm:grid-cols-12 items-center gap-3 sm:gap-0 transition-colors ${
                hasAny ? 'bg-[#FFFBEB]/60' : 'bg-white hover:bg-[#F8F7F4]/70'
              }`}
            >
              <div className="sm:col-span-6 pr-2 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#18181B]">
                  {machineName}
                </span>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap shrink-0 sm:hidden ${
                    hasAny ? 'text-[#B45309]' : 'text-[#71717A]'
                  }`}
                >
                  {hasAny ? `${selectedCaps.length} ticked` : 'Blank'}
                </span>
              </div>

              <div className="sm:col-span-6 grid grid-cols-3 gap-2">
                {CAPABILITY_COLUMNS.map((col) => {
                  const isChecked = selectedCaps.includes(col);
                  const inputId = `${machineName.replace(/[^a-zA-Z0-9]/g, '_')}_${col}`;
                  return (
                    <label
                      key={col}
                      htmlFor={inputId}
                      className={`flex items-center justify-center gap-2 min-h-[40px] px-2 rounded border text-xs font-medium cursor-pointer select-none transition-colors ${
                        isChecked
                          ? 'bg-[#FFFBEB] border-[#B45309] text-[#92400E] font-semibold'
                          : 'bg-[#F8F7F4] sm:bg-transparent border-[#E4E2DD] sm:border-transparent text-[#52525B] hover:border-[#D4D0C8]'
                      }`}
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggle(machineName, col)}
                        aria-label={`${machineName} — ${col}`}
                        className="w-4 h-4 accent-[#B45309] cursor-pointer shrink-0"
                      />
                      <span className="sm:hidden">{col}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
