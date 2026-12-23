import type { Project } from "@/modules/projects/contract";
import { ProjectTile } from "@/modules/projects/ui";
import { PickIssuesButton } from "@/modules/sonar/ui";
import { Notice } from "@/shared/ui/notice";

/** What a conversation shows before its first message. */
export function ProjectHero({
  project,
  onFix,
}: {
  project: Project;
  onFix: (request: string) => void;
}) {
  return (
    <Notice
      media={<ProjectTile project={project} className="size-16" />}
      title={`What should we fix in ${project.name}?`}
      description="Ask about the code, or hand over what SonarQube found."
    >
      <PickIssuesButton projectId={project.id} onFix={onFix} />
    </Notice>
  );
}
