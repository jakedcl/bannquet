'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { signInWithPassword } from '@/app/sign-in/actions';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useHardRedirect } from '@/components/auth/use-hard-redirect';
import { PasswordField } from '@/components/auth/PasswordField';

export function SignInForm({ next = '' }: { next?: string }) {
  const [state, action] = useActionState(signInWithPassword, null);
  useHardRedirect(state?.redirectTo);

  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <label className="block space-y-1">
        <span className="text-sm font-bold">Email or username</span>
        <input
          type="text"
          name="login"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          className="w-full"
        />
      </label>
      <PasswordField name="password" label="Password" autoComplete="current-password" />
      {state?.error ? <p className="text-sm font-bold text-danger">{state.error}</p> : null}
      <SubmitButton kind="green" pendingLabel="Signing in…">Sign in</SubmitButton>
      <div className="flex flex-wrap gap-x-5 border-t border-hairline pt-2 text-sm">
        <Link href={next ? `/sign-up?next=${encodeURIComponent(next)}` : '/sign-up'} className="inline-flex min-h-11 items-center font-bold underline">
          Make an account
        </Link>
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center underline">
          Forgot your password?
        </Link>
      </div>
    </form>
  );
}
