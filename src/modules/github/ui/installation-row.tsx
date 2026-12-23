import { ExternalLinkIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Art } from "@/shared/ui/art";
import type { Installation } from "../contract";

export function InstallationRow({
  installation: { login, avatarUrl, repos, manageUrl },
}: {
  installation: Installation;
}) {
  return (
    <li className="flex items-center gap-3 border-separator-border border-b py-3 last:border-b-0 last:pb-0">
      <Art src={avatarUrl} className="size-8 rounded-full" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-medium text-text-primary">{login}</p>
        <p className="text-body-2-regular text-text-secondary">
          {repos === "all" ? "Every repo" : "Selected repos"}
        </p>
      </div>
      <a
        href={manageUrl}
        className={buttonVariants({ variant: "ghost" })}
        aria-label={`Change the repos of ${login} on GitHub`}
      >
        Change repos
        <ExternalLinkIcon />
      </a>
    </li>
  );
}
