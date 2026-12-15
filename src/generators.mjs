import { PROCESSOR_CATALOG, normalizeConfig } from './config.mjs';

const DISCLAIMER_EN =
  '> **Template Notice (Not Legal Advice):** This document is an open-source operational compliance template generated offline by **ShipLegal**. It does not constitute formal legal advice. Have a qualified attorney review your launch documents before high-risk commercial or regulated deployment.';

const DISCLAIMER_ZH =
  '> **模板声明（非正式法律意见）：** 本文档由 **ShipLegal** 100% 离线生成，仅作独立开发者与开源产品上线合规参考模板，不构成正式法律意见。如涉及高合规风险或大规模商业化运营，请咨询执业律师审核。';

const APP_TYPE_LABELS = {
  'web-saas': { en: 'Web SaaS Application', zh: 'Web SaaS 云端应用' },
  'mobile-app': { en: 'Mobile Application (iOS / Android)', zh: '移动客户端应用（iOS / Android）' },
  'chrome-extension': { en: 'Chrome / Chromium Browser Extension', zh: 'Chrome / Chromium 浏览器扩展程序' },
  'cli-oss': { en: 'Open-Source CLI & Local Developer Tool', zh: '开源命令行与本地开发者工具' },
  'desktop-app': { en: 'Local-First Desktop Application', zh: '本地优先桌面端应用' },
};

const DATA_LABELS = {
  none: {
    en: '**No Personal Data Collected**: The product operates without collecting, transmitting, or storing personal data on developer-controlled servers.',
    zh: '**不收集个人数据**：本产品不向开发者控制的服务器收集、传输或存储用户个人数据。',
  },
  'local-only': {
    en: '**Local-Only Processing**: User files, settings, and generated artifacts remain strictly in local memory/storage on your device (`localStorage`, `IndexedDB`, or local filesystem).',
    zh: '**仅本地处理**：用户文件、配置与生成产物严格保存在您的本地设备内存或存储（`localStorage`、`IndexedDB` 或本地文件系统）中，零服务端上传。',
  },
  email: {
    en: '**Account & Contact Email**: Used solely for authentication, transactional notifications, license delivery, and customer support.',
    zh: '**账号与联系邮箱**：仅用于身份验证、交易/服务通知、授权分发及客户支持。',
  },
  analytics: {
    en: '**Aggregated Product Analytics**: Minimized telemetry (feature usage counts, crash diagnostics, performance metrics) without cross-site ad tracking.',
    zh: '**聚合产品分析**：最小化遥测数据（功能使用频次、崩溃诊断、性能指标），不进行跨站广告画像追踪。',
  },
  payments: {
    en: '**Billing & Payment Metadata**: Subscription tier, invoice status, and tax country handled via third-party payment processors; full payment card numbers never touch our servers.',
    zh: '**账单与支付元数据**：订阅档位、发票状态与税务辖区由第三方持牌支付机构处理，我们永不接触或存储完整银行卡号。',
  },
};

function buildProcessorTableEn(processors) {
  if (!processors.length) {
    return 'No third-party sub-processors receive user application data.';
  }
  const rows = [
    '| Sub-Processor | Purpose | Data Categories | Privacy Policy |',
    '| :--- | :--- | :--- | :--- |',
  ];
  for (const id of processors) {
    const p = PROCESSOR_CATALOG[id];
    if (!p) continue;
    rows.push(`| ${p.name} | ${p.purposeEn} | ${p.dataEn} | [Policy](${p.policyUrl}) |`);
  }
  return rows.join('\n');
}

function buildProcessorTableZh(processors) {
  if (!processors.length) {
    return '当前不向任何第三方子处理方传输用户应用数据。';
  }
  const rows = [
    '| 第三方子处理方 | 处理目的 | 涉及数据类型 | 隐私政策 |',
    '| :--- | :--- | :--- | :--- |',
  ];
  for (const id of processors) {
    const p = PROCESSOR_CATALOG[id];
    if (!p) continue;
    rows.push(`| ${p.name} | ${p.purposeZh} | ${p.dataZh} | [查看政策](${p.policyUrl}) |`);
  }
  return rows.join('\n');
}

