const DEFAULT_TOKEN_ENDPOINT = "https://oapi.dingtalk.com/gettoken";

class DingtalkClient {
  constructor({
    appKey,
    appSecret,
    fetchImpl = globalThis.fetch,
    tokenEndpoint = DEFAULT_TOKEN_ENDPOINT,
  }) {
    if (!fetchImpl) {
      throw new Error("A fetch implementation is required. Use Node.js 18+ or provide fetchImpl.");
    }
    this.appKey = appKey;
    this.appSecret = appSecret;
    this.fetchImpl = fetchImpl;
    this.tokenEndpoint = tokenEndpoint;
  }

  async getAccessToken() {
    const url = new URL(this.tokenEndpoint);
    url.searchParams.set("appkey", this.appKey);
    url.searchParams.set("appsecret", this.appSecret);

    const response = await this.fetchImpl(url.toString(), { method: "GET" });
    const payload = await readJson(response);

    if (!response.ok) {
      throw new Error(`DingTalk access_token HTTP request failed: ${response.status}`);
    }

    if (payload.errcode !== 0) {
      throw new Error(
        `DingTalk access_token request failed: ${payload.errcode} ${payload.errmsg || ""}`.trim()
      );
    }

    if (!payload.access_token) {
      throw new Error("DingTalk access_token response did not include access_token.");
    }

    return {
      accessToken: payload.access_token,
      expiresIn: payload.expires_in,
      raw: payload,
    };
  }

  async requestJson({ url, accessToken, method = "GET", body }) {
    const endpoint = parseEndpoint(url, method);
    const target = new URL(endpoint.url);
    const headers = {
      "Content-Type": "application/json",
    };

    if (endpoint.authStyle === "query") {
      target.searchParams.set("access_token", accessToken);
    } else {
      headers["x-acs-dingtalk-access-token"] = accessToken;
    }

    const init = {
      method: endpoint.method,
      headers,
    };

    if (body !== undefined || endpoint.method !== "GET") {
      init.body = JSON.stringify(body || {});
    }

    const response = await this.fetchImpl(target.toString(), init);
    const payload = await readJson(response);

    return {
      ok: response.ok,
      status: response.status,
      url: target.toString(),
      payload,
    };
  }

  async probeDocumentApis({ accessToken, probeUrls }) {
    const results = [];
    for (const url of probeUrls) {
      try {
        const result = await this.requestJson({ url, accessToken });
        const normalized = normalizeDingtalkResult(result);
        results.push({
          url,
          ok: normalized.ok,
          status: result.status,
          code: normalized.code,
          message: normalized.message,
          payloadShape: summarizePayload(result.payload),
        });
      } catch (error) {
        results.push({
          url,
          ok: false,
          status: null,
          code: null,
          message: error.message,
          payloadShape: null,
        });
      }
    }
    return results;
  }

  async searchDocuments({ accessToken, searchUrls, keywords }) {
    const documents = [];
    const errors = [];

    for (const template of searchUrls) {
      for (const keyword of keywords) {
        const url = template.includes("{keyword}")
          ? template.replaceAll("{keyword}", encodeURIComponent(keyword))
          : appendKeyword(template, keyword);

        try {
          const result = await this.requestJson({ url, accessToken });
          if (!result.ok) {
            errors.push({
              stage: "searchDocuments",
              url,
              keyword,
              status: result.status,
              message: result.payload?.message || result.payload?.errmsg || "HTTP request failed",
            });
            continue;
          }

          for (const item of extractDocumentItems(result.payload)) {
            documents.push(normalizeDocument(item, keyword));
          }
        } catch (error) {
          errors.push({
            stage: "searchDocuments",
            url,
            keyword,
            message: error.message,
          });
        }
      }
    }

    return { documents: dedupeDocuments(documents), errors };
  }

