import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Cloud,
  Lock,
  LogIn,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ADMIN_EMAIL as FIREBASE_ADMIN_EMAIL, auth, googleProvider } from '../firebase';
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from '../formConfig/skillsFormData';
import {
  fetchAdminAssessments,
  fetchAdminStatus,
  fetchFirestoreAssessmentsForAdmin,
  loginAdminAccount,
  setupAdminAccount,
  updateAdminAssessmentStatus,
  updateFirestoreAssessmentStatus,
} from '../services/applicationsService';
import type { SavedAssessmentRecord } from '../utils/applicationValidation';

interface AdminPanelPageProps {
  token: string | null;
  adminEmail: string | null;
  onAdminAuthenticated: (token: string, email: string) => void;
  onAdminSignedOut: () => void;
}

export function AdminPanelPage({
  token,
  adminEmail,
  onAdminAuthenticated,
  onAdminSignedOut,
}: AdminPanelPageProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [configured, setConfigured] = useState(true);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudAssessments, setCloudAssessments] = useState<
    SavedAssessmentRecord[]
  >([]);
  const [apiAssessments, setApiAssessments] = useState<SavedAssessmentRecord[]>(
    []
  );
  const [loadingAssessments, setLoadingAssessments] = useState(false);
  const [assessmentsError, setAssessmentsError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>(
    'all'
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return unsubscribe;
  }, []);

  const checkStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const status = await fetchAdminStatus(token);
      setBackendAvailable(status.backendAvailable);
      setConfigured(status.configured);
      if (token && status.backendAvailable && !status.authenticated) {
        onAdminSignedOut();
      }
    } finally {
      setStatusLoading(false);
    }
  }, [token, onAdminSignedOut]);

  const loadCloudAssessments = useCallback(async (user: User | null) => {
    if (!user || !user.emailVerified) {
      setCloudAssessments([]);
      return;
    }
    try {
      const items = await fetchFirestoreAssessmentsForAdmin(user);
      setCloudAssessments(items);
    } catch (err) {
      setAssessmentsError(
        err instanceof Error ? err.message : 'Could not sync Firestore records.'
      );
    }
  }, []);

  const loadAllAssessments = useCallback(
    async (activeToken: string | null, activeFirebaseUser: User | null) => {
      if (!activeToken && !activeFirebaseUser?.emailVerified) {
        return;
      }
      setLoadingAssessments(true);
      setAssessmentsError(null);
      try {
        if (activeToken) {
          try {
            const items = await fetchAdminAssessments(activeToken);
            setApiAssessments(items);
          } catch (err) {
            const errWithStatus = err as Error & { status?: number };
            if (errWithStatus.status === 401) {
              onAdminSignedOut();
              setAuthError('Your session has expired. Please sign in again.');
              return;
            }
          }
        }
        if (activeFirebaseUser?.emailVerified) {
          await loadCloudAssessments(activeFirebaseUser);
        }
      } finally {
        setLoadingAssessments(false);
      }
    },
    [onAdminSignedOut, loadCloudAssessments]
  );

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    if (token || firebaseUser?.emailVerified) {
      void loadAllAssessments(token, firebaseUser);
    } else {
      setApiAssessments([]);
      setCloudAssessments([]);
    }
  }, [token, firebaseUser, loadAllAssessments]);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const result = await setupAdminAccount(emailInput, passwordInput);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setConfigured(true);
      onAdminAuthenticated(result.token, result.email);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const result = await loginAdminAccount(emailInput, passwordInput);
      setPasswordInput('');
      onAdminAuthenticated(result.token, result.email);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Invalid admin email or password.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAssessmentsError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled.'
      );
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    setCloudAssessments([]);
  };

  const handleStatusChange = async (
    recordId: string,
    nextStatus: ApplicationStatus
  ) => {
    setUpdatingId(recordId);
    setAssessmentsError(null);
    try {
      if (token) {
        const updated = await updateAdminAssessmentStatus(
          token,
          recordId,
          nextStatus
        );
        if (updated) {
          setApiAssessments((prev) =>
            prev.map((item) => (item.id === recordId ? updated : item))
          );
        }
      }
      if (
        firebaseUser?.emailVerified &&
        firebaseUser.email?.toLowerCase() === FIREBASE_ADMIN_EMAIL.toLowerCase()
      ) {
        await updateFirestoreAssessmentStatus(recordId, nextStatus);
        setCloudAssessments((prev) =>
          prev.map((item) =>
            item.id === recordId ? { ...item, status: nextStatus } : item
          )
        );
      }
    } catch (err) {
      setAssessmentsError(
        err instanceof Error ? err.message : 'Failed to update status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const assessments = useMemo(() => {
    const byId = new Map<string, SavedAssessmentRecord>();
    for (const item of cloudAssessments) {
      byId.set(item.id, item);
    }
    for (const item of apiAssessments) {
      if (!byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values());
  }, [cloudAssessments, apiAssessments]);

  const filteredAssessments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assessments.filter((record) => {
      if (statusFilter !== 'all' && record.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        record.candidateName.toLowerCase().includes(q) ||
        record.mobileNumber.toLowerCase().includes(q) ||
        record.currentCompany.toLowerCase().includes(q)
      );
    });
  }, [assessments, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    let newCount = 0;
    let shortlistedCount = 0;
    let hiredCount = 0;
    for (const item of assessments) {
      if (item.status === 'new') newCount += 1;
      if (item.status === 'shortlisted' || item.status === 'trial_scheduled') {
        shortlistedCount += 1;
      }
      if (item.status === 'hired') hiredCount += 1;
    }
    return {
      total: assessments.length,
      newCount,
      shortlistedCount,
      hiredCount,
    };
  }, [assessments]);

  const isFirebaseAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === FIREBASE_ADMIN_EMAIL.toLowerCase();

  const hasAccess = Boolean(token) || isFirebaseAdmin;

  if (statusLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-[#52525B]">
        Checking admin session...
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <section className="bg-white border border-[#E4E2DD] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-11 h-11 rounded-md bg-[#FFFBEB] border border-[#B45309]/30 text-[#B45309] flex items-center justify-center mx-auto">
              {configured || !backendAvailable ? (
                <Lock className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#18181B]">
              {!backendAvailable
                ? 'Admin Panel Sign In'
                : configured
                  ? 'Admin Panel Sign In'
                  : 'First-Run Admin Setup'}
            </h1>
            <p className="text-xs text-[#52525B] leading-relaxed">
              {!backendAvailable
                ? `Sign in with your authorized recruiter Google account (${FIREBASE_ADMIN_EMAIL}) to view saved responses.`
                : configured
                  ? 'Enter your administrator email and password to view candidate skill responses.'
                  : 'Create the administrator email and password for SRK Modular Furniture Co. This setup locks automatically after saving.'}
            </p>
          </div>

          {backendAvailable && (
            <form
              onSubmit={configured ? handleLoginSubmit : handleSetupSubmit}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-[#18181B] mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#18181B] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={configured ? 1 : 6}
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={
                    configured ? 'Enter password' : 'Minimum 6 characters'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
                />
              </div>

              {!configured && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-semibold text-[#18181B] mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>
              )}

              {authError && (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#27272A] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {authSubmitting
                    ? configured
                      ? 'Signing In...'
                      : 'Saving Admin Setup...'
                    : configured
                      ? 'Sign In to Admin Panel'
                      : 'Create Admin Account'}
                </span>
              </button>
            </form>
          )}

          {!backendAvailable && authError && (
            <p
              role="alert"
              className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5"
            >
              {authError}
            </p>
          )}

          <div className={backendAvailable ? 'pt-4 border-t border-[#E4E2DD]' : ''}>
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#18181B] bg-[#F8F7F4] border border-[#D4D0C8] hover:border-[#18181B] rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign In with Cloud Recruiter Account (Google)</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E4E2DD] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B]">
            Candidate Machinery Responses ({assessments.length})
          </h1>
          <p className="text-xs text-[#52525B] mt-1">
            Signed in as{' '}
            <span className="font-mono font-medium">
              {adminEmail ?? firebaseUser?.email}
            </span>
            {isFirebaseAdmin ? ' · Firestore Cloud Sync Active' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {!isFirebaseAdmin ? (
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#92400E] bg-[#FFFBEB] border border-[#B45309]/40 hover:border-[#B45309] rounded-md cursor-pointer whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sync Cloud Responses</span>
            </button>
          ) : (
            !token && (
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#18181B] bg-white border border-[#E4E2DD] hover:border-[#18181B] rounded-md cursor-pointer whitespace-nowrap"
              >
                <span>Sign Out Cloud</span>
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => void loadAllAssessments(token, firebaseUser)}
            disabled={loadingAssessments}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#18181B] bg-white border border-[#E4E2DD] hover:border-[#18181B] rounded-md cursor-pointer whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingAssessments ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E4E2DD] rounded-lg p-4">
          <p className="text-xs text-[#52525B]">Total Responses</p>
          <p className="font-display text-2xl font-bold text-[#18181B] mt-1 font-mono">
            {counts.total}
          </p>
        </div>
        <div className="bg-white border border-[#E4E2DD] rounded-lg p-4">
          <p className="text-xs text-[#52525B]">New Submissions</p>
          <p className="font-display text-2xl font-bold text-[#B45309] mt-1 font-mono">
            {counts.newCount}
          </p>
        </div>
        <div className="bg-white border border-[#E4E2DD] rounded-lg p-4">
          <p className="text-xs text-[#52525B]">Shortlisted / Trial</p>
          <p className="font-display text-2xl font-bold text-[#18181B] mt-1 font-mono">
            {counts.shortlistedCount}
          </p>
        </div>
        <div className="bg-white border border-[#E4E2DD] rounded-lg p-4">
          <p className="text-xs text-[#52525B]">Hired</p>
          <p className="font-display text-2xl font-bold text-[#15803D] mt-1 font-mono">
            {counts.hiredCount}
          </p>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-white border border-[#E4E2DD] rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by candidate name, mobile number, or company"
            aria-label="Search responses"
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309] focus:bg-white"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | ApplicationStatus)
          }
          className="px-3.5 py-2 text-xs font-semibold bg-[#F8F7F4] border border-[#D4D0C8] rounded-md focus:outline-none focus:border-[#B45309]"
        >
          <option value="all">All Statuses</option>
          {Object.entries(APPLICATION_STATUS_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {assessmentsError && (
        <p
          role="alert"
          className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3"
        >
          {assessmentsError}
        </p>
      )}

      {loadingAssessments && assessments.length === 0 ? (
        <div className="bg-white border border-[#E4E2DD] rounded-lg p-10 text-center text-sm text-[#52525B]">
          Loading responses...
        </div>
      ) : filteredAssessments.length === 0 ? (
        <div className="bg-white border border-[#E4E2DD] rounded-lg p-10 text-center space-y-2">
          <p className="font-display text-base font-semibold text-[#18181B]">
            {assessments.length === 0
              ? 'No Candidate Responses Yet'
              : 'No Responses Match Your Filter'}
          </p>
          <p className="text-xs text-[#52525B]">
            {assessments.length === 0
              ? 'Submitted assessments from candidates will appear here automatically.'
              : 'Try clearing your search query or status filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAssessments.map((record) => {
            const allTicked = [
              ...record.woodworkingSkills,
              ...record.metalworkingSkills,
              ...record.finishingSkills,
            ];
            return (
              <article
                key={record.id}
                data-testid="saved-response-card"
                className="bg-white border border-[#E4E2DD] rounded-lg p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#E4E2DD] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                      <span className="font-mono font-semibold text-[#B45309]">
                        {record.mobileNumber}
                      </span>
                      {record.currentCompany && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{record.currentCompany}</span>
                        </>
                      )}
                      {record.totalExperience && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">
                            {record.totalExperience}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#18181B]">
                      {record.candidateName}
                    </h2>
                    <p className="text-xs font-mono text-[#71717A]">
                      Ref: {record.id} · {record.createdAtLabel}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <select
                      aria-label={`Status for ${record.candidateName}`}
                      value={record.status}
                      disabled={updatingId === record.id}
                      onChange={(e) =>
                        void handleStatusChange(
                          record.id,
                          e.target.value as ApplicationStatus
                        )
                      }
                      className="px-3 py-1.5 text-xs font-semibold bg-[#F8F7F4] border border-[#D4D0C8] rounded-md"
                    >
                      {Object.entries(APPLICATION_STATUS_LABELS).map(
                        ([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs items-stretch">
                  <div className="flex flex-col space-y-1.5">
                    <p className="font-semibold text-[#15803D]">
                      Ticked Capabilities ({allTicked.length})
                    </p>
                    <ul className="flex-1 max-h-52 overflow-y-auto space-y-1 text-[#3F3F46] bg-[#F8F7F4] p-3.5 rounded border border-[#E4E2DD]">
                      {allTicked.length === 0 ? (
                        <li>No machines ticked.</li>
                      ) : (
                        allTicked.map((item) => <li key={item}>· {item}</li>)
                      )}
                    </ul>
                  </div>

                  <div className="flex flex-col space-y-1.5">
                    <p className="font-semibold text-[#52525B]">
                      Left Blank ({record.notKnownMachines.length})
                    </p>
                    <ul className="flex-1 max-h-52 overflow-y-auto space-y-1 text-[#52525B] bg-[#F8F7F4] p-3.5 rounded border border-[#E4E2DD]">
                      {record.notKnownMachines.length === 0 ? (
                        <li>None — all machines selected.</li>
                      ) : (
                        record.notKnownMachines.map((m) => (
                          <li key={m}>· {m}</li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>

                {(record.cncSystems.length > 0 ||
                  record.canReadDrawings ||
                  record.hasSupervisedTeam ||
                  record.strongestThreeMachines ||
                  record.otherMachines) && (
                  <div className="pt-3 border-t border-[#E4E2DD] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#3F3F46]">
                    {record.cncSystems.length > 0 && (
                      <p>
                        <span className="font-semibold text-[#18181B]">
                          CNC Systems:
                        </span>{' '}
                        {record.cncSystems.join(', ')}
                        {record.otherCncSoftware
                          ? ` (${record.otherCncSoftware})`
                          : ''}
                      </p>
                    )}
                    {record.canReadDrawings && (
                      <p>
                        <span className="font-semibold text-[#18181B]">
                          Read Drawings/BOQs:
                        </span>{' '}
                        {record.canReadDrawings}
                      </p>
                    )}
                    {record.hasSupervisedTeam && (
                      <p>
                        <span className="font-semibold text-[#18181B]">
                          Supervised Team:
                        </span>{' '}
                        {record.hasSupervisedTeam}
                        {record.teamSizeAndRole
                          ? ` — ${record.teamSizeAndRole}`
                          : ''}
                      </p>
                    )}
                    {record.managedMaintenance.length > 0 && (
                      <p>
                        <span className="font-semibold text-[#18181B]">
                          Managed:
                        </span>{' '}
                        {record.managedMaintenance.join(', ')}
                      </p>
                    )}
                    {record.strongestThreeMachines && (
                      <p className="sm:col-span-2">
                        <span className="font-semibold text-[#18181B]">
                          Strongest 3 Machines:
                        </span>{' '}
                        {record.strongestThreeMachines}
                      </p>
                    )}
                    {record.otherMachines && (
                      <p className="sm:col-span-2">
                        <span className="font-semibold text-[#18181B]">
                          Other Machines:
                        </span>{' '}
                        {record.otherMachines}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
