const fs = require("node:fs/promises");
const path = require("node:path");
const { ensureTrailingNewline, safeFileName } = require("./output");

async function syncToObsidianVault({ outputDir, vaultDir, targetDirName = "钉钉文档导入" }) {
  if (!vaultDir) {
    throw new Error("Obsidian vault directory is required.");
  }

  const indexPath = path.join(outputDir, "index.json");
  const index = JSON.parse(await fs.readFile(indexPath, "utf8"));
  const targetDir = path.join(vaultDir, targetDirName);
  await fs.mkdir(targetDir, { recursive: true });

  const links = [];
  for (const document of index.documents || []) {
    const title = document.title || document.id;
    const targetName = `${safeFileName(title)}.md`;
    const markdown = await fs.readFile(path.join(outputDir, document.markdownPath), "utf8");
    await fs.writeFile(path.join(targetDir, targetName), ensureTrailingNewline(markdown), "utf8");
    links.push(`- [[${path.basename(targetName, ".md")}]]`);
  }

  const nav = [
    "---",
    "source: dingtalk-doc-fetcher",
    `generated: ${new Date().toISOString()}`,
    "---",
    "",
    "# 钉钉文档导入",
    "",
    ...links,
    "",
  ].join("\n");

  await fs.writeFile(path.join(targetDir, "00 导航.md"), nav, "utf8");

  return {
    vaultDir,
    targetDir,
    syncedCount: links.length,
  };
}

module.exports = {
  syncToObsidianVault,
};
