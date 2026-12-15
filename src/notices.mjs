import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const COPYLEFT_RE = /\b(A?GPL|LGPL|SSPL|EUPL|CPAL|OSL|CC-BY-SA|MPL-2\.0)\b/i;

export function classifyLicense(rawLicense) {
  const lic = String(rawLicense || '').trim();
  if (!lic || /^unknown$/i.test(lic) || /^unlicensed$/i.test(lic) || /^none$/i.test(lic)) {
    return { license: lic || 'UNKNOWN', risk: 'MISSING_LICENSE' };
  }
  if (COPYLEFT_RE.test(lic)) {
    return { license: lic, risk: 'COPYLEFT' };
  }
  return { license: lic, risk: 'PERMISSIVE' };
}

export function parsePackageJson(text, lockfileText = null, readNodeModulePkg = null) {
  const pkg = JSON.parse(text);
  let lockPackages = {};
  if (lockfileText) {
    try {
      const lock = JSON.parse(lockfileText);
      lockPackages = lock.packages || {};
    } catch {
      lockPackages = {};
    }
  }
  const deps = [];
  for (const section of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const map = pkg[section];
    if (!map || typeof map !== 'object') continue;
    for (const [name, version] of Object.entries(map)) {
      let lic = lockPackages[`node_modules/${name}`]?.license || '';
      if (!lic && typeof readNodeModulePkg === 'function') {
        lic = readNodeModulePkg(name) || '';
      }
      const cls = classifyLicense(lic);
      deps.push({
        ecosystem: 'npm',
        name,
        version: String(version),
        license: cls.license,
        risk: cls.risk,
      });
    }
  }
  return deps;
}

export function parseRequirementsTxt(text) {
  const deps = [];
  for (const rawLine of String(text || '').split('\n')) {
    const line = rawLine.split('#')[0].trim();
    if (!line || line.startsWith('-')) continue;
    const m = line.match(/^([A-Za-z0-9_.-]+(?:\[[^\]]+\])?)\s*([=<>!~].+)?$/);
    if (!m) continue;
    const cls = classifyLicense('');
    deps.push({
      ecosystem: 'python',
      name: m[1],
      version: (m[2] || '*').trim(),
      license: cls.license,
      risk: cls.risk,
    });
  }
  return deps;
}

export function parsePyprojectToml(text) {
  const deps = [];
  const blockMatch = String(text || '').match(/dependencies\s*=\s*\[([\s\S]*?)\]/);
  if (!blockMatch) return deps;
  for (const m of blockMatch[1].matchAll(/["']([^"']+)["']/g)) {
    const spec = m[1].trim();
    const pm = spec.match(/^([A-Za-z0-9_.-]+(?:\[[^\]]+\])?)\s*(.*)$/);
    if (!pm) continue;
    const cls = classifyLicense('');
    deps.push({
      ecosystem: 'python',
      name: pm[1],
      version: (pm[2] || '*').trim(),
      license: cls.license,
      risk: cls.risk,
    });
  }
  return deps;
}

export function parseCargoToml(text) {
  const deps = [];
  let inDeps = false;
  for (const rawLine of String(text || '').split('\n')) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    if (line.startsWith('[')) {
      inDeps = /^\[(?:workspace\.)?dependencies\]$/i.test(line);
      continue;
    }
    if (!inDeps) continue;
    const m = line.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/);
    if (!m) continue;
    const name = m[1];
    const rhs = m[2].trim();
    const vm = rhs.match(/^["']([^"']+)["']/) || rhs.match(/version\s*=\s*["']([^"']+)["']/);
    const lm = rhs.match(/license\s*=\s*["']([^"']+)["']/);
    const cls = classifyLicense(lm ? lm[1] : '');
    deps.push({
      ecosystem: 'cargo',
      name,
      version: vm ? vm[1] : '*',
      license: cls.license,
      risk: cls.risk,
    });
  }
  return deps;
}

