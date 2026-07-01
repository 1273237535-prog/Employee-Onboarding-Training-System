/** @type {import('next').NextConfig} */
const dingtalkH5DebugHeaders = [
  {
    key: "Access-Control-Allow-Origin",
    value: "*",
  },
  {
    key: "Access-Control-Allow-Methods",
    value: "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  },
  {
    key: "Access-Control-Allow-Headers",
    value: "Content-Type, Authorization, X-Requested-With",
  },
];

const nextConfig = {
  async headers() {
    if (process.env.DINGTALK_H5_DEBUG !== "1") {
      return [];
    }

    return [
      {
        source: "/learn",
        headers: dingtalkH5DebugHeaders,
      },
      {
        source: "/learn/:path*",
        headers: dingtalkH5DebugHeaders,
      },
      {
        source: "/_next/:path*",
        headers: dingtalkH5DebugHeaders,
      },
      {
        source: "/api/:path*",
        headers: dingtalkH5DebugHeaders,
      },
      {
        source: "/favicon.ico",
        headers: dingtalkH5DebugHeaders,
      },
    ];
  },
};

export default nextConfig;
