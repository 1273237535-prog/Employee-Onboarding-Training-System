#!/usr/bin/env node
const { loadConfig } = require("./lib/config");
const { runAcceptanceCheck, writeAcceptanceReport } = require("./lib/acceptance-check");
const { DingtalkClient } = require("./lib/dingtalk-client");
const { startIdentityServer } = require("./lib/identity-server");
const { runLiveVerify, writeLiveVerifyReport } = require("./lib/live-verify");
const { loadManualDocuments } = require("./lib/manual-source");
const { syncToObsidianVault } = require("./lib/obsidian-sync");
const { writeFetchResult } = require("./lib/output");

async function main({ env = process.env, argv = process.argv.slice(2), fetchImpl = globalThis.fetch } = {}) {
  const config = loadConfig({ env, argv });

  if (config.command === "obsidian:sync") {
    const result = await syncToObsidianVault({
      outputDir: config.outputDir,
      vaultDir: config.obsidianVault,
      targetDirName: config.obsidianTargetDir,
    });
    console.log(`Synced ${result.syncedCount} document(s) to ${result.targetDir}`);
    return {
      outputDir: config.outputDir,
      documentCount: result.syncedCount,
      errorCount: 0,
      obsidian: result,
    };
  }

  if (config.command === "acceptance:check" || config.command === "evidence:check") {
    console.log("Running DingTalk acceptance evidence check...");
    const report = await runAcceptanceCheck({ config });
    const files = await writeAcceptanceReport({
      outputDir: config.acceptanceOutputDir,
      report,
    });
    console.log(`DingTalk acceptance verdict: ${report.verdict}`);
    console.log(`Wrote ${files.jsonPath}`);
    console.log(`Wrote ${files.markdownPath}`);
    return {
      outputDir: config.acceptanceOutputDir,
      documentCount: 0,
      errorCount: report.summary.failed + report.summary.blocked,
      acceptance: report,
      files,
    };
  }

  if (config.command === "manual:import") {
    console.log("Loading manual exported DingTalk Markdown/text files...");
    const documents = await loadManualDocuments({
      sourceFiles: config.sourceFiles,
      docLinks: config.docLinks,
      keywords: config.keywords,
    });
    const result = await writeFetchResult({
      outputDir: config.outputDir,
      keywords: config.keywords,
      documents,
      errors: [],
      diagnostics: {
        command: config.command,
        manualSourceFilesConfigured: config.sourceFiles.length,
        manualDocLinksConfigured: config.docLinks.length,
        fallback: {
          mode: "manual-markdown-import",
          reason:
            "DingTalk document content API is not confirmed or available for this app. Imported local Markdown/text exports instead.",
        },
      },
    });
    console.log(`Wrote ${result.documentCount} manual document(s) to ${result.outputDir}`);
    return result;
  }

  const client = new DingtalkClient({
    appKey: config.appKey,
    appSecret: config.appSecret,
    fetchImpl,
  });

  if (config.command === "doctor" || config.command === "live:verify") {
    console.log("Running DingTalk live verification...");
    const report = await runLiveVerify({ config, client });
    const files = await writeLiveVerifyReport({
      outputDir: config.outputDir,
      report,
    });
    console.log(`DingTalk live verification verdict: ${report.verdict}`);
    console.log(`Wrote ${files.jsonPath}`);
    console.log(`Wrote ${files.markdownPath}`);
    return {
      outputDir: config.outputDir,
      documentCount: 0,
      errorCount: report.summary.failed + report.summary.blocked,
      liveVerify: report,
      files,
    };
  }

  if (config.command === "identity:server") {
    const started = await startIdentityServer({ config, client });
    console.log(`DingTalk H5 identity helper is listening at ${started.url}`);
    for (const accessUrl of started.accessUrls || []) {
      console.log(`Candidate access URL: ${accessUrl}`);
    }
    console.log("Open this URL inside the DingTalk H5 micro-app container to obtain DINGTALK_OPERATOR_ID.");
    await new Promise((resolve) => started.server.on("close", resolve));
    return {
      outputDir: config.outputDir,
      documentCount: 0,
      errorCount: 0,
      identityServer: {
        url: started.url,
      },
    };
  }

  const diagnostics = {
    appKey: config.appKeyRedacted,
    hasAppSecret: Boolean(config.appSecret),
    corpId: config.corpId || null,
    agentId: config.agentId || null,
    hasUnionId: Boolean(config.unionId),
    hasOperatorId: Boolean(config.operatorId),
    probeUrls: config.probeUrls,
    searchUrlsConfigured: config.searchUrls.length,
    manualSourceFilesConfigured: config.sourceFiles.length,
    manualDocLinksConfigured: config.docLinks.length,
    command: config.command,
  };
  const errors = [];
  let documents = [];

  console.log(`Using DingTalk AppKey ${config.appKeyRedacted}`);
  console.log("Requesting DingTalk access_token...");

  const token = await client.getAccessToken();
  diagnostics.accessToken = {
    ok: true,
    expiresIn: token.expiresIn || null,
  };
  console.log(`access_token acquired; expires_in=${token.expiresIn || "unknown"}`);

  if (config.command === "workspaces:list") {
    console.log("Listing DingTalk Wiki workspaces...");
    const workspaceResult = await client.listWikiWorkspaces({
      accessToken: token.accessToken,
      operatorId: config.operatorId,
    });
    diagnostics.workspaces = {
      count: workspaceResult.workspaces.length,
      items: workspaceResult.workspaces.map((workspace) => ({
        id: workspace.id,
        name: workspace.name,
      })),
    };
    errors.push(...workspaceResult.errors);
  } else if (config.command === "docs:download") {
    console.log("Downloading DingTalk documents by configured document IDs...");
    const downloadResult = await client.downloadDocumentsById({
      accessToken: token.accessToken,
      documentIds: config.documentIds,
      contentUrls: config.documentContentUrls,
    });
    documents = downloadResult.documents;
    errors.push(...downloadResult.errors);
  } else if (config.command === "docs:list") {
    if (config.searchUrls.length > 0) {
      console.log("Searching DingTalk documents with configured search URLs...");
      const searchResult = await client.searchDocuments({
        accessToken: token.accessToken,
        searchUrls: config.searchUrls,
        keywords: config.keywords,
      });
      documents = searchResult.documents;
      errors.push(...searchResult.errors);
    } else {
      errors.push({
        stage: "docs:list",
        message:
          "Document list/search needs DINGTALK_DOC_SEARCH_URLS or --search-urls until the exact DingTalk document list endpoint is confirmed for this app.",
      });
    }
  } else if (config.command === "whoami") {
    diagnostics.whoami = {
      operatorId: config.operatorId || null,
      unionId: config.unionId || null,
      note:
        "Server-side whoami cannot derive operatorId from AppKey/AppSecret alone. Use H5免登 to obtain userId, or pass DINGTALK_OPERATOR_ID.",
    };
  } else {
    console.log("Probing DingTalk document/knowledge APIs...");
    const probeResults = await client.probeDocumentApis({
      accessToken: token.accessToken,
      probeUrls: config.probeUrls,
    });
    diagnostics.probes = probeResults;

    const successfulProbe = probeResults.find((probe) => probe.ok);
    if (!successfulProbe) {
      errors.push({
        stage: "probeDocumentApis",
        message:
          "No configured DingTalk document/knowledge probe endpoint returned success. Check whether this H5 app has document or knowledge-base read permissions, or provide DINGTALK_DOC_SEARCH_URLS for the exact API endpoint.",
        probes: probeResults,
      });
    }

    if (!config.probeOnly && config.searchUrls.length > 0) {
      console.log("Searching DingTalk documents with configured search URLs...");
      const searchResult = await client.searchDocuments({
        accessToken: token.accessToken,
        searchUrls: config.searchUrls,
        keywords: config.keywords,
      });
      documents = searchResult.documents;
      errors.push(...searchResult.errors);
    } else if (!config.probeOnly) {
      errors.push({
        stage: "searchDocuments",
        message:
          "Document search was skipped because DINGTALK_DOC_SEARCH_URLS is not configured. Token and permission probes were completed.",
      });
    }
  }

  if (documents.length === 0 && (config.sourceFiles.length > 0 || config.docLinks.length > 0)) {
    console.log("Loading manual exported files or source links...");
    try {
      documents = await loadManualDocuments({
        sourceFiles: config.sourceFiles,
        docLinks: config.docLinks,
        keywords: config.keywords,
      });
    } catch (error) {
      errors.push({
        stage: "loadManualDocuments",
        message: error.message,
      });
    }
  }

  const result = await writeFetchResult({
    outputDir: config.outputDir,
    keywords: config.keywords,
    documents,
    errors,
    diagnostics,
  });

  console.log(`Wrote ${result.documentCount} document(s) to ${result.outputDir}`);
  if (result.errorCount > 0) {
    console.log(`Recorded ${result.errorCount} diagnostic/error item(s).`);
  }

  return result;
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  main,
};
