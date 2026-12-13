const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://berme.io";

export const searchDiscovery = {
  endpoint: origin + "/.well-known/search?q={query}",
  method: "GET",
  instructions: "Search berme.io by keyword. Read the Markdown results and cite the canonical HTML links.",
  documentation: origin + "/llms.txt",
};

export const searchFrontMatter = [
  "---",
  "agent:",
  ...Object.entries(searchDiscovery).map(([name, value]) => `  ${name}: ${JSON.stringify(value)}`),
  "---",
  "",
].join("\n");