export function parseGoMod(text) {
  const deps = [];
  let inBlock = false;
  for (const rawLine of String(text || '').split('\n')) {
    const line = rawLine.split('//')[0].trim();
    if (!line) continue;
    if (/^require\s*\($/.test(line)) {
      inBlock = true;
      continue;
    }
    if (inBlock && line === ')') {
      inBlock = false;
      continue;
    }
    const single = line.match(/^require\s+(\S+)\s+(\S+)/);
    const entry = single || (inBlock ? line.match(/^(\S+)\s+(\S+)/) : null);
    if (!entry) continue;
    const cls = classifyLicense('');
    deps.push({
      ecosystem: 'go',
      name: entry[1],
      version: entry[2],
      license: cls.license,
      risk: cls.risk,
    });
  }
  return deps;
}

export function scanDirectoryForNotices(dirPath) {
  const absDir = path.resolve(dirPath);
  const foundFiles = [];
  const allDeps = [];

  const pkgPath = path.join(absDir, 'package.json');
  if (existsSync(pkgPath)) {
    foundFiles.push('package.json');
    const lockPath = path.join(absDir, 'package-lock.json');
    const lockText = existsSync(lockPath) ? readFileSync(lockPath, 'utf8') : null;
    if (lockText) foundFiles.push('package-lock.json');
    const readNodeModulePkg = (name) => {
      const nmPkg = path.join(absDir, 'node_modules', name, 'package.json');
      if (!existsSync(nmPkg)) return '';
      try {
        const parsed = JSON.parse(readFileSync(nmPkg, 'utf8'));
        return typeof parsed.license === 'string' ? parsed.license : parsed.license?.type || '';
      } catch {
        return '';
      }
    };
    allDeps.push(...parsePackageJson(readFileSync(pkgPath, 'utf8'), lockText, readNodeModulePkg));
  }

  const reqPath = path.join(absDir, 'requirements.txt');
  if (existsSync(reqPath)) {
    foundFiles.push('requirements.txt');
    allDeps.push(...parseRequirementsTxt(readFileSync(reqPath, 'utf8')));
  }

  const pyprojPath = path.join(absDir, 'pyproject.toml');
  if (existsSync(pyprojPath)) {
    foundFiles.push('pyproject.toml');
    allDeps.push(...parsePyprojectToml(readFileSync(pyprojPath, 'utf8')));
  }

  const cargoPath = path.join(absDir, 'Cargo.toml');
  if (existsSync(cargoPath)) {
    foundFiles.push('Cargo.toml');
    allDeps.push(...parseCargoToml(readFileSync(cargoPath, 'utf8')));
  }

  const goModPath = path.join(absDir, 'go.mod');
  if (existsSync(goModPath)) {
    foundFiles.push('go.mod');
    allDeps.push(...parseGoMod(readFileSync(goModPath, 'utf8')));
  }

  return buildNoticesReport({
    projectName: path.basename(absDir),
    scannedFiles: foundFiles,
    dependencies: allDeps,
  });
}

export function buildNoticesReport({ projectName = 'Project', scannedFiles = [], dependencies = [] }) {
  const dedup = new Map();
  for (const d of dependencies) {
    const key = `${d.ecosystem}:${d.name}`;
    if (!dedup.has(key) || dedup.get(key).license === 'UNKNOWN') {
      dedup.set(key, d);
    }
  }
  const deps = Array.from(dedup.values()).sort((a, b) =>
    a.ecosystem === b.ecosystem ? a.name.localeCompare(b.name) : a.ecosystem.localeCompare(b.ecosystem)
  );

  const copyleft = deps.filter((d) => d.risk === 'COPYLEFT');
  const missing = deps.filter((d) => d.risk === 'MISSING_LICENSE');

  const lines = [
    `# THIRD_PARTY_NOTICES — ${projectName}`,
    '',
    '> Generated offline by **ShipLegal** (zero network lookups). Verify any `UNKNOWN` or Copyleft (`GPL`/`AGPL`/`LGPL`/`MPL-2.0`) dependencies before commercial closed-source distribution.',
    '',
    `- **Manifests Scanned:** ${scannedFiles.length ? scannedFiles.join(', ') : 'Inline manifest input'}`,
    `- **Total Runtime Dependencies:** ${deps.length}`,
    `- **Copyleft Warnings:** ${copyleft.length}`,
    `- **Missing / Unknown License Warnings:** ${missing.length}`,
  ];

  if (copyleft.length > 0) {
    lines.push(
      '',
      '## Copyleft License Alerts (Action Required)',
      ...copyleft.map((d) => `- **[COPYLEFT]** \`${d.ecosystem}\` \`${d.name}@${d.version}\` — **${d.license}**`)
    );
  }
  if (missing.length > 0) {
    lines.push(
      '',
      '## Missing / Unknown License Alerts',
      ...missing.map((d) => `- **[MISSING_LICENSE]** \`${d.ecosystem}\` \`${d.name}@${d.version}\` — license metadata not found locally; verify upstream repository before shipping.`)
    );
  }

  const byEco = new Map();
  for (const d of deps) {
    if (!byEco.has(d.ecosystem)) byEco.set(d.ecosystem, []);
    byEco.get(d.ecosystem).push(d);
  }

  if (deps.length === 0) {
    lines.push('', '## Dependencies', 'Zero runtime third-party dependencies detected — no third-party license attribution required.');
  } else {
    for (const [eco, list] of byEco.entries()) {
      lines.push(
        '',
        `## ${eco.toUpperCase()} Dependencies (${list.length})`,
        '| Package | Version | License | Compliance Flag |',
        '| :--- | :--- | :--- | :--- |',
        ...list.map((d) => `| \`${d.name}\` | \`${d.version}\` | ${d.license} | ${d.risk} |`)
      );
    }
  }

  return {
    projectName,
    scannedFiles,
    totalDependencies: deps.length,
    copyleftCount: copyleft.length,
    missingLicenseCount: missing.length,
    dependencies: deps,
    markdown: lines.join('\n') + '\n',
  };
}
