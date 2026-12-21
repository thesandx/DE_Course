import { AgentLoopSim } from '@/components/agents/sims/AgentLoopSim';
import { RefundSim } from '@/components/agents/sims/RefundSim';
import { RetrySim } from '@/components/agents/sims/RetrySim';
import { RouterSim } from '@/components/agents/sims/RouterSim';
import { ScopesSim } from '@/components/agents/sims/ScopesSim';
import { ShieldSim } from '@/components/agents/sims/ShieldSim';
import { TrajectorySim } from '@/components/agents/sims/TrajectorySim';
import type { AgentSimId } from '@/types/agents';

const SIMULATORS: Readonly<Record<AgentSimId, () => React.ReactNode>> = {
  loop: AgentLoopSim,
  router: RouterSim,
  scopes: ScopesSim,
  refund: RefundSim,
  shield: ShieldSim,
  retry: RetrySim,
  trajectory: TrajectorySim,
};

export interface SimulatorProps {
  id: AgentSimId;
}

/** The interactive model of a lesson, picked by the `sim` field of the lesson. */
export function Simulator({ id }: SimulatorProps) {
  const Component = SIMULATORS[id];
  return <Component />;
}
