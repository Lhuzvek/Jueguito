import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const requiredDocs = [
  'docs/README.md',
  'docs/INDEX.md',
  'docs/CHANGELOG.md',
  'docs/20-ai-handoff.md',
  'docs/21-owasp-security-baseline.md',
  'docs/22-ci-cd-pipeline.md',
  'docs/23-quality-gates.md',
  'docs/24-branching-and-release-strategy.md',
];

const errors = [];

for (const doc of requiredDocs) {
  if (!existsSync(path.join(root, doc))) {
    errors.push(`Missing required document: ${doc}`);
  }
}

const changedFiles = execSync('git diff --name-only HEAD~1..HEAD 2>/dev/null || true', {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean);

const hasSourceChanges = changedFiles.some((file) => file.startsWith('src/'));
const hasDocsChanges = changedFiles.some((file) => file.startsWith('docs/'));

if (hasSourceChanges && !hasDocsChanges) {
  errors.push('Source changes detected without accompanying docs changes.');
}

if (!changedFiles.includes('docs/CHANGELOG.md')) {
  const hasRelevantChange = changedFiles.some((file) => file !== 'docs/CHANGELOG.md');
  if (hasRelevantChange) {
    errors.push('docs/CHANGELOG.md should be updated for relevant changes.');
  }
}

if (errors.length > 0) {
  console.error('Docs checks failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log('Docs checks passed.');
