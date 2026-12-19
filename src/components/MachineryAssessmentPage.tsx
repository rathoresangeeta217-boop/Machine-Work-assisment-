import { Check, CheckCircle2, ClipboardCheck, MinusCircle } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  ALL_MACHINES,
  CAPABILITY_LEGEND,
  CNC_SOFTWARE_OPTIONS,
  FINISHING_MACHINES,
  MAINTENANCE_MANAGEMENT_OPTIONS,
  METALWORKING_MACHINES,
  WOODWORKING_MACHINES,
  type CapabilityColumn,
} from '../formConfig/skillsFormData';
import { submitMachineryAssessment } from '../services/applicationsService';
import {
  summarizeMatrixSkills,
  validateSkillsAssessment,
  type MachineMatrixState,
  type SavedAssessmentRecord,
  type SkillsValidationErrors,
} from '../utils/applicationValidation';
import { MachineMatrixTable } from './MachineMatrixTable';

export function MachineryAssessmentPage() {
  const [candidateName, setCandidateName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [currentCompany, setCurrentCompany] = useState('');
  const [totalExperience, setTotalExperience] = useState('');

  const [matrix, setMatrix] = useState<MachineMatrixState>({});

  const [cncSystems, setCncSystems] = useState<string[]>([]);
  const [otherCncSoftware, setOtherCncSoftware] = useState('');
  const [canReadDrawings, setCanReadDrawings] = useState<'' | 'Yes' | 'No'>('');
  const [hasSupervisedTeam, setHasSupervisedTeam] = useState<'' | 'Yes' | 'No'>('');
  const [teamSizeAndRole, setTeamSizeAndRole] = useState('');
  const [managedMaintenance, setManagedMaintenance] = useState<string[]>([]);
  const [otherMachines, setOtherMachines] = useState('');
  const [strongestThreeMachines, setStrongestThreeMachines] = useState('');

  const [declarationConfirmed, setDeclarationConfirmed] = useState(false);

  const [errors, setErrors] = useState<SkillsValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSavedRecord, setLastSavedRecord] =
    useState<SavedAssessmentRecord | null>(null);

  const matrixSummary = useMemo(() => summarizeMatrixSkills(matrix), [matrix]);

  const toggleMatrixCell = (
    machineName: string,
    capability: CapabilityColumn
  ) => {
    setMatrix((prev) => {
      const current = prev[machineName] ?? [];
      const exists = current.includes(capability);
      const nextCaps = exists
        ? current.filter((c) => c !== capability)
        : [...current, capability];
      return {
        ...prev,
        [machineName]: nextCaps,
      };
    });
  };

  const toggleListValue = (
    value: string,
    list: string[],
    setter: (next: string[]) => void
  ) => {
    setter(
      list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value]
    );
  };

  const resetForm = () => {
    setCandidateName('');
    setMobileNumber('');
    setCurrentCompany('');
    setTotalExperience('');
    setMatrix({});
    setCncSystems([]);
    setOtherCncSoftware('');
    setCanReadDrawings('');
    setHasSupervisedTeam('');
    setTeamSizeAndRole('');
    setManagedMaintenance([]);
    setOtherMachines('');
    setStrongestThreeMachines('');
    setDeclarationConfirmed(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const input = {
      candidateName,
      mobileNumber,
      currentCompany,
      totalExperience,
      matrix,
      cncSystems,
      otherCncSoftware,
      canReadDrawings,
      hasSupervisedTeam,
      teamSizeAndRole,
      managedMaintenance,
      otherMachines,
      strongestThreeMachines,
      declarationConfirmed,
    };

    const validationErrors = validateSkillsAssessment(input);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.candidateName || validationErrors.mobileNumber) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const saved = await submitMachineryAssessment(input);
      setLastSavedRecord(saved);
      resetForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save your response right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Form Title & Instructions */}
      <section className="bg-white border border-[#E4E2DD] rounded-lg p-6 sm:p-8 space-y-5">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-semibold text-[#B45309]">
            SRK Modular Furniture Co.
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B] tracking-tight [text-wrap:balance]">
            Machinery Skills Assessment
          </h1>
          <p className="text-sm text-[#3F3F46] leading-relaxed">
            Please tick (✓) <strong>ONLY</strong> what you have personally done
            with your own hands. If you do not know a machine or a skill, leave
            it <strong>BLANK</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E4E2DD]">
          {CAPABILITY_LEGEND.map((item) => (
            <div
              key={item.key}
              className="bg-[#F8F7F4] border border-[#E4E2DD] rounded-md p-3.5 space-y-1"
            >
              <p className="text-xs font-bold text-[#18181B]">{item.key}</p>
              <p className="text-xs text-[#52525B] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Saved Confirmation Receipt */}
      {lastSavedRecord && (
        <section
          aria-live="polite"
          data-testid="saved-receipt-card"
          className="bg-white border border-[#15803D]/40 rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E4E2DD] pb-5">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#18181B]">
                  Thank you. Your response has been recorded.
                </h2>
                <p className="text-xs text-[#52525B] mt-1 font-mono">
                  Candidate: {lastSavedRecord.candidateName} · Ref ID:{' '}
                  {lastSavedRecord.id} · {lastSavedRecord.createdAtLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLastSavedRecord(null)}
              className="px-3.5 py-2 text-xs font-semibold text-[#18181B] bg-[#F8F7F4] border border-[#E4E2DD] hover:border-[#18181B] rounded-md cursor-pointer shrink-0 whitespace-nowrap"
            >
              Submit Another
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs items-stretch">
            <div className="flex flex-col space-y-2">
              <p className="font-semibold text-[#15803D] flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>
                  Ticked Machines (
                  {lastSavedRecord.woodworkingSkills.length +
                    lastSavedRecord.metalworkingSkills.length +
                    lastSavedRecord.finishingSkills.length}
                  )
                </span>
              </p>
              <ul className="flex-1 max-h-56 overflow-y-auto space-y-1.5 text-[#3F3F46] bg-[#F8F7F4] p-4 rounded-md border border-[#E4E2DD]">
                {[
                  ...lastSavedRecord.woodworkingSkills,
                  ...lastSavedRecord.metalworkingSkills,
                  ...lastSavedRecord.finishingSkills,
                ].length === 0 ? (
                  <li>No machines ticked.</li>
                ) : (
                  [
                    ...lastSavedRecord.woodworkingSkills,
                    ...lastSavedRecord.metalworkingSkills,
                    ...lastSavedRecord.finishingSkills,
                  ].map((entry) => <li key={entry}>· {entry}</li>)
                )}
              </ul>
            </div>

            <div className="flex flex-col space-y-2">
              <p className="font-semibold text-[#52525B] flex items-center gap-1.5">
                <MinusCircle className="w-4 h-4" aria-hidden="true" />
                <span>
                  Left Blank / Not Used ({lastSavedRecord.notKnownMachines.length})
                </span>
              </p>
              <ul className="flex-1 max-h-56 overflow-y-auto space-y-1.5 text-[#52525B] bg-[#F8F7F4] p-4 rounded-md border border-[#E4E2DD]">
                {lastSavedRecord.notKnownMachines.length === 0 ? (
                  <li>None — all listed machines selected.</li>
                ) : (
                  lastSavedRecord.notKnownMachines.map((m) => (
                    <li key={m}>· {m}</li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Main Machinery Skills Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-7">
        {/* Your Details */}
        <section className="bg-white border border-[#E4E2DD] rounded-lg p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Your Details
            </h2>
            <p className="text-xs text-[#52525B]">
              Fields marked with * are required.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="candidate-name"
                className="block text-xs font-semibold text-[#18181B] mb-1.5"
              >
                Candidate Name *
              </label>
              <input
                id="candidate-name"
                type="text"
                value={candidateName}
                onChange={(e) => {
                  setCandidateName(e.target.value);
                  if (errors.candidateName) {
                    setErrors((prev) => ({ ...prev, candidateName: undefined }));
                  }
                }}
                placeholder="Enter your full name"
                aria-invalid={Boolean(errors.candidateName)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
              />
              {errors.candidateName && (
                <p className="text-xs text-[#B91C1C] mt-1">
                  {errors.candidateName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="mobile-number"
                className="block text-xs font-semibold text-[#18181B] mb-1.5"
              >
                Mobile Number *
              </label>
              <input
                id="mobile-number"
                type="tel"
                inputMode="numeric"
                value={mobileNumber}
                onChange={(e) => {
                  setMobileNumber(e.target.value);
                  if (errors.mobileNumber) {
                    setErrors((prev) => ({ ...prev, mobileNumber: undefined }));
                  }
                }}
                placeholder="10-digit mobile number"
                aria-invalid={Boolean(errors.mobileNumber)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
              />
              {errors.mobileNumber && (
                <p className="text-xs text-[#B91C1C] mt-1">
                  {errors.mobileNumber}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="current-company"
                className="block text-xs font-semibold text-[#18181B] mb-1.5"
              >
                Current / Last Company
              </label>
              <input
                id="current-company"
                type="text"
                value={currentCompany}
                onChange={(e) => setCurrentCompany(e.target.value)}
                placeholder="Company or workshop name"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="total-experience"
                className="block text-xs font-semibold text-[#18181B] mb-1.5"
              >
                Total Experience (years)
              </label>
              <input
                id="total-experience"
                type="text"
                value={totalExperience}
                onChange={(e) => setTotalExperience(e.target.value)}
                placeholder="e.g. 5 years"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
              />
            </div>
          </div>
        </section>

        {/* Live Selection Bar */}
        <div className="bg-white border border-[#E4E2DD] rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
            <span className="font-semibold text-[#15803D]">
              Selected Machines:{' '}
              <span className="font-mono" data-testid="selected-machines-count">
                {matrixSummary.totalSelectedMachines}
              </span>
            </span>
            <span className="font-semibold text-[#52525B]">
              Left Blank:{' '}
              <span className="font-mono" data-testid="blank-machines-count">
                {matrixSummary.notKnownMachines.length}
              </span>
            </span>
            <span className="text-[#71717A] text-xs font-mono">
              ({matrixSummary.totalCheckedBoxes} ticks across {ALL_MACHINES.length}{' '}
              machines)
            </span>
          </div>

          {matrixSummary.totalCheckedBoxes > 0 && (
            <button
              type="button"
              onClick={() => setMatrix({})}
              className="text-xs font-semibold text-[#52525B] hover:text-[#18181B] cursor-pointer"
            >
              Clear Machine Ticks
            </button>
          )}
        </div>

        {/* A. Woodworking & Panel Processing */}
        <MachineMatrixTable
          sectionLabel="A. Woodworking & Panel Processing"
          helpText="Tick the boxes for what you can do. Leave blank what you cannot."
          machines={WOODWORKING_MACHINES}
          matrix={matrix}
          onToggle={toggleMatrixCell}
        />

        {/* B. Metalworking & Fabrication */}
        <MachineMatrixTable
          sectionLabel="B. Metalworking & Fabrication"
          helpText="Tick the boxes for what you can do. Leave blank what you cannot."
          machines={METALWORKING_MACHINES}
          matrix={matrix}
          onToggle={toggleMatrixCell}
        />

        {/* C. Finishing & Other Machinery */}
        <MachineMatrixTable
          sectionLabel="C. Finishing & Other Machinery"
          helpText="Tick the boxes for what you can do. Leave blank what you cannot."
          machines={FINISHING_MACHINES}
          matrix={matrix}
          onToggle={toggleMatrixCell}
        />

        {/* Additional Technical Information */}
        <section className="bg-white border border-[#E4E2DD] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="space-y-1 border-b border-[#E4E2DD] pb-4">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Additional Technical Information
            </h2>
            <p className="text-xs text-[#52525B]">
              Share CNC software experience, drawing reading, supervision, and
              strongest machines.
            </p>
          </div>

          {/* CNC Control Systems */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#18181B]">
              Which CNC control systems / software have you worked on?
            </p>
            <div className="flex flex-wrap gap-2.5">
              {CNC_SOFTWARE_OPTIONS.map((option) => {
                const checked = cncSystems.includes(option);
                return (
                  <label
                    key={option}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-medium cursor-pointer select-none transition-colors ${
                      checked
                        ? 'bg-[#FFFBEB] border-[#B45309] text-[#92400E] font-semibold'
                        : 'bg-[#F8F7F4] border-[#E4E2DD] text-[#3F3F46] hover:border-[#A1A1AA]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleListValue(option, cncSystems, setCncSystems)
                      }
                      className="w-4 h-4 accent-[#B45309] cursor-pointer"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="other-cnc-software"
              className="block text-xs font-semibold text-[#18181B] mb-1.5"
            >
              Other CNC software (if any)
            </label>
            <input
              id="other-cnc-software"
              type="text"
              maxLength={100}
              value={otherCncSoftware}
              onChange={(e) => setOtherCncSoftware(e.target.value)}
              placeholder="Write CNC software name if applicable"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Engineering Drawings */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#18181B]">
                Can you read engineering drawings, cutting lists, BOQs and
                production plans?
              </legend>
              <div className="flex items-center gap-3 pt-1">
                {(['Yes', 'No'] as const).map((choice) => (
                  <label
                    key={choice}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-md border text-xs font-semibold cursor-pointer ${
                      canReadDrawings === choice
                        ? 'bg-[#FFFBEB] border-[#B45309] text-[#92400E]'
                        : 'bg-[#F8F7F4] border-[#E4E2DD] text-[#3F3F46]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="canReadDrawings"
                      value={choice}
                      checked={canReadDrawings === choice}
                      onChange={() => setCanReadDrawings(choice)}
                      className="w-4 h-4 accent-[#B45309] cursor-pointer"
                    />
                    <span>{choice}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Supervised Team */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#18181B]">
                Have you supervised machine operators or a production team?
              </legend>
              <div className="flex items-center gap-3 pt-1">
                {(['Yes', 'No'] as const).map((choice) => (
                  <label
                    key={choice}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-md border text-xs font-semibold cursor-pointer ${
                      hasSupervisedTeam === choice
                        ? 'bg-[#FFFBEB] border-[#B45309] text-[#92400E]'
                        : 'bg-[#F8F7F4] border-[#E4E2DD] text-[#3F3F46]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hasSupervisedTeam"
                      value={choice}
                      checked={hasSupervisedTeam === choice}
                      onChange={() => setHasSupervisedTeam(choice)}
                      className="w-4 h-4 accent-[#B45309] cursor-pointer"
                    />
                    <span>{choice}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div>
            <label
              htmlFor="team-size-role"
              className="block text-xs font-semibold text-[#18181B] mb-1.5"
            >
              If yes, team size and your role
            </label>
            <input
              id="team-size-role"
              type="text"
              maxLength={120}
              value={teamSizeAndRole}
              onChange={(e) => setTeamSizeAndRole(e.target.value)}
              placeholder="e.g. 6 operators, Line Supervisor"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
            />
          </div>

          {/* Maintenance Management */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#18181B]">
              Have you managed any of these?
            </p>
            <div className="flex flex-wrap gap-2.5">
              {MAINTENANCE_MANAGEMENT_OPTIONS.map((option) => {
                const checked = managedMaintenance.includes(option);
                return (
                  <label
                    key={option}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-medium cursor-pointer select-none transition-colors ${
                      checked
                        ? 'bg-[#FFFBEB] border-[#B45309] text-[#92400E] font-semibold'
                        : 'bg-[#F8F7F4] border-[#E4E2DD] text-[#3F3F46] hover:border-[#A1A1AA]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleListValue(
                          option,
                          managedMaintenance,
                          setManagedMaintenance
                        )
                      }
                      className="w-4 h-4 accent-[#B45309] cursor-pointer"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="other-machines"
              className="block text-xs font-semibold text-[#18181B] mb-1.5"
            >
              Any other machines you can operate, maintain or repair?
            </label>
            <textarea
              id="other-machines"
              rows={2}
              maxLength={500}
              value={otherMachines}
              onChange={(e) => setOtherMachines(e.target.value)}
              placeholder="List any additional woodworking, metalworking, or finishing machines"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="strongest-three"
              className="block text-xs font-semibold text-[#18181B] mb-1.5"
            >
              Which three machines are you strongest in? What work can you
              complete independently on each?
            </label>
            <textarea
              id="strongest-three"
              rows={3}
              maxLength={800}
              value={strongestThreeMachines}
              onChange={(e) => setStrongestThreeMachines(e.target.value)}
              placeholder="Describe your top 3 machines and the independent work you handle on each"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
            />
          </div>
        </section>

        {/* Candidate Declaration */}
        <section className="bg-white border border-[#E4E2DD] rounded-lg p-6 sm:p-8 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Candidate Declaration *
            </h2>
            <p className="text-xs text-[#52525B]">
              I understand that my skills may be verified through a practical
              machine test.
            </p>
          </div>

          <label
            htmlFor="declaration-checkbox"
            className={`flex items-start gap-3 p-4 rounded-md border cursor-pointer select-none transition-colors ${
              declarationConfirmed
                ? 'bg-[#FFFBEB] border-[#B45309]'
                : 'bg-[#F8F7F4] border-[#E4E2DD] hover:border-[#A1A1AA]'
            }`}
          >
            <input
              id="declaration-checkbox"
              type="checkbox"
              checked={declarationConfirmed}
              onChange={(e) => {
                setDeclarationConfirmed(e.target.checked);
                if (errors.declarationConfirmed) {
                  setErrors((prev) => ({
                    ...prev,
                    declarationConfirmed: undefined,
                  }));
                }
              }}
              aria-invalid={Boolean(errors.declarationConfirmed)}
              className="mt-0.5 w-4 h-4 accent-[#B45309] cursor-pointer shrink-0"
            />
            <span className="text-sm font-medium text-[#18181B]">
              I confirm that the information provided is true and reflects my
              practical experience.
            </span>
          </label>

          {errors.declarationConfirmed && (
            <p role="alert" className="text-xs text-[#B91C1C]">
              {errors.declarationConfirmed}
            </p>
          )}
        </section>

        {submitError && (
          <div
            role="alert"
            className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm rounded-md px-4 py-3"
          >
            {submitError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-[#E4E2DD] rounded-lg p-6">
          <div className="text-xs text-[#52525B]">
            <p className="text-sm font-semibold text-[#18181B]">
              Ready to submit your Machinery Skills Assessment?
            </p>
            <p className="mt-0.5">
              Saving {matrixSummary.totalSelectedMachines} ticked machine(s) and{' '}
              {matrixSummary.notKnownMachines.length} blank machine(s).
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#B45309] hover:bg-[#92400E] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting ? 'Recording Response...' : 'Submit Assessment'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
