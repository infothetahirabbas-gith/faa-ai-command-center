# Deployment

GitHub repository `infothetahirabbas-gith/faa-ai-command-center`, Vercel
project `faa-ai-command-center`, production branch `main`.

```bash
npm install
npm test
npm run build
```

Production deploys to the existing Vercel project only. No duplicate
project, no domain change. Internal application: robots disallows indexing,
metadata noindex, no sitemap. Verify the plain production URL after every
deploy: every module route HTTP 200, em dash count 0, FAA present.
Environment variables are set in Vercel project settings, never in git.
