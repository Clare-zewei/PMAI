# AI PM Assistant

A Docker Compose-based project management AI assistant application using Claude API.

## Technology Stack

- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **AI Service**: Anthropic Claude API
- **Database**: PostgreSQL
- **Cache**: Redis
- **Container**: Docker Compose

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (for local development)
- Git configured
- Claude API Key from Anthropic

## Quick Start

1. **Clone and setup the project:**
   ```bash
   git clone <repository-url>
   cd ai-pm-assistant
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env file and add your Claude API key
   ```

3. **Start all services:**
   ```bash
   docker-compose up
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - Health Check: http://localhost:8000/health

## Environment Variables

Copy `.env.example` to `.env` and configure the following:

### Required
- `ANTHROPIC_API_KEY`: Your Claude API key from Anthropic

### Optional (defaults provided)
- `CLAUDE_MODEL`: Claude model to use (default: claude-3-sonnet-20240229)
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: Secret for JWT tokens
- `NODE_ENV`: Environment (development/production)
- `PORT`: Backend port (default: 8000)

## Development

### Running Individual Services

**Frontend only:**
```bash
cd frontend
npm install
npm run dev
```

**Backend only:**
```bash
cd backend
npm install
npm run dev
```

### Database

The PostgreSQL database is automatically initialized with sample data when first started. Check `database/init.sql` for the schema.

## API Endpoints

### Health Checks
- `GET /health` - Complete health check with service status
- `GET /health/liveness` - Simple liveness probe
- `GET /health/readiness` - Database readiness check

## Service Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Frontend  │────│   Backend   │────│   Claude    │
│   (React)   │    │  (Express)  │    │     API     │
└─────────────┘    └─────────────┘    └─────────────┘
                          │
                   ┌──────┴──────┐
                   │             │
            ┌─────────────┐ ┌─────────────┐
            │ PostgreSQL  │ │    Redis    │
            │ (Database)  │ │   (Cache)   │
            └─────────────┘ └─────────────┘
```

## Features

- **Health Monitoring**: Comprehensive health checks for all services
- **Hot Reload**: Automatic code reloading in development
- **Type Safety**: Full TypeScript support with strict mode
- **Error Handling**: Centralized error handling and logging
- **Caching**: Redis integration for AI response caching
- **Database**: PostgreSQL with proper schema and relationships

## Development Commands

### Frontend
```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run lint     # Run ESLint
npm run typecheck # Run TypeScript checks
```

### Backend
```bash
npm run dev      # Start development server with watch
npm run build    # Compile TypeScript
npm run start    # Start production server
npm run lint     # Run ESLint
npm run typecheck # Run TypeScript checks
```

## Docker Commands

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# Stop all services
docker-compose down

# Rebuild containers
docker-compose up --build

# View logs
docker-compose logs -f [service-name]

# Access service shell
docker-compose exec [service-name] sh
```

## Troubleshooting

### Service Connection Issues
1. Check if all containers are running: `docker-compose ps`
2. Check service logs: `docker-compose logs [service-name]`
3. Verify environment variables in `.env` file
4. Ensure Claude API key is valid

### Database Issues
1. Check PostgreSQL logs: `docker-compose logs postgres`
2. Verify database connection string
3. Reset database: `docker-compose down -v && docker-compose up`

### Port Conflicts
1. Check if ports 3000, 8000, 5432, 6379 are available
2. Modify ports in `docker-compose.yml` if needed

## License

MIT