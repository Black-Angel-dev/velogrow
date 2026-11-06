import { useRef, type ReactNode, type HTMLAttributes } from 'react';

/** Border + glow follow the cursor. No tilt — safe around forms and inputs. */
export function SpotlightCard({
  children, className = '', ...rest
}: { children: ReactNode; className?: string } & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onPointerMove={onMove} className={`spotlight ${className}`} {...rest}>
      {children}
    </div>
  );
}
