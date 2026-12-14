'use client';

import {
  useEffect,
  useState,
  useMemo,
  type FormEvent,
  type ReactNode,
} from 'react';

import { useRouter } from 'next/navigation';

import {
  FileText,
  Code2,
  Plus,
  Search,
  LayoutGrid,
  Files,
  UsersRound,
  Archive,
  LogOut,
  ArrowUpRight,
  Share2,
  Trash2,
  Check,
  X,
  Loader2,
  AlertCircle,
  ChevronDown,
  PenLine,
  Eye,
  Layers3,
  Clock3,
  CheckCircle2,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
} from 'lucide-react';

import { useRequireAuth } from '../../lib/hooks/useRequireAuth';
import { clearSession } from '../../lib/auth/session';

import {
  listDocuments,
  createDocument,
  deleteDocument,
  shareDocument,
  CollabDocument,
  DocumentType,
} from '../../lib/api/documents';

import { ApiError } from '../../lib/api/client ';

type WorkspaceFilter = 'all' | 'owned' | 'shared' | 'archived';

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    badge: string;
    dot: string;
  }
> = {
  draft: {
    label: 'Draft',
    badge: 'bg-[#efede8] text-[#756e65]',
    dot: 'bg-[#958c80]',
  },
  in_review: {
    label: 'In review',
    badge: 'bg-[#f8eedb] text-[#956b29]',
    dot: 'bg-[#c89a46]',
  },
  approved: {
    label: 'Approved',
    badge: 'bg-[#e8efe5] text-[#52734b]',
    dot: 'bg-[#71966a]',
  },
  archived: {
    label: 'Archived',
    badge: 'bg-[#eeeae6] text-[#82766b]',
    dot: 'bg-[#a89b8e]',
  },
};

const inputClass =
  'w-full rounded-md border border-border bg-surface px-3.5 py-3 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none';

const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-medium text-muted transition hover:bg-accent-soft hover:text-accent disabled:opacity-50';

const iconButton =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-accent-soft hover:text-accent disabled:opacity-40';

// --------------------------------------------------
// Reusable status badge
// --------------------------------------------------

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    badge: 'bg-[#efede8] text-muted',
    dot: 'bg-muted',
  };

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${config.badge}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${config.dot}`}
      />

      {config.label}
    </span>
  );
}

// --------------------------------------------------
// Reusable modal
// --------------------------------------------------

function Modal({
  title,
  description,
  icon,
  onClose,
  children,
  busy = false,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, busy]);

  return (
    <div
      onClick={() => !busy && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#25211e]/40 p-4 backdrop-blur-[3px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-background shadow-[0_24px_80px_rgba(37,33,30,0.15)]"
      >
        <header className="border-b border-border p-6">

          <div className="mb-4 flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-accent-soft text-accent">
              {icon}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close modal"
              className={iconButton}
            >
              <X size={20} strokeWidth={1.6} />
            </button>

          </div>

          <h2 className="font-editorial text-3xl tracking-tight">
            {title}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-muted">
            {description}
          </p>

        </header>

        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Reusable selection option
// --------------------------------------------------

function SelectionOption({
  title,
  description,
  icon,
  selected,
  onClick,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative flex min-w-0 flex-col items-start rounded-lg border p-4 text-left transition ${
        selected
          ? 'border-accent/60 bg-accent-soft/50'
          : 'border-border bg-surface hover:border-accent/30'
      }`}
    >
      <div
        className={`mb-3 ${
          selected ? 'text-accent' : 'text-muted'
        }`}
      >
        {icon}
      </div>

      {selected && (
        <div className="absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white">
          <Check size={11} strokeWidth={2} />
        </div>
      )}

      <span className="text-sm font-medium text-foreground">
        {title}
      </span>

      <span className="mt-1 text-[11px] leading-relaxed text-muted">
        {description}
      </span>
    </button>
  );
}

// --------------------------------------------------
// Reusable error message
// --------------------------------------------------

function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" />

      <span className="min-w-0 break-words">
        {message}
      </span>
    </div>
  );
}

