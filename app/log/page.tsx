import type { Metadata } from "next";
import CatchLog from "../CatchLog";

export const metadata: Metadata = {
  title: "我的渔获 | BC Salmon Map",
  description: "Your logged salmon. Sign in and the same account shows the log on every device.",
};

export default function LogPage() {
  return <CatchLog />;
}
