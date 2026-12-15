'use client';

import { useState } from 'react';

import { OtpInput } from '@/components/ui/OtpInput';

/**
 * A live `OtpInput` on `/design`. A client island because the typed digits
 * live in its parent; the rest of the page stays server-rendered.
 */
export function OtpInputDemo() {
  const [code, setCode] = useState('');
  return <OtpInput label="OTP" value={code} onChange={setCode} />;
}
