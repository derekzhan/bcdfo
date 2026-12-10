import type { Metadata } from "next";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "注册 | BC Salmon Map" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
