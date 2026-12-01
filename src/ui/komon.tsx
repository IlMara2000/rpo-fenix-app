import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  CommandButton,
  CardFlip,
  MetricCard,
  ParticleButton,
  StackPanel,
} from "./../components/kokonutui";


export function cn(...className: (string | undefined | null | false)[]) {
  return className.filter(Boolean).join(" ");
}

export interface KomonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "link";
  tone?: "white" | "noise";
  size?: "sm" | "md" | "lg";
  press?: boolean;
  icon?: ReactNode;
}

export function KomonButton({
  variant = "primary",
  tone = "white",
  size = "md",
  press,
  icon,
  className,
  children,
  disabled,
  ...rest
}: KomonButtonProps) {
  const reduceMotion = useReducedMotion();
  const base = "k-btn inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-focus";
  const variants = {
    primary: "bg-red-600 text-white hover:bg-red-500 focus-ring",
    secondary: "border border-white/12 bg-white/[0.045] text-white/90 hover:bg-white/[0.065] focus-ring",
    ghost: "text-white/80 hover:text-white hover:bg-white/[0.06] focus-ring",
    link: "text-red-400 underline-offset-4 hover:underline focus-ring",
  };
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-5 py-3 text-base" };

  return (
    <motion.button
      className={cn(base, variants[variant], sizes[size], disabled && "opacity-50 pointer-events-none", className)}
      disabled={disabled}
      initial={false}
      animate={reduceMotion ? undefined : { scale: 1 }}
      transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
      onPointerDown={press && !disabled ? (event) => { event.currentTarget.style.transform = "translateY(1px)"; } : undefined}
      onPointerUp={press && !disabled ? (event) => { event.currentTarget.style.transform = ""; } : undefined}
      type={rest.type ?? "button"}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </motion.button>
  );
}

export interface KomonCommandButtonProps {
  className?: string;
  shortcut?: string;
  global?: boolean;
  children?: ReactNode;
}

export function KomonCommandButton({ className, shortcut = "mod+k", global = true, children, ...props }: KomonCommandButtonProps) {
  return (
    <CommandButton className={cn("k-btn", className)} shortcut={shortcut} global={global}>
      {children}
    </CommandButton>
  );
}

export interface KomonCardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: "surface" | "soft" | "accent";
  hoverable?: boolean;
}

export function KomonCard({ className, tone = "surface", hoverable, children, ...rest }: KomonCardProps) {
  const base = "k-card rounded-2xl border border-white/8 bg-white/[0.05] p-5";
  const tones = { surface: "bg-white/[0.045]", soft: "bg-white/[0.065]", accent: "border-red-400/30 bg-red-500/[0.07]" };
  return (
    <div
      className={cn(base, tones[tone], hoverable && "hover:border-white/14 hover:shadow-lg hover:-translate-y-0.5", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface KomonInputProps extends HTMLAttributes<HTMLInputElement> { label?: string; }
export function KomonInput({ label, className, ...rest }: KomonInputProps) {
  return (
    <div className="k-input">
      {label ? <label className="k-input-label">{label}</label> : null}
      <input className={cn("k-input-field", label && "k-input-with-label", className)} {...rest} />
    </div>
  );
}

export interface KomonTextareaProps extends HTMLAttributes<HTMLTextAreaElement> { label?: string; }
export function KomonTextarea({ label, className, ...rest }: KomonTextareaProps) {
  return (
    <div className="k-input">
      {label ? <label className="k-input-label">{label}</label> : null}
      <textarea className={cn("k-input-field", label && "k-input-with-label", className)} rows={4} {...rest} />
    </div>
  );
}

export interface KomonSelectProps extends HTMLAttributes<HTMLSelectElement> { label?: string; }
export function KomonSelect({ label, className, children, ...rest }: KomonSelectProps) {
  return (
    <div className="k-input">
      {label ? <label className="k-input-label">{label}</label> : null}
      <select className={cn("k-input-field", label && "k-input-with-label", className)} {...rest}>{children}</select>
    </div>
  );
}

export interface KomonTableProps extends HTMLAttributes<HTMLTableElement> {
  header?: string[];
  body: (string | number)[][];
}
export function KomonTable({ header, body, className, ...rest }: KomonTableProps) {
  return (
    <div className="k-table-wrap">
      <table className="k-table" {...rest}>
        {header ? <thead><tr>{header.map((column, index) => <th key={column}>{column}</th>)}</tr></thead> : null}
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={rowIndex} className={rowIndex % 2 === 0 ? "k-row--even" : "k-row--odd"}>
              {row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface KomonFormProps extends HTMLAttributes<HTMLFormElement> {
  children: ReactNode;
  submit?: string;
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
}
export function KomonForm({ children, submit, onSubmit, className, ...rest }: KomonFormProps) {
  return (
    <form className={cn("quick-form komon-form", className)} onSubmit={onSubmit ?? ((e) => e.preventDefault())} {...rest}>
      {children}
      {submit ? <KomonButton type="submit" className="k-btn--load">{submit}</KomonButton> : null}
    </form>
  );
}