  async listWikiWorkspaces({
    accessToken,
    operatorId,
    workspaceListUrl = "https://api.dingtalk.com/v2.0/wiki/workspaces",
  }) {
    if (!operatorId) {
      return {
        workspaces: [],
        errors: [
          {
            stage: "listWikiWorkspaces",
            message: "DINGTALK_OPERATOR_ID is required for DingTalk Wiki workspace APIs.",
          },
        ],
      };
    }

    const target = new URL(workspaceListUrl);
    if (!target.searchParams.has("operatorId")) {
      target.searchParams.set("operatorId", operatorId);
    }

    const result = await this.requestJson({ url: target.toString(), accessToken });
    const normalized = normalizeDingtalkResult(result);
    if (!normalized.ok) {
      return {
        workspaces: [],
        errors: [
          {
            stage: "listWikiWorkspaces",
            url: target.toString(),
            status: result.status,
            code: normalized.code,
            message: normalized.message || "DingTalk workspace request failed",
          },
        ],
      };
    }

    return {
      workspaces: extractWorkspaceItems(result.payload).map(normalizeWorkspace),
      errors: [],
    };
  }

  async getUserInfoByAuthCode({
    accessToken,
    authCode,
    userInfoUrl = "oapi:POST:https://oapi.dingtalk.com/topapi/v2/user/getuserinfo",
  }) {
    if (!authCode) {
      return {
        user: null,
        errors: [
          {
            stage: "getUserInfoByAuthCode",
            message: "authCode is required. Open the H5 helper page inside DingTalk to obtain it.",
          },
        ],
      };
    }

    const result = await this.requestJson({
      url: userInfoUrl,
      accessToken,
      method: "POST",
      body: { code: authCode },
    });
    const normalized = normalizeDingtalkResult(result);
    if (!normalized.ok) {
      return {
        user: null,
        errors: [
          {
            stage: "getUserInfoByAuthCode",
            url: result.url,
            status: result.status,
            code: normalized.code,
            message: normalized.message || "DingTalk authCode exchange failed",
          },
        ],
      };
    }

    const user = normalizeUserIdentity(result.payload);
    if (!user.userId) {
      return {
        user: null,
        errors: [
          {
            stage: "getUserInfoByAuthCode",
            url: result.url,
            status: result.status,
            message: "DingTalk authCode exchange succeeded but did not return userid.",
            payloadShape: summarizePayload(result.payload),
          },
        ],
      };
    }

    return { user, errors: [] };
  }

  async downloadDocumentsById({ accessToken, documentIds, contentUrls }) {
    const documents = [];
    const errors = [];

    for (const documentId of documentIds) {
      let downloaded = false;
      for (const template of contentUrls) {
        const url = fillTemplate(template, { docId: documentId, documentId });
        try {
          const result = await this.requestJson({ url, accessToken });
          const normalized = normalizeDingtalkResult(result);
          if (!normalized.ok) {
            errors.push({
              stage: "downloadDocumentsById",
              documentId,
              url,
              status: result.status,
              code: normalized.code,
              message: normalized.message || "DingTalk document content request failed",
            });
            continue;
          }

          documents.push(normalizeDocument(extractDocumentPayload(result.payload, documentId), ""));
          downloaded = true;
          break;
        } catch (error) {
          errors.push({
            stage: "downloadDocumentsById",
            documentId,
            url,
            message: error.message,
          });
        }
      }

      if (!downloaded && contentUrls.length === 0) {
        errors.push({
          stage: "downloadDocumentsById",
          documentId,
          message:
            "No document content URL template configured. Set DINGTALK_DOC_CONTENT_URLS or --content-urls.",
        });
      }
    }

    return { documents: dedupeDocuments(documents), errors };
  }
}

async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    return {
      message: `Response was not JSON: ${error.message}`,
    };
  }
}

function parseEndpoint(url, defaultMethod = "GET") {
  const legacyMatch = String(url).match(/^oapi:(GET|POST|PUT|PATCH|DELETE):(https?:\/\/.+)$/i);
  if (legacyMatch) {
    return {
      authStyle: "query",
      method: legacyMatch[1].toUpperCase(),
      url: legacyMatch[2],
    };
  }

  return {
    authStyle: "header",
    method: defaultMethod,
    url,
  };
}

