import type { Metadata } from "next";
import Link from "next/link";
import { MessagePanel, actionClass } from "@/components/states/message-panel";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MessagePanel title="This page does not exist.">
      <Link href="/" className={actionClass}>Back to overview</Link>
    </MessagePanel>
  );
}