function renderPrivacyEn(cfg) {
  const isLocal = cfg.dataCollected.every((d) => d === 'none' || d === 'local-only');
  const lines = [
    `# Privacy Policy — ${cfg.appName}`,
    '',
    DISCLAIMER_EN,
    '',
    `- **Effective Date:** ${cfg.effectiveDate}`,
    `- **Operator / Data Controller:** ${cfg.companyOrAuthor}`,
    `- **Product Type:** ${APP_TYPE_LABELS[cfg.appType].en}`,
    `- **Website:** ${cfg.websiteUrl}`,
    `- **Privacy Contact:** ${cfg.contactEmail}`,
    '',
    '## 1. Data We Collect & Processing Scope',
    ...cfg.dataCollected.map((d) => `- ${DATA_LABELS[d].en}`),
    '',
    isLocal
      ? 'Because processing occurs locally on your device, we cannot access, read, or sell your working files.'
      : 'We collect only the minimum data necessary to operate, secure, and deliver the requested service. We never sell personal data to third-party data brokers.',
    '',
    '## 2. Third-Party Sub-Processors & Infrastructure',
    buildProcessorTableEn(cfg.thirdPartyProcessors),
    '',
    '## 3. Data Retention & Deletion',
    isLocal
      ? 'Local browser or CLI data persists solely under your control and can be cleared immediately via browser site settings or local file deletion.'
      : `Account and operational records are retained only while your account remains active or as required by tax/accounting law. Email **${cfg.contactEmail}** to request deletion within 30 days.`,
  ];

  if (cfg.regions.includes('gdpr')) {
    lines.push(
      '',
      '## 4. European Economic Area & UK Rights (GDPR Articles 13–22)',
      '- **Lawful Basis (Art. 6):** Contract performance (providing requested software features), legitimate interests (security/abuse prevention), or explicit consent where required.',
      '- **Your Rights:** Right of access (Art. 15), rectification (Art. 16), erasure / "right to be forgotten" (Art. 17), restriction (Art. 18), data portability (Art. 20), and objection (Art. 21).',
      `- **Exercise Rights:** Contact **${cfg.contactEmail}** with subject \`GDPR Request — ${cfg.appName}\`. We respond within 30 calendar days. You also retain the right to lodge a complaint with your local supervisory authority.`
    );
  }

  if (cfg.regions.includes('ccpa')) {
    lines.push(
      '',
      '## California Privacy Rights (CCPA / CPRA)',
      `- **No Sale or Sharing:** ${cfg.companyOrAuthor} does **not** sell or share personal information for cross-context behavioral advertising.`,
      '- **Consumer Rights:** California residents have the right to know categories of data collected, request deletion, correct inaccurate information, and exercise these rights without discrimination.',
      `- **Opt-Out & Requests:** Submit verifiable requests to **${cfg.contactEmail}** with subject \`CCPA Request — ${cfg.appName}\`.`
    );
  }

  if (cfg.regions.includes('pipl')) {
    lines.push(
      '',
      '## China Personal Information Protection Law (PIPL) Notice',
      `- **Personal Information Handler:** ${cfg.companyOrAuthor} (${cfg.contactEmail}).`,
      '- **Minimal Necessary Principle (Art. 6 & 17):** Collection is strictly limited to the minimum scope required for stated product functionality; separate consent is obtained before any sensitive personal information or cross-border transfer (Art. 39).',
      '- **Individual Rights (Art. 44–49):** Users in the PRC have the right to know, decide, inspect, copy, correct, supplement, delete, and withdraw consent by emailing ' +
        `**${cfg.contactEmail}** (response within 15 working days).`
    );
  }

  lines.push(
    '',
    '## Contact & Policy Updates',
    `Material changes to this policy will be posted at ${cfg.websiteUrl} with an updated effective date. Questions: **${cfg.contactEmail}**.`
  );
  return lines.join('\n') + '\n';
}

