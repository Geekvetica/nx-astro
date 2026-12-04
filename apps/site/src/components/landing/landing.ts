import { INSTALL_COMMANDS, type PackageManager } from './install-commands';
import { SCENARIOS } from './workspace-scenarios';

const status = document.querySelector<HTMLElement>('[role="status"]');

/** Clears first, so that the same message is announced again. */
function announce(message: string): void {
  if (!status) return;
  status.textContent = '';
  setTimeout(() => (status.textContent = message), 30);
}

function press(buttons: NodeListOf<HTMLElement>, pressed: HTMLElement): void {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button === pressed));
  }
}

const managerButtons = document.querySelectorAll<HTMLElement>(
  '[data-package-manager]',
);
for (const button of managerButtons) {
  button.addEventListener('click', () => {
    press(managerButtons, button);
    const manager = button.dataset['packageManager'] as PackageManager;
    for (const command of document.querySelectorAll('[data-install-command]')) {
      command.textContent = INSTALL_COMMANDS[manager];
    }
  });
}

const scenarioButtons =
  document.querySelectorAll<HTMLElement>('[data-scenario]');
for (const button of scenarioButtons) {
  button.addEventListener('click', () => {
    const scenario = SCENARIOS.find(
      ({ id }) => id === button.dataset['scenario'],
    );
    if (!scenario) return;
    press(scenarioButtons, button);
    for (const [name, [state, label]] of Object.entries(scenario.nodes)) {
      const node = document.querySelector<HTMLElement>(`[data-node="${name}"]`);
      if (!node) continue;
      node.dataset['state'] = state;
      const stateLabel = node.querySelector('[data-state-label]');
      if (stateLabel) stateLabel.textContent = label;
    }
    const note = document.querySelector('[data-workspace-note]');
    if (note) note.textContent = scenario.note;
    for (const terminal of document.querySelectorAll<HTMLElement>(
      '[data-terminal]',
    )) {
      terminal.hidden = terminal.dataset['terminal'] !== scenario.id;
    }
    announce(scenario.note);
  });
}

function copySource(button: HTMLElement): {
  text: string;
  element?: Element | null;
} {
  if (button.dataset['copy']) return { text: button.dataset['copy'] };
  const element = button
    .closest('[data-copy-source]')
    ?.querySelector('[data-copy-text]');
  return { text: element?.textContent ?? '', element };
}

for (const button of document.querySelectorAll<HTMLElement>('[data-copy]')) {
  button.addEventListener('click', async () => {
    const { text, element } = copySource(button);
    try {
      await navigator.clipboard.writeText(text);
      button.dataset['result'] = 'copied';
      announce('Copied to clipboard');
    } catch {
      button.dataset['result'] = 'blocked';
      const source = element ?? button.closest('.panel')?.querySelector('pre');
      if (source) getSelection()?.selectAllChildren(source);
      announce('Copying is blocked here. The text is selected: press Ctrl+C.');
    }
    setTimeout(() => delete button.dataset['result'], 2000);
  });
}
