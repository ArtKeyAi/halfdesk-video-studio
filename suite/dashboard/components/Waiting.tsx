// The waiting gates of some kinds, as decision cards on the page where the decision is ("Ready to upload" on Videos,
// "Costs to approve" on the studio), or only one action's (`action`).
import { GateCard, Section, useApprovals, type GateKind } from '@halfdesk/dashboard';

export function Waiting({ kinds, title, description, action }: { kinds: GateKind[]; title: string; description?: string; action?: string }) {
  const gates = (useApprovals().data ?? []).flatMap((approval) => (approval.type === 'gate' && kinds.includes(approval.gate.spec.kind) && (!action || approval.gate.stepId.startsWith(`action:${action}#`)) ? [approval] : []));
  if (gates.length === 0) return null;
  return (
    <Section title={title} description={description} count={gates.length}>
      <div className="flex flex-col gap-3">
        {gates.map((approval) => (
          <GateCard key={approval.key} run={approval.run} gate={approval.gate} stepTitle={approval.stepTitle} />
        ))}
      </div>
    </Section>
  );
}

/** Whether a gate of these kinds waits: for the sidebar's waiting dot. */
export function useWaiting(kinds: GateKind[]): boolean {
  return (useApprovals().data ?? []).some((approval) => approval.type === 'gate' && kinds.includes(approval.gate.spec.kind));
}
