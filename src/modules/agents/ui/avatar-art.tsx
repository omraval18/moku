import type { ReactNode } from "react";
import type { AgentAvatar } from "../contract";

// Taken from `public/characters/moods`: one body per shape, one face per mood.

type Body = { art: ReactNode; face: string };

export const bodies: Record<AgentAvatar["shape"], Body> = {
  bloom: {
    face: "translate(50 45) scale(1) translate(-50 -45)",
    art: (
      <>
        <g fill="currentColor">
          <circle cx="50.0" cy="25.0" r="21" />
          <circle cx="73.8" cy="42.3" r="21" />
          <circle cx="64.7" cy="70.2" r="21" />
          <circle cx="35.3" cy="70.2" r="21" />
          <circle cx="26.2" cy="42.3" r="21" />
          <circle cx="50.0" cy="50.0" r="26" />
        </g>
      </>
    ),
  },
  clerk: {
    face: "translate(50 39) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M12 14H88V48a38 38 0 0 1-76 0Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  deps: {
    face: "translate(50 45) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M50 9L86 29.500V70.500L50 91L14 70.500V29.500Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  docs: {
    face: "translate(48 51) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M18 12H62L82 32V88H18Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        <path
          d="M64 6V30H88"
          fill="none"
          stroke="#0B0B0B"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  fixer: {
    face: "translate(50 55) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M12 88V34a19 19 0 0 1 38 0a19 19 0 0 1 38 0V88Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  guard: {
    face: "translate(50 41) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M50 9L87 23V50C87 72 70 86 50 92C30 86 13 72 13 50V23Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  judge: {
    face: "translate(50 49) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M10 84V50a40 40 0 0 1 80 0V84Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  nap: {
    face: "translate(50 49) scale(1) translate(-50 -45)",
    art: (
      <>
        <g fill="currentColor">
          <circle cx="28.0" cy="62.0" r="24" />
          <circle cx="72.0" cy="62.0" r="24" />
          <circle cx="50.0" cy="42.0" r="30" />
          <circle cx="50.0" cy="66.0" r="22" />
        </g>
      </>
    ),
  },
  oops: {
    face: "translate(50 45) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M50.0 6.0L62.6 23.9L84.4 22.6L78.3 43.5L92.9 59.8L72.7 68.1L69.1 89.6L50.0 79.0L30.9 89.6L27.3 68.1L7.1 59.8L21.7 43.5L15.6 22.6L37.4 23.9Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  scout: {
    face: "translate(50 45) scale(0.8) translate(-50 -45)",
    art: (
      <>
        <path
          d="M27 34a23 23 0 0 1 46 0V66a23 23 0 0 1-46 0Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  spooky: {
    face: "translate(50 41) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M12 88V48a38 38 0 0 1 76 0V88L75 77L62.500 88L50 77L37.500 88L25 77Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  tester: {
    face: "translate(50 45) scale(1) translate(-50 -45)",
    art: (
      <>
        <path
          d="M50.0 7.0L61.6 18.1L77.6 17.1L79.4 33.0L92.3 42.5L83.5 55.9L87.2 71.5L71.9 76.0L64.7 90.4L50.0 84.0L35.3 90.4L28.1 76.0L12.8 71.5L16.5 55.9L7.7 42.5L20.6 33.0L22.4 17.1L38.4 18.1Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      </>
    ),
  },
};

export const faces: Record<AgentAvatar["mood"], ReactNode> = {
  neutral: (
    <>
      <circle cx="36" cy="45" r="6.5" fill="#0B0B0B" />
      <circle cx="64" cy="45" r="6.5" fill="#0B0B0B" />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M42 58a8 8 0 0 0 16 0"
      />
    </>
  ),
  happy: (
    <>
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M28 47q8-10 16 0M56 47q8-10 16 0"
      />
      <path d="M37 56H63a13 13 0 0 1-26 0Z" fill="#0B0B0B" />
    </>
  ),
  wink: (
    <>
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M28 47q8-10 16 0"
      />
      <circle cx="64" cy="44" r="6.5" fill="#0B0B0B" />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M40 60q9 9 17-1"
      />
    </>
  ),
  cool: (
    <>
      <path
        d="M23 36H77V42a11 11 0 0 1-22 3L54 42H46L45 45a11 11 0 0 1-22-3Z"
        fill="#0B0B0B"
      />
      <path
        d="M30 41l5-3M60 41l5-3"
        stroke="#fff"
        strokeWidth="3.50"
        strokeLinecap="round"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M42 62q10 5 17-4"
      />
    </>
  ),
  love: (
    <>
      <path
        d="M35 53C22 44 26 34 35 40C44 34 48 44 35 53ZM65 53C52 44 56 34 65 40C74 34 78 44 65 53Z"
        fill="#0B0B0B"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M41 60a9 8 0 0 0 18 0"
      />
    </>
  ),
  wow: (
    <>
      <g fill="#fff" stroke="#0B0B0B" strokeWidth="5.00">
        <circle cx="35" cy="42" r="9" />
        <circle cx="65" cy="42" r="9" />
      </g>
      <circle cx="35" cy="42" r="3.5" fill="#0B0B0B" />
      <circle cx="65" cy="42" r="3.5" fill="#0B0B0B" />
      <ellipse cx="50" cy="64" rx="5.500" ry="7.500" fill="#0B0B0B" />
    </>
  ),
  tongue: (
    <>
      <circle cx="36" cy="45" r="6.5" fill="#0B0B0B" />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M70 38l-12 7l12 7"
      />
      <path
        d="M48 59v7a5.500 5.500 0 0 0 11 0v-7Z"
        fill="#FF3F6C"
        stroke="#0B0B0B"
        strokeWidth="4.00"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M39 58q11 4 22 0"
      />
    </>
  ),
  sleepy: (
    <>
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M28 44q8 8 16 0M56 44q8 8 16 0"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="5.00"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M46 60a4 4 0 0 0 8 0"
      />
    </>
  ),
  sus: (
    <>
      <path
        d="M32 42h12a6 6 0 0 1-12 0ZM60 42h12a6 6 0 0 1-12 0Z"
        fill="#0B0B0B"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M27 41h18M55 41h18"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M43 62l14-4"
      />
    </>
  ),
  angry: (
    <>
      <circle cx="37" cy="47" r="6.5" fill="#0B0B0B" />
      <circle cx="63" cy="47" r="6.5" fill="#0B0B0B" />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M27 32l15 7M73 32l-15 7"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M41 65q9-9 18 0"
      />
    </>
  ),
  sad: (
    <>
      <circle cx="36" cy="47" r="6.5" fill="#0B0B0B" />
      <circle cx="64" cy="47" r="6.5" fill="#0B0B0B" />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="5.00"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M28 37l13-6M72 37l-13-6"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="6.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M42 65a8 7 0 0 1 16 0"
      />
      <path
        d="M71 53q-7 10 0 13q7-3 0-13Z"
        fill="#7FDBFF"
        stroke="#0B0B0B"
        strokeWidth="3.00"
      />
    </>
  ),
  dizzy: (
    <>
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="5.50"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M31 40l10 10M41 40l-10 10M59 40l10 10M69 40l-10 10"
      />
      <path
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="5.00"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M39 63l5.500-4l5.500 4l5.500-4l5.500 4"
      />
    </>
  ),
};
