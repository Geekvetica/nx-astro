# Container image of the nx-astro site, published to GHCR by
# .github/workflows/site-image.yml.
#
# The site is built outside the image (pnpm exec nx build site), so this
# build runs no package manager and needs no secrets. Build context: the
# repository root, filtered by Dockerfile.dockerignore.
FROM nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e

COPY apps/site/container/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/apps/site/ /usr/share/nginx/html/

EXPOSE 8080
