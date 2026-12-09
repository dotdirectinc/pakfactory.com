import { redirect } from "next/navigation";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export default function WorkspaceHomePage() {
  redirect(WORKSPACE_ROUTES.requests);
}
