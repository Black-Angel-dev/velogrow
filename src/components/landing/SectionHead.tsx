import { SplitWords } from '@/components/motion/SplitWords';
import { Reveal } from '@/components/motion/Reveal';

export function SectionHead({
  eyebrow, title, desc, tone = 'default', align = 'center',
}: { eyebrow: string; title: string; desc?: string; tone?: 'default' | 'onDark'; align?: 'center' | 'left' }) {
  const dark = tone === 'onDark';
  return (
    <div className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-xl`}>
      <Reveal>
        <span className={`eyebrow ${dark ? '!text-primary-300' : ''}`}>
          <span className="mr-2 inline-block h-px w-5 translate-y-[-3px] bg-current opacity-60" />
          {eyebrow}
        </span>
      </Reveal>
      <SplitWords
        text={title}
        className={`mt-3 text-[1.7rem] font-semibold leading-[1.1] sm:text-[2.15rem] ${dark ? 'text-white' : 'text-text'}`}
      />
      {desc && (
        <Reveal delay={0.1}>
          <p className={`mt-3 text-[0.92rem] leading-relaxed ${dark ? 'text-white/70' : 'text-text-muted'}`}>{desc}</p>
        </Reveal>
      )}
    </div>
  );
}
