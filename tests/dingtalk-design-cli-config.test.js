const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

const rootDir = path.resolve(__dirname, "..");

test("package exposes DingTalk Design CLI local H5 scripts without changing fixed dev port", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(rootDir, "package.json"), "utf8")
  );

  assert.equal(
    packageJson.scripts.dev,
    "next dev --hostname 127.0.0.1 --port 3000"
  );
  assert.equal(
    packageJson.scripts["preview:dev"],
    "next dev --hostname 127.0.0.1 --port 3000"
  );
  assert.equal(
    packageJson.scripts["ding:h5"],
    "ding dev web --targetH5Url http://127.0.0.1:3000/learn"
  );
  assert.equal(
    packageJson.scripts["dingtalk:h5"],
    "ding dev web --targetH5Url http://127.0.0.1:3000/learn"
  );
  assert.equal(
    packageJson.scripts["dev:dingtalk"],
    "node scripts/dingtalk-h5-next.cjs"
  );
});

test("DingTalk Design CLI config contains placeholders only", () => {
  const config = JSON.parse(
    fs.readFileSync(path.join(rootDir, "ding.config.json"), "utf8")
  );

  assert.equal(config.projectType, "h5");
  assert.equal(config.h5.targetH5Url, "http://127.0.0.1:3000/learn");
  assert.equal(config.placeholders.miniAppId, "<DINGTALK_H5_MINI_APP_ID>");
  assert.equal(config.placeholders.corpId, "<DINGTALK_CORP_ID>");
  assert.equal(Object.hasOwn(config, "token"), false);
  assert.equal(Object.hasOwn(config, "appSecret"), false);
  assert.equal(Object.hasOwn(config, "clientSecret"), false);
});

test("Next CORS headers are only enabled for DingTalk H5 debug mode", async () => {
  const configUrl = `${pathToFileURL(path.join(rootDir, "next.config.mjs")).href}?test=${Date.now()}`;
  const previous = process.env.DINGTALK_H5_DEBUG;

  try {
    delete process.env.DINGTALK_H5_DEBUG;
    const nextConfig = (await import(configUrl)).default;
    assert.deepEqual(await nextConfig.headers(), []);

    process.env.DINGTALK_H5_DEBUG = "1";
    const headers = await nextConfig.headers();
    const sources = headers.map((entry) => entry.source);
    assert.deepEqual(sources, [
      "/learn",
      "/learn/:path*",
      "/_next/:path*",
      "/api/:path*",
      "/favicon.ico",
    ]);
    assert.equal(
      headers[0].headers.some(
        (header) =>
          header.key === "Access-Control-Allow-Origin" && header.value === "*"
      ),
      true
    );
  } finally {
    if (previous === undefined) {
      delete process.env.DINGTALK_H5_DEBUG;
    } else {
      process.env.DINGTALK_H5_DEBUG = previous;
    }
  }
});
