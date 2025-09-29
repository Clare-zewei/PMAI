FROM node:18-alpine

WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Copy package files
COPY package*.json ./

# Copy source code (including prisma schema)
COPY . .

# Install dependencies and generate Prisma client
RUN npm ci

# Expose port
EXPOSE 8000

# Start development server
CMD ["npm", "run", "dev"]