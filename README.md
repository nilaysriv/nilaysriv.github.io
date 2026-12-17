# nilaysriv.github.io

Terminal-style portfolio of Nilay Rakesh, Full Stack and DevOps Engineer. React, TypeScript, Vite.

**Live:** https://nilaysriv.github.io/ · **Admin:** type `admin-controls` in the site's prompt

## How it works

- `main` holds the code. The `content` branch holds `content.json` and `uploads/`.
- The admin area commits to `content` and starts the `deploy` workflow. Changes are live in 1-2 minutes.

## Run locally

```sh
git worktree add content content
npm install
npm run dev      # also: npm test, npm run build
```

## One-time setup

1. Repo **Settings → Pages → Source: GitHub Actions**.
2. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new): only this repository,
   **Contents** and **Actions** read and write, with an expiry date.
3. Paste it into the admin login. Only do this on your own devices; **logout** removes it.

Color schemes are generated from [terminalcolors.com](https://terminalcolors.com/); each belongs to its own author.
