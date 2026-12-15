#!/usr/bin/env node
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PRESETS } from '../src/config.mjs';
import { generateLaunchPack, markdownToStandaloneHtml } from '../src/generators.mjs';
import { scanDirectoryForNotices } from '../src/notices.mjs';

const VERSION = '1.0.0';

function printHelp() {
  console.log(`ShipLegal v${VERSION} — 100% Offline Indie Dev & SaaS Legal + Attribution Generator

Usage:
  shiplegal generate [options]
  shiplegal notices <dir> [--out THIRD_PARTY_NOTICES.md] [--json]
  shiplegal presets
  shiplegal --help | --version

Generate Options:
  --config <path>         JSON config file
  --preset <id>           local-tool | ai-saas | chrome-ext | cn-pipl
  --app-name <name>       Product or app name
  --author <name>         Company or author name
  --email <email>         Contact / privacy / security email
  --url <url>             Website URL
  --type <type>           web-saas | mobile-app | chrome-extension | cli-oss | desktop-app
  --data <csv>            none,email,analytics,payments,local-only
  --processors <csv>      stripe,paddle,vercel,github-pages,cloudflare,openai
  --regions <csv>         gdpr,ccpa,pipl
  --refund-days <n>       0 | 7 | 14 | 30
  --lang <lang>           en | zh | both
  --effective-date <date> YYYY-MM-DD
  --out <dir>             Output directory (default: ./shiplegal-out)
  --html                  Also emit standalone zero-CDN printable .html files
`);
}

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    return;
  }
  if (argv.includes('--version') || argv.includes('-v')) {
    console.log(VERSION);
    return;
  }

  const cmd = argv[0];
  const { flags, positional } = parseFlags(argv.slice(1));

  if (cmd === 'presets') {
    console.log(JSON.stringify(Object.values(PRESETS), null, 2));
    return;
  }

  if (cmd === 'generate') {
    let fileCfg = {};
    if (flags.config) {
      fileCfg = JSON.parse(readFileSync(path.resolve(String(flags.config)), 'utf8'));
    }
    const cliCfg = {
      ...fileCfg,
      ...(flags.preset ? { preset: flags.preset } : {}),
      ...(flags['app-name'] ? { appName: flags['app-name'] } : {}),
      ...(flags.author ? { companyOrAuthor: flags.author } : {}),
      ...(flags.email ? { contactEmail: flags.email } : {}),
      ...(flags.url ? { websiteUrl: flags.url } : {}),
      ...(flags.type ? { appType: flags.type } : {}),
      ...(flags.data ? { dataCollected: flags.data } : {}),
      ...(flags.processors ? { thirdPartyProcessors: flags.processors } : {}),
      ...(flags.regions ? { regions: flags.regions } : {}),
      ...(flags['refund-days'] !== undefined ? { refundDays: Number(flags['refund-days']) } : {}),
      ...(flags.lang ? { lang: flags.lang } : {}),
      ...(flags['effective-date'] ? { effectiveDate: flags['effective-date'] } : {}),
    };

    const { config, docs } = generateLaunchPack(cliCfg);
    const outDir = path.resolve(String(flags.out || './shiplegal-out'));
    mkdirSync(outDir, { recursive: true });

    const written = [];
    for (const [filename, content] of Object.entries(docs)) {
      const mdPath = path.join(outDir, filename);
      writeFileSync(mdPath, content, 'utf8');
      written.push(filename);
      if (flags.html) {
        const htmlName = filename.replace(/\.md$/, '.html');
        writeFileSync(
          path.join(outDir, htmlName),
          markdownToStandaloneHtml(`${config.appName} — ${filename.replace(/\.md$/, '')}`, content),
          'utf8'
        );
        written.push(htmlName);
      }
    }

    console.log(JSON.stringify({ ok: true, outDir, config, files: written }, null, 2));
    return;
  }

  if (cmd === 'notices') {
    const targetDir = positional[0] || '.';
    const report = scanDirectoryForNotices(targetDir);
    if (flags.out) {
      const outPath = path.resolve(String(flags.out));
      mkdirSync(path.dirname(outPath), { recursive: true });
      writeFileSync(outPath, report.markdown, 'utf8');
    }
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (flags.out) {
      console.log(`Wrote ${flags.out} (${report.totalDependencies} deps, ${report.copyleftCount} copyleft, ${report.missingLicenseCount} unknown)`);
    } else {
      process.stdout.write(report.markdown);
    }
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