function renderPrivacyZh(cfg) {
  const isLocal = cfg.dataCollected.every((d) => d === 'none' || d === 'local-only');
  const lines = [
    `# 隐私政策 — ${cfg.appName}`,
    '',
    DISCLAIMER_ZH,
    '',
    `- **生效日期：** ${cfg.effectiveDate}`,
    `- **运营方 / 个人信息处理者：** ${cfg.companyOrAuthor}`,
    `- **产品形态：** ${APP_TYPE_LABELS[cfg.appType].zh}`,
    `- **官方网站：** ${cfg.websiteUrl}`,
    `- **隐私联系邮箱：** ${cfg.contactEmail}`,
    '',
    '## 一、我们收集的数据与处理范围',
    ...cfg.dataCollected.map((d) => `- ${DATA_LABELS[d].zh}`),
    '',
    isLocal
      ? '由于核心计算全部在您的本地设备完成，我们无法访问、读取或出售您的本地业务文件。'
      : '我们坚持最小必要原则，仅收集实现产品核心功能与安全运维所必需的数据，绝不向任何第三方数据经纪商出售用户信息。',
    '',
    '## 二、第三方子处理方与基础设施清单',
    buildProcessorTableZh(cfg.thirdPartyProcessors),
    '',
    '## 三、数据保存期限与删除机制',
    isLocal
      ? '本地存储数据完全由您掌控，您可随时通过清除浏览器站点数据或删除本地文件即时彻底销毁。'
      : `账号与必要交易记录仅在服务存续期间及法定财税留存期内保存。发送邮件至 **${cfg.contactEmail}** 申请注销/删除后，我们将在 15–30 日内完成清理。`,
  ];

  if (cfg.regions.includes('pipl')) {
    lines.push(
      '',
      '## 四、中国《个人信息保护法》（PIPL）专项声明',
      `- **个人信息处理者：** ${cfg.companyOrAuthor}（联系邮箱：${cfg.contactEmail}）。`,
      '- **告知与单独同意（第 17 条、第 39 条）：** 我们严格遵循最小必要原则处理个人信息；涉及敏感个人信息或跨境提供前，将依法向您履行单独告知并取得明确同意。',
      `- **个人信息主体权利（第 44–49 条）：** 您依法享有知情权、决定权、查阅复制权、更正补充权、删除权及撤回同意权。请通过 **${cfg.contactEmail}** 联系我们，我们将在 **15 个工作日内** 核验并响应。`
    );
  }

  if (cfg.regions.includes('gdpr')) {
    lines.push(
      '',
      '## 欧盟与英国 GDPR 权利说明（第 13–22 条）',
      `- 欧盟/欧洲经济区及英国用户享有访问权（Art. 15）、更正权（Art. 16）、删除权/被遗忘权（Art. 17）、限制处理权（Art. 18）与数据可携权（Art. 20）。请联系 **${cfg.contactEmail}**（30 个自然日内回复）。`
    );
  }

  if (cfg.regions.includes('ccpa')) {
    lines.push(
      '',
      '## 美国加州 CCPA / CPRA 隐私权利说明',
      `- ${cfg.companyOrAuthor} **绝不出售或共享** 用户的个人信息用于跨站行为广告。加州居民可通过 **${cfg.contactEmail}** 行使知情、删除与更正权且不受歧视。`
    );
  }

  lines.push('', '## 联系方式与更新', `本政策如有重大变更将在 ${cfg.websiteUrl} 公示并更新生效日期。联系邮箱：**${cfg.contactEmail}**。`);
  return lines.join('\n') + '\n';
}

