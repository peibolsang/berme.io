import { writeFile } from "node:fs/promises";

const content = [
  "robotsTxt", "sitemap", "linkHeaders", "dnsAid", "markdownNegotiation",
  "searchForAgents", "robotsTxtAiRules", "contentSignals",
];
const all = [
  ...content, "webBotAuth", "apiCatalog", "oauthDiscovery", "oauthProtectedResource",
  "authMd", "mcpServerCard", "agentSkills", "webMcp", "ard", "personalAgentProtocol",
  "x402", "mpp", "ucp", "acp",
];

for (const [profile, enabledChecks] of Object.entries({ content, all })) {
  const response = await fetch("https://isitagentready.com/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://berme.io/", enabledChecks }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(`Scanner returned ${response.status}`);
  const result = await response.json();
  await writeFile(`agent-scan-${profile}.json`, JSON.stringify(result, null, 2));
  console.log(profile, result.level, result.levelName);
  for (const checks of Object.values(result.checks)) {
    for (const [name, check] of Object.entries(checks)) {
      if (enabledChecks.includes(name)) console.log(name, check.status, check.message);
    }
  }
}
