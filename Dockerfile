# Multi-stage build for hexcore Backend Service
# Stage 1: Build stage
FROM node:22-alpine AS builder

# Install build dependencies
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY pnpm-lock.yaml* ./

# Install pnpm globally — pin to v9 to match lockfileVersion 9.0
RUN npm install -g pnpm@9
# Use hoisted node_modules so symlinks work when copied between Docker stages
RUN echo "node-linker=hoisted" > .npmrc
# Install dependencies — frozen-lockfile ensures lockfile is never auto-updated
RUN pnpm install --frozen-lockfile

# Copy application source
COPY . .

# Generate Prisma Client from the committed schema/config before pruning dev deps
RUN pnpm exec prisma generate

# Keep production node_modules slim after generate
RUN pnpm prune --prod

# Rebuild native modules for Alpine Linux using npm
RUN npm rebuild bcrypt --build-from-source

# Remove development files
RUN rm -rf .git .github docs tests *.md *.txt

# Stage 2: Production stage
FROM node:22-alpine AS production

# Install runtime dependencies, security tools, and development tools
RUN apk add --no-cache \
    dumb-init \
    curl \
    tini \
    busybox-extras && \
    npm install -g nodemon pnpm@9

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Download AWS RDS global CA bundle so SSL certificate verification can be enabled
RUN mkdir -p /app/certs && \
    curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
    -o /app/certs/rds-ca-bundle.pem

# Set working directory
WORKDIR /app

# Copy built application from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app .

COPY --chown=nodejs:nodejs docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Create necessary directories with proper permissions
RUN mkdir -p /app/uploads /app/public /app/logs && \
    chown -R nodejs:nodejs /app/uploads /app/public /app/logs /app/certs

# Switch to non-root user
USER nodejs

# Set environment variables
# APP_ENV can be overridden at runtime: local, dev, prod, stage
ENV NODE_ENV=production \
    PORT=3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:3000/api/v1/health || exit 1

# Expose port (default 3000, can be overridden by env vars)
EXPOSE 3000

# Use tini as init system to handle signals properly
ENTRYPOINT ["/sbin/tini", "--", "/usr/local/bin/docker-entrypoint.sh"]


# Start application using nodemon in development, node in production
# The env/index.js will load the appropriate config based on APP_ENV
CMD ["sh", "-c", "if [ \"$APP_ENV\" = \"local\" ]; then nodemon src/index.js --watch . -e js,ejs; else node src/index.js; fi"]
