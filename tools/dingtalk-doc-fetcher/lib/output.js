const fs = require("node:fs/promises");
const path = require("node:path");

async function writeFetchResult({ outputDir, keywords, documents = [], errors = [], diagnostics = {} }) {
  const documentsDir = path.join(outputDir, "documents");
  await fs.mkdir(documentsDir, { recursive: true });

  const generatedAt = new Date().toISOString();
  const indexDocuments = [];

  for (const document of documents) {
    const safeId = safeFileName(document.id);
    const metadataPath = path.join("documents", `${safeId}.json`);
    const markdownPath = path.join("documents", `${safeId}.md`);

    const metadata = {
      id: document.id,
      title: document.title,
      sourceUrl: document.url,
      updatedAt: document.updatedAt,
      matchedKeywords: document.matchedKeywords || [],
      metadata: document.metadata || {},
    };

    await fs.writeFile(
      path.join(outputDir, metadataPath),
      `${JSON.stringify(metadata, null, 2)}\n`,
      "utf8"
    );
    await fs.writeFile(
      path.join(outputDir, markdownPath),
      ensureTrailingNewline(document.content || `# ${document.title || document.id}\n`),
      "utf8"
    );

    indexDocuments.push({
      id: document.id,
      title: document.title,
      sourceUrl: document.url,
      updatedAt: document.updatedAt,
      matchedKeywords: document.matchedKeywords || [],
      metadataPath,
      markdownPath,
    });
  }

  const index = {
    generatedAt,
    keywords,
    documentCount: indexDocuments.length,
    documents: indexDocuments,
  };

  await fs.writeFile(path.join(outputDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");

  if (errors.length > 0) {
    await fs.writeFile(
      path.join(outputDir, "errors.json"),
      `${JSON.stringify(errors, null, 2)}\n`,
      "utf8"
    );
  }

  if (Object.keys(diagnostics).length > 0) {
    await fs.writeFile(
      path.join(outputDir, "diagnostics.json"),
      `${JSON.stringify(diagnostics, null, 2)}\n`,
      "utf8"
    );
  }

  return {
    outputDir,
    documentCount: indexDocuments.length,
    errorCount: errors.length,
  };
}

function ensureTrailingNewline(value) {
  return value.endsWith("\n") ? value : `${value}\n`;
}

function safeFileName(value) {
  return String(value)
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 160);
}

module.exports = {
  ensureTrailingNewline,
  safeFileName,
  writeFetchResult,
};
