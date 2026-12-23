import { ProjectWorkspaceClient } from "@/presentation/components/layout/ProjectWorkspaceClient";

export default function ProjectRootPage() {
  return (
    <ProjectWorkspaceClient initialTab="Board" syncUrlOnTabChange={false} />
  );
}
