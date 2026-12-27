import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

/** Counts a figure such as "15k+" or "98%" up from zero when it scrolls into view. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: '-15% 0px' });
  const reduced = useReducedMotion();
  const target = parseFloat(value) || 0;
  const suffix = value.replace(/^[\d.]+/, '');
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!seen || reduced) return;
    const run = animate(0, target, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (n) => setShown(Math.round(n)) });
    return () => run.stop();
  }, [seen, reduced, target]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{reduced ? target : shown}{suffix}</span>
    </span>
  );
}

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** A sentence that lights up word by word as it is scrolled through. */
export function LitText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = text.split(' ');
  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <Word key={`${word}-${i}`} word={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
      ))}
    </p>
  );
}