function normalizeDingtalkResult(result) {
  const payload = result.payload || {};
  const code = payload.sub_code ?? payload.code ?? payload.errcode ?? null;
  const message = payload.sub_msg ?? payload.message ?? payload.errmsg ?? "";
  const dingtalkOk =
    result.ok &&
    (payload.errcode === undefined || payload.errcode === 0) &&
    (payload.code === undefined || payload.code === "0" || payload.code === 0);

  return {
    ok: dingtalkOk,
    code,
    message,
  };
}

function appendKeyword(template, keyword) {
  const url = new URL(template);
  url.searchParams.set("keyword", keyword);
  return url.toString();
}

function extractDocumentItems(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const candidates = [
    payload.items,
    payload.list,
    payload.data,
    payload.result,
    payload.data?.items,
    payload.data?.list,
    payload.result?.items,
    payload.result?.list,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

function normalizeDocument(item, keyword) {
  const id =
    item.id ||
    item.docId ||
    item.documentId ||
    item.fileId ||
    item.dentryId ||
    item.resourceId ||
    item.url ||
    item.link ||
    `document-${Buffer.from(JSON.stringify(item)).toString("base64url").slice(0, 24)}`;

  const title = item.title || item.name || item.fileName || item.docName || id;
  const url = item.url || item.link || item.webUrl || item.sourceUrl || "";
  const updatedAt = item.updatedAt || item.updateTime || item.modifiedTime || item.gmtModified || "";
  const content = item.content || item.text || item.markdown || "";

  return {
    id: String(id),
    title: String(title),
    url: String(url),
    updatedAt: String(updatedAt),
    matchedKeywords: keyword ? [keyword] : [],
    metadata: item,
    content: typeof content === "string" ? content : JSON.stringify(content, null, 2),
  };
}

function fillTemplate(template, values) {
  return String(template).replace(/\{([A-Za-z0-9_]+)\}/g, (match, key) =>
    values[key] === undefined ? match : encodeURIComponent(values[key])
  );
}

function extractWorkspaceItems(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const candidates = [
    payload.result,
    payload.data,
    payload.items,
    payload.list,
    payload.result?.items,
    payload.result?.list,
    payload.result?.workspaces,
    payload.data?.items,
    payload.data?.list,
    payload.data?.workspaces,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

function normalizeWorkspace(item) {
  const id = item.workspaceId || item.id || item.spaceId || item.wikiId || item.name;
  const name = item.name || item.title || item.workspaceName || String(id);
  return {
    id: String(id),
    name: String(name),
    raw: item,
  };
}

function normalizeUserIdentity(payload) {
  const item = payload?.result || payload?.data || payload?.user || payload || {};
  const userId = item.userid || item.userId || item.user_id || item.operatorId || "";
  const unionId = item.unionid || item.unionId || item.union_id || item.associated_unionid || "";
  const name = item.name || item.username || item.nick || "";

  return {
    userId: String(userId || ""),
    unionId: String(unionId || ""),
    name: String(name || ""),
    raw: item,
  };
}

function extractDocumentPayload(payload, documentId) {
  const item = payload?.result || payload?.data || payload?.document || payload;
  return {
    id: item.id || item.docId || item.documentId || documentId,
    ...item,
  };
}

function dedupeDocuments(documents) {
  const byId = new Map();
  for (const document of documents) {
    const existing = byId.get(document.id);
    if (!existing) {
      byId.set(document.id, document);
      continue;
    }
    existing.matchedKeywords = Array.from(
      new Set([...existing.matchedKeywords, ...document.matchedKeywords])
    );
    if (!existing.content && document.content) existing.content = document.content;
  }
  return [...byId.values()];
}

function summarizePayload(payload) {
  if (!payload || typeof payload !== "object") return typeof payload;
  return Object.fromEntries(
    Object.entries(payload)
      .slice(0, 8)
      .map(([key, value]) => [key, Array.isArray(value) ? `array(${value.length})` : typeof value])
  );
}

module.exports = {
  DingtalkClient,
  DEFAULT_TOKEN_ENDPOINT,
  appendKeyword,
  dedupeDocuments,
  extractDocumentItems,
  extractWorkspaceItems,
  fillTemplate,
  normalizeDocument,
  normalizeDingtalkResult,
  normalizeUserIdentity,
  normalizeWorkspace,
  parseEndpoint,
};
