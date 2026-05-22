require("dotenv").config();

const { defineConfig } = require("prisma/config");

function withSsl(url) {
  if (!url) return url;
  if (url.includes("sslmode=")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}sslmode=require`;
}

module.exports = defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    url: withSsl(process.env.DATABASE_URL),
  },
});