import { LoginButton } from "@/components/login-button";
import { isLoginAway } from "@/lib/session";

// What visitors see on pages that need a login.
export async function LoginPrompt({ title, text }: { title: string; text: string }) {
  const isAway = await isLoginAway();
  return (
    <>
      <h1 className="text-[2rem] font-semibold tracking-tight">{title}</h1>
      <p className="mt-6 mb-6 text-xl font-semibold">
        {isAway ? "We can't reach your account right now. Please try again in a minute." : text}
      </p>
      {!isAway && <LoginButton />}
    </>
  );
}
