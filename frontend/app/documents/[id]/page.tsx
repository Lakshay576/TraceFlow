'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EditorView } from '@codemirror/view';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  History,
  UsersRound,
  MessageSquare,
  FileText,
  Code2,
  Loader2,
  AlertCircle,
  PanelRightClose,
  PanelRightOpen,
  Layers3,
} from 'lucide-react';

import { useRequireAuth } from '../../../lib/hooks/useRequireAuth';
import {
  getDocument,
  CollabDocument,
  DocumentStatus,
} from '../../../lib/api/documents';
import { ApiError } from '../../../lib/api/client ';
import { CollabEditor } from '../../../components/editor/CollabEditor';
import { WorkflowControls } from '../../../components/workflow/workflowControls';
import { CommentsSidebar } from '../../../components/comments/CommentsSidebar';
import { BlameView } from '../../../components/blame/BlameView';
import { ReplayScrubber } from '../../../components/history/ReplayScrubber';

export default function DocumentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isChecking, user } = useRequireAuth();

  const [doc, setDoc] = useState<CollabDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editorView, setEditorView] = useState<EditorView | null>(null);

  const [showBlame, setShowBlame] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showComments, setShowComments] = useState(true);

  useEffect(() => {
    if (isChecking) return;

    getDocument(params.id)
      .then(({ document }) => setDoc(document))
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load document'
        )
      );
  }, [isChecking, params.id]);

  const handleEditorReady = useCallback((view: EditorView) => {
    setEditorView(view);
  }, []);

  function handleStatusChange(status: DocumentStatus) {
    setDoc((prev) => (prev ? { ...prev, status } : prev));
  }

  if (isChecking || (!doc && !error)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft">
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
          </div>

          <p className="font-editorial text-xl text-foreground">
            Opening your document
          </p>

          <p className="text-xs text-muted">
            Preparing your workspace…
          </p>
        </div>
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft">
            <AlertCircle className="h-5 w-5 text-accent" />
          </div>

          <h2 className="font-editorial text-3xl">
            Unable to open document
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted">
            {error || 'Document not found'}
          </p>

          <button
            onClick={() => router.push('/dashboard')}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            <ArrowLeft size={15} />
            Back to documents
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Navigation */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">

          <div className="flex min-w-0 items-center gap-5">

            {/* Brand */}
            <button
              onClick={() => router.push('/dashboard')}
              className="flex shrink-0 items-center gap-2.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-white">
                <Layers3 size={19} strokeWidth={1.7} />
              </div>

              <span className="hidden font-editorial text-xl font-bold tracking-tight sm:block">
                TraceFlow
              </span>
            </button>

            <div className="h-6 w-px bg-border" />

            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-2 text-sm"
            >
              <button
                onClick={() => router.push('/dashboard')}
                className="shrink-0 text-muted hover:text-accent"
              >
                Documents
              </button>

              <ChevronRight
                size={14}
                className="shrink-0 text-muted"
              />

              <span className="truncate font-medium">
                {doc.title}
              </span>
            </nav>
          </div>

          {/* Current user */}
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-xs text-muted md:block">
              {user?.name}
            </span>

            <div
              title={user?.name}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-accent-soft text-sm font-semibold text-accent"
            >
              {user?.name?.charAt(0).toUpperCase() ?? '?'}
            </div>
          </div>
        </div>
      </header>

      {/* Workspace */}
      <main className="mx-auto max-w-[1600px] px-5 pb-10 sm:px-8 lg:px-12">

        {/* Document heading */}
        <section className="border-b border-border pb-6 pt-8 lg:pt-12">

          <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-muted">
            {doc.type === 'code' ? (
              <Code2 size={15} strokeWidth={1.6} />
            ) : (
              <FileText size={15} strokeWidth={1.6} />
            )}

            {doc.type === 'code'
              ? `${doc.language || 'Code'} document`
              : 'Text document'}
          </div>

          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">

            <div className="min-w-0">
              <h1 className="break-words font-editorial text-4xl leading-tight tracking-[-0.045em] sm:text-5xl lg:text-6xl">
                {doc.title}
              </h1>

              <div className="mt-5">
                <WorkflowControls
                  key={doc.id}
                  documentId={doc.id}
                  initialStatus={doc.status}
                  onStatusChange={handleStatusChange}
                />
              </div>
            </div>

            {/* Document actions */}
            <div className="flex flex-wrap items-center gap-1 sm:gap-3">

              <button
                onClick={() => setShowHistory(true)}
                className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-accent-soft hover:text-foreground"
              >
                <History size={17} strokeWidth={1.7} />
                History
              </button>

              <div className="h-5 w-px bg-border" />

              <button
                onClick={() => setShowBlame(true)}
                className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-accent-soft hover:text-foreground"
              >
                <UsersRound size={17} strokeWidth={1.7} />
                Who wrote this
              </button>

              <div className="h-5 w-px bg-border" />

              <button
                onClick={() => setShowComments((prev) => !prev)}
                aria-expanded={showComments}
                aria-controls="comments-sidebar"
                className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
                  showComments
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-accent-soft hover:text-accent'
                }`}
              >
                <MessageSquare size={16} strokeWidth={1.7} />
                Comments
              </button>

            </div>
          </div>
        </section>

        {/* Editor and comments */}
        <div
          className={`grid grid-cols-1 ${
            showComments
              ? 'lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]'
              : 'lg:grid-cols-1'
          }`}
        >

          {/* Editor */}
          <section
            className={`min-w-0 py-6 lg:py-8 ${
              showComments ? 'lg:pr-8 xl:pr-10' : ''
            }`}
          >
            <div className="min-h-[65vh] overflow-hidden">
              <CollabEditor
                key={doc.id}
                documentId={doc.id}
                docType={doc.type}
                language={doc.language}
                onReady={handleEditorReady}
              />
            </div>
          </section>

          {/* Comments sidebar */}
          <aside
            id="comments-sidebar"
            hidden={!showComments}
            className="min-w-0 border-t border-border lg:border-l lg:border-t-0"
          >
            <div className="flex items-center justify-between px-5 pt-6 lg:px-6 lg:pt-8">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                Discussion
              </span>

              <button
                onClick={() => setShowComments(false)}
                title="Hide comments"
                aria-label="Hide comments"
                className="rounded-md p-1.5 text-muted hover:bg-accent-soft hover:text-accent"
              >
                <PanelRightClose size={17} strokeWidth={1.7} />
              </button>
            </div>

            <CommentsSidebar
              documentId={doc.id}
              editorView={editorView}
            />
          </aside>

        </div>

        {/* Workspace footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-4">

          <div className="flex items-center gap-2 text-xs text-muted">
            <Layers3 size={14} strokeWidth={1.5} />
            TraceFlow workspace
          </div>

          <div className="flex items-center gap-4">

            {!showComments && (
              <button
                onClick={() => setShowComments(true)}
                className="flex items-center gap-2 text-xs text-muted hover:text-accent"
              >
                <PanelRightOpen size={14} />
                Show comments
              </button>
            )}

            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center gap-1.5 text-xs text-muted hover:text-accent"
            >
              All documents
              <ArrowUpRight size={13} />
            </button>

          </div>
        </footer>
      </main>

      {/* Modals */}
      {showBlame && (
        <BlameView
          documentId={doc.id}
          onClose={() => setShowBlame(false)}
        />
      )}

      {showHistory && (
        <ReplayScrubber
          documentId={doc.id}
          onClose={() => setShowHistory(false)}
        />
      )}
    </div>
  );
}