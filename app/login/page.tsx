import type { Metadata } from "next";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "登录 | BC Salmon Map" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
