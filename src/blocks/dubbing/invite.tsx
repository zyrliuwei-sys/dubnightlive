import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { otherRole, type Clip, type RoleId } from '@/features/dubbing/clips';
import { answerDuet, createDuet } from '@/features/dubbing/duet';
import type { Rewrites } from '@/features/dubbing/rewrites';
import type { Studio } from '@/features/dubbing/use-studio';
import { Check, Copy, Link2, Loader2, Send, Share2 } from 'lucide-react';

import { m } from '@/paraglide/messages.js';
import { BIG } from '@/components/page-shell';
import { Button } from '@/components/ui/button';

import { ActionBar } from './action-bar';

/** The first half is done: put it online and get a link for the friend. */
export function Invite({
  clip,
  studio,
  role,
  lines,
}: {
  clip: Clip;
  studio: Studio;
  role: RoleId;
  lines: Rewrites;
}) {
  const make = useMutation({
    mutationFn: async () =>
      createDuet({ clip, role, lines, voice: await studio.encodeTake() }),
    onSuccess: () => studio.markSaved(),
  });
  const theirs = clip.roles[otherRole(role)];
  if (make.data)
    return (
      <div className="mt-5">
        <p role="status" className="text-lg font-bold">
          {m['dub.duet.link_ready']({ theirs })}
        </p>
        <LinkBox id={make.data} />
        <p className="mt-4 max-w-[34rem] text-base">
          {m['dub.duet.link_next']()}
        </p>
      </div>
    );
  return (
    <>
      <p className="mt-4 max-w-[34rem] text-base">
        {m['dub.duet.upload_note']({ theirs })}
      </p>
      {make.isError && (
        <p role="alert" className="border-pen mt-4 border-2 p-4 text-base">
          {m['dub.duet.upload_failed']()} {make.error.message}
        </p>
      )}
      <ActionBar>
        <Button
          className={`${BIG} flex-1`}
          disabled={make.isPending}
          onClick={() => make.mutate()}
        >
          {make.isPending ? <Loader2 className="animate-spin" /> : <Link2 />}
          {make.isPending
            ? m['dub.duet.uploading']()
            : m['dub.duet.get_link']()}
        </Button>
      </ActionBar>
    </>
  );
}

/** The second half is done: put it online too, so both can have the video. */
export function SendBack({
  id,
  studio,
  onSent,
}: {
  id: string;
  studio: Studio;
  onSent: () => void;
}) {
  const send = useMutation({
    mutationFn: async () => answerDuet(id, await studio.encodeTake()),
    onSuccess: () => {
      studio.markSaved();
      onSent();
    },
  });
  return (
    <div className="mt-4 mb-4">
      <p className="max-w-[34rem] text-base">{m['dub.duet.send_note']()}</p>
      {send.isError && (
        <p role="alert" className="border-pen mt-4 border-2 p-4 text-base">
          {m['dub.duet.upload_failed']()} {send.error.message}
        </p>
      )}
      <Button
        className={`${BIG} mt-4 w-full sm:w-auto`}
        disabled={send.isPending}
        onClick={() => send.mutate()}
      >
        {send.isPending ? <Loader2 className="animate-spin" /> : <Send />}
        {send.isPending ? m['dub.duet.uploading']() : m['dub.duet.send']()}
      </Button>
    </div>
  );
}

/** The invite link, with the quickest way to pass it on. */
export function LinkBox({ id }: { id: string }) {
  const [url, setUrl] = useState('');
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setUrl(`${window.location.origin}/duet/${id}`);
    setSharing(typeof navigator.share === 'function');
  }, [id]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The address is on screen and selected on focus.
    }
  };
  return (
    <div className="mt-3 max-w-[34rem]">
      <input
        readOnly
        value={url}
        aria-label={m['dub.duet.link']()}
        onFocus={(e) => e.currentTarget.select()}
        className="border-foreground focus-visible:outline-ring h-12 w-full border-2 bg-transparent px-3 text-base outline-none focus-visible:outline-3"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button className={BIG} onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? m['dub.duet.copied']() : m['dub.duet.copy']()}
        </Button>
        {sharing && (
          <Button
            variant="outline"
            className={BIG}
            onClick={() =>
              void navigator
                .share({ title: m['dub.duet.share_title'](), url })
                .catch(() => {})
            }
          >
            <Share2 />
            {m['dub.studio.share']()}
          </Button>
        )}
      </div>
    </div>
  );
}