// --------------------------------------------------
// Dashboard
// --------------------------------------------------

export default function DashboardPage() {
  const router = useRouter();

  const { user, isChecking } = useRequireAuth();

  const [documents, setDocuments] = useState<CollabDocument[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Workspace filters
  const [workspaceFilter, setWorkspaceFilter] =
    useState<WorkspaceFilter>('all');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Create document
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<DocumentType>('text');
  const [newLanguage, setNewLanguage] = useState('javascript');
  const [isCreating, setIsCreating] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Share document
  const [shareTargetId, setShareTargetId] =
    useState<string | null>(null);

  const [shareEmail, setShareEmail] = useState('');

  const [shareRole, setShareRole] =
    useState<'viewer' | 'editor'>('editor');

  const [isSharing, setIsSharing] = useState(false);

  // Delete document
  const [deleteTarget, setDeleteTarget] =
    useState<CollabDocument | null>(null);

  const [isDeleting, setIsDeleting] = useState(false);

  // --------------------------------------------------
  // API handlers
  // --------------------------------------------------

  async function refreshDocuments() {
    setIsLoadingDocs(true);
    setError(null);

    try {
      const { documents } = await listDocuments();

      setDocuments(documents);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load documents'
      );
    } finally {
      setIsLoadingDocs(false);
    }
  }

  useEffect(() => {
    if (!isChecking && user?.id) {
      refreshDocuments();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isChecking, user?.id]);

  function handleLogout() {
    clearSession();
    router.push('/login');
  }

  function openCreateModal() {
    setNewTitle('');
    setNewType('text');
    setNewLanguage('javascript');
    setModalError(null);
    setIsCreateModalOpen(true);
  }

  function openShareModal(id: string) {
    setShareEmail('');
    setShareRole('editor');
    setModalError(null);
    setShareTargetId(id);
  }

  function openDeleteModal(doc: CollabDocument) {
    setModalError(null);
    setDeleteTarget(doc);
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();

    if (!newTitle.trim() || isCreating) return;

    setIsCreating(true);
    setModalError(null);

    try {
      await createDocument(
        newTitle.trim(),
        newType,
        newType === 'code' ? newLanguage : undefined
      );

      setNewTitle('');
      setIsCreateModalOpen(false);

      setWorkspaceFilter('all');
      setStatusFilter('all');
      setTypeFilter('all');
      setSearch('');

      await refreshDocuments();
    } catch (err) {
      setModalError(
        err instanceof ApiError
          ? err.message
          : 'Failed to create document'
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleShare(event: FormEvent) {
    event.preventDefault();

    if (!shareTargetId || !shareEmail.trim() || isSharing) {
      return;
    }

    setIsSharing(true);
    setModalError(null);

    try {
      await shareDocument(
        shareTargetId,
        shareEmail.trim(),
        shareRole
      );

      setShareTargetId(null);
      setShareEmail('');

      await refreshDocuments();
    } catch (err) {
      setModalError(
        err instanceof ApiError
          ? err.message
          : 'Failed to share document'
      );
    } finally {
      setIsSharing(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    setModalError(null);

    try {
      await deleteDocument(deleteTarget.id);

      setDocuments((previous) =>
        previous.filter((doc) => doc.id !== deleteTarget.id)
      );

      setDeleteTarget(null);
    } catch (err) {
      setModalError(
        err instanceof ApiError
          ? err.message
          : 'Failed to delete document'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  // --------------------------------------------------
  // Document statistics
  // --------------------------------------------------

  const stats = useMemo(() => {
    return {
      total: documents.length,

      owned: documents.filter(
        (doc) => doc.ownerId === user?.id
      ).length,

      shared: documents.filter(
        (doc) => doc.ownerId !== user?.id
      ).length,

      draft: documents.filter(
        (doc) => doc.status === 'draft'
      ).length,

      inReview: documents.filter(
        (doc) => doc.status === 'in_review'
      ).length,

      approved: documents.filter(
        (doc) => doc.status === 'approved'
      ).length,

      archived: documents.filter(
        (doc) => doc.status === 'archived'
      ).length,
    };
  }, [documents, user?.id]);

  // --------------------------------------------------
  // Filter documents
  // --------------------------------------------------

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return documents.filter((doc) => {
      if (
        workspaceFilter === 'owned' &&
        doc.ownerId !== user?.id
      ) {
        return false;
      }

      if (
        workspaceFilter === 'shared' &&
        doc.ownerId === user?.id
      ) {
        return false;
      }

      if (
        workspaceFilter === 'archived' &&
        doc.status !== 'archived'
      ) {
        return false;
      }

      if (
        statusFilter !== 'all' &&
        doc.status !== statusFilter
      ) {
        return false;
      }

      if (
        typeFilter !== 'all' &&
        doc.type !== typeFilter
      ) {
        return false;
      }

      if (
        query &&
        !doc.title.toLowerCase().includes(query) &&
        !doc.language?.toLowerCase().includes(query)
      ) {
        return false;
      }

      return true;
    });
  }, [
    documents,
    workspaceFilter,
    statusFilter,
    typeFilter,
    search,
    user?.id,
  ]);

  const navigationItems = [
    {
      id: 'all' as const,
      label: 'All documents',
      icon: Files,
      count: stats.total,
    },
    {
      id: 'owned' as const,
      label: 'My documents',
      icon: FileText,
      count: stats.owned,
    },
    {
      id: 'shared' as const,
      label: 'Shared with me',
      icon: UsersRound,
      count: stats.shared,
    },
    {
      id: 'archived' as const,
      label: 'Archived',
      icon: Archive,
      count: stats.archived,
    },
  ];

  const statItems = [
    {
      label: 'Total documents',
      value: stats.total,
      icon: Layers3,
      color: 'text-accent',
      filter: 'all',
    },
    {
      label: 'Drafts',
      value: stats.draft,
      icon: PenLine,
      color: 'text-[#817a72]',
      filter: 'draft',
    },
    {
      label: 'In review',
      value: stats.inReview,
      icon: Clock3,
      color: 'text-[#b28a40]',
      filter: 'in_review',
    },
    {
      label: 'Approved',
      value: stats.approved,
      icon: CheckCircle2,
      color: 'text-[#71966a]',
      filter: 'approved',
    },
  ];

  const workspaceTitle =
    navigationItems.find((item) => item.id === workspaceFilter)
      ?.label ?? 'All documents';

  const shareTarget = documents.find(
    (doc) => doc.id === shareTargetId
  );

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  function resetFilters() {
    setSearch('');
    setStatusFilter('all');
    setTypeFilter('all');
    setWorkspaceFilter('all');
  }

  if (isChecking || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">

        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent font-editorial text-xl text-white">
          T.
        </div>

        <Loader2
          size={20}
          className="animate-spin text-accent"
        />

        <p className="text-sm text-muted">
          Preparing your workspace…
        </p>

      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">

      {/* ========================================== */}
      {/* Workspace sidebar                          */}
      {/* ========================================== */}

      {isSidebarOpen && (
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-border bg-[#f6f3ed] lg:flex">

          {/* Brand */}
          <div className="flex items-center gap-3 px-6 py-7">

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent font-editorial text-xl text-white">
              T.
            </div>

            <div className="min-w-0">

              <h1 className="font-editorial text-xl tracking-tight">
                TraceFlow
              </h1>

              <p className="text-[10px] tracking-wide text-muted">
                Collaborative workspace
              </p>

            </div>
          </div>

          {/* Create button */}
          <div className="px-5 pb-7">

            <button
              type="button"
              onClick={openCreateModal}
              className={`${primaryButton} w-full`}
            >
              <Plus size={17} strokeWidth={1.8} />

              New document
            </button>

          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3">

            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
              Workspace
            </p>

            <div className="space-y-1">

              {navigationItems.map((item) => {
                const Icon = item.icon;
                const active = workspaceFilter === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setWorkspaceFilter(item.id);
                      setStatusFilter('all');
                    }}
                    className={`relative flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-[13px] transition ${
                      active
                        ? 'bg-accent-soft font-medium text-accent'
                        : 'text-muted hover:bg-[#eee9e1] hover:text-foreground'
                    }`}
                  >

                    {active && (
                      <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-accent" />
                    )}

                    <Icon
                      size={17}
                      strokeWidth={1.6}
                      className="shrink-0"
                    />

                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>

                    <span className="text-[11px] tabular-nums opacity-70">
                      {item.count}
                    </span>

                  </button>
                );
              })}

            </div>

          </nav>

          {/* Sidebar footer */}
          <div className="border-t border-border p-4">

            <div className="flex items-center gap-3 rounded-md px-2 py-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e8ddd0] text-sm font-semibold text-[#8c7054]">
                {user.name?.charAt(0).toUpperCase() || '?'}
              </div>

              <div className="min-w-0 flex-1">

                <p className="truncate text-xs font-medium">
                  {user.name}
                </p>

                <p className="mt-1 text-[10px] text-muted">
                  Personal workspace
                </p>

              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className={iconButton}
              >
                <LogOut size={16} strokeWidth={1.6} />
              </button>

            </div>

          </div>

        </aside>
      )}

      {/* ========================================== */}
      {/* Main workspace                             */}
      {/* ========================================== */}

      <div className="min-w-0 flex-1">

        {/* Top navigation */}
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-md">

          <div className="flex h-[65px] items-center justify-between gap-4 px-5 sm:px-8">

            <div className="flex min-w-0 items-center gap-3">

              <button
                type="button"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                aria-label="Toggle sidebar"
                className={`${iconButton} hidden lg:flex`}
              >
                {isSidebarOpen ? (
                  <PanelLeftClose size={19} strokeWidth={1.5} />
                ) : (
                  <PanelLeftOpen size={19} strokeWidth={1.5} />
                )}
              </button>

              <div className="flex items-center gap-2 text-xs">

                <LayoutGrid
                  size={15}
                  strokeWidth={1.6}
                  className="text-muted"
                />

                <span className="text-muted">
                  Workspace
                </span>

                <span className="text-muted/50">/</span>

                <span className="truncate font-medium">
                  Documents
                </span>

              </div>

            </div>

            <div className="flex shrink-0 items-center gap-3">

              <button
                type="button"
                onClick={refreshDocuments}
                disabled={isLoadingDocs}
                title="Refresh documents"
                aria-label="Refresh documents"
                className={iconButton}
              >
                <RefreshCw
                  size={16}
                  strokeWidth={1.6}
                  className={isLoadingDocs ? 'animate-spin' : ''}
                />
              </button>

              <div className="h-6 w-px bg-border" />

              <div
                title={user.name}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
              >
                {user.name?.charAt(0).toUpperCase() || '?'}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
                className={`${iconButton} ${
                  isSidebarOpen ? 'lg:hidden' : ''
                }`}
              >
                <LogOut size={17} strokeWidth={1.6} />
              </button>

            </div>

          </div>

        </header>

        <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 lg:py-12">

          {/* Welcome section */}
          <section className="mb-10 flex flex-wrap items-end justify-between gap-5">

            <div>

              <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">

                <span className="h-1.5 w-1.5 rounded-full bg-accent" />

                Your workspace

              </div>

              <h2 className="font-editorial text-4xl tracking-tight sm:text-5xl">
                Welcome, {firstName}.
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
                A space for your ideas, documents and meaningful
                collaboration. Pick up where you left off.
              </p>

            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className={primaryButton}
            >
              <Plus size={17} strokeWidth={1.8} />

              New document
            </button>

          </section>

          {/* Workspace statistics */}
          <section className="mb-12 grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-surface xl:grid-cols-4">

            {statItems.map((item, index) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setWorkspaceFilter('all');
                    setStatusFilter(item.filter);
                  }}
                  className={`min-w-0 border-border p-5 text-left transition hover:bg-[#faf8f4] sm:p-6 ${
                    index % 2 === 0 ? 'border-r' : ''
                  } ${
                    index < 2 ? 'border-b xl:border-b-0' : ''
                  } ${
                    index < 3 ? 'xl:border-r' : ''
                  }`}
                >

                  <div className="flex items-center justify-between gap-2">

                    <span className="truncate text-xs font-medium text-muted">
                      {item.label}
                    </span>

                    <Icon
                      size={17}
                      strokeWidth={1.6}
                      className={`shrink-0 ${item.color}`}
                    />

                  </div>

                  <div className="mt-4 font-editorial text-4xl tracking-tight tabular-nums">

                    {isLoadingDocs ? (
                      <span className="block h-10 w-14 animate-pulse rounded bg-border" />
                    ) : (
                      item.value.toLocaleString()
                    )}

                  </div>

                  <div className="mt-3 flex items-center gap-1 text-[11px] text-muted">

                    View documents

                    <ArrowUpRight size={12} strokeWidth={1.6} />

                  </div>

                </button>
              );
            })}

          </section>

          {/* Documents section */}
          <section>

            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">

              <div>

                <h3 className="font-editorial text-3xl tracking-tight">
                  {workspaceTitle}
                </h3>

                <p className="mt-2 text-xs text-muted">
                  Manage, organize and collaborate on your documents.
                </p>

              </div>

              <span className="text-xs tabular-nums text-muted">
                {filteredDocuments.length}{' '}
                {filteredDocuments.length === 1
                  ? 'document'
                  : 'documents'}
              </span>

            </div>

            {/* Mobile workspace navigation */}
            <div className={`mb-5 flex gap-2 overflow-x-auto pb-1 ${
              isSidebarOpen ? 'lg:hidden' : ''
            }`}>

              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={workspaceFilter === item.id}
                  onClick={() => {
                    setWorkspaceFilter(item.id);
                    setStatusFilter('all');
                  }}
                  className={`shrink-0 rounded-md border px-3 py-2 text-xs ${
                    workspaceFilter === item.id
                      ? 'border-accent/30 bg-accent-soft text-accent'
                      : 'border-border text-muted'
                  }`}
                >
                  {item.label}
                </button>
              ))}

            </div>

            {/* Search and filters */}
            <div className="mb-5 flex flex-wrap items-center gap-3">

              <div className="relative min-w-[180px] flex-1 sm:max-w-sm">

                <Search
                  size={16}
                  strokeWidth={1.6}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search documents..."
                  aria-label="Search documents"
                  className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-9 text-xs placeholder:text-muted focus:border-accent focus:outline-none"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent"
                  >
                    <X size={14} />
                  </button>
                )}

              </div>

              {/* Status filter */}
              <div className="relative">

                <SlidersHorizontal
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  aria-label="Filter by status"
                  className="h-10 appearance-none rounded-md border border-border bg-surface pl-9 pr-8 text-xs text-muted focus:outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="in_review">In review</option>
                  <option value="approved">Approved</option>
                  <option value="archived">Archived</option>
                </select>

                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                />

              </div>

              {/* Document type filter */}
              <div className="relative">

                <select
                  value={typeFilter}
                  onChange={(event) =>
                    setTypeFilter(event.target.value)
                  }
                  aria-label="Filter by document type"
                  className="h-10 appearance-none rounded-md border border-border bg-surface pl-3 pr-8 text-xs text-muted focus:outline-none"
                >
                  <option value="all">All types</option>
                  <option value="text">Text documents</option>
                  <option value="code">Code documents</option>
                </select>

                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                />

              </div>

              {(search ||
                statusFilter !== 'all' ||
                typeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Clear filters
                </button>
              )}

            </div>

            {/* API error */}
            {error && (
              <div className="mb-5">
                <ErrorMessage message={error} />
              </div>
            )}

            {/* Loading state */}
            {isLoadingDocs ? (

              <div className="overflow-hidden rounded-lg border border-border bg-surface">

                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex animate-pulse items-center gap-4 border-b border-border p-5 last:border-b-0"
                  >
                    <div className="h-10 w-10 shrink-0 rounded-md bg-[#efebe5]" />

                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/5 rounded bg-[#efebe5]" />
                      <div className="h-2 w-1/5 rounded bg-[#efebe5]" />
                    </div>

                    <div className="h-6 w-20 rounded-full bg-[#efebe5]" />
                  </div>
                ))}

              </div>

            ) : error && documents.length === 0 ? (

              <div className="rounded-lg border border-border bg-surface px-6 py-16 text-center">

                <h4 className="font-editorial text-2xl">
                  Unable to load documents
                </h4>

                <button
                  type="button"
                  onClick={refreshDocuments}
                  className={`${secondaryButton} mt-5`}
                >
                  <RefreshCw size={15} />
                  Try again
                </button>

              </div>

            ) : filteredDocuments.length === 0 ? (

              /* Empty state */
              <div className="flex flex-col items-center rounded-lg border border-dashed border-border bg-surface px-6 py-20 text-center">

                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-accent-soft/50">

                  {documents.length === 0 ? (
                    <Files
                      size={28}
                      strokeWidth={1.3}
                      className="text-accent"
                    />
                  ) : (
                    <Search
                      size={26}
                      strokeWidth={1.3}
                      className="text-muted"
                    />
                  )}

                </div>

                <h4 className="font-editorial text-2xl">

                  {documents.length === 0
                    ? 'A fresh start'
                    : 'No matching documents'}

                </h4>

                <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">

                  {documents.length === 0
                    ? 'Every great idea begins with a blank page. Create your first document and start collaborating.'
                    : 'Try adjusting your search or filters to find the document you are looking for.'}

                </p>

                <button
                  type="button"
                  onClick={
                    documents.length === 0
                      ? openCreateModal
                      : resetFilters
                  }
                  className={`${primaryButton} mt-6`}
                >

                  {documents.length === 0 ? (
                    <>
                      <Plus size={16} />
                      Create first document
                    </>
                  ) : (
                    'Reset filters'
                  )}

                </button>

              </div>

            ) : (

              /* Document table */
              <div className="overflow-hidden rounded-lg border border-border bg-surface">

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[680px] text-left">

                    <thead className="border-b border-border bg-[#f6f3ed]">

                      <tr className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">

                        <th className="px-5 py-4 font-medium">
                          Document name
                        </th>

                        <th className="px-4 py-4 font-medium">
                          Type
                        </th>

                        <th className="px-4 py-4 font-medium">
                          Status
                        </th>

                        <th className="px-4 py-4 font-medium">
                          Ownership
                        </th>

                        <th className="px-5 py-4 text-right font-medium">
                          Actions
                        </th>

                      </tr>

                    </thead>

                    <tbody className="divide-y divide-border">

                      {filteredDocuments.map((doc) => {
                        const isCode = doc.type === 'code';
                        const isOwner = doc.ownerId === user.id;

                        return (
                          <tr
                            key={doc.id}
                            className="group transition hover:bg-[#faf8f4]"
                          >

                            {/* Document name */}
                            <td className="max-w-[360px] px-5 py-4">

                              <button
                                type="button"
                                onClick={() =>
                                  router.push(`/documents/${doc.id}`)
                                }
                                className="flex w-full min-w-0 items-center gap-3 text-left"
                              >

                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${
                                    isCode
                                      ? 'border-[#dce5f2] bg-[#eef2f8] text-[#4e6c96]'
                                      : 'border-[#ead9cd] bg-[#f7e8e0] text-accent'
                                  }`}
                                >

                                  {isCode ? (
                                    <Code2 size={19} strokeWidth={1.6} />
                                  ) : (
                                    <FileText size={19} strokeWidth={1.6} />
                                  )}

                                </div>

                                <div className="min-w-0 flex-1">

                                  <p
                                    title={doc.title}
                                    className="truncate text-[13px] font-medium text-foreground group-hover:text-accent"
                                  >
                                    {doc.title}
                                  </p>

                                  <p className="mt-1 truncate text-[11px] text-muted">
                                    {isCode
                                      ? doc.language || 'Code document'
                                      : 'Text document'}
                                  </p>

                                </div>

                              </button>

                            </td>

                            {/* Type */}
                            <td className="whitespace-nowrap px-4 py-4">

                              <span className="text-xs text-muted">
                                {isCode ? 'Code' : 'Text'}
                              </span>

                            </td>

                            {/* Status */}
                            <td className="px-4 py-4">

                              <StatusBadge status={doc.status} />

                            </td>

                            {/* Ownership */}
                            <td className="whitespace-nowrap px-4 py-4">

                              <div className="flex items-center gap-2 text-xs text-muted">

                                {isOwner ? (
                                  <>
                                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft text-[9px] font-semibold text-accent">
                                      {user.name?.charAt(0).toUpperCase() || '?'}
                                    </div>

                                    You
                                  </>
                                ) : (
                                  <>
                                    <UsersRound
                                      size={14}
                                      strokeWidth={1.6}
                                    />

                                    Shared
                                  </>
                                )}

                              </div>

                            </td>

                            {/* Document actions */}
                            <td className="px-5 py-4">

                              <div className="flex items-center justify-end gap-1">

                                <button
                                  type="button"
                                  onClick={() => openShareModal(doc.id)}
                                  title="Share document"
                                  aria-label={`Share ${doc.title}`}
                                  className={iconButton}
                                >
                                  <Share2 size={15} strokeWidth={1.6} />
                                </button>

                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => openDeleteModal(doc)}
                                    title="Delete document"
                                    aria-label={`Delete ${doc.title}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 size={15} strokeWidth={1.6} />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    router.push(`/documents/${doc.id}`)
                                  }
                                  title="Open document"
                                  aria-label={`Open ${doc.title}`}
                                  className={iconButton}
                                >
                                  <ArrowUpRight
                                    size={17}
                                    strokeWidth={1.6}
                                  />
                                </button>

                              </div>

                            </td>

                          </tr>
                        );
                      })}

                    </tbody>

                  </table>

                </div>

                {/* Table footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">

                  <span className="text-[11px] text-muted">
                    Showing {filteredDocuments.length} of{' '}
                    {documents.length} documents
                  </span>

                  <span className="flex items-center gap-1.5 text-[11px] text-muted">

                    <Files size={13} strokeWidth={1.5} />

                    TraceFlow workspace

                  </span>

                </div>

              </div>

            )}

          </section>

          {/* Workspace footer */}
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border py-5">

            <p className="font-editorial text-sm text-muted">
              Good ideas grow together.
            </p>

            <p className="text-[11px] text-muted">
              TraceFlow · Collaborative workspace
            </p>

          </footer>

        </main>

      </div>

      {/* ========================================== */}
      {/* Create document modal                      */}
      {/* ========================================== */}

      {isCreateModalOpen && (
        <Modal
          title="Create a document"
          description="Start with a blank canvas and make room for your next great idea."
          icon={<FileText size={22} strokeWidth={1.5} />}
          onClose={() => setIsCreateModalOpen(false)}
          busy={isCreating}
        >

          <form onSubmit={handleCreate} className="space-y-6">

            <div>

              <label
                htmlFor="document-title"
                className="mb-2 block text-xs font-medium"
              >
                Document name
              </label>

              <input
                id="document-title"
                type="text"
                autoFocus
                required
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Give your document a name..."
                className={inputClass}
              />

            </div>

            <div>

              <p className="mb-3 text-xs font-medium">
                Document type
              </p>

              <div className="grid grid-cols-2 gap-3">

                <SelectionOption
                  title="Text document"
                  description="Notes, articles and collaborative writing."
                  icon={<FileText size={22} strokeWidth={1.5} />}
                  selected={newType === 'text'}
                  onClick={() => setNewType('text')}
                />

                <SelectionOption
                  title="Code document"
                  description="Source code and technical collaboration."
                  icon={<Code2 size={22} strokeWidth={1.5} />}
                  selected={newType === 'code'}
                  onClick={() => setNewType('code')}
                />

              </div>

            </div>

            {newType === 'code' && (
              <div>

                <label
                  htmlFor="document-language"
                  className="mb-2 block text-xs font-medium"
                >
                  Programming language
                </label>

                <select
                  id="document-language"
                  value={newLanguage}
                  onChange={(event) =>
                    setNewLanguage(event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                </select>

              </div>
            )}

            {modalError && (
              <ErrorMessage message={modalError} />
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-5">

              <button
                type="button"
                disabled={isCreating}
                onClick={() => setIsCreateModalOpen(false)}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isCreating || !newTitle.trim()}
                className={primaryButton}
              >

                {isCreating ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}

                {isCreating ? 'Creating…' : 'Create document'}

              </button>

            </div>

          </form>

        </Modal>
      )}

      {/* ========================================== */}
      {/* Share document modal                       */}
      {/* ========================================== */}

      {shareTargetId && (
        <Modal
          title="Share document"
          description="Invite someone to your workspace and choose how they can collaborate."
          icon={<UsersRound size={22} strokeWidth={1.5} />}
          onClose={() => setShareTargetId(null)}
          busy={isSharing}
        >

          <form onSubmit={handleShare} className="space-y-6">

            {shareTarget && (
              <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-3">

                <FileText
                  size={19}
                  strokeWidth={1.5}
                  className="shrink-0 text-accent"
                />

                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {shareTarget.title}
                </span>

                <StatusBadge status={shareTarget.status} />

              </div>
            )}

            <div>

              <label
                htmlFor="share-email"
                className="mb-2 block text-xs font-medium"
              >
                Email address
              </label>

              <input
                id="share-email"
                type="email"
                autoFocus
                required
                value={shareEmail}
                onChange={(event) => setShareEmail(event.target.value)}
                placeholder="collaborator@example.com"
                className={inputClass}
              />

            </div>

            <div>

              <p className="mb-3 text-xs font-medium">
                Access permission
              </p>

              <div className="grid grid-cols-2 gap-3">

                <SelectionOption
                  title="Editor"
                  description="Can view and make changes to the document."
                  icon={<PenLine size={21} strokeWidth={1.5} />}
                  selected={shareRole === 'editor'}
                  onClick={() => setShareRole('editor')}
                />

                <SelectionOption
                  title="Viewer"
                  description="Can read the document without editing."
                  icon={<Eye size={21} strokeWidth={1.5} />}
                  selected={shareRole === 'viewer'}
                  onClick={() => setShareRole('viewer')}
                />

              </div>

            </div>

            {modalError && (
              <ErrorMessage message={modalError} />
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-5">

              <button
                type="button"
                disabled={isSharing}
                onClick={() => setShareTargetId(null)}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSharing || !shareEmail.trim()}
                className={primaryButton}
              >

                {isSharing ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Share2 size={15} />
                )}

                {isSharing ? 'Sharing…' : 'Share document'}

              </button>

            </div>

          </form>

        </Modal>
      )}

      {/* ========================================== */}
      {/* Delete confirmation modal                  */}
      {/* ========================================== */}

      {deleteTarget && (
        <Modal
          title="Delete document?"
          description="This action is permanent and cannot be undone."
          icon={<Trash2 size={22} strokeWidth={1.5} />}
          onClose={() => setDeleteTarget(null)}
          busy={isDeleting}
        >

          <div className="space-y-5">

            <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-4">

              <FileText
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-muted"
              />

              <span className="min-w-0 break-words text-sm font-medium">
                {deleteTarget.title}
              </span>

            </div>

            <p className="text-sm leading-relaxed text-muted">
              Are you sure you want to permanently delete this
              document?
            </p>

            {modalError && (
              <ErrorMessage message={modalError} />
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-5">

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-rose-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-rose-700 disabled:opacity-50"
              >

                {isDeleting ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Trash2 size={15} />
                )}

                {isDeleting ? 'Deleting…' : 'Delete document'}

              </button>

            </div>

          </div>

        </Modal>
      )}

    </div>
  );
}