import { signIn } from "@/lib/auth";

export async function SignInButton() {
  await signIn("google", { redirectTo: "/" });
  return null;
}
