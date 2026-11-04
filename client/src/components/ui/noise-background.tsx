import React from "react";
import { motion } from "motion/react";
import { cn } from "../../lib/utils";

interface NoiseBackgroundProps {
  children?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  gradientColors?: string[];
  noiseIntensity?: number;
  speed?: number;
  animating?: boolean;
}

const NOISE_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`;

export const NoiseBackground = ({
  children,
  className,
  containerClassName,
  gradientColors = [
    "rgb(255, 100, 150)",
    "rgb(100, 150, 255)",
    "rgb(255, 200, 100)",
  ],
  noiseIntensity = 0.2,
  speed = 0.1,
  animating = true,
}: NoiseBackgroundProps) => {
  const duration = Math.max(2, 1 / Math.max(speed, 0.01));

  return (
    <div
      className={cn(
        "relative overflow-hidden p-[2px] rounded-full inline-flex items-center justify-center",
        containerClassName
      )}
    >
      <motion.div
        className="pointer-events-none absolute -inset-[100%] opacity-90 blur-md"
        style={{
          background: `conic-gradient(from 0deg, ${gradientColors.join(", ")}, ${gradientColors[0]})`,
        }}
        animate={animating ? { rotate: 360 } : undefined}
        transition={
          animating
            ? {
                duration,
                repeat: Infinity,
                ease: "linear",
              }
            : undefined
        }
      />
      <div
        className="pointer-events-none absolute inset-0 mix-blend-overlay"
        style={{
          backgroundImage: NOISE_SVG,
          opacity: noiseIntensity,
        }}
      />
      <div className={cn("relative z-10", className)}>{children}</div>
    </div>
  );
};

export default NoiseBackground;

