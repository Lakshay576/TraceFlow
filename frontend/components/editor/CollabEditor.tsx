'use client';

import { useEffect, useRef, useState } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
} from '@codemirror/commands';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { yCollab } from 'y-codemirror.next';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { Loader2, AlertCircle, Code2, FileText } from 'lucide-react';

import { SocketYjsProvider } from '../../lib/socket/yjsProvider';

interface CollabEditorProps {
  documentId: string;
  docType: 'text' | 'code';
  language?: string | null;
  onReady?: (view: EditorView) => void;
}

function languageExtension(
  docType: 'text' | 'code',
  language?: string | null
) {
  if (docType !== 'code') return [];

  switch (language) {
    case 'python':
      return [python()];

    case 'javascript':
    case 'typescript':
    default:
      return [
        javascript({
          typescript: language === 'typescript',
        }),
      ];
  }
}

// Editorial theme for plain-text documents
const textEditorTheme = EditorView.theme(
  {
    '&': {
      minHeight: '65vh',
      backgroundColor: 'transparent',
      color: '#25211e',
      fontSize: '19px',
    },

    '&.cm-focused': {
      outline: 'none',
    },

    '.cm-scroller': {
      fontFamily: 'Georgia, "Times New Roman", serif',
      lineHeight: '1.85',
      overflow: 'auto',
    },

    '.cm-content': {
      padding: '12px 0 60px',
      caretColor: '#b94e35',
      minHeight: '65vh',
    },

    '.cm-line': {
      padding: '0',
    },

    '.cm-gutters': {
      display: 'none',
    },

    '.cm-cursor': {
      borderLeftColor: '#b94e35',
      borderLeftWidth: '2px',
    },

    '.cm-activeLine': {
      backgroundColor: 'transparent',
    },

    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
      backgroundColor: '#efd2c3',
    },

    '.cm-ySelectionInfo': {
      fontFamily: 'Arial, sans-serif',
      fontSize: '11px',
      borderRadius: '4px',
      padding: '3px 6px',
    },
  },
  { dark: false }
);

// Dedicated theme for code documents
const codeEditorTheme = EditorView.theme(
  {
    '&': {
      minHeight: '65vh',
      backgroundColor: '#fdfcf9',
      color: '#25211e',
      fontSize: '14px',
    },

    '&.cm-focused': {
      outline: 'none',
    },

    '.cm-scroller': {
      fontFamily: 'var(--font-geist-mono), Consolas, monospace',
      lineHeight: '1.8',
      overflow: 'auto',
    },

    '.cm-content': {
      padding: '20px 0',
      caretColor: '#b94e35',
      minHeight: '65vh',
    },

    '.cm-line': {
      padding: '0 16px',
    },

    '.cm-gutters': {
      backgroundColor: '#fdfcf9',
      color: '#a39b91',
      border: 'none',
      borderRight: '1px solid #e5dfd6',
      paddingRight: '8px',
    },

    '.cm-lineNumbers .cm-gutterElement': {
      padding: '0 10px',
      minWidth: '42px',
    },

    '.cm-activeLine': {
      backgroundColor: '#f4f0e9',
    },

    '.cm-activeLineGutter': {
      backgroundColor: '#f4f0e9',
      color: '#b94e35',
    },

    '.cm-cursor': {
      borderLeftColor: '#b94e35',
      borderLeftWidth: '2px',
    },

    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
      backgroundColor: '#efd2c3',
    },

    '.cm-ySelectionInfo': {
      fontFamily: 'Arial, sans-serif',
      fontSize: '11px',
      borderRadius: '4px',
      padding: '3px 6px',
    },
  },
  { dark: false }
);

export function CollabEditor({
  documentId,
  docType,
  language,
  onReady,
}: CollabEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const providerRef = useRef<SocketYjsProvider | null>(null);

  const [isConnecting, setIsConnecting] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const isCode = docType === 'code';

  useEffect(() => {
    if (!containerRef.current) return;

    setIsConnecting(true);
    setConnectionError(null);

    let provider: SocketYjsProvider | undefined;
    let view: EditorView | undefined;
    let disposed = false;

    try {
      provider = new SocketYjsProvider(documentId);
      providerRef.current = provider;

      const ytext = provider.doc.getText('content');

      const state = EditorState.create({
        doc: ytext.toString(),

        extensions: [
          history(),

          keymap.of([
            ...defaultKeymap,
            ...historyKeymap,
          ]),

          // Preserve the existing collaboration architecture
          yCollab(ytext, provider.awareness),

          // Different extensions for text and code
          ...(isCode
            ? [
                lineNumbers(),
                ...languageExtension(docType, language),
                syntaxHighlighting(defaultHighlightStyle),
                codeEditorTheme,
              ]
            : [
                EditorView.lineWrapping,
                textEditorTheme,
              ]),
        ],
      });

      view = new EditorView({
        state,
        parent: containerRef.current,
      });

      onReady?.(view);

      provider.onceSynced(() => {
        if (!disposed) {
          setIsConnecting(false);
        }
      });
    } catch (error) {
      view?.destroy();
      provider?.destroy();

      view = undefined;
      provider = undefined;
      providerRef.current = null;

      setIsConnecting(false);

      setConnectionError(
        error instanceof Error
          ? error.message
          : 'Unable to initialize the editor'
      );
    }

    return () => {
      disposed = true;

      view?.destroy();
      provider?.destroy();

      providerRef.current = null;
    };
  }, [documentId, docType, language, isCode, onReady]);

  return (
    <div className="w-full min-w-0">

      {/* Editor information bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-2 text-xs text-muted">
          {isCode ? (
            <Code2 size={15} strokeWidth={1.6} />
          ) : (
            <FileText size={15} strokeWidth={1.6} />
          )}

          <span>
            {isCode
              ? language || 'Code editor'
              : 'Writing canvas'}
          </span>
        </div>

        {/* Connection indicator */}
        {isConnecting ? (
          <div
            role="status"
            className="flex items-center gap-2 text-xs text-muted"
          >
            <Loader2
              size={13}
              className="animate-spin"
            />

            Connecting…
          </div>
        ) : connectionError ? (
          <div className="flex items-center gap-2 text-xs text-rose-600">
            <AlertCircle size={13} />
            Connection error
          </div>
        ) : (
          <div
            role="status"
            className="flex items-center gap-2 text-xs text-muted"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />

            Document synced
          </div>
        )}
      </div>

      {/* Error message */}
      {connectionError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle
            size={16}
            className="mt-0.5 shrink-0"
          />

          {connectionError}
        </div>
      )}

      {/* Editor canvas */}
      <div
        className={
          isCode
            ? 'overflow-hidden rounded-lg border border-border'
            : 'w-full'
        }
      >
        {isCode && (
          <div className="flex items-center justify-between border-b border-border bg-[#f4f0e9] px-4 py-3">

            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#d28c7d]" />
              <span className="h-2 w-2 rounded-full bg-[#d6b778]" />
              <span className="h-2 w-2 rounded-full bg-[#91ac8c]" />
            </div>

            <span className="font-mono text-[11px] text-muted">
              {language || 'Plain code'}
            </span>
          </div>
        )}

        <div ref={containerRef} />
      </div>
    </div>
  );
}