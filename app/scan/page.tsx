import { claudeAvailable } from "@/lib/claudeAvailable";
import { ScanScreen } from "./ScanScreen";

/** Server page: decides from the server's env whether Claude AI is offered (read at build time). */
export default function ScanPage() {
  return <ScanScreen claudeAvailable={claudeAvailable(process.env)} />;
}
