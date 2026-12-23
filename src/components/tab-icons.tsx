import type { SVGProps } from "react";

/** A plain house outline: a pitched roof and four walls, no door, no chimney. Matches the line weight of the other tab icons. */
export function HomeOutlineIcon({ strokeWidth = 2, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 11.2 12 3.8l9 7.4" />
      <path d="M5.5 9.7V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.7" />
    </svg>
  );
}
