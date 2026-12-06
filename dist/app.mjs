import { analyze, samples } from './scanner.mjs';
import { redact, deepScan } from './cloud.mjs';

const icons = {
  shield: '<path d="M12 2c3 2.5 6 3.5 9 4v5c0 5-3.5 9-9 11-5.5-2-9-6-9-11V6c3-.5 6-1.5 9-4Z"/><path d="m9 12 2 2 4-4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  book: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
  message: '<path d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-4-.9L3 21l1.4-4.9A9 9 0 1 1 21 11.5Z"/>',
  link: '<path d="m10 13 4-4m-6 7-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 0 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 0)"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>',
  bars: '<path d="M4 20v-7m8 7V8m8 12V3"/>',
  spark: '<path d="M10 4c0 5 3 8 8 8-5 0-8 3-8 8 0-5-3-8-8-8 5 0 8-3 8-8Zm9-2v6m-3-3h6"/>',
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}
function paintIcons(root) {
  root.querySelectorAll('[data-icon]').forEach(element => {
    element.innerHTML = icon(element.dataset.icon);
  });
}
paintIcons(document);
const input = document.querySelector('#content');
const error = document.querySelector('#error');
const report = document.querySelector('#report');
const modes = document.querySelectorAll('[data-mode]');
const placeholders = {
  message: input.placeholder,
  website: 'Paste a website address (e.g., https://example.org/account)…',
  email: 'Paste the sender, subject, and body of the suspicious email…',
};
const drafts = { message: '', website: '', email: '' };
let mode = 'message';
const deep = document.querySelector('#deep');
const cloudInput = document.querySelector('#cloud-content');
const cloudReport = document.querySelector('#cloud-report');
const cloudButton = document.querySelector('#run-cloud');
let cloudEnabled = false;
let scanVersion = 0;

fetch('./api/capabilities').then(response => response.ok && response.json())
  .then(config => { cloudEnabled = config?.cloud === true; }).catch(() => {});


function reset() {
  scanVersion++;
  deep.hidden = true;
  deep.open = false;
  cloudInput.value = '';
  cloudReport.replaceChildren();
  error.hidden = true;
  input.removeAttribute('aria-invalid');
  report.replaceChildren(document.querySelector('#empty').content.cloneNode(true));
  paintIcons(report);
}

function selectMode(next) {
  drafts[mode] = input.value;
  mode = next;
  input.value = drafts[mode];
  input.placeholder = placeholders[mode];
  modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  reset();
}

modes.forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
input.addEventListener('input', reset);
for (const [label, type, value] of samples) {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = icon(type === 'website' ? 'link' : type) + label;
  button.addEventListener('click', () => {
    selectMode(type);
    input.value = value;
    input.focus();
  });
  document.querySelector('#examples').append(button);
}

const verdicts = {
  high: ['High risk', 'Hold off on clicking, replying, or paying. Verify through an official channel first.'],
  caution: ['Use caution', 'Verify the sender or website independently before acting on the request.'],
  low: ['Few signals detected', 'The scan found limited warning signs. Verify unexpected requests independently.'],
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const value = input.value.trim();
    if (!value) throw new Error('Paste some content to start the scan.');
    const { level, findings } = analyze(value, mode);
    reset();
    if (cloudEnabled) {
      cloudInput.value = redact(value);
      deep.hidden = false;
    }
    const [label, guidance] = verdicts[level];
    const summary = element('div', '', 'verdict ' + level);
    summary.append(element('h3', label), element('p', guidance));
    report.replaceChildren(summary);
    if (findings.length) {
      report.append(element('h4', 'What triggered this assessment'));
      const list = element('ul', '', 'findings');
      for (const { title, explanation, evidence, action } of findings) {
        const item = document.createElement('li');
        item.append(element('strong', title), element('code', evidence), element('p', explanation), element('p', action, 'action'));
        list.append(item);
      }
      report.append(list);
    }
    if (level !== 'low') {
      const verification = element('details', '', 'verification');
      verification.append(element('summary', 'Verify with official support'));
      const template = 'I received a request that claims to come from your organization. Can you confirm whether any action is required on my account? I will verify through this official channel.';
      const copy = element('button', 'Copy verification message');
      copy.type = 'button';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(template);
          copy.textContent = 'Copied';
        } catch {
          copy.textContent = 'Select and copy the message above';
        }
      });
      verification.append(element('p', template), copy);
      report.append(verification);
    }
    report.append(element('p', 'This assessment uses content patterns. Website ownership and reputation require independent verification.', 'assessment-note'));
    if (matchMedia('(max-width: 760px)').matches) document.querySelector('.results').scrollIntoView({ block: 'start' });
  } catch (problem) {
    error.textContent = problem.message;
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }
});
cloudButton.addEventListener('click', async () => {
  const content = cloudInput.value.trim();
  if (!content) {
    cloudReport.textContent = 'Enter some content to analyze.';
    return;
  }
  const version = scanVersion;
  cloudButton.disabled = true;
  cloudReport.textContent = 'Analyzing…';
  try {
    const result = await deepScan(mode, content);
    if (version !== scanVersion) return;
    if (result.status !== 'ok') throw new Error();
    const { risk, tactics, evidence, steps } = result.report;
    const list = element('ul', '', 'findings');
    for (const item of evidence) list.append(element('li', item.quote + ' — ' + item.reason));
    const actions = element('ol', '');
    for (const step of steps) actions.append(element('li', step));
    cloudReport.replaceChildren(element('h4', 'Cloud assessment — ' + verdicts[risk][0]), list, actions);
    if (tactics.length) cloudReport.insertBefore(element('p', 'Tactics — ' + tactics.join(', ')), list);
  } catch {
    if (version === scanVersion) cloudReport.textContent = 'Cloud analysis is unavailable. Your local assessment is still above.';
  } finally {
    cloudButton.disabled = false;
  }
});
reset();
