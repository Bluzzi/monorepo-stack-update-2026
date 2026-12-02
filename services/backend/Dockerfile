FROM node:26-alpine
WORKDIR /app

# Install PNPM:
RUN npm install -g pnpm

# Install dependencies:
COPY ./package.json5 ./pnpm-lock.yaml ./pnpm-workspace.yaml ./
COPY ./services/backend/package.json ./services/backend/

COPY ./packages/database ./packages/database/

#== GENERATED FROM scripts/dockerfile-dependencies ==#
COPY ./packages/database/package.json ./packages/database/
#== GENERATED FROM scripts/dockerfile-dependencies ==#

RUN pnpm install --frozen-lockfile

# Copy all folders and files:
COPY . .

# Define environment variables for execution:
ENV NODE_ENV="production"

# Run the server:
WORKDIR /app/services/backend
CMD pnpm run start
