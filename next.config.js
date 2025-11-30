/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // !! ATENÇÃO !!
    // Perigosamente permite que builds de produção terminem mesmo com erros de tipo.
    ignoreBuildErrors: true,
  },
  eslint: {
    // Aviso: Isso permite que builds de produção terminem mesmo com erros de ESLint.
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;