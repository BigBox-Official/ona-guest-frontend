import { defineConfig } from '@hey-api/openapi-ts';

// The guest OpenAPI document (non-production APIs only). Set OPENAPI_URL to point elsewhere;
// the generate:sdk:* scripts set it per environment. The output is gitignored and built in CI.
const input = process.env.OPENAPI_URL ?? 'http://localhost:3000/guest-api-docs/swagger/api-json';

export default defineConfig({
  input,
  output: { path: 'src/api/sdk', clean: true },
  plugins: [
    '@hey-api/typescript',
    // Base URL and interceptors are set at runtime in src/api/client.ts.
    { name: '@hey-api/client-fetch', runtimeConfigPath: './src/api/client' },
    '@hey-api/sdk',
  ],
});
