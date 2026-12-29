"use client";

import * as React from "react";
import Image from "next/image";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

const CALM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Root motion wrapper using LazyMotion (domAnimation) to keep client JS small,
 * while respecting system prefers-reduced-motion settings.
 */
export function HomeMotionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/**
 * Staggered hero entrance for eyebrow, heading, body text, and CTA buttons.
 * Uses GPU-composited transform + partial opacity so content is never hidden.
 */
export function HeroEntranceItem({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ y: 18, opacity: 0.45 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, delay, ease: CALM_EASE }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Gentle vertical parallax for the hero photograph using next/image (priority, WebP/AVIF).
 */
export function HeroParallaxImage({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 36]);
  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    [1.06, prefersReduced ? 1.06 : 1.0]
  );

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[440px] w-full overflow-hidden bg-[#3B0F1E]"
    >
      <m.div
        style={{ y, scale }}
        className="relative h-full w-full will-change-transform"
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover object-center"
        />
      </m.div>
    </div>
  );
}

/**
 * One-time calm reveal for committee and gallery photos.
 * Never sets opacity: 0 so content is never hidden if animation fails.
 */
export function PhotoRevealCard({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ y: 18, opacity: 0.9 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: CALM_EASE }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Zoomable photo frame using next/image (lazy-loaded, responsive WebP/AVIF).
 * Uses CSS transform on hover so no extra JS animation listeners are needed.
 */
export function HoverZoomPhoto({
  src,
  alt,
  aspectClass,
  objectPosition = "object-center",
}: {
  src: string;
  alt: string;
  aspectClass: string;
  objectPosition?: string;
}) {
  return (
    <div
      className={`group relative ${aspectClass} w-full overflow-hidden rounded-2xl border border-border bg-[#EFEAE7]`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className={`object-cover ${objectPosition} transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    </div>
  );
}
