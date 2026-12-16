import { createFileRoute } from "@tanstack/react-router";
import { ManualApp } from "@/manual/ManualApp";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <ManualApp />;
}
