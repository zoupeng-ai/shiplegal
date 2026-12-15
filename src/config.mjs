export const VALID_APP_TYPES = ['web-saas', 'mobile-app', 'chrome-extension', 'cli-oss', 'desktop-app'];
export const VALID_DATA_COLLECTED = ['none', 'email', 'analytics', 'payments', 'local-only'];
export const VALID_PROCESSORS = ['stripe', 'paddle', 'vercel', 'github-pages', 'cloudflare', 'openai'];
export const VALID_REGIONS = ['gdpr', 'ccpa', 'pipl'];
export const VALID_REFUND_DAYS = [0, 7, 14, 30];
export const VALID_LANGS = ['en', 'zh', 'both'];

export const PROCESSOR_CATALOG = {
  stripe: {
    name: 'Stripe, Inc.',
    purposeEn: 'Payment processing, invoicing, tax calculation, and fraud prevention',
    purposeZh: '支付结算、发票开具、税务计算与反欺诈风控',
    dataEn: 'Billing contact details, payment tokens (card numbers are never stored by us), transaction metadata',
    dataZh: '账单联系信息、支付令牌（我们不存储完整银行卡号）、交易元数据',
    policyUrl: 'https://stripe.com/privacy',
  },
  paddle: {
    name: 'Paddle.com Market Ltd.',
    purposeEn: 'Merchant of Record billing, VAT/sales tax remittance, and subscription management',
    purposeZh: 'Merchant of Record 收单、全球增值税/销售税代缴与订阅管理',
    dataEn: 'Billing email, tax jurisdiction, subscription status, invoice records',
    dataZh: '账单邮箱、税务辖区、订阅状态与发票记录',
    policyUrl: 'https://www.paddle.com/legal/privacy',
  },
  vercel: {
    name: 'Vercel Inc.',
    purposeEn: 'Web application hosting, edge routing, and serverless runtime logs',
    purposeZh: 'Web 应用托管、边缘路由与无服务器运行时日志',
    dataEn: 'IP address, HTTP request headers, edge access logs',
    dataZh: 'IP 地址、HTTP 请求头与边缘访问日志',
    policyUrl: 'https://vercel.com/legal/privacy-policy',
  },
  'github-pages': {
    name: 'GitHub, Inc. (GitHub Pages)',
    purposeEn: 'Static website hosting and TLS delivery',
    purposeZh: '静态网站托管与 TLS 加密分发',
    dataEn: 'Visitor IP address for security/DDoS protection (no application cookies or user uploads)',
    dataZh: '用于安全与抗 DDoS 防护的访问者 IP（不含应用追踪 Cookie 或用户上传数据）',
    policyUrl: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  },
  cloudflare: {
    name: 'Cloudflare, Inc.',
    purposeEn: 'DNS, CDN edge caching, WAF/DDoS protection, and Workers runtime',
    purposeZh: 'DNS 解析、CDN 边缘加速、WAF/DDoS 防护与 Workers 运行时',
    dataEn: 'IP address, TLS fingerprint, security telemetry headers',
    dataZh: 'IP 地址、TLS 指纹与安全遥测请求头',
    policyUrl: 'https://www.cloudflare.com/privacypolicy/',
  },
  openai: {
    name: 'OpenAI, L.L.C.',
    purposeEn: 'AI inference API processing for user-initiated prompts',
    purposeZh: '面向用户主动触发提示词的 AI 模型推理接口处理',
    dataEn: 'User-submitted prompt text and model outputs (API traffic not used for training by default per API policy)',
    dataZh: '用户主动提交的提示词文本及模型输出（依据 API 政策默认不用于模型训练）',
    policyUrl: 'https://openai.com/policies/privacy-policy',
  },
};

