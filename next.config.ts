import type { NextConfig } from "next";

// App estático: `next build` gera a pasta `out/` com HTML, CSS e JS puros.
// Não há servidor: as telas falam direto com o Supabase (o RLS protege os dados)
// e o que precisa de chave secreta roda nas Edge Functions do Supabase.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,          // /go-cl/ → go-cl/index.html (funciona em qualquer hospedagem)
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
