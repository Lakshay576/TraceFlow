'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  UsersRound,
  X,
  Loader2,
  AlertCircle,
  FileText,
  Fingerprint,
  Check,
  UserRound,
  Layers3,
} from 'lucide-react';

import {
  getDocumentBlame,
  BlameSegment,
} from '../../lib/api/blame';

import { ApiError } from '../../lib/api/client ';

interface BlameViewProps {
  documentId: string;
  onClose: () => void;
}

const PALETTE = [
  { background: '#f2d8c9', foreground: '#9c5035' },
  { background: '#dce8d5', foreground: '#52734b' },
  { background: '#dce5f2', foreground: '#4e6c96' },
  { background: '#f3e5c5', foreground: '#94712e' },
  { background: '#e7ddef', foreground: '#805d9c' },
  { background: '#efd9df', foreground: '#a15e73' },
  { background: '#d7e9e6', foreground: '#467e75' },
  { background: '#e9dfd3', foreground: '#8c7054' },
];

const UNKNOWN_COLOR = {
  background: '#e9e6e0',
  foreground: '#817a72',
};

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || '?'
  );
}

interface Contributor {
  id: string;
  name: string;
  characters: number;
  segments: number;
  color: {
    background: string;
    foreground: string;
  };
}

export function BlameView({
  documentId,
  onClose,
}: BlameViewProps) {
  const [segments, setSegments] = useState<BlameSegment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAuthor, setSelectedAuthor] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    setError(null);
    setSegments([]);
    setSelectedAuthor(null);

    getDocumentBlame(documentId)
      .then(({ blame }) => {
        if (!cancelled) {
          setSegments(blame);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Failed to load author attribution'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  // Calculate contributions using existing attribution data.
  const {
    contributors,
    contributorMap,
    totalCharacters,
    totalSegments,
    knownAuthorCount,
  } = useMemo(() => {
    const map = new Map<string, Contributor>();

    let colorIndex = 0;
    let characterCount = 0;

    segments.forEach((segment) => {
      const authorId = segment.author?.id ?? '__unknown__';
      const authorName =
        segment.author?.name ?? 'Unknown author';

      const characters = segment.text.length;

      characterCount += characters;

      if (!map.has(authorId)) {
        map.set(authorId, {
          id: authorId,
          name: authorName,
          characters: 0,
          segments: 0,
          color: segment.author
            ? PALETTE[colorIndex++ % PALETTE.length]
            : UNKNOWN_COLOR,
        });
      }

      const contributor = map.get(authorId)!;

      contributor.characters += characters;
      contributor.segments += 1;
    });

    return {
      contributors: Array.from(map.values()).sort(
        (a, b) => b.characters - a.characters
      ),
      contributorMap: map,
      totalCharacters: characterCount,
      totalSegments: segments.length,
      knownAuthorCount: Array.from(map.keys()).filter(
        (id) => id !== '__unknown__'
      ).length,
    };
  }, [segments]);

  const activeContributor = selectedAuthor
    ? contributorMap.get(selectedAuthor)
    : null;

  function getPercentage(characters: number) {
    if (!totalCharacters) return 0;

    return (characters / totalCharacters) * 100;
  }

  function toggleAuthor(authorId: string) {
    setSelectedAuthor((prev) =>
      prev === authorId ? null : authorId
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#25211e]/40 p-4 backdrop-blur-[3px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="blame-title"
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
          if (e.key === 'Escape') onClose();
        }}
        className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-background shadow-[0_24px_80px_rgba(37,33,30,0.15)] outline-none"
      >

        {/* Modal header */}
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-6 sm:px-8">

          <div className="flex items-start gap-4">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-accent-soft text-accent">
              <Fingerprint size={23} strokeWidth={1.5} />
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                Document intelligence
              </p>

              <h2
                id="blame-title"
                className="font-editorial text-3xl tracking-tight text-foreground"
              >
                Who wrote this?
              </h2>

              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Explore the people behind every contribution.
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close author attribution"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-accent-soft hover:text-accent"
          >
            <X size={19} strokeWidth={1.6} />
          </button>

        </header>

        {/* Scrollable content */}
        <div className="min-h-0 flex-1 overflow-y-auto">

          {/* Loading state */}
          {isLoading && (
            <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">

              <Loader2
                size={24}
                strokeWidth={1.5}
                className="animate-spin text-accent"
              />

              <p className="text-sm text-muted">
                Analyzing contributions…
              </p>

            </div>
          )}

          {/* Error state */}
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
          {!isLoading && !error && segments.length === 0 && (
            <div className="flex min-h-[400px] flex-col items-center justify-center px-6 text-center">

              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-accent-soft/40">
                <Fingerprint
                  size={28}
                  strokeWidth={1.3}
                  className="text-muted"
                />
              </div>

              <h3 className="font-editorial text-2xl">
                No contributions yet
              </h3>

              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                Author attribution will appear as people
                contribute to this document.
              </p>

            </div>
          )}

          {!isLoading && !error && segments.length > 0 && (
            <>

              {/* Contribution statistics */}
              <section className="grid grid-cols-3 divide-x divide-border border-b border-border">

                <div className="px-4 py-5 sm:px-8">

                  <div className="flex items-center gap-2 text-xs text-muted">
                    <UsersRound size={15} strokeWidth={1.5} />

                    Authors
                  </div>

                  <p className="mt-2 font-editorial text-3xl tabular-nums">
                    {knownAuthorCount}
                  </p>

                </div>

                <div className="px-4 py-5 sm:px-8">

                  <div className="flex items-center gap-2 text-xs text-muted">
                    <FileText size={15} strokeWidth={1.5} />

                    Characters
                  </div>

                  <p className="mt-2 font-editorial text-3xl tabular-nums">
                    {totalCharacters.toLocaleString()}
                  </p>

                </div>

                <div className="px-4 py-5 sm:px-8">

                  <div className="flex items-center gap-2 text-xs text-muted">
                    <Layers3 size={15} strokeWidth={1.5} />

                    Segments
                  </div>

                  <p className="mt-2 font-editorial text-3xl tabular-nums">
                    {totalSegments.toLocaleString()}
                  </p>

                </div>

              </section>

              {/* Main workspace */}
              <div className="grid min-h-[420px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px]">

                {/* Document attribution preview */}
                <section className="min-w-0 px-5 py-6 sm:px-8">

                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                    <div className="flex items-center gap-2 text-xs font-medium text-muted">
                      <FileText size={15} strokeWidth={1.6} />

                      Document attribution
                    </div>

                    <span className="rounded-md border border-border px-2 py-1 text-[10px] uppercase tracking-wider text-muted">
                      Read only
                    </span>

                  </div>

                  {/* Active author indicator */}
                  {activeContributor && (
                    <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3 py-2.5">

                      <div className="flex min-w-0 items-center gap-2 text-xs">

                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              activeContributor.color.foreground,
                          }}
                        />

                        <span className="truncate text-muted">
                          Highlighting{' '}
                          <span className="font-medium text-foreground">
                            {activeContributor.name}
                          </span>
                        </span>

                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedAuthor(null)}
                        className="shrink-0 text-xs font-medium text-accent hover:underline"
                      >
                        Clear filter
                      </button>

                    </div>
                  )}

                  {/* Document content */}
                  <div className="min-h-[320px] rounded-lg border border-border bg-surface p-5 sm:p-7">

                    <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-[2.1] text-foreground">

                      {segments.map((segment, index) => {
                        const authorId =
                          segment.author?.id ?? '__unknown__';

                        const contributor =
                          contributorMap.get(authorId);

                        const isHighlighted =
                          !selectedAuthor ||
                          selectedAuthor === authorId;

                        return (
                          <span
                            key={index}
                            title={contributor?.name}
                            style={{
                              backgroundColor: isHighlighted
                                ? contributor?.color.background
                                : 'transparent',
                              color: isHighlighted
                                ? '#25211e'
                                : '#817a72',
                              opacity: isHighlighted ? 1 : 0.65,
                              boxDecorationBreak: 'clone',
                              WebkitBoxDecorationBreak: 'clone',
                            }}
                            className="rounded-[2px] transition-colors duration-150"
                          >
                            {segment.text}
                          </span>
                        );
                      })}

                    </pre>

                  </div>

                  <p className="mt-3 text-[11px] leading-relaxed text-muted">
                    Colors represent authorship. Select a
                    contributor to highlight their content.
                  </p>

                </section>

                {/* Contributors sidebar */}
                <aside className="min-w-0 border-t border-border px-5 py-6 lg:border-l lg:border-t-0">

                  <div className="mb-5">

                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Authorship
                    </p>

                    <h3 className="mt-2 font-editorial text-2xl tracking-tight">
                      Contributors
                    </h3>

                    <p className="mt-1.5 text-xs leading-relaxed text-muted">
                      Contribution breakdown by author.
                    </p>

                  </div>

                  {/* Contribution distribution bar */}
                  <div className="mb-6 flex h-2 overflow-hidden rounded-full bg-border">

                    {contributors.map((author) => (
                      <div
                        key={author.id}
                        title={`${author.name}: ${getPercentage(
                          author.characters
                        ).toFixed(1)}%`}
                        style={{
                          width: `${getPercentage(
                            author.characters
                          )}%`,
                          backgroundColor:
                            author.color.foreground,
                        }}
                      />
                    ))}

                  </div>

                  {/* Show all contributors */}
                  <button
                    type="button"
                    onClick={() => setSelectedAuthor(null)}
                    aria-pressed={selectedAuthor === null}
                    className={`mb-3 flex w-full items-center justify-between rounded-md border px-3 py-2.5 text-xs transition ${
                      selectedAuthor === null
                        ? 'border-accent/30 bg-accent-soft text-accent'
                        : 'border-border text-muted hover:bg-surface'
                    }`}
                  >

                    <span className="flex items-center gap-2">
                      <UsersRound size={15} strokeWidth={1.6} />

                      All contributors
                    </span>

                    {selectedAuthor === null && (
                      <Check size={14} strokeWidth={1.7} />
                    )}

                  </button>

                  {/* Author list */}
                  <div className="max-h-[420px] space-y-2 overflow-y-auto">

                    {contributors.map((author) => {
                      const percentage = getPercentage(
                        author.characters
                      );

                      const isSelected =
                        selectedAuthor === author.id;

                      return (
                        <button
                          key={author.id}
                          type="button"
                          onClick={() => toggleAuthor(author.id)}
                          aria-pressed={isSelected}
                          className={`w-full rounded-lg border p-3 text-left transition ${
                            isSelected
                              ? 'border-accent/40 bg-accent-soft/40'
                              : 'border-transparent hover:border-border hover:bg-surface'
                          }`}
                        >

                          <div className="flex items-center gap-3">

                            {/* Author avatar */}
                            <div
                              style={{
                                backgroundColor:
                                  author.color.background,
                                color: author.color.foreground,
                              }}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                            >
                              {author.id === '__unknown__' ? (
                                <UserRound
                                  size={17}
                                  strokeWidth={1.5}
                                />
                              ) : (
                                getInitials(author.name)
                              )}
                            </div>

                            {/* Author details */}
                            <div className="min-w-0 flex-1">

                              <p className="truncate text-xs font-semibold text-foreground">
                                {author.name}
                              </p>

                              <p className="mt-1 text-[10px] text-muted">
                                {author.characters.toLocaleString()}{' '}
                                characters
                              </p>

                            </div>

                            <span className="shrink-0 text-xs font-medium tabular-nums text-foreground">
                              {percentage.toFixed(1)}%
                            </span>

                          </div>

                          {/* Individual progress bar */}
                          <div className="ml-12 mt-3 h-1 overflow-hidden rounded-full bg-border">

                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor:
                                  author.color.foreground,
                              }}
                            />

                          </div>

                        </button>
                      );
                    })}

                  </div>

                  <div className="mt-5 border-t border-border pt-4">

                    <p className="text-[11px] leading-relaxed text-muted">
                      Percentages are calculated from the
                      currently attributed characters in this
                      document.
                    </p>

                  </div>

                </aside>

              </div>

            </>
          )}

        </div>

        {/* Modal footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 sm:px-8">

          <div className="flex items-center gap-2 text-[11px] text-muted">
            <Fingerprint size={14} strokeWidth={1.5} />

            TraceFlow author attribution
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-accent-soft hover:text-accent"
          >
            Close attribution
          </button>

        </footer>

      </div>
    </div>
  );
}