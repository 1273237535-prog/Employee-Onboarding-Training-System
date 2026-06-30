const fs = require("node:fs/promises");
const path = require("node:path");

async function runAcceptanceCheck({ config, now = new Date() } = {}) {
  const checks = [];
  const evidenceDir = config.evidenceDir;
  const generatedAt = now.toISOString();
  const liveReportPath = path.join(evidenceDir, "live-verify.json");
  const liveMarkdownPath = path.join(evidenceDir, "live-verify.md");
  const liveReport = await readJsonIfExists(liveReportPath);

  addCheck(checks, {
    id: "liveVerify.report",
    status: liveReport ? "passed" : "blocked",
    message: liveReport
      ? "live-verify.json exists and was parsed."
      : "live-verify.json is missing.",
    nextAction: liveReport
      ? ""
      : "Run live:verify and put live-verify.json/live-verify.md in the evidence directory.",
    evidence: {
      path: liveReportPath,
    },
  });

  if (liveReport) {
    addCheck(checks, classifyLiveVerdict(liveReport));
    addCheck(checks, classifyLiveCheck(liveReport, "identity.mobileEntry"));
    addCheck(checks, classifyLiveCheck(liveReport, "identity.operatorId"));
    addCheck(checks, classifyLiveCheck(liveReport, "wiki.workspaces"));
  } else {
    addCheck(checks, blockedLiveCheck("liveVerify.verdict"));
    addCheck(checks, blockedLiveCheck("liveVerify.identity.mobileEntry"));
    addCheck(checks, blockedLiveCheck("liveVerify.identity.operatorId"));
    addCheck(checks, blockedLiveCheck("liveVerify.wiki.workspaces"));
  }

  addCheck(
    checks,
    await fileEvidenceCheck({
      id: "manualEvidence.mobileEntry",
      files: config.mobileEntryEvidenceFiles,
      message: "Mobile DingTalk H5 entry screenshot/recording evidence exists.",
      nextAction:
        "Attach a phone DingTalk workbench screenshot or recording showing the H5 identity page.",
    })
  );

  addCheck(
    checks,
    await fileEvidenceCheck({
      id: "manualEvidence.operatorId",
      files: config.operatorIdEvidenceFiles,
      message: "operatorId success page screenshot/recording evidence exists.",
      nextAction:
        "Attach a screenshot of the identity helper success page with private values redacted.",
    })
  );

  addCheck(
    checks,
    await contentEvidenceCheck({
      evidenceDir,
      allowManualImport: config.allowManualImport,
    })
  );

  addCheck(
    checks,
    await securityCheck({
      files: [liveReportPath, liveMarkdownPath],
      secretPatterns: config.secretPatterns,
    })
  );

  const summary = summarizeChecks(checks);
  const verdict = summary.failed > 0 ? "failed" : summary.blocked > 0 ? "blocked" : "pass";

  return {
    version: 1,
    generatedAt,
    command: config.command,
    evidenceDir,
    verdict,
    summary,
    checks,
  };
}

async function writeAcceptanceReport({ outputDir, report }) {
  await fs.mkdir(outputDir, { recursive: true });
  const jsonPath = path.join(outputDir, "acceptance-check.json");
  const markdownPath = path.join(outputDir, "acceptance-check.md");

  await fs.writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  await fs.writeFile(markdownPath, formatAcceptanceMarkdown(report), "utf8");

  return { jsonPath, markdownPath };
}

