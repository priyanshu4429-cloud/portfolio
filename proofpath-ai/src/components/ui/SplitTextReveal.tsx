'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export function SplitTextReveal({
  words,
  highlightIndex = 1,
  className = '',
}: {
  words: string[];
  highlightIndex?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const spans = el.querySelectorAll('[data-gsap-word]');
    gsap.fromTo(
      spans,
      { y: 26, opacity: 0, rotateX: -18 },
      {
        y: 0,
        opacity: 1,
        rotateX: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform',
      }
    );
  }, []);

  return (
    <h1 ref={containerRef} className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          data-gsap-word
          className={`inline-block mr-[0.26em] ${
            idx === highlightIndex
              ? 'bg-gradient-to-r from-lime-300 via-lime-400 to-sky-400 bg-clip-text text-transparent'
              : ''
          }`}
        >
          {word}
        </span>
      ))}
    </h1>
  );
}
