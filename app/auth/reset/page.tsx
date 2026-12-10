import type { Metadata } from "next";
import AuthForm from "../../AuthForm";

export const metadata: Metadata = { title: "设置新密码 | BC Salmon Map" };

export default function ResetPage() {
  return <AuthForm mode="reset" />;
}
