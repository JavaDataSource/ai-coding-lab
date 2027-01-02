"use client";

// T010 — reusable hook for the editor live preview.
// Debounce is up to the caller; this hook just holds the derived preview state.
import { useMemo, useState, useTransition } from "react";

export interface UseMarkdownPreviewReturn {
  preview: string;
  setPreview: (source: string) => void;
}

export function useMarkdownPreview(initial = ""): UseMarkdownPreviewReturn {
  const [preview, setPreviewState] = useState(initial);
  const [, startTransition] = useTransition();
  return {
    preview,
    setPreview: (source: string) => {
      startTransition(() => setPreviewState(source));
    },
  };
}
