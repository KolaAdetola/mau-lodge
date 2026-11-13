"use client";

import SplitText from "@/components/bits/SplitText";

/** Section heading that reveals word by word from behind a mask as it scrolls into view. */
export function RevealHeading({
  text,
  className = "h2",
  tag = "h2",
}: {
  text: string;
  className?: string;
  tag?: "h2" | "h3";
}) {
  return (
    <SplitText
      text={text}
      tag={tag}
      className={className}
      splitType="words"
      mask
      from={{ yPercent: 110 }}
      to={{ yPercent: 0 }}
      ease="expo.out"
      duration={1.1}
      delay={60}
      threshold={0.15}
      rootMargin="-40px"
      textAlign="inherit"
    />
  );
}
