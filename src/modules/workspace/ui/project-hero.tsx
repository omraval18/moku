import type { Project } from "@/modules/projects/contract";
import { ProjectAvatar } from "@/modules/projects/ui";
import { Notice } from "@/shared/ui/notice";

/** What a conversation shows before its first message. */
export function ProjectHero({ project }: { project: Project }) {
  return (
    <Notice
      media={
        <ProjectAvatar avatar={project.avatar} isAnimated className="size-24" />
      }
      title={`What should we fix in ${project.name}?`}
      description="Ask about the code, or describe a SonarQube issue to work on."
    />
  );
}
