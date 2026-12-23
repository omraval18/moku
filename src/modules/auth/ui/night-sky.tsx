const stars = [
  [56, 14, 5],
  [8, 45, 4],
  [44, 34, 3],
  [67, 30, 4],
  [93, 42, 4],
  [27, 50, 3],
  [79, 50, 3],
] as const;

const star = "M0-10C1-2 2-1 10 0C2 1 1 2 0 10C-1 2-2 1-10 0C-2-1-1-2 0-10Z";

/** The sky behind the crew, in the flat colours of the brand art. */
export function NightSky() {
  return (
    <>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="absolute end-[7cqw] top-[7cqw] size-[17cqw]"
      >
        <circle cx="50" cy="50" r="48" fill="#ffe66b" />
        <circle cx="34" cy="36" r="9" fill="#f4cf3c" />
        <circle cx="64" cy="58" r="13" fill="#f4cf3c" />
        <circle cx="36" cy="70" r="5" fill="#f4cf3c" />
      </svg>
      {stars.map(([x, y, size], index) => (
        <svg
          key={`${x}-${y}`}
          viewBox="-10 -10 20 20"
          aria-hidden="true"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: `${size * 0.7}cqw`,
            animationDelay: `${index * 0.6}s`,
          }}
          className="absolute motion-safe:animate-twinkle"
        >
          <path d={star} fill="#fff" />
        </svg>
      ))}
    </>
  );
}
