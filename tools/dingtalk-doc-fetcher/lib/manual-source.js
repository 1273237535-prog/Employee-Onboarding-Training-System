const fs = require("node:fs/promises");
const path = require("node:path");

async function loadManualDocuments({ sourceFiles = [], docLinks = [], keywords = [] }) {
  const documents = [];

  for (let index = 0; index < sourceFiles.length; index += 1) {
    const filePath = sourceFiles[index];
    const content = await fs.readFile(filePath, "utf8");
    const title = extractTitle(content) || path.basename(filePath, path.extname(filePath));
    const url = docLinks[index] || "";

    documents.push({
      id: stableId(url || filePath),
      title,
      url,
      updatedAt: "",
      matchedKeywords: findMatchedKeywords(`${title}\n${content}`, keywords),
      metadata: {
        sourceType: "manual-export",
        filePath,
      },
      content,
    });
  }

  for (let index = sourceFiles.length; index < docLinks.length; index += 1) {
    const url = docLinks[index];
    documents.push({
      id: stableId(url),
      title: url,
      url,
      updatedAt: "",
      matchedKeywords: [],
      metadata: {
        sourceType: "manual-link",
      },
      content: `# 钉钉原始文档链接\n\n${url}\n`,
    });
  }

  return documents;
}

function extractTitle(content) {
  const heading = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.startsWith("# "));
  return heading ? heading.replace(/^#\s+/, "").trim() : "";
}

function findMatchedKeywords(text, keywords) {
  return keywords.filter((keyword) => text.includes(keyword));
}

function stableId(value) {
  const hash = Buffer.from(String(value)).toString("base64url").slice(0, 32);
  return `manual-${hash}`;
}

module.exports = {
  extractTitle,
  findMatchedKeywords,
  loadManualDocuments,
  stableId,
};
