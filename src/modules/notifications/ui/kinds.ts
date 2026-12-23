import {
  CircleAlertIcon,
  GitPullRequestArrowIcon,
  type LucideIcon,
  MessageCircleIcon,
  MoonStarIcon,
  OctagonPauseIcon,
  RotateCcwIcon,
} from "lucide-react";
import type { Notification, NotificationKind } from "../contract";

type Look = { Icon: LucideIcon; tone: string; action: string };

const tones = {
  calm: "bg-status-blue-background text-status-blue-text",
  good: "bg-status-lime-background text-status-lime-text",
  urgent: "bg-status-orange-background text-status-orange-text",
};
const open = "Open conversation";
const looks: Record<NotificationKind, Look> = {
  reply: { Icon: MessageCircleIcon, tone: tones.calm, action: open },
  reply_failed: { Icon: RotateCcwIcon, tone: tones.urgent, action: open },
  job_ready: {
    Icon: GitPullRequestArrowIcon,
    tone: tones.good,
    action: "Review PR",
  },
  job_needs_you: {
    Icon: CircleAlertIcon,
    tone: tones.urgent,
    action: "Ask the crew",
  },
  night_ended: { Icon: MoonStarIcon, tone: tones.good, action: "See the PRs" },
  night_stopped: {
    Icon: OctagonPauseIcon,
    tone: tones.urgent,
    action: "Ask the crew",
  },
};

export const isExternal = ({ href }: Notification) => !href.startsWith("/");

/** Its colour and icon, and what a click on it does. */
export function lookOf(item: Notification): Look {
  const look = looks[item.kind];
  const isAsk = item.kind === "job_needs_you" || item.kind === "night_stopped";
  if (!isAsk || !isExternal(item)) return look;
  return { ...look, action: "Open on GitHub" };
}
