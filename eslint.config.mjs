import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "src/generated/**", "next-env.d.ts", "test-results/**", "playwright-report/**", ".tmp/**"] },
  ...nextVitals,
  ...nextTs,
];
export default config;