function renderTermsEn(cfg) {
  const typeClauses = {
    'web-saas': 'Access to hosted web features is provided on a subscription or freemium basis. Automated abuse, credential sharing, or reverse-engineering of paid endpoints is prohibited.',
    'mobile-app': 'Mobile app downloads and in-app purchases are additionally governed by Apple App Store or Google Play store terms. Platform billing disputes follow store policies.',
    'chrome-extension': 'Browser permissions requested by the extension are used strictly for the declared user-facing features on active pages and comply with Chrome Web Store Limited Use policies.',
    'cli-oss': 'Source code is licensed under the repository open-source license (see LICENSE). Commercial support or hosted add-ons, if offered separately, remain subject to these terms.',
    'desktop-app': 'Desktop builds grant a non-exclusive license to install and run the software on devices you own or control. Keep backups of local workspace files before major upgrades.',
  };

  return [
    `# Terms of Service — ${cfg.appName}`,
    '',
    DISCLAIMER_EN,
    '',
    `- **Effective Date:** ${cfg.effectiveDate}`,
    `- **Provider:** ${cfg.companyOrAuthor}`,
    `- **Product Type:** ${APP_TYPE_LABELS[cfg.appType].en}`,
    `- **Website:** ${cfg.websiteUrl}`,
    '',
    '## 1. Acceptance of Terms',
    `By accessing or using **${cfg.appName}**, you agree to these Terms of Service and our Privacy Policy.`,
    '',
    '## 2. License & Product-Specific Terms',
    typeClauses[cfg.appType],
    '',
    '## 3. Acceptable Use',
    '- Do not use the software for unlawful surveillance, unauthorized intrusion, malware distribution, or violation of third-party intellectual property.',
    '- You retain full ownership of all data, code, and files you create or process with the software.',
    '',
    '## 4. Disclaimer of Warranties & Limitation of Liability',
    `**${cfg.appName}** is provided **"AS IS"** and **"AS AVAILABLE"** without warranties of any kind. To the maximum extent permitted by applicable law, ${cfg.companyOrAuthor} shall not be liable for indirect, incidental, or consequential damages, and aggregate liability for paid tiers shall not exceed the fees paid by you in the preceding 12 months.`,
    '',
    '## 5. Contact',
    `Questions regarding these terms: **${cfg.contactEmail}**.`,
  ].join('\n') + '\n';
}

function renderTermsZh(cfg) {
  const typeClauses = {
    'web-saas': '本云端 Web SaaS 服务按免费或订阅制提供，禁止恶意刷量、共享商业凭据或对受保护接口进行非法逆向。',
    'mobile-app': '移动端应用下载与内购同时受 Apple App Store 或 Google Play 平台条款约束。',
    'chrome-extension': '本浏览器扩展申请的权限严格用于已声明的用户可见功能，遵守 Chrome 应用商店有限使用原则。',
    'cli-oss': '开源代码遵循仓库根目录开源协议（详见 LICENSE）；如另行提供商业托管或定制支持，适用本条款。',
    'desktop-app': '桌面端版本授予您在自有或受控设备上安装运行的非独占许可，升级前请做好本地工作区备份。',
  };

  return [
    `# 服务条款 — ${cfg.appName}`,
    '',
    DISCLAIMER_ZH,
    '',
    `- **生效日期：** ${cfg.effectiveDate}`,
    `- **服务提供方：** ${cfg.companyOrAuthor}`,
    `- **产品形态：** ${APP_TYPE_LABELS[cfg.appType].zh}`,
    `- **官方网站：** ${cfg.websiteUrl}`,
    '',
    '## 一、条款接受',
    `访问或使用 **${cfg.appName}** 即表示您同意遵守本服务条款与隐私政策。`,
    '',
    '## 二、授权与产品形态专项说明',
    typeClauses[cfg.appType],
    '',
    '## 三、合理使用规范',
    '- 严禁将本软件用于任何违法用途、未授权渗透、恶意程序传播或侵犯第三方知识产权的行为。',
    '- 您对自己使用本软件创建或处理的数据与文件保留全部所有权。',
    '',
    '## 四、免责声明与责任限制',
    `**${cfg.appName}** 按**“现状”**提供，不作任何明示或默示担保。在适用法律允许的最大范围内，${cfg.companyOrAuthor} 对间接或衍生损失不承担责任；付费用户的累计赔偿上限不超过过去 12 个月实际支付的费用。`,
    '',
    '## 五、联系方式',
    `服务条款相关咨询请联系：**${cfg.contactEmail}**。`,
  ].join('\n') + '\n';
}

