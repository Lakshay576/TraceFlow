'use client';

import { useEffect, useState, FormEvent } from 'react';
import { EditorView } from '@codemirror/view';
import {
  MessageSquare,
  ArrowUpRight,
  ArrowUp,
  Check,
  RotateCcw,
  Loader2,
  AlertCircle,
  TextSelect,
  MessageCircle,
} from 'lucide-react';

import {
  listComments,
  createComment,
  resolveComment,
  reopenComment,
  CollabComment,
} from '../../lib/api/comments';

import { ApiError } from '../../lib/api/client ';

interface CommentsSidebarProps {
  documentId: string;
  editorView: EditorView | null;
}

type CommentFilter = 'open' | 'resolved' | 'all';

export function CommentsSidebar({
  documentId,
  editorView,
}: CommentsSidebarProps) {
  const [comments, setComments] = useState<CollabComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [filter, setFilter] = useState<CommentFilter>('open');

  const [pendingCommentId, setPendingCommentId] =
    useState<string | null>(null);

  async function refresh() {
    setIsLoading(true);

    try {
      const { comments } = await listComments(documentId);

      setComments(comments);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load comments'
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setError(null);
    refresh();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();

    if (
      !newCommentText.trim() ||
      !editorView ||
      isSubmitting
    ) {
      return;
    }

    const { from, to } = editorView.state.selection.main;

    setIsSubmitting(true);
    setError(null);

    try {
      await createComment(
        documentId,
        newCommentText.trim(),
        from,
        to
      );

      setNewCommentText('');
      setFilter('open');

      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to add comment'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResolve(
    commentId: string,
    currentlyResolved: boolean
  ) {
    if (pendingCommentId) return;

    setPendingCommentId(commentId);
    setError(null);

    try {
      if (currentlyResolved) {
        await reopenComment(documentId, commentId);
      } else {
        await resolveComment(documentId, commentId);
      }

      await refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to update comment'
      );
    } finally {
      setPendingCommentId(null);
    }
  }

  function jumpToComment(comment: CollabComment) {
    if (
      !editorView ||
      comment.currentPosition.start === null
    ) {
      return;
    }

    const length = editorView.state.doc.length;

    const start = Math.max(
      0,
      Math.min(comment.currentPosition.start, length)
    );

    const end = Math.max(
      0,
      Math.min(comment.currentPosition.end ?? start, length)
    );

    editorView.dispatch({
      selection: {
        anchor: start,
        head: end,
      },
      scrollIntoView: true,
    });

    editorView.focus();
  }

  const openCount = comments.filter(
    (comment) => !comment.resolved
  ).length;

  const resolvedCount = comments.filter(
    (comment) => comment.resolved
  ).length;

  const visibleComments = comments.filter((comment) => {
    if (filter === 'open') return !comment.resolved;

    if (filter === 'resolved') return comment.resolved;

    return true;
  });

  const filters: {
    value: CommentFilter;
    label: string;
    count: number;
  }[] = [
    {
      value: 'open',
      label: 'Open',
      count: openCount,
    },
    {
      value: 'resolved',
      label: 'Resolved',
      count: resolvedCount,
    },
    {
      value: 'all',
      label: 'All',
      count: comments.length,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col px-5 pb-6 pt-3 lg:px-6">

      {/* Section heading */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h3 className="font-editorial text-2xl tracking-tight text-foreground">
            Comments
          </h3>

          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent-soft px-1.5 text-xs font-medium text-accent">
            {openCount}
          </span>
        </div>

        <MessageSquare
          size={18}
          strokeWidth={1.5}
          className="text-muted"
        />
      </div>

      {/* Comment composer */}
      <form onSubmit={handleCreate}>

        <div className="overflow-hidden rounded-lg border border-border bg-surface transition focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/5">

          <textarea
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder={
              editorView
                ? 'Leave a thoughtful comment…'
                : 'Waiting for the editor…'
            }
            disabled={!editorView || isSubmitting}
            aria-label="Write a comment"
            rows={3}
            className="block w-full resize-y bg-transparent px-3.5 pb-2 pt-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted/70 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="flex items-center justify-between gap-3 px-3 pb-3">

            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <TextSelect size={14} strokeWidth={1.6} />
              Anchored comment
            </span>

            <button
              type="submit"
              disabled={
                isSubmitting ||
                !newCommentText.trim() ||
                !editorView
              }
              aria-label="Add comment"
              title="Add comment"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSubmitting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <ArrowUp size={17} strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <TextSelect
            size={13}
            strokeWidth={1.5}
            className="mt-0.5 shrink-0"
          />

          Select text in the document to attach your comment.
        </p>
      </form>

      {/* Comment filters */}
      <div className="mt-6 flex items-center gap-4 border-b border-border">

        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={`relative flex items-center gap-1.5 whitespace-nowrap pb-3 text-xs font-medium transition ${
              filter === item.value
                ? 'text-accent'
                : 'text-muted hover:text-foreground'
            }`}
          >
            {item.label}

            <span className="text-[10px] opacity-70">
              {item.count}
            </span>

            {filter === item.value && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />
            )}
          </button>
        ))}
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-700"
        >
          <AlertCircle
            size={14}
            className="mt-0.5 shrink-0"
          />

          <span className="break-words">{error}</span>
        </div>
      )}

      {/* Comments list */}
      <div className="max-h-[60vh] min-w-0 overflow-y-auto">

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
            <Loader2 size={15} className="animate-spin" />

            Loading discussion…
          </div>
        ) : visibleComments.length === 0 ? (

          /* Empty state */
          <div className="flex flex-col items-center px-4 py-14 text-center">

            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-accent-soft/40">
              {filter === 'resolved' ? (
                <Check
                  size={21}
                  strokeWidth={1.4}
                  className="text-muted"
                />
              ) : (
                <MessageCircle
                  size={21}
                  strokeWidth={1.4}
                  className="text-muted"
                />
              )}
            </div>

            <h4 className="font-editorial text-lg text-foreground">
              {filter === 'resolved'
                ? 'No resolved comments'
                : filter === 'open' && comments.length > 0
                  ? 'All caught up'
                  : 'Start a conversation'}
            </h4>

            <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-muted">
              {filter === 'resolved'
                ? 'Resolved discussions will appear here.'
                : filter === 'open' && comments.length > 0
                  ? 'There are no open comments remaining.'
                  : 'Share feedback, suggest improvements, or ask a question about this document.'}
            </p>
          </div>
        ) : (

          <ul className="divide-y divide-border">

            {visibleComments.map((comment) => {
              const hasAnchor =
                comment.currentPosition.start !== null;

              const isPending =
                pendingCommentId === comment.id;

              return (
                <li
                  key={comment.id}
                  className={`group relative py-5 ${
                    comment.resolved ? 'opacity-70' : ''
                  }`}
                >

                  <div className="flex items-start gap-3">

                    {/* Comment icon */}
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        comment.resolved
                          ? 'bg-[#e8efe5] text-[#52734b]'
                          : 'bg-accent-soft text-accent'
                      }`}
                    >
                      {comment.resolved ? (
                        <Check size={15} strokeWidth={1.7} />
                      ) : (
                        <MessageSquare
                          size={14}
                          strokeWidth={1.7}
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">

                      {/* Comment header */}
                      <div className="flex items-center justify-between gap-2">

                        <span className="text-xs font-medium text-foreground">
                          {comment.resolved
                            ? 'Resolved comment'
                            : 'Comment'}
                        </span>

                        {hasAnchor && (
                          <button
                            type="button"
                            onClick={() => jumpToComment(comment)}
                            disabled={!editorView}
                            title="Jump to selected text"
                            aria-label="Jump to selected text"
                            className="rounded p-1 text-muted transition hover:bg-accent-soft hover:text-accent disabled:opacity-40"
                          >
                            <ArrowUpRight
                              size={15}
                              strokeWidth={1.6}
                            />
                          </button>
                        )}
                      </div>

                      {/* Comment content */}
                      <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-[1.75] text-foreground/85">
                        {comment.text}
                      </p>

                      {/* Missing anchor */}
                      {!hasAnchor && (
                        <div className="mt-3 flex items-start gap-1.5 rounded-md bg-[#f8eedb] px-2.5 py-2 text-[11px] leading-relaxed text-[#956b29]">
                          <AlertCircle
                            size={13}
                            className="mt-0.5 shrink-0"
                          />

                          Original text has been edited.
                        </div>
                      )}

                      {/* Comment actions */}
                      <div className="mt-3.5 flex flex-wrap items-center gap-4">

                        {hasAnchor && (
                          <button
                            type="button"
                            onClick={() => jumpToComment(comment)}
                            disabled={!editorView}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-accent disabled:opacity-40"
                          >
                            <TextSelect
                              size={13}
                              strokeWidth={1.6}
                            />

                            View text
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            handleResolve(
                              comment.id,
                              comment.resolved
                            )
                          }
                          disabled={pendingCommentId !== null}
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted transition hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isPending ? (
                            <Loader2
                              size={13}
                              className="animate-spin"
                            />
                          ) : comment.resolved ? (
                            <RotateCcw
                              size={13}
                              strokeWidth={1.6}
                            />
                          ) : (
                            <Check
                              size={14}
                              strokeWidth={1.7}
                            />
                          )}

                          {isPending
                            ? 'Updating…'
                            : comment.resolved
                              ? 'Reopen'
                              : 'Resolve'}
                        </button>

                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Discussion footer */}
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">

        <span className="text-[11px] text-muted">
          {comments.length}{' '}
          {comments.length === 1 ? 'comment' : 'comments'}
        </span>

        <span className="flex items-center gap-1.5 text-[11px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-[#71966a]" />

          {resolvedCount} resolved
        </span>

      </div>
    </div>
  );
}