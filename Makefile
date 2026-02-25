.PHONY: up down build test migrate seed logs clean

# Start all services
up:
	docker compose up -d --build
	@echo "Waiting for services to start..."
	@sleep 5
	@echo "Services started. Frontend: http://localhost:3000 | Backend: http://localhost:3001 | Keycloak: http://localhost:8080"

# Start without rebuilding
up-no-build:
	docker compose up -d

# Stop all services
down:
	docker compose down

# Stop and remove volumes (clean slate)
clean:
	docker compose down -v --remove-orphans

# Rebuild and restart
build:
	docker compose build --no-cache

# Run database migrations
migrate:
	cd backend && npx prisma migrate deploy

# Run database seed
seed:
	cd backend && npx ts-node prisma/seed.ts

# Run all tests
test:
	$(MAKE) test-backend
	$(MAKE) test-frontend

test-backend:
	cd backend && npm test

test-frontend:
	cd frontend && npm test -- --watchAll=false

# View logs
logs:
	docker compose logs -f

logs-backend:
	docker compose logs -f backend

logs-frontend:
	docker compose logs -f frontend

# Local development (no docker for backend/frontend)
dev-backend:
	cd backend && npm run start:dev

dev-frontend:
	cd frontend && npm run dev

# Install all dependencies
install:
	cd backend && npm install
	cd frontend && npm install

# Generate Prisma client
prisma-generate:
	cd backend && npx prisma generate

# Open Prisma Studio
prisma-studio:
	cd backend && npx prisma studio

# Format code
format:
	cd backend && npm run format
	cd frontend && npm run format

# Lint code
lint:
	cd backend && npm run lint
	cd frontend && npm run lint