function renderRefundEn(cfg) {
  const procNames = cfg.thirdPartyProcessors
    .filter((p) => p === 'stripe' || p === 'paddle')
    .map((p) => PROCESSOR_CATALOG[p].name);
  const billingLine = procNames.length
    ? `Payments and refunds are processed via **${procNames.join(' / ')}**.`
    : 'Direct or open-source sponsorship payments are handled via the checkout platform used at purchase.';

  const policyText =
    cfg.refundDays === 0
      ? `**${cfg.appName}** offers a free/open-source tier or full pre-purchase preview. Consequently, paid digital purchases are **non-refundable** once delivered, except where required by mandatory consumer protection law or verified duplicate billing.`
      : `We offer a **${cfg.refundDays}-day no-hassle refund window** from your initial purchase date. If **${cfg.appName}** does not meet your expectations, email **${cfg.contactEmail}** with your receipt/order ID within **${cfg.refundDays} calendar days** for a full refund.`;

  return [
    `# Refund Policy — ${cfg.appName}`,
    '',
    DISCLAIMER_EN,
    '',
    `- **Effective Date:** ${cfg.effectiveDate}`,
    `- **Refund Window:** ${cfg.refundDays === 0 ? 'Non-refundable (except statutory/duplicate-charge exceptions)' : `${cfg.refundDays} Calendar Days`}`,
    `- **Support Email:** ${cfg.contactEmail}`,
    '',
    '## 1. Eligibility',
    policyText,
    '',
    '## 2. Processing & Subscriptions',
    `- ${billingLine}`,
    '- Approved refunds are issued back to the original payment method within 5–10 business days.',
    '- Recurring subscriptions may be canceled anytime prior to the next billing cycle to stop future renewals.',
  ].join('\n') + '\n';
}

function renderRefundZh(cfg) {
  const policyText =
    cfg.refundDays === 0
      ? `**${cfg.appName}** 提供免费版或完整体验预览；数字商品一经交付原则上**不支持无理由退款**（法定消费者权益及重复扣款情形除外）。`
      : `自首次购买之日起，我们提供 **${cfg.refundDays} 天无忧退款保障**。如 **${cfg.appName}** 未能满足预期，请在 **${cfg.refundDays} 个自然日内** 将订单号发送至 **${cfg.contactEmail}** 申请全额退款。`;

  return [
    `# 退款政策 — ${cfg.appName}`,
    '',
    DISCLAIMER_ZH,
    '',
    `- **生效日期：** ${cfg.effectiveDate}`,
    `- **退款窗口：** ${cfg.refundDays === 0 ? '数字商品原则上不退（法定与重复扣款除外）' : `${cfg.refundDays} 个自然日`}`,
    `- **客服邮箱：** ${cfg.contactEmail}`,
    '',
    '## 一、退款条件',
    policyText,
    '',
    '## 二、退款到账与订阅取消',
    '- 审核通过的退款将在 5–10 个工作日内原路退回至原支付方式。',
    '- 周期订阅用户可随时在下一个计费周期前取消自动续费。',
  ].join('\n') + '\n';
}

function renderSecurityEn(cfg) {
  return [
    `# Security Policy — ${cfg.appName}`,
    '',
    DISCLAIMER_EN,
    '',
    `- **Security Contact:** ${cfg.contactEmail}`,
    `- **Maintainer:** ${cfg.companyOrAuthor}`,
    `- **Product URL:** ${cfg.websiteUrl}`,
    '',
    '## 1. Supported Versions',
    'Security fixes are actively backported to the latest minor/patch release on the default branch.',
    '',
    '## 2. Reporting a Vulnerability',
    `Please do **not** open public GitHub issues for undisclosed vulnerabilities. Email **${cfg.contactEmail}** with subject \`[SECURITY] ${cfg.appName}\` including:`,
    '- Affected component, version, or commit SHA',
    '- Minimal reproduction steps or proof-of-concept',
    '- Potential security impact and suggested mitigation (if known)',
    '',
    '## 3. Response SLA',
    '- **Initial Acknowledgment:** within 48 hours',
    '- **Triage & Severity Classification:** within 5 business days',
    '- **Target Remediation Window:** 7 days (Critical), 14 days (High), 30 days (Medium/Low)',
    '',
    '## 4. Coordinated Disclosure & Safe Harbor',
    'Good-faith security research conducted strictly against your own test accounts/local builds without accessing other users’ data or degrading service availability will not face legal action from us.',
  ].join('\n') + '\n';
}

