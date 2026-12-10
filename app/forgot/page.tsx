import type { Metadata } from "next";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "忘记密码 | BC Salmon Map" };

export default function ForgotPage() {
  return <AuthForm mode="forgot" />;
}
