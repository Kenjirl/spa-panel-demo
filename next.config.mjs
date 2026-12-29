/** @type {import('next').NextConfig} */
const nextConfig = {
  // GitHub Pages only serves files, from a folder named after the repository.
  output: "export",
  basePath: "/spa-panel-demo",
  trailingSlash: true,
  reactCompiler: true,
};

export default nextConfig;
