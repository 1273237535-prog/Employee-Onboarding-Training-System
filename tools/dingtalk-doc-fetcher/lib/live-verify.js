const fs = require("node:fs/promises");
const path = require("node:path");

const { getIdentityAccessUrls } = require("./identity-server");
const { loadManualDocuments } = require("./manual-source");

async function runLiveVerify({
  config,
  client,
  now = new Date(),
  networkInterfaces,
} = {}) {
  const checks = [];
  const generatedAt = now.toISOString();
  const accessUrls = getIdentityAccessUrls({
    host: config.identityHost,
    port: config.identityPort,
    networkInterfaces,
  });

  addCheck(checks, {
    id: "env.appCredentials",
    status: config.appKey && config.appSecret ? "passed" : "blocked",
    message:
      config.appKey && config.appSecret
        ? "DingTalk AppKey/AppSecret are configured."
        : "DINGTALK_APP_KEY and DINGTALK_APP_SECRET are missing.",
    nextAction:
      config.appKey && config.appSecret
        ? ""
        : "Set DINGTALK_APP_KEY and DINGTALK_APP_SECRET in the current shell.",
    evidence: {
      appKey: config.appKeyRedacted || null,
      hasAppSecret: Boolean(config.appSecret),
    },
  });

  addCheck(checks, {
    id: "env.corpId",
    status: config.corpId ? "passed" : "blocked",
    message: config.corpId
      ? "DINGTALK_CORP_ID is configured."
      : "DINGTALK_CORP_ID is missing; mobile H5 authCode verification is not complete.",
    nextAction: config.corpId ? "" : "Set DINGTALK_CORP_ID before running identity:server.",
    evidence: {
      corpId: config.corpId || null,
    },
  });

  addCheck(checks, {
    id: "identity.mobileEntry",
    status: config.mobileEntryVerified ? "passed" : "blocked",
    message: config.mobileEntryVerified
      ? "Mobile DingTalk H5 entry has been manually marked as verified."
      : "Mobile DingTalk H5 entry has not been verified in this run.",
    nextAction: config.mobileEntryVerified
      ? ""
      : "Open identity:server from the DingTalk mobile workbench, then rerun with DINGTALK_MOBILE_ENTRY_VERIFIED=1 or --mobile-entry-verified.",
    evidence: {
      accessUrls,
      host: config.identityHost,
      port: config.identityPort,
    },
  });

  addCheck(checks, {
    id: "identity.operatorId",
    status: config.operatorId ? "passed" : "blocked",
    message: config.operatorId
      ? "DINGTALK_OPERATOR_ID is configured."
      : "DINGTALK_OPERATOR_ID is missing.",
    nextAction: config.operatorId
      ? ""
      : "Run identity:server in DingTalk H5 and copy the returned DINGTALK_OPERATOR_ID.",
    evidence: {
      hasOperatorId: Boolean(config.operatorId),
    },
  });

  let accessToken = "";
  if (config.appKey && config.appSecret) {
    try {
      const token = await client.getAccessToken();
      accessToken = token.accessToken;
      addCheck(checks, {
        id: "auth.accessToken",
        status: "passed",
        message: "DingTalk access_token request succeeded.",
        evidence: {
          expiresIn: token.expiresIn || null,
        },
      });
    } catch (error) {
      addCheck(checks, {
        id: "auth.accessToken",
        status: "failed",
        message: error.message,
        nextAction: "Check AppKey/AppSecret and DingTalk app status.",
      });
    }
  } else {
    addCheck(checks, {
      id: "auth.accessToken",
      status: "blocked",
      message: "access_token was not requested because AppKey/AppSecret are missing.",
      nextAction: "Set DingTalk app credentials and rerun live:verify.",
    });
  }

  if (accessToken && config.operatorId) {
    try {
      const workspaceResult = await client.listWikiWorkspaces({
        accessToken,
        operatorId: config.operatorId,
      });
      if (workspaceResult.errors.length > 0) {
        addCheck(checks, {
          id: "wiki.workspaces",
          status: "failed",
          message: workspaceResult.errors.map((error) => error.message).join("; "),
          nextAction:
            "Confirm Wiki.Workspace.Read is enabled and the current user can read the target knowledge base.",
          evidence: {
            errors: workspaceResult.errors,
          },
        });
      } else {
        addCheck(checks, {
          id: "wiki.workspaces",
          status: "passed",
          message: "DingTalk Wiki workspaces request succeeded.",
          evidence: {
            count: workspaceResult.workspaces.length,
            items: workspaceResult.workspaces.map((workspace) => ({
              id: workspace.id,
              name: workspace.name,
            })),
          },
        });
      }
    } catch (error) {
      addCheck(checks, {
        id: "wiki.workspaces",
        status: "failed",
        message: error.message,
        nextAction: "Check Wiki.Workspace.Read permission and operatorId.",
      });
    }
  } else {
    addCheck(checks, {
      id: "wiki.workspaces",
      status: "blocked",
      message: "Wiki workspace verification needs both access_token and DINGTALK_OPERATOR_ID.",
      nextAction: "Fix app credentials and operatorId, then rerun live:verify.",
    });
  }

  await verifyDocumentDownload({ checks, config, client, accessToken });
  await verifyManualImport({ checks, config });

  const summary = summarizeChecks(checks);
  const verdict = summary.failed > 0 ? "failed" : summary.blocked > 0 ? "blocked" : "passed";

  return {
    version: 1,
    generatedAt,
    command: config.command,
    verdict,
    summary,
    security: {
      redacted: true,
      redactedFields: [
        "DINGTALK_APP_KEY",
        "DINGTALK_APP_SECRET",
        "access_token",
        "DINGTALK_OPERATOR_ID",
      ],
      note:
        "Reports intentionally store only redacted credential evidence and boolean identity flags. Do not commit local .env files, terminal logs, or data/dingtalk-docs live reports without review.",
    },
    checks,
  };
}

