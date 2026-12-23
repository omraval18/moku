import { LogoTile } from "@/modules/github/ui";

const connectors = [
  ["linear", "Linear", "Turn issues into jobs for the night"],
  ["slack", "Slack", "Get the morning report in a channel"],
  ["gitlab", "GitLab", "Work on GitLab repos"],
  ["sentry", "Sentry", "Start with the errors users hit"],
  ["notion", "Notion", "Give agents your team's docs"],
  ["discord", "Discord", "Hear when a PR is ready"],
];

/** Shown so people know what is planned. None of these does anything yet. */
export function ComingSoon() {
  return (
    <section aria-labelledby="soon" className="flex flex-col gap-3">
      <h3 id="soon" className="text-body-medium text-text-secondary">
        Coming soon
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {connectors.map(([logo, name, purpose]) => (
          <li
            key={logo}
            className="flex items-center gap-3 rounded-2xl border border-separator-border p-3"
          >
            <LogoTile name={logo} />
            <span className="min-w-0">
              <span className="block text-body-medium text-text-primary">
                {name}
              </span>
              <span className="block text-body-2-regular text-text-secondary">
                {purpose}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
