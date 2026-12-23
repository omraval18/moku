"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Art } from "@/shared/ui/art";
import { Crew } from "./crew";
import { NightSky } from "./night-sky";
import { ReactionContext } from "./reaction";
import { useReaction } from "./use-reaction";

/** The form on one side, the night crew on the other. Stays while switching. */
export function AuthShell({ children }: { children: ReactNode }) {
  const { reaction, react } = useReaction();
  const sceneRef = useRef<HTMLDivElement>(null);
  const isWatching = reaction === "idle";

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const look = (x: number, y: number) => {
      scene.style.setProperty("--look-x", `${x}px`);
      scene.style.setProperty("--look-y", `${y}px`);
    };
    // Towards the form: beside the crew on a wide screen, below it on a phone.
    const box = scene.getBoundingClientRect();
    const isBeside = box.left > 0 && box.width < window.innerWidth * 0.8;
    if (!isWatching) return isBeside ? look(-7, 1) : look(0, 6);

    const follow = ({ clientX, clientY }: PointerEvent) => {
      const { left, top, width, height } = scene.getBoundingClientRect();
      const x = (clientX - left - width / 2) / window.innerWidth;
      const y = (clientY - top - height * 0.7) / window.innerHeight;
      look(clamp(x * 14), clamp(y * 14));
    };
    look(0, 0);
    if (!window.matchMedia("(pointer: fine)").matches) return;
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [isWatching]);

  return (
    <ReactionContext value={react}>
      <div className="flex min-h-svh flex-col bg-background-full p-2 lg:h-svh lg:flex-row">
        <main className="order-2 flex flex-1 flex-col px-4 lg:order-1 lg:overflow-y-auto">
          <div className="flex items-center gap-2.5 py-3 max-lg:hidden">
            <Art src="/brand/logo-head.svg" className="size-8 rounded-xl" />
            <span className="text-headline-semibold">Moku</span>
          </div>
          <div className="m-auto w-full max-w-96 py-8 lg:pb-16">{children}</div>
        </main>
        <div
          ref={sceneRef}
          className="@container relative order-1 h-52 shrink-0 overflow-hidden rounded-3xl bg-[#5b48e0] lg:order-2 lg:h-auto lg:w-[52%]"
        >
          <NightSky />
          <p className="absolute start-6 top-5 text-title-2-semibold text-white lg:start-10 lg:top-10 lg:text-[clamp(2.5rem,8.5cqw,5rem)] lg:leading-none lg:font-semibold lg:tracking-tight">
            You sleep.
            <br />
            Moku fixes.
          </p>
          <Crew reaction={reaction} />
        </div>
      </div>
    </ReactionContext>
  );
}

const clamp = (value: number) => Math.max(-7, Math.min(7, value));
