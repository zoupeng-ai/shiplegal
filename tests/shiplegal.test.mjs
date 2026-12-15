import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PRESETS, normalizeConfig } from '../src/config.mjs';
import { generateLaunchPack, markdownToStandaloneHtml } from '../src/generators.mjs';
import {
  buildNoticesReport,
  classifyLicense,
  parseCargoToml,
  parseGoMod,
  parsePackageJson,
  parsePyprojectToml,
  parseRequirementsTxt,
  scanDirectoryForNotices,
} from '../src/notices.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = path.join(ROOT, 'bin', 'shiplegal.mjs');

describe('Config Normalization & Presets', () => {
  it('normalizes preset defaults cleanly', () => {
    const cfg = normalizeConfig({ preset: 'ai-saas' });
    assert.equal(cfg.appName, 'PromptPilot Cloud');
    assert.equal(cfg.refundDays, 14);
    assert.deepEqual(cfg.regions, ['gdpr', 'ccpa']);
    assert.ok(cfg.thirdPartyProcessors.includes('stripe'));
    assert.ok(cfg.thirdPartyProcessors.includes('openai'));
  });

  it('rejects unknown appType/processors/regions gracefully', () => {
    const cfg = normalizeConfig({
      appType: 'invalid-type',
      thirdPartyProcessors: 'stripe,fake-vendor',
      regions: 'pipl,mars',
      refundDays: 999,
      lang: 'fr',
    });
    assert.equal(cfg.appType, 'web-saas');
    assert.deepEqual(cfg.thirdPartyProcessors, ['stripe']);
    assert.deepEqual(cfg.regions, ['pipl']);
    assert.equal(cfg.refundDays, 14);
    assert.equal(cfg.lang, 'en');
  });

  it('defines all 4 built-in presets', () => {
    assert.deepEqual(Object.keys(PRESETS).sort(), ['ai-saas', 'chrome-ext', 'cn-pipl', 'local-tool']);
  });
});

describe('Launch Legal Document Generator (EN / ZH / Bilingual & Region Toggles)', () => {
  it('generates all 5 required launch documents with zero placeholder tokens', () => {
    const { docs } = generateLaunchPack({ preset: 'ai-saas', lang: 'both', regions: ['gdpr', 'ccpa', 'pipl'] });
    const keys = Object.keys(docs).sort();
    assert.deepEqual(keys, [
      'LAUNCH_CHECKLIST.md',
      'PRIVACY_POLICY.md',
      'REFUND_POLICY.md',
      'SECURITY.md',
      'TERMS_OF_SERVICE.md',
    ]);
    for (const [name, content] of Object.entries(docs)) {
      assert.ok(content.length > 200, `${name} should be substantive`);
      assert.equal(/\{\{[^}]+\}\}|TODO|FIXME|REPLACE_ME/i.test(content), false, `${name} must contain zero placeholders`);
    }
  });

  it('strictly toggles GDPR section on/off in PRIVACY_POLICY.md', () => {
    const withGdpr = generateLaunchPack({ regions: ['gdpr'], lang: 'en' }).docs['PRIVACY_POLICY.md'];
    const withoutGdpr = generateLaunchPack({ regions: ['ccpa'], lang: 'en' }).docs['PRIVACY_POLICY.md'];
    assert.match(withGdpr, /GDPR Articles 13–22/);
    assert.doesNotMatch(withoutGdpr, /GDPR Articles 13–22/);
  });

  it('strictly toggles CCPA/CPRA section on/off in PRIVACY_POLICY.md', () => {
    const withCcpa = generateLaunchPack({ regions: ['ccpa'], lang: 'en' }).docs['PRIVACY_POLICY.md'];
    const withoutCcpa = generateLaunchPack({ regions: ['gdpr'], lang: 'en' }).docs['PRIVACY_POLICY.md'];
    assert.match(withCcpa, /CCPA \/ CPRA/);
    assert.doesNotMatch(withoutCcpa, /CCPA \/ CPRA/);
  });

  it('strictly toggles China PIPL section in EN and ZH Privacy Policies', () => {
    const withPiplEn = generateLaunchPack({ regions: ['pipl'], lang: 'en' }).docs['PRIVACY_POLICY.md'];
    const withPiplZh = generateLaunchPack({ regions: ['pipl'], lang: 'zh' }).docs['PRIVACY_POLICY.md'];
    const withoutPiplZh = generateLaunchPack({ regions: ['gdpr'], lang: 'zh' }).docs['PRIVACY_POLICY.md'];
    assert.match(withPiplEn, /Personal Information Protection Law \(PIPL\)/);
    assert.match(withPiplZh, /《个人信息保护法》（PIPL）/);
    assert.doesNotMatch(withoutPiplZh, /《个人信息保护法》（PIPL）/);
  });

  it('renders exact sub-processor disclosure table when processors are selected', () => {
    const { docs } = generateLaunchPack({ thirdPartyProcessors: ['stripe', 'openai'], lang: 'en' });
    assert.match(docs['PRIVACY_POLICY.md'], /Stripe, Inc\./);
    assert.match(docs['PRIVACY_POLICY.md'], /OpenAI, L\.L\.C\./);
    assert.doesNotMatch(docs['PRIVACY_POLICY.md'], /Paddle\.com/);
  });

  it('states zero-upload local processing when dataCollected is local-only/none', () => {
    const { docs } = generateLaunchPack({ dataCollected: ['local-only', 'none'], thirdPartyProcessors: [], lang: 'en' });
    assert.match(docs['PRIVACY_POLICY.md'], /cannot access, read, or sell your working files/i);
    assert.match(docs['PRIVACY_POLICY.md'], /No third-party sub-processors/);
  });

  it('adapts Terms of Service clauses for chrome-extension vs mobile-app vs cli-oss', () => {
    const ext = generateLaunchPack({ appType: 'chrome-extension', lang: 'en' }).docs['TERMS_OF_SERVICE.md'];
    const mob = generateLaunchPack({ appType: 'mobile-app', lang: 'en' }).docs['TERMS_OF_SERVICE.md'];
    const cli = generateLaunchPack({ appType: 'cli-oss', lang: 'en' }).docs['TERMS_OF_SERVICE.md'];
    assert.match(ext, /Chrome Web Store Limited Use/);
    assert.match(mob, /Apple App Store or Google Play/);
    assert.match(cli, /open-source license/);
  });

  it('adapts Refund Policy accurately for 0-day vs 30-day window', () => {
    const zero = generateLaunchPack({ refundDays: 0, lang: 'en' }).docs['REFUND_POLICY.md'];
    const thirty = generateLaunchPack({ refundDays: 30, lang: 'en' }).docs['REFUND_POLICY.md'];
    assert.match(zero, /non-refundable/i);
    assert.match(thirty, /30-day no-hassle refund window/i);
  });

  it('includes explicit non-legal-advice template disclaimer in every generated doc', () => {
    const { docs } = generateLaunchPack({ lang: 'both' });
    for (const content of Object.values(docs)) {
      assert.match(content, /Not Legal Advice/);
      assert.match(content, /非正式法律意见/);
    }
  });

  it('renders XSS-safe standalone HTML with zero external CDNs', () => {
    const md = '# Policy <script>alert(1)</script>\n\n- **Contact:** a@b.com\n';
    const html = markdownToStandaloneHtml('<img src=x onerror=alert(1)>', md);
    assert.doesNotMatch(html, /<script>/i);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(html, /https?:\/\/cdn\.|fonts\.googleapis\.com|unpkg\.com|jsdelivr/i);
  });
});