export const PRESETS = {
  'local-tool': {
    id: 'local-tool',
    labelEn: 'Zero-Upload Local Web Tool',
    labelZh: '零上传纯本地 Web 工具',
    appName: 'TokenLens',
    companyOrAuthor: 'zoupeng-ai',
    contactEmail: 'security@example.com',
    websiteUrl: 'https://zoupeng-ai.github.io/tokenlens/',
    appType: 'cli-oss',
    dataCollected: ['local-only', 'none'],
    thirdPartyProcessors: ['github-pages'],
    regions: ['gdpr', 'ccpa'],
    refundDays: 0,
    lang: 'both',
  },
  'ai-saas': {
    id: 'ai-saas',
    labelEn: 'AI SaaS Web App (Stripe + OpenAI)',
    labelZh: 'AI SaaS Web 应用（Stripe + OpenAI）',
    appName: 'PromptPilot Cloud',
    companyOrAuthor: 'PromptPilot Labs LLC',
    contactEmail: 'privacy@promptpilot.example.com',
    websiteUrl: 'https://promptpilot.example.com',
    appType: 'web-saas',
    dataCollected: ['email', 'analytics', 'payments'],
    thirdPartyProcessors: ['stripe', 'vercel', 'cloudflare', 'openai'],
    regions: ['gdpr', 'ccpa'],
    refundDays: 14,
    lang: 'en',
  },
  'chrome-ext': {
    id: 'chrome-ext',
    labelEn: 'Chrome Extension',
    labelZh: 'Chrome 浏览器扩展',
    appName: 'TabVault Pro',
    companyOrAuthor: 'IndieCraft Studio',
    contactEmail: 'support@tabvault.example.com',
    websiteUrl: 'https://tabvault.example.com',
    appType: 'chrome-extension',
    dataCollected: ['local-only', 'payments'],
    thirdPartyProcessors: ['paddle'],
    regions: ['gdpr', 'ccpa'],
    refundDays: 7,
    lang: 'en',
  },
  'cn-pipl': {
    id: 'cn-pipl',
    labelEn: 'Chinese Indie Mini-Tool (PIPL)',
    labelZh: '中国独立开发者小工具（含 PIPL）',
    appName: '清账宝 LedgerMini',
    companyOrAuthor: '独立开发者工作室',
    contactEmail: 'privacy@ledgermini.example.cn',
    websiteUrl: 'https://ledgermini.example.cn',
    appType: 'desktop-app',
    dataCollected: ['local-only', 'email'],
    thirdPartyProcessors: ['cloudflare'],
    regions: ['pipl', 'gdpr'],
    refundDays: 7,
    lang: 'both',
  },
};

function parseList(val, validList, fallback) {
  let arr;
  if (Array.isArray(val)) {
    arr = val.map((x) => String(x).trim().toLowerCase()).filter(Boolean);
  } else if (typeof val === 'string') {
    arr = val.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  } else {
    arr = [...fallback];
  }
  const filtered = Array.from(new Set(arr.filter((x) => validList.includes(x))));
  return filtered;
}

export function normalizeConfig(raw = {}) {
  const preset = raw.preset && PRESETS[raw.preset] ? PRESETS[raw.preset] : null;
  const merged = { ...(preset || {}), ...raw };

  const appName = String(merged.appName || '').trim() || 'MyIndieApp';
  const companyOrAuthor = String(merged.companyOrAuthor || '').trim() || 'Independent Developer';
  const contactEmail = String(merged.contactEmail || '').trim() || 'legal@example.com';
  const websiteUrl = String(merged.websiteUrl || '').trim() || 'https://example.com';
  const effectiveDate = String(merged.effectiveDate || '').trim() || new Date().toISOString().slice(0, 10);

  const appType = VALID_APP_TYPES.includes(String(merged.appType || '').toLowerCase())
    ? String(merged.appType).toLowerCase()
    : 'web-saas';

  const dataCollected = parseList(merged.dataCollected, VALID_DATA_COLLECTED, ['local-only']);
  if (dataCollected.length === 0) dataCollected.push('local-only');

  const thirdPartyProcessors = parseList(merged.thirdPartyProcessors, VALID_PROCESSORS, []);
  const regions = parseList(merged.regions, VALID_REGIONS, ['gdpr']);

  const parsedRefund = Number(merged.refundDays);
  const refundDays = VALID_REFUND_DAYS.includes(parsedRefund) ? parsedRefund : 14;

  const lang = VALID_LANGS.includes(String(merged.lang || '').toLowerCase())
    ? String(merged.lang).toLowerCase()
    : 'en';

  return {
    appName,
    companyOrAuthor,
    contactEmail,
    websiteUrl,
    effectiveDate,
    appType,
    dataCollected,
    thirdPartyProcessors,
    regions,
    refundDays,
    lang,
  };
}