function renderSecurityZh(cfg) {
  return [
    `# 安全与漏洞披露政策 — ${cfg.appName}`,
    '',
    DISCLAIMER_ZH,
    '',
    `- **安全响应邮箱：** ${cfg.contactEmail}`,
    `- **维护方：** ${cfg.companyOrAuthor}`,
    `- **产品地址：** ${cfg.websiteUrl}`,
    '',
    '## 一、漏洞上报方式',
    `请勿在公开 Issue 中披露未修复的安全漏洞。请发送邮件至 **${cfg.contactEmail}**（标题注明 \`[SECURITY] ${cfg.appName}\`），附上受影响版本、最小复现步骤及潜在影响。`,
    '',
    '## 二、响应 SLA',
    '- **首次确认：** 48 小时内',
    '- **风险定级与评估：** 5 个工作日内',
    '- **目标修复周期：** 严重 7 天 / 高危 14 天 / 中低危 30 天',
    '',
    '## 三、安全港声明',
    '对于仅在本人测试账号或本地环境中开展、不触碰他人数据且不影响服务可用性的善意安全研究，我们承诺不追究法律责任。',
  ].join('\n') + '\n';
}

function renderChecklistEn(cfg) {
  const items = [
    `# Pre-Flight Launch Compliance Checklist — ${cfg.appName}`,
    '',
    DISCLAIMER_EN,
    '',
    `- **Product:** ${cfg.appName} (${APP_TYPE_LABELS[cfg.appType].en})`,
    `- **Regions Enabled:** ${cfg.regions.map((r) => r.toUpperCase()).join(', ') || 'General'}`,
    `- **Sub-Processors:** ${cfg.thirdPartyProcessors.join(', ') || 'None'}`,
    '',
    '## Core Public Docs & GitHub',
    `- [ ] Publish \`PRIVACY_POLICY.md\`, \`TERMS_OF_SERVICE.md\`, \`REFUND_POLICY.md\`, and \`SECURITY.md\` linked from ${cfg.websiteUrl}`,
    '- [ ] Verify root `LICENSE` file is detectable in GitHub repository About panel',
    '- [ ] Run `shiplegal notices .` to generate `THIRD_PARTY_NOTICES.md` and audit any Copyleft (`GPL`/`AGPL`) or `UNKNOWN` licenses',
    `- [ ] Confirm support/privacy mailbox **${cfg.contactEmail}** receives and routes messages`,
  ];

  if (cfg.appType === 'chrome-extension') {
    items.push(
      '',
      '## Chrome Web Store Specifics',
      '- [ ] Declare exact host permissions and single-purpose description in Chrome Web Store Privacy Practices tab',
      '- [ ] Confirm zero remote executable code loaded from external CDNs (Manifest V3 strict CSP)'
    );
  }
  if (cfg.appType === 'mobile-app') {
    items.push(
      '',
      '## App Store / Google Play Specifics',
      '- [ ] Complete App Privacy Nutrition Labels (Apple) & Data Safety Form (Google Play) matching `PRIVACY_POLICY.md`',
      '- [ ] Provide in-app account deletion path if accounts are created'
    );
  }
  if (cfg.thirdPartyProcessors.includes('stripe') || cfg.thirdPartyProcessors.includes('paddle')) {
    items.push(
      '',
      '## Stripe / Paddle Payments Verification',
      '- [ ] Display refund policy, pricing currency, and support email visibly on checkout & footer',
      '- [ ] Verify webhook signature validation & test refund/dispute handling in sandbox mode'
    );
  }
  if (cfg.regions.includes('gdpr')) {
    items.push(
      '',
      '## GDPR Readiness',
      '- [ ] Confirm Data Processing Agreements (DPAs) accepted with listed sub-processors',
      '- [ ] Verify 30-day data export/deletion workflow for EU/UK requests'
    );
  }
  if (cfg.regions.includes('pipl')) {
    items.push(
      '',
      '## China PIPL Readiness',
      '- [ ] Confirm first-launch privacy summary popup & separate consent for any optional telemetry or cross-border API calls',
      '- [ ] Verify 15-working-day response procedure for user access/deletion requests'
    );
  }
  items.push(
    '',
    '## Product Hunt / Public Launch Polish',
    '- [ ] Zero external broken links and zero unreplaced template placeholders across landing page & legal docs',
    '- [ ] Open Graph / meta title + clean screenshot/demo ready'
  );
  return items.join('\n') + '\n';
}

