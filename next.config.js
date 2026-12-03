const nextConfig = {
  trailingSlash: false,
  webpack: (config) => {
    // Import .glsl files as raw strings
    config.module.rules.push({ test: /\.glsl$/, type: "asset/source" });
    return config;
  },
};

module.exports = nextConfig
