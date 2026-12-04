"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Gamepad2, Zap } from "lucide-react";
import type { hero } from "@/lib/defaults";
type Banner = Omit<typeof hero, "image"> & { image: string | null };
export function Hero({
  banners,
  member,
}: {
  banners: Banner[];
  member: boolean;
}) {
  const [index, set] = useState(0),
    reduce = useReducedMotion(),
    b = banners[index] ?? banners[0];
  if (!b) return null;

  const words = b.headline.trim().split(/\s+/),
    last = words.pop();

  return (
    <section className="hero" aria-label={b.headline}>
      {b.image && (
        <Image
          key={b.image}
          src={b.image}
          alt=""
          fill
          priority
          sizes="(max-width: 1400px) 100vw, 1344px"
          unoptimized={!b.image.startsWith("/")}
          className="hero-art"
        />
      )}
      <div className="hero-shade" />

      <motion.div
        key={b.headline}
        className="hero-copy"
        initial={reduce ? false : { opacity: 0.92, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <span className="hero-label">
          <i />
          {b.label}
        </span>
        <h1>
          {words.join(" ")}{" "}
          <em>
            {last}
            <span className="hero-period">.</span>
          </em>
        </h1>
        <p>{b.description}</p>
        <div className="hero-buttons">
          <Link
            className="button primary"
            href={
              member && b.primaryHref === "/register"
                ? "/dashboard"
                : b.primaryHref
            }
          >
            <Zap size={16} fill="currentColor" />
            {member && b.primaryHref === "/register"
              ? "My Dashboard"
              : b.primaryLabel}
          </Link>
          <Link className="button hero-secondary" href={b.secondaryHref}>
            <Gamepad2 size={18} />
            {b.secondaryLabel}
          </Link>
        </div>
      </motion.div>

      {banners.length > 1 && (
        <div className="hero-controls">
          <button
            aria-label="Previous banner"
            onClick={() => set((index + banners.length - 1) % banners.length)}
          >
            <ChevronLeft size={16} />
          </button>
          {index + 1} / {banners.length}
          <button
            aria-label="Next banner"
            onClick={() => set((index + 1) % banners.length)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      <span className="hero-stripes" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </section>
  );
}
