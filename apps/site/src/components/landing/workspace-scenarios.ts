export type NodeState = 'run' | 'cache' | 'skip' | 'idle' | 'changed';
type NodeName = 'marketing' | 'docs' | 'ui';

export interface Scenario {
  id: 'none' | 'docs' | 'ui';
  choice: string;
  nodes: Record<NodeName, [state: NodeState, label: string]>;
  note: string;
  terminal: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'none',
    choice: 'nothing',
    nodes: {
      marketing: ['cache', 'from cache'],
      docs: ['cache', 'from cache'],
      ui: ['idle', 'unchanged'],
    },
    note: 'Nothing changed since the last build. Both builds are restored from the Nx cache and Astro does not run.',
    terminal: `$ nx run-many -t build

✔  nx run marketing:build  [existing outputs match the cache, left as is]
✔  nx run docs:build  [existing outputs match the cache, left as is]

 NX   Successfully ran target build for 2 projects

Nx read the output from the cache instead of running the command for 2 out of 2 tasks.`,
  },
  {
    id: 'docs',
    choice: 'apps/docs',
    nodes: {
      marketing: ['skip', 'not affected'],
      docs: ['run', 'build runs'],
      ui: ['idle', 'unchanged'],
    },
    note: 'Only apps/docs changed. marketing is not affected, so nx affected leaves its build out.',
    terminal: `$ nx affected -t build

✔  nx run docs:build

 NX   Successfully ran target build for project docs`,
  },
  {
    id: 'ui',
    choice: 'libs/ui',
    nodes: {
      marketing: ['run', 'build runs'],
      docs: ['run', 'build runs'],
      ui: ['changed', 'changed'],
    },
    note: 'libs/ui changed. Both apps are affected because their .astro pages import it, so both builds run again.',
    terminal: `$ nx affected -t build

✔  nx run marketing:build
✔  nx run docs:build

 NX   Successfully ran target build for 2 projects`,
  },
];

/** The scenario shown first, and the only one without JavaScript. */
export const INITIAL_SCENARIO = SCENARIOS[2];