function renderChecklistZh(cfg) {
  return [
    `# 上线前合规检查清单 — ${cfg.appName}`,
    '',
    DISCLAIMER_ZH,
    '',
    `- **产品名称：** ${cfg.appName}（${APP_TYPE_LABELS[cfg.appType].zh}）`,
    `- **覆盖法域：** ${cfg.regions.map((r) => r.toUpperCase()).join(' / ') || '通用'}`,
    '',
    '- [ ] 在官网页脚清晰挂载 `PRIVACY_POLICY.md`、`TERMS_OF_SERVICE.md`、`REFUND_POLICY.md` 与 `SECURITY.md`',
    '- [ ] 确认 GitHub 仓库根目录包含标准 `LICENSE` 文件并被 About 面板识别',
    '- [ ] 执行 `shiplegal notices .` 生成 `THIRD_PARTY_NOTICES.md` 并核查是否存在 Copyleft（GPL/AGPL）或未知协议依赖',
    `- [ ] 测试联系邮箱 **${cfg.contactEmail}** 收发正常（PIPL 15 个工作日 / GDPR 30 自然日响应）`,
    '- [ ] 确认网页端与导出文档零未替换占位符、零外链失效资源',
  ].join('\n') + '\n';
}

function combineLang(lang, enFn, zhFn) {
  if (lang === 'en') return enFn();
  if (lang === 'zh') return zhFn();
  return `${enFn().trim()}\n\n---\n\n${zhFn().trim()}\n`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function markdownToStandaloneHtml(title, markdown) {
  const safeTitle = escapeHtml(title);
  const lines = String(markdown || '').split('\n');
  const htmlParts = [];
  let inList = false;
  let inTable = false;

  const flushList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };
  const flushTable = () => {
    if (inTable) {
      htmlParts.push('</tbody></table>');
      inTable = false;
    }
  };

  const inline = (s) =>
    escapeHtml(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('|') && line.endsWith('|')) {
      flushList();
      const cells = line.slice(1, -1).split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      if (!inTable) {
        inTable = true;
        htmlParts.push('<table><thead><tr>' + cells.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>');
      } else {
        htmlParts.push('<tr>' + cells.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>');
      }
      continue;
    }
    flushTable();

    if (/^---+$/.test(line.trim())) {
      flushList();
      htmlParts.push('<hr />');
    } else if (line.startsWith('# ')) {
      flushList();
      htmlParts.push(`<h1>${inline(line.slice(2))}</h1>`);
    } else if (line.startsWith('## ')) {
      flushList();
      htmlParts.push(`<h2>${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith('> ')) {
      flushList();
      htmlParts.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
    } else if (line.startsWith('- ')) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      htmlParts.push(`<li>${inline(line.slice(2))}</li>`);
    } else if (line.trim()) {
      flushList();
      htmlParts.push(`<p>${inline(line)}</p>`);
    } else {
      flushList();
    }
  }
  flushList();
  flushTable();

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${safeTitle}</title>
<style>
  body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 820px; margin: 32px auto; padding: 0 20px 48px; color: #0f172a; line-height: 1.65; }
  h1 { font-size: 26px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; }
  h2 { font-size: 18px; margin-top: 24px; }
  blockquote { margin: 14px 0; padding: 10px 14px; background: #f8fafc; border-left: 4px solid #2563eb; color: #334155; font-size: 14px; }
  code { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; font-size: 0.92em; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; }
  @media print { body { margin: 0; max-width: none; } }
</style>
</head>
<body>
${htmlParts.join('\n')}
</body>
</html>
`;
}

export function generateLaunchPack(rawConfig = {}) {
  const cfg = normalizeConfig(rawConfig);
  const docs = {
    'PRIVACY_POLICY.md': combineLang(cfg.lang, () => renderPrivacyEn(cfg), () => renderPrivacyZh(cfg)),
    'TERMS_OF_SERVICE.md': combineLang(cfg.lang, () => renderTermsEn(cfg), () => renderTermsZh(cfg)),
    'REFUND_POLICY.md': combineLang(cfg.lang, () => renderRefundEn(cfg), () => renderRefundZh(cfg)),
    'SECURITY.md': combineLang(cfg.lang, () => renderSecurityEn(cfg), () => renderSecurityZh(cfg)),
    'LAUNCH_CHECKLIST.md': combineLang(cfg.lang, () => renderChecklistEn(cfg), () => renderChecklistZh(cfg)),
  };
  return { config: cfg, docs };
}
