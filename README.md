# Alison's Sourdough

A sourdough recipe and calculator that can be installed on a phone and used offline after its first visit.

## Deploy to GitHub Pages

1. Push this repository to GitHub, with the site files on the `main` branch.
2. In **Settings → Pages**, select **GitHub Actions** as the build and deployment source.
3. The Pages workflow deploys on pushes to `main`; it can also be run manually from the Actions tab. Open the deployment URL shown by the workflow or in Pages settings.

The site uses relative paths and works at either a domain root or a repository subpath. Open it over HTTPS: service workers and installation require a secure context (localhost is also supported for local development). Visit once while online to cache the app and recipe, then use your browser's install or Add to Home Screen option. Installation availability and wording vary by browser.