describe('THIRD_PARTY_NOTICES.md Multi-Ecosystem Parser & Risk Classifier', () => {
  it('classifies MIT/Apache as PERMISSIVE, GPL/AGPL/MPL as COPYLEFT, and empty as MISSING_LICENSE', () => {
    assert.equal(classifyLicense('MIT').risk, 'PERMISSIVE');
    assert.equal(classifyLicense('Apache-2.0').risk, 'PERMISSIVE');
    assert.equal(classifyLicense('GPL-3.0-only').risk, 'COPYLEFT');
    assert.equal(classifyLicense('AGPL-3.0').risk, 'COPYLEFT');
    assert.equal(classifyLicense('MPL-2.0').risk, 'COPYLEFT');
    assert.equal(classifyLicense('').risk, 'MISSING_LICENSE');
  });

  it('parses package.json + package-lock.json and flags Copyleft + Missing licenses', () => {
    const pkg = JSON.stringify({
      dependencies: { zod: '^3.23.0', 'gpl-lib': '^1.0.0', 'mystery-pkg': '^0.1.0' },
    });
    const lock = JSON.stringify({
      packages: {
        'node_modules/zod': { license: 'MIT' },
        'node_modules/gpl-lib': { license: 'GPL-3.0-or-later' },
        'node_modules/mystery-pkg': {},
      },
    });
    const deps = parsePackageJson(pkg, lock);
    assert.equal(deps.length, 3);
    const byName = Object.fromEntries(deps.map((d) => [d.name, d]));
    assert.equal(byName.zod.risk, 'PERMISSIVE');
    assert.equal(byName['gpl-lib'].risk, 'COPYLEFT');
    assert.equal(byName['mystery-pkg'].risk, 'MISSING_LICENSE');
  });

  it('parses Python requirements.txt ignoring comments and flags', () => {
    const req = '# core\nrequests>=2.31.0\nfastapi[standard]==0.115.0 # web\n-r extra.txt\n';
    const deps = parseRequirementsTxt(req);
    assert.deepEqual(
      deps.map((d) => d.name),
      ['requests', 'fastapi[standard]']
    );
  });

  it('parses Python pyproject.toml PEP 621 dependencies', () => {
    const toml = '[project]\nname = "demo"\ndependencies = [\n  "httpx>=0.27",\n  "pydantic>=2.0"\n]\n';
    const deps = parsePyprojectToml(toml);
    assert.deepEqual(
      deps.map((d) => d.name),
      ['httpx', 'pydantic']
    );
  });

  it('parses Rust Cargo.toml [dependencies] accurately', () => {
    const cargo = '[package]\nname="app"\n[dependencies]\nserde = { version = "1.0", features = ["derive"] }\ntokio = "1.40"\n[dev-dependencies]\ncriterion = "0.5"\n';
    const deps = parseCargoToml(cargo);
    assert.deepEqual(
      deps.map((d) => `${d.name}@${d.version}`),
      ['serde@1.0', 'tokio@1.40']
    );
  });

  it('parses Go go.mod single and block require directives', () => {
    const gomod = 'module example.com/app\ngo 1.23\nrequire github.com/pkg/errors v0.9.1\nrequire (\n\tgithub.com/spf13/cobra v1.8.1\n\tgolang.org/x/sync v0.8.0 // indirect\n)\n';
    const deps = parseGoMod(gomod);
    assert.equal(deps.length, 3);
    assert.equal(deps[1].name, 'github.com/spf13/cobra');
    assert.equal(deps[1].version, 'v1.8.1');
  });

  it('scans a multi-ecosystem directory and summarizes alerts cleanly', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'shiplegal-scan-'));
    try {
      writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { 'gpl-tool': '^2.0.0', 'mit-util': '^1.0.0' } }));
      writeFileSync(
        path.join(tmp, 'package-lock.json'),
        JSON.stringify({ packages: { 'node_modules/gpl-tool': { license: 'AGPL-3.0' }, 'node_modules/mit-util': { license: 'MIT' } } })
      );
      writeFileSync(path.join(tmp, 'requirements.txt'), 'uvicorn==0.30.0\n');
      const report = scanDirectoryForNotices(tmp);
      assert.equal(report.totalDependencies, 3);
      assert.equal(report.copyleftCount, 1);
      assert.equal(report.missingLicenseCount, 1);
      assert.match(report.markdown, /Copyleft License Alerts/);
      assert.match(report.markdown, /gpl-tool/);
      assert.match(report.markdown, /uvicorn/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('reports zero dependencies cleanly on ShipLegal itself', () => {
    const report = scanDirectoryForNotices(ROOT);
    assert.equal(report.totalDependencies, 0);
    assert.match(report.markdown, /Zero runtime third-party dependencies detected/);
  });
});

