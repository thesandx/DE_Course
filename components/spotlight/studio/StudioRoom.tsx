import type { RoomId } from '@/types/spotlight';

import { BreathCoach } from './BreathCoach';
import { EssenceLadder } from './EssenceLadder';
import { HostDesk } from './HostDesk';
import { MicLab } from './MicLab';
import { ShadowStudio } from './ShadowStudio';
import { StressHunter } from './StressHunter';
import { TalkBuilder } from './TalkBuilder';
import { TopicRoulette } from './TopicRoulette';

export interface StudioRoomProps {
  id: RoomId;
  /** True when the learner already earned the room's win. */
  won: boolean;
  /** False when the server has no AI key: the AI coach and the AI guest hide. */
  aiEnabled: boolean;
}

/** A studio room, picked by its id. A lesson page and the room's own page both show it. */
export function StudioRoom({ id, won, aiEnabled }: StudioRoomProps) {
  switch (id) {
    case 'mic':
      return <MicLab won={won} aiEnabled={aiEnabled} />;
    case 'roulette':
      return <TopicRoulette won={won} />;
    case 'shadow':
      return <ShadowStudio won={won} />;
    case 'stress':
      return <StressHunter won={won} />;
    case 'ladder':
      return <EssenceLadder won={won} />;
    case 'build':
      return <TalkBuilder won={won} />;
    case 'host':
      return <HostDesk won={won} aiEnabled={aiEnabled} />;
    case 'breath':
      return <BreathCoach won={won} />;
  }
}
