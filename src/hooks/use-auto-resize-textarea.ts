import { useCallback, useEffect, useRef } from "react";

export interface AutoResizeTextareaState {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  adjustHeight: () => void;
  forceAdjust: (force: boolean) => void;
}

export function useAutoResizeTextarea({
  autoResize = true,
  minRows = 1,
  maxRows = Number.POSITIVE_INFINITY,
  scrollIntoView = true,
  minHeight = 40,
  maxHeight = 320,
}: {
  autoResize?: boolean;
  minRows?: number;
  maxRows?: number;
  scrollIntoView?: boolean;
  minHeight?: number;
  maxHeight?: number;
  forceResize?: boolean;
} = {}): AutoResizeTextareaState {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoResizeRef = useRef(autoResize);

  useEffect(() => {
    autoResizeRef.current = autoResize;
  }, [autoResize]);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const scrollHeight = textarea.scrollHeight;
    const height = Math.min(
      Math.max(scrollHeight, minRows * 24),
      maxRows * 24
    );
    textarea.style.height = `${height}px`;
    if (scrollIntoView && scrollHeight > minRows * 24) {
      textarea.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [minRows, maxRows, scrollIntoView]);

  const forceAdjust = useCallback(
    (force: boolean) => {
      if (force && textareaRef.current) {
        adjustHeight();
      }
    },
    [adjustHeight]
  );

  return { textareaRef, adjustHeight, forceAdjust };
}