async function verifyDocumentDownload({ checks, config, client, accessToken }) {
  if (config.documentIds.length === 0 || config.documentContentUrls.length === 0) {
    addCheck(checks, {
      id: "docs.download",
      status: "blocked",
      message:
        "Document full-text download is not configured. Set DINGTALK_DOC_IDS and DINGTALK_DOC_CONTENT_URLS.",
      nextAction:
        "Confirm a real DingTalk content/export API. Otherwise use manual:import for exported Markdown.",
      evidence: {
        documentIdsConfigured: config.documentIds.length,
        contentUrlsConfigured: config.documentContentUrls.length,
      },
    });
    return;
  }

  if (!accessToken) {
    addCheck(checks, {
      id: "docs.download",
      status: "blocked",
      message: "Document full-text download needs a valid access_token.",
      nextAction: "Fix DingTalk app credentials and rerun live:verify.",
    });
    return;
  }

  const result = await client.downloadDocumentsById({
    accessToken,
    documentIds: config.documentIds,
    contentUrls: config.documentContentUrls,
  });
  const fullTextDocuments = result.documents.filter((document) =>
    String(document.content || "").trim()
  );

  if (result.documents.length > 0 && fullTextDocuments.length === result.documents.length) {
    addCheck(checks, {
      id: "docs.download",
      status: "passed",
      message: "DingTalk document full-text download succeeded.",
      evidence: {
        requestedCount: config.documentIds.length,
        documentCount: result.documents.length,
        fullTextCount: fullTextDocuments.length,
      },
    });
    return;
  }

  if (result.documents.length > 0 && fullTextDocuments.length === 0) {
    addCheck(checks, {
      id: "docs.download",
      status: "failed",
      message:
        "DingTalk document response returned metadata only; no Markdown/text body was downloaded.",
      nextAction: "Confirm the content/export API and response field mapping before marking full-text download as passed.",
      evidence: {
        requestedCount: config.documentIds.length,
        documentCount: result.documents.length,
        fullTextCount: 0,
        errors: result.errors,
      },
    });
    return;
  }

  addCheck(checks, {
    id: "docs.download",
    status: "failed",
    message:
      result.errors.map((error) => error.message).join("; ") ||
      "No DingTalk document body was downloaded.",
    nextAction:
      "Check DINGTALK_DOC_CONTENT_URLS, document IDs, app permissions, and user document visibility.",
    evidence: {
      requestedCount: config.documentIds.length,
      documentCount: result.documents.length,
      fullTextCount: fullTextDocuments.length,
      errors: result.errors,
    },
  });
}

async function verifyManualImport({ checks, config }) {
  if (config.sourceFiles.length === 0 && config.docLinks.length === 0) {
    addCheck(checks, {
      id: "manualImport",
      status: "skipped",
      message: "No manual DingTalk Markdown/text exports are configured.",
      nextAction:
        "If OpenAPI full-text download is unavailable, export Markdown/text and rerun manual:import.",
    });
    return;
  }

  try {
    const documents = await loadManualDocuments({
      sourceFiles: config.sourceFiles,
      docLinks: config.docLinks,
      keywords: config.keywords,
    });
    addCheck(checks, {
      id: "manualImport",
      status: "passed",
      message:
        "Manual Markdown/text fallback is available. This does not prove DingTalk OpenAPI full-text download.",
      evidence: {
        documentCount: documents.length,
      },
    });
  } catch (error) {
    addCheck(checks, {
      id: "manualImport",
      status: "failed",
      message: error.message,
      nextAction: "Check DINGTALK_SOURCE_FILES paths and rerun manual:import.",
    });
  }
}

async function writeLiveVerifyReport({ outputDir, report }) {
  await fs.mkdir(outputDir, { recursive: true });
  const jsonPath = path.join(outputDir, "live-verify.json");
  const markdownPath = path.join(outputDir, "live-verify.md");

  await fs.writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  await fs.writeFile(markdownPath, formatLiveVerifyMarkdown(report), "utf8");

  return {
    jsonPath,
    markdownPath,
  };
}

function formatLiveVerifyMarkdown(report) {
  const lines = [
    "# DingTalk Live Verify Report",
    "",
    `Generated: ${report.generatedAt}`,
    `Verdict: ${report.verdict}`,
    "",
    "## Summary",
    "",
    `- passed: ${report.summary.passed}`,
    `- failed: ${report.summary.failed}`,
    `- blocked: ${report.summary.blocked}`,
    `- skipped: ${report.summary.skipped}`,
    "",
    "## Security",
    "",
    `- redacted: ${report.security?.redacted === true}`,
    `- redactedFields: ${(report.security?.redactedFields || []).join(", ")}`,
    `- note: ${report.security?.note || "No security metadata recorded."}`,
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

function summarizeChecks(checks) {
  return {
    passed: checks.filter((check) => check.status === "passed").length,
    failed: checks.filter((check) => check.status === "failed").length,
    blocked: checks.filter((check) => check.status === "blocked").length,
    skipped: checks.filter((check) => check.status === "skipped").length,
  };
}

function addCheck(checks, check) {
  checks.push({
    id: check.id,
    status: check.status,
    message: check.message,
    ...(check.nextAction ? { nextAction: check.nextAction } : {}),
    ...(check.evidence !== undefined ? { evidence: check.evidence } : {}),
  });
}

module.exports = {
  formatLiveVerifyMarkdown,
  runLiveVerify,
  summarizeChecks,
  writeLiveVerifyReport,
};
