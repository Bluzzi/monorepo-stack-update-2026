FROM node:26-alpine
WORKDIR /app

# Install PNPM:
RUN npm install -g pnpm

# Install dependencies:
COPY ./package.json5 ./pnpm-lock.yaml ./pnpm-workspace.yaml ./
COPY ./services/frontend/package.json ./services/frontend/

COPY ./packages/database ./packages/database/

#== GENERATED FROM scripts/dockerfile-dependencies ==#
COPY ./packages/database/package.json ./packages/database/
COPY ./packages/ui-kit/package.json   ./packages/ui-kit/
COPY ./services/backend/package.json  ./services/backend/
#== GENERATED FROM scripts/dockerfile-dependencies ==#

RUN pnpm install --frozen-lockfile

# Copy all folders and files:
COPY . .

# Define environment variables for execution:
ENV NODE_ENV="production"

# Build React Router:
RUN pnpm --filter=@core-service/frontend run build

# Run the server:
WORKDIR /app/services/frontend
CMD pnpm run start
