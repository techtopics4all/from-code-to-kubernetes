# Start from the official Node.js 26 image, small Alpine Linux edition
FROM node:26-alpine

WORKDIR /app
ENV NODE_ENV=production

# Which version of the app this image holds (set with --build-arg)
ARG VERSION=dev
ENV APP_VERSION=$VERSION

# No dependencies to install, so we only copy our files
COPY package.json ./
COPY src ./src

# Don't run as root inside the container
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
