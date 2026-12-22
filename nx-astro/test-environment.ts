import { TestEnvironment as NodeEnvironment } from 'jest-environment-node';

/** The parts of the Jest Circus event and state used here. */
type Event = { name: string };
type State = { rootDescribeBlock: { hooks: { type: string }[] } };

/**
 * Runs the `afterAll` of `test-setup.ts` after those of the spec file, so that
 * it also checks their reads. Jest runs them in the order of their definition,
 * and the setup file defines its own first.
 */
export default class TestEnvironment extends NodeEnvironment {
  handleTestEvent({ name }: Event, { rootDescribeBlock }: State): void {
    if (name !== 'run_start') return;
    const { hooks } = rootDescribeBlock;
    const first = hooks.findIndex(({ type }) => type === 'afterAll');
    hooks.push(...hooks.splice(first, 1));
  }
}