describe('CLI End-to-End & Zero-CDN GitHub Pages Guarantee', () => {
  it('CLI `generate --preset cn-pipl --html` writes 10 files (5 MD + 5 HTML)', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'shiplegal-cli-'));
    try {
      const out = execFileSync(process.execPath, [BIN, 'generate', '--preset', 'cn-pipl', '--html', '--out', tmp], {
        encoding: 'utf8',
      });
      const parsed = JSON.parse(out);
      assert.equal(parsed.ok, true);
      assert.equal(parsed.files.length, 10);
      assert.ok(existsSync(path.join(tmp, 'PRIVACY_POLICY.md')));
      assert.ok(existsSync(path.join(tmp, 'PRIVACY_POLICY.html')));
      const priv = readFileSync(path.join(tmp, 'PRIVACY_POLICY.md'), 'utf8');
      assert.match(priv, /《个人信息保护法》/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('CLI `notices` writes THIRD_PARTY_NOTICES.md and outputs valid JSON with --json', () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'shiplegal-notices-'));
    try {
      writeFileSync(path.join(tmp, 'go.mod'), 'module example.com/cli\nrequire github.com/stretchr/testify v1.9.0\n');
      const outPath = path.join(tmp, 'THIRD_PARTY_NOTICES.md');
      const raw = execFileSync(process.execPath, [BIN, 'notices', tmp, '--out', outPath, '--json'], { encoding: 'utf8' });
      const report = JSON.parse(raw);
      assert.equal(report.totalDependencies, 1);
      assert.ok(existsSync(outPath));
      assert.match(readFileSync(outPath, 'utf8'), /github\.com\/stretchr\/testify/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('guarantees docs/index.html browser workbench has ZERO external CDN assets', () => {
    const html = readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    assert.doesNotMatch(html, /https?:\/\/(?:cdn\.|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|cdnjs\.)/i);
    assert.doesNotMatch(html, /<script[^>]+src=/i);
    assert.doesNotMatch(html, /<link[^>]+rel=["']stylesheet["']/i);
  });
});
