"use client";

import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react";

export function SignInButton() {
  return (
    <Button
      variant="default"
      size="sm"
      onClick={() => signIn("google", { redirectTo: "/links" })}
    >
      Sign In
    </Button>
  );
}
