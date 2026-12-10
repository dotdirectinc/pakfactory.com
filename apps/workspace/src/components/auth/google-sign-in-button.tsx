import { Button } from "@pakfactory/ui/components/button";
import { startGoogleSignInAction } from "@/lib/auth/google-sign-in-actions";

/** "Continue with Google": a plain form posting to the server action, which redirects to Google. */
export function GoogleSignInButton({ label, next }: { label: string; next?: string }) {
  return (
    <form action={startGoogleSignInAction}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Button type="submit" variant="outline" className="w-full">
        {label}
      </Button>
    </form>
  );
}
