'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { rsvpControllerUnlockInvitationV1 } from '@/api/sdk';
import { Art } from '@/components/art';
import { FIELD_ICON } from '@/components/art-data';

/** "Code to open". Shows the API's own message under the box; on success the page asks again with the cookie. */
export function UnlockForm({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const code = input.current?.value.trim() ?? '';
    if (!code) {
      setError('Type the code from your invitation.');
      input.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const { response, error: err } = await rsvpControllerUnlockInvitationV1({ body: { invitationId, code } });
      if (response?.ok) {
        router.refresh();
        return;
      }
      setError((err as { message?: string } | undefined)?.message ?? 'Check the code and try again.');
    } catch {
      setError("We couldn't check the code. Check your connection and try again.");
    }
    setBusy(false);
    input.current?.focus();
  }

  return (
    <form className="unlock-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="f-code">Invitation code</label>
        <div className="with-ico">
          <Art markup={FIELD_ICON.key} />
          <input
            ref={input}
            className="input"
            id="f-code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ADIRE-GOLD-27"
            maxLength={40}
            aria-describedby={error ? 'err-code' : undefined}
            aria-invalid={error ? true : undefined}
          />
        </div>
      </div>
      {error && <p className="err" id="err-code" role="alert">{error}</p>}
      <button type="submit" className="btn" disabled={busy}>Open invitation</button>
    </form>
  );
}
