'use client';

import { useEffect, useState } from 'react';
import {
  History,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock3,
  FileText,
  Loader2,
  AlertCircle,
  CalendarDays,
} from 'lucide-react';

import {
  listHistoryFrames,
  replayAtSeq,
  HistoryFrame,
} from '../../lib/api/history';

import { ApiError } from '../../lib/api/client ';

interface ReplayScrubberProps {
  documentId: string;
  onClose: () => void;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const navigationButton =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-muted transition hover:bg-accent-soft hover:text-accent disabled:cursor-not-allowed disabled:opacity-30';

export function ReplayScrubber({
  documentId,
  onClose,
}: ReplayScrubberProps) {
  const [frames, setFrames] = useState<HistoryFrame[]>([]);
  const [seqIndex, setSeqIndex] = useState(0);
  const [text, setText] = useState('');

  const [isLoadingFrames, setIsLoadingFrames] = useState(true);
  const [isLoadingText, setIsLoadingText] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Load revision history
  useEffect(() => {
    let cancelled = false;

    setIsLoadingFrames(true);
    setError(null);
    setFrames([]);
    setText('');

    listHistoryFrames(documentId)
      .then(({ frames }) => {
        if (cancelled) return;

        const sortedFrames = [...frames].sort(
          (a, b) => a.seq - b.seq
        );

        setFrames(sortedFrames);

        setSeqIndex(
          sortedFrames.length > 0
            ? sortedFrames.length - 1
            : 0
        );
      })
      .catch((err) => {
        if (cancelled) return;

        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load version history'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingFrames(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  const currentFrame = frames[seqIndex];
  const currentSeq = currentFrame?.seq;

  // Reconstruct selected revision
  useEffect(() => {
    if (currentSeq === undefined) return;

    let cancelled = false;

    setIsLoadingText(true);
    setPreviewError(null);
    setText('');

    replayAtSeq(documentId, currentSeq)
      .then((result) => {
        if (!cancelled) {
          setText(result.text);
        }
      })
      .catch((err) => {
        if (cancelled) return;

        setPreviewError(
          err instanceof ApiError
            ? err.message
            : 'Failed to reconstruct this revision'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingText(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [documentId, currentSeq]);

  const isFirst = seqIndex === 0;
  const isLatest = seqIndex === frames.length - 1;

  const progress =
    frames.length > 1
      ? (seqIndex / (frames.length - 1)) * 100
      : frames.length === 1
        ? 100
        : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#25211e]/40 p-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        tabIndex={-1}
        ref={(element) => {
          if (
            element &&
            !element.contains(document.activeElement)
          ) {
            element.focus();
          }
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            onClose();
            return;
          }

          if (
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLButtonElement
          ) {
            return;
          }

          if (e.key === 'ArrowLeft') {
            e.preventDefault();

            setSeqIndex((prev) =>
              Math.max(0, prev - 1)
            );
          }

          if (
            e.key === 'ArrowRight' &&
            frames.length > 0
          ) {
            e.preventDefault();

            setSeqIndex((prev) =>
              Math.min(frames.length - 1, prev + 1)
            );
          }
        }}
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-background shadow-[0_24px_80px_rgba(37,33,30,0.15)] outline-none"
      >

        {/* Modal header */}
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-6 sm:px-8">

          <div className="flex items-start gap-4">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-accent-soft text-accent">
              <History size={22} strokeWidth={1.5} />
            </div>

            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                Document activity
              </div>

              <h2
                id="history-title"
                className="font-editorial text-3xl tracking-tight text-foreground"
              >
                Version history
              </h2>

              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Explore how your document has evolved over time.
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-accent-soft hover:text-accent"
          >
            <X size={19} strokeWidth={1.6} />
          </button>

        </header>

        {/* Scrollable content */}
        <div className="min-h-0 flex-1 overflow-y-auto">

          {/* Loading history */}
          {isLoadingFrames && (
            <div className="flex min-h-[350px] flex-col items-center justify-center gap-3">
              <Loader2
                size={24}
                strokeWidth={1.5}
                className="animate-spin text-accent"
              />

              <p className="text-sm text-muted">
                Loading version history…
              </p>
            </div>
          )}

          {/* History error */}
          {error && (
            <div
              role="alert"
              className="m-6 flex items-start gap-3 rounded-md border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
              />

              {error}
            </div>
          )}

          {/* Empty state */}
          {!isLoadingFrames &&
            !error &&
            frames.length === 0 && (
              <div className="flex min-h-[350px] flex-col items-center justify-center px-6 text-center">

                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-accent-soft/40">
                  <History
                    size={28}
                    strokeWidth={1.3}
                    className="text-muted"
                  />
                </div>

                <h3 className="font-editorial text-2xl">
                  No revisions yet
                </h3>

                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                  As changes are made to this document,
                  its revision history will appear here.
                </p>

              </div>
            )}

          {!isLoadingFrames &&
            !error &&
            frames.length > 0 && (
              <>

                {/* Revision information */}
                <section className="border-b border-border px-5 py-6 sm:px-8">

                  <div className="flex flex-wrap items-start justify-between gap-4">

                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                        Selected revision
                      </span>

                      <div className="mt-2 flex flex-wrap items-center gap-3">

                        <h3 className="font-editorial text-3xl tracking-tight">
                          Revision {seqIndex + 1}
                        </h3>

                        {isLatest && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8efe5] px-2.5 py-1 text-[11px] font-medium text-[#52734b]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#71966a]" />

                            Latest
                          </span>
                        )}

                      </div>
                    </div>

                    {currentFrame && (
                      <div className="space-y-2 text-xs text-muted">

                        <div className="flex items-center gap-2">
                          <CalendarDays
                            size={14}
                            strokeWidth={1.6}
                          />

                          {formatDate(currentFrame.createdAt)}
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock3
                            size={14}
                            strokeWidth={1.6}
                          />

                          {formatTime(currentFrame.createdAt)}
                        </div>

                      </div>
                    )}

                  </div>

                  {/* Timeline */}
                  <div className="mt-8">

                    <div className="relative flex items-center">

                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, frames.length - 1)}
                        value={seqIndex}
                        disabled={frames.length <= 1}
                        aria-label="Select document revision"
                        aria-valuetext={`Revision ${seqIndex + 1} of ${frames.length}`}
                        onChange={(e) =>
                          setSeqIndex(Number(e.target.value))
                        }
                        style={{
                          background: `linear-gradient(
                            to right,
                            #b94e35 0%,
                            #b94e35 ${progress}%,
                            #e5dfd6 ${progress}%,
                            #e5dfd6 100%
                          )`,
                        }}
                        className="history-slider h-1.5 w-full cursor-pointer appearance-none rounded-full disabled:cursor-default"
                      />

                    </div>

                    <div className="mt-3 flex justify-between text-[11px] text-muted">
                      <span>First revision</span>

                      <span>Latest revision</span>
                    </div>

                  </div>

                  {/* Timeline controls */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-1.5">

                      <button
                        type="button"
                        onClick={() => setSeqIndex(0)}
                        disabled={isFirst}
                        title="First revision"
                        aria-label="First revision"
                        className={navigationButton}
                      >
                        <ChevronsLeft
                          size={17}
                          strokeWidth={1.6}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setSeqIndex((prev) =>
                            Math.max(0, prev - 1)
                          )
                        }
                        disabled={isFirst}
                        title="Previous revision"
                        aria-label="Previous revision"
                        className={navigationButton}
                      >
                        <ChevronLeft
                          size={18}
                          strokeWidth={1.6}
                        />
                      </button>

                      <div className="min-w-[85px] px-2 text-center text-xs tabular-nums text-muted">

                        <span className="font-semibold text-foreground">
                          {seqIndex + 1}
                        </span>

                        {' / '}

                        {frames.length}

                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setSeqIndex((prev) =>
                            Math.min(
                              frames.length - 1,
                              prev + 1
                            )
                          )
                        }
                        disabled={isLatest}
                        title="Next revision"
                        aria-label="Next revision"
                        className={navigationButton}
                      >
                        <ChevronRight
                          size={18}
                          strokeWidth={1.6}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setSeqIndex(frames.length - 1)
                        }
                        disabled={isLatest}
                        title="Latest revision"
                        aria-label="Latest revision"
                        className={navigationButton}
                      >
                        <ChevronsRight
                          size={17}
                          strokeWidth={1.6}
                        />
                      </button>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSeqIndex(frames.length - 1)
                      }
                      disabled={isLatest}
                      className="text-xs font-medium text-accent hover:underline disabled:opacity-40 disabled:no-underline"
                    >
                      Jump to latest
                    </button>

                  </div>

                </section>

                {/* Document preview */}
                <section className="px-5 py-6 sm:px-8">

                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

                    <div className="flex items-center gap-2 text-xs font-medium text-muted">
                      <FileText
                        size={15}
                        strokeWidth={1.6}
                      />

                      Document preview
                    </div>

                    <span className="rounded-md border border-border px-2 py-1 text-[10px] uppercase tracking-wider text-muted">
                      Read only
                    </span>

                  </div>

                  <div className="relative min-h-[260px] overflow-hidden rounded-lg border border-border bg-surface">

                    {isLoadingText ? (

                      <div className="flex min-h-[260px] flex-col items-center justify-center gap-3">

                        <Loader2
                          size={21}
                          className="animate-spin text-accent"
                        />

                        <span className="text-xs text-muted">
                          Reconstructing revision…
                        </span>

                      </div>

                    ) : previewError ? (

                      <div
                        role="alert"
                        className="flex items-start gap-2 p-6 text-sm text-rose-600"
                      >
                        <AlertCircle
                          size={17}
                          className="shrink-0"
                        />

                        {previewError}
                      </div>

                    ) : text.length === 0 ? (

                      <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-muted">

                        <FileText
                          size={25}
                          strokeWidth={1.3}
                        />

                        <p className="text-xs">
                          This revision contains no content.
                        </p>

                      </div>

                    ) : (

                      <pre className="min-h-[260px] whitespace-pre-wrap break-words p-5 font-mono text-[13px] leading-[1.9] text-foreground sm:p-7">
                        {text}
                      </pre>

                    )}

                  </div>

                  {!isLoadingText && !previewError && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted">

                      <span>
                        {text.length.toLocaleString()} characters
                      </span>

                      <span className="h-1 w-1 rounded-full bg-border" />

                      <span>
                        {text.trim()
                          ? text.trim().split(/\s+/).length
                          : 0}{' '}
                        words
                      </span>

                    </div>
                  )}

                </section>

              </>
            )}

        </div>

        {/* Modal footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-8">

          <div className="hidden items-center gap-2 text-[11px] text-muted sm:flex">

            <kbd className="rounded border border-border px-1.5 py-0.5 font-sans">
              ←
            </kbd>

            <kbd className="rounded border border-border px-1.5 py-0.5 font-sans">
              →
            </kbd>

            Navigate revisions

            <span className="mx-1 h-3 w-px bg-border" />

            <kbd className="rounded border border-border px-1.5 py-0.5 font-sans">
              Esc
            </kbd>

            Close

          </div>

          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-md border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-accent-soft hover:text-accent"
          >
            Close history
          </button>

        </footer>

      </div>
    </div>
  );
}