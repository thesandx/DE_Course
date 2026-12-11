'use client';

import Link from 'next/link';
import { useState } from 'react';

import { SimVerdict } from '@/components/k8s/sims/SimFrame';
import { PausedScript } from '@/components/spotlight/PausedScript';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useSpeech } from '@/hooks/useSpeech';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom, roomHref } from '@/lib/course/spotlight/rooms';
import { formatClock } from '@/lib/course/spotlight/studio/analyse';
import {
  buildScript,
  getTemplate,
  isOwnScript,
  speakable,
  TEMPLATES,
} from '@/lib/course/spotlight/studio/builder';
import { MY_SCRIPT_KEY, scriptLines } from '@/lib/course/spotlight/studio/shadow';

import { StudioFrame, WinLine } from './StudioFrame';

export interface TalkBuilderProps {
  won: boolean;
}

const ROOM = getRoom('build');
const BUILDER_KEY = 'spotlight.builder';

/** The values of every structure, by structure id, and the structure last used. */
interface BuilderStore {
  current: string;
  values: Record<string, Record<string, string>>;
}

const EMPTY_STORE: BuilderStore = { current: 'www', values: {} };

function parseStore(value: unknown): BuilderStore | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const current =
    'current' in value && typeof value.current === 'string' && getTemplate(value.current)
      ? value.current
      : 'www';
  const values: Record<string, Record<string, string>> = {};
  if ('values' in value && typeof value.values === 'object' && value.values !== null) {
    for (const [id, fields] of Object.entries(value.values)) {
      if (typeof fields !== 'object' || fields === null) continue;
      values[id] = Object.fromEntries(
        Object.entries(fields).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      );
    }
  }
  return { current, values };
}

function parseLines(value: unknown): string[] | undefined {
  return Array.isArray(value)
    ? value.filter((line): line is string => typeof line === 'string')
    : undefined;
}

const NO_LINES: string[] = [];

/** The Talk Builder: pick a structure, fill in the blanks, and get a paced script. */
export function TalkBuilder({ won: alreadyWon }: TalkBuilderProps) {
  const speech = useSpeech();
  const win = useStudioWin(ROOM?.win.id ?? 'build-own', alreadyWon);
  const [store, setStore] = useStoredValue(BUILDER_KEY, parseStore, EMPTY_STORE);
  const [, setMyScript] = useStoredValue(MY_SCRIPT_KEY, parseLines, NO_LINES);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const template = getTemplate(store.current) ?? TEMPLATES[0];
  if (template === undefined) return null;
  const values = store.values[template.id] ?? {};
  const built = buildScript(template, values);
  const complete = built.filled === template.fields.length;

  function setValues(next: Record<string, string>): void {
    if (template === undefined) return;
    setStore({ ...store, values: { ...store.values, [template.id]: next } });
    setSent(false);
    const after = buildScript(template, next);
    if (isOwnScript(template, after)) win.claim();
  }

  return (
    <StudioFrame
      title="Talk Builder"
      intro="Pick a structure, fill in the blanks in plain words, and get a script with pause marks, ready to rehearse. Your answers stay in this browser."
    >
      <Select
        label="Structure"
        value={template.id}
        hint={`Use it for: ${template.use}`}
        onChange={(event) => setStore({ ...store, current: event.target.value })}
        options={TEMPLATES.map((item) => ({ value: item.id, label: item.name }))}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {template.fields.map((field) => (
          <Input
            key={`${template.id}-${field.key}`}
            label={field.label}
            hint={field.hint}
            value={values[field.key] ?? ''}
            placeholder={`e.g. ${field.example}`}
            onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          onClick={() =>
            setValues(
              Object.fromEntries(template.fields.map((field) => [field.key, field.example])),
            )
          }
        >
          Fill with an example
        </Button>
        <Button variant="quiet" onClick={() => setValues({})}>
          Clear
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-heading">
          Your script{' '}
          <span className="text-small text-ink-soft font-normal">
            {built.words} words · about {formatClock(built.seconds)} at 130 wpm
          </span>
        </h3>
        <PausedScript text={built.script} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => {
            void navigator.clipboard
              ?.writeText(built.script)
              .then(() => setCopied(true))
              .catch(() => setCopied(false));
          }}
        >
          {copied ? 'Copied' : 'Copy script'}
        </Button>
        {speech.supported && (
          <Button variant="secondary" onClick={() => speech.speak(speakable(built.script), 0.9)}>
            Hear it
          </Button>
        )}
        <Button
          variant="secondary"
          disabled={scriptLines(built.script).length === 0}
          onClick={() => {
            setMyScript(scriptLines(built.script));
            setSent(true);
          }}
        >
          Send to the Shadowing Studio
        </Button>
        {sent && (
          <Link href={roomHref('shadow')} className={buttonStyles({ variant: 'quiet' })}>
            Open the Shadowing Studio
          </Link>
        )}
      </div>
      {complete ? (
        <SimVerdict
          tone="ok"
          headline="Ready to rehearse"
          text={
            'Read it aloud twice, pausing at every bar. Then put the script away and say it from memory.' +
            (isOwnScript(template, built)
              ? ''
              : ' Swap the examples for your own words to earn the studio win.')
          }
        />
      ) : (
        <SimVerdict
          tone={built.filled > 0 ? 'meh' : 'no'}
          headline={`${built.filled} of ${template.fields.length} filled`}
          text="Short, plain answers work best. The brackets show what is missing."
        />
      )}
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
