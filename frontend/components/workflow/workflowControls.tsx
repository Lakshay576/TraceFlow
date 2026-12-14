'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Archive,
  RotateCcw,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import {
  getAllowedTransitions,
  transitionDocument,
} from '../../lib/api/workflow';

import { DocumentStatus } from '../../lib/api/documents';
import { ApiError } from '../../lib/api/client ';

const STATUS_CONFIG: Record<
  DocumentStatus,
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

interface WorkflowControlsProps {
  documentId: string;
  initialStatus: DocumentStatus;
  onStatusChange?: (status: DocumentStatus) => void;
}

function getActionConfig(
  target: DocumentStatus,
  currentStatus: DocumentStatus
) {
  switch (target) {
    case 'in_review':
      return {
        label: 'Submit for review',
        icon: ArrowUpRight,
        primary: true,
      };

    case 'approved':
      return {
        label: 'Approve document',
        icon: Check,
        primary: true,
      };

    case 'archived':
      return {
        label: 'Archive',
        icon: Archive,
        primary: false,
      };

    case 'draft':
      return {
        label:
          currentStatus === 'archived'
            ? 'Reopen document'
            : 'Return to draft',
        icon: RotateCcw,
        primary: false,
      };
  }
}

export function WorkflowControls({
  documentId,
  initialStatus,
  onStatusChange,
}: WorkflowControlsProps) {
  const [status, setStatus] =
    useState<DocumentStatus>(initialStatus);

  const [allowedTransitions, setAllowedTransitions] =
    useState<DocumentStatus[]>([]);

  const [pendingStatus, setPendingStatus] =
    useState<DocumentStatus | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  async function refreshTransitions() {
    try {
      const result = await getAllowedTransitions(documentId);

      setStatus(result.currentStatus);
      setAllowedTransitions(result.allowedTransitions);
    } catch (err) {
      console.error(
        '[workflow] Failed to load transitions',
        err
      );

      setAllowedTransitions([]);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    setStatus(initialStatus);
    setAllowedTransitions([]);

    refreshTransitions();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  async function handleTransition(targetStatus: DocumentStatus) {
    if (pendingStatus) return;

    setPendingStatus(targetStatus);
    setError(null);

    try {
      const { document } = await transitionDocument(
        documentId,
        targetStatus
      );

      setStatus(document.status);

      onStatusChange?.(document.status);

      await refreshTransitions();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to update document status'
      );
    } finally {
      setPendingStatus(null);
    }
  }

  const currentStatus = STATUS_CONFIG[status];

  return (
    <div className="flex flex-col gap-3">

      <div className="flex flex-wrap items-center gap-3">

        {/* Current document status */}
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${currentStatus.badge}`}
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${currentStatus.dot}`}
          />

          {currentStatus.label}
        </div>

        {/* Divider */}
        {(allowedTransitions.length > 0 || isLoading) && (
          <div className="h-5 w-px bg-border" />
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-muted">
            <Loader2 size={13} className="animate-spin" />

            Loading actions…
          </div>
        )}

        {/* Workflow actions */}
        {!isLoading && (
          <div className="flex flex-wrap items-center gap-2">
            {allowedTransitions.map((target) => {
              const action = getActionConfig(target, status);
              const Icon = action.icon;

              const isPending = pendingStatus === target;

              return (
                <button
                  key={target}
                  type="button"
                  onClick={() => handleTransition(target)}
                  disabled={pendingStatus !== null}
                  aria-busy={isPending}
                  className={`inline-flex min-h-8 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    action.primary
                      ? 'bg-accent text-white hover:bg-accent-hover'
                      : 'border border-border bg-transparent text-muted hover:border-accent/40 hover:bg-accent-soft hover:text-accent'
                  }`}
                >
                  {isPending ? (
                    <Loader2
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <Icon
                      size={14}
                      strokeWidth={1.7}
                    />
                  )}

                  {isPending
                    ? 'Updating…'
                    : action.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="flex w-fit max-w-full items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700"
        >
          <AlertCircle
            size={14}
            className="mt-0.5 shrink-0"
          />

          <span className="break-words">
            {error}
          </span>
        </div>
      )}
    </div>
  );
}