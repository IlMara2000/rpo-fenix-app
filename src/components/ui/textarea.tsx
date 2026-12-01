import { forwardRef } from "react";
import { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(props, ref) {
  return <textarea ref={ref} className="w-full resize-none border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 placeholder:text-zinc-400 focus:border-red focus:outline-hidden focus:ring-2 focus:ring-red/30 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-red" {...props} />;
});

export { Textarea };
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;