function formatAcceptanceMarkdown(report) {
  const lines = [
    "# DingTalk Acceptance Check",
    "",
    `Generated: ${report.generatedAt}`,
    `Verdict: ${report.verdict}`,
    `EvidenceDir: ${report.evidenceDir || ""}`,
    "",
    "## Summary",
    "",
    `- passed: ${report.summary.passed}`,
    `- failed: ${report.summary.failed}`,
    `- blocked: ${report.summary.blocked}`,
    "",
    "## Checks",
    "",
  ];

  for (const check of report.checks) {
    lines.push(`### ${check.id}`, "");
    lines.push(`- status: ${check.status}`);
    lines.push(`- message: ${check.message}`);
    if (check.nextAction) lines.push(`- nextAction: ${check.nextAction}`);
    if (check.evidence !== undefined) {
      lines.push("- evidence:");
      lines.push("```json");
      lines.push(JSON.stringify(check.evidence, null, 2));
      lines.push("```");
    }
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

function classifyLiveVerdict(liveReport) {
  if (liveReport.verdict === "passed" || liveReport.verdict === "pass") {
    return {
      id: "liveVerify.verdict",
      status: "passed",
      message: "live verify verdict is passed.",
      evidence: { verdict: liveReport.verdict },
    };
  }
  if (liveReport.verdict === "failed") {
    return {
      id: "liveVerify.verdict",
      status: "failed",
      message: "live verify verdict is failed.",
      nextAction: "Open live-verify.md and resolve failed checks before acceptance.",
      evidence: { verdict: liveReport.verdict },
    };
  }
  return {
    id: "liveVerify.verdict",
    status: "blocked",
    message: `live verify verdict is ${liveReport.verdict || "missing"}.`,
    nextAction: "Resolve blocked live verify checks before acceptance.",
    evidence: { verdict: liveReport.verdict || null },
  };
}

function classifyLiveCheck(liveReport, checkId) {
  const check = (liveReport.checks || []).find((item) => item.id === checkId);
  if (!check) {
    return {
      id: `liveVerify.${checkId}`,
      status: "blocked",
      message: `${checkId} is missing from live verify report.`,
      nextAction: "Regenerate live-verify.json with the current CLI.",
    };
  }

  return {
    id: `liveVerify.${checkId}`,
    status: check.status === "passed" ? "passed" : check.status === "failed" ? "failed" : "blocked",
    message: check.message || `${checkId}: ${check.status}`,
    nextAction: check.status === "passed" ? "" : check.nextAction || "Resolve this live verify check.",
    evidence: check.evidence,
  };
}

function blockedLiveCheck(id) {
  return {
    id,
    status: "blocked",
    message: "live verify report is missing.",
    nextAction: "Run live:verify first.",
  };
}

async function fileEvidenceCheck({ id, files, message, nextAction }) {
  const existing = [];
  const missing = [];
  for (const file of files || []) {
    if (await fileExists(file)) existing.push(file);
    else missing.push(file);
  }

  if (existing.length > 0 && missing.length === 0) {
    return {
      id,
      status: "passed",
      message,
      evidence: { files: existing },
    };
  }

  return {
    id,
    status: "blocked",
    message: `${id} is missing required screenshot/recording evidence.`,
    nextAction,
    evidence: { existing, missing, configuredCount: (files || []).length },
  };
}

async function contentEvidenceCheck({ evidenceDir, allowManualImport }) {
  const download = await docsDownloadEvidence(evidenceDir);
  if (download.ok) {
    return {
      id: "contentEvidence",
      status: "passed",
      message: "docs download evidence contains non-empty Markdown/text body.",
      evidence: download.evidence,
    };
  }

  const manual = await manualImportEvidence(path.join(evidenceDir, "manual"));
  if (allowManualImport && manual.ok) {
    return {
      id: "contentEvidence",
      status: "passed",
      message: "manual import evidence is complete; OpenAPI full-text download remains a fallback boundary.",
      evidence: manual.evidence,
    };
  }

  return {
    id: "contentEvidence",
    status: "blocked",
    message: allowManualImport
      ? "Neither docs download evidence nor manual import evidence is complete."
      : "docs download evidence is missing or empty; manual import fallback is not allowed for this check.",
    nextAction: allowManualImport
      ? "Provide docs download evidence or complete manual import evidence under evidenceDir/manual."
      : "Provide docs download evidence or rerun with --allow-manual-import if fallback is acceptable.",
    evidence: {
      docsDownload: download.evidence,
      manualImport: manual.evidence,
    },
  };
}

async function securityCheck({ files, secretPatterns }) {
  const matches = [];
  for (const file of files) {
    if (!(await fileExists(file))) continue;
    const content = await fs.readFile(file, "utf8");
    for (const pattern of secretPatterns || []) {
      if (pattern && content.includes(pattern)) {
        matches.push({ file, pattern });
      }
    }
  }

  if (matches.length > 0) {
    return {
      id: "security.noSecretLeak",
      status: "failed",
      message: "Sensitive pattern was found in evidence reports.",
      nextAction: "Delete or redact the affected reports before acceptance or GitHub handoff.",
      evidence: { matches },
    };
  }

  return {
    id: "security.noSecretLeak",
    status: "passed",
    message: "No configured sensitive pattern was found in evidence reports.",
    evidence: { scannedFiles: files, patternCount: (secretPatterns || []).length },
  };
}

async function docsDownloadEvidence(evidenceDir) {
  const indexPath = path.join(evidenceDir, "index.json");
  const index = await readJsonIfExists(indexPath);
  const evidence = {
    indexPath,
    documentCount: index?.documentCount || 0,
    fullTextCount: 0,
  };
  if (!index || !Array.isArray(index.documents)) return { ok: false, evidence };

  for (const document of index.documents) {
    if (!document.markdownPath) continue;
    const markdownPath = path.join(evidenceDir, document.markdownPath);
    if (!(await fileExists(markdownPath))) continue;
    const content = await fs.readFile(markdownPath, "utf8");
    if (content.trim()) evidence.fullTextCount += 1;
  }

  return { ok: evidence.fullTextCount > 0, evidence };
}

async function manualImportEvidence(manualDir) {
  const diagnosticsPath = path.join(manualDir, "diagnostics.json");
  const diagnostics = await readJsonIfExists(diagnosticsPath);
  const index = await readJsonIfExists(path.join(manualDir, "index.json"));
  const evidence = {
    manualDir,
    fallbackMode: diagnostics?.fallback?.mode || null,
    documentCount: index?.documentCount || 0,
    fullTextCount: 0,
  };
  if (evidence.fallbackMode !== "manual-markdown-import" || !Array.isArray(index?.documents)) {
    return { ok: false, evidence };
  }

  for (const document of index.documents) {
    const markdownPath = document.markdownPath && path.join(manualDir, document.markdownPath);
    if (!markdownPath || !(await fileExists(markdownPath))) continue;
    const content = await fs.readFile(markdownPath, "utf8");
    if (content.trim()) evidence.fullTextCount += 1;
  }

  return { ok: evidence.fullTextCount > 0, evidence };
}

async function readJsonIfExists(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function fileExists(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function summarizeChecks(checks) {
  return {
    passed: checks.filter((check) => check.status === "passed").length,
    failed: checks.filter((check) => check.status === "failed").length,
    blocked: checks.filter((check) => check.status === "blocked").length,
  };
}

function addCheck(checks, check) {
  const normalized = {
    id: check.id,
    status: check.status,
    message: check.message,
  };
  if (check.nextAction) normalized.nextAction = check.nextAction;
  if (check.evidence !== undefined) normalized.evidence = check.evidence;
  checks.push(normalized);
}

module.exports = {
  formatAcceptanceMarkdown,
  runAcceptanceCheck,
  summarizeChecks,
  writeAcceptanceReport,
};
