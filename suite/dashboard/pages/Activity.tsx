import { Approvals, History, Page, Section } from '@dashagent/dashboard';

export function Activity() {
  return (
    <Page title="Activity" description="What waits for your decision, and everything the studio ran, with undo for the last change.">
      <Section title="Waiting for you">
        <Approvals />
      </Section>
      <Section title="History">
        <History />
      </Section>
    </Page>
  );
}
