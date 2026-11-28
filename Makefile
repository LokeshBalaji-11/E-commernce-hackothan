SHELL := bash

.PHONY: dev backend frontend install setup clean

# Start everything with one command
dev: install
	@echo "Starting CommerceOS..."
	@$(MAKE) backend & $(MAKE) frontend & wait

backend:
	python -m uvicorn backend.main:app --port $${BACKEND_PORT:-8000}

frontend:
	cd frontend && npm run dev -- --port $${FRONTEND_PORT:-3000}

install: backend/requirements.txt frontend/package.json
	@echo "Installing backend dependencies..."
	cd backend && pip install -q -r requirements.txt
	@echo "Installing frontend dependencies..."
	cd frontend && npm install --silent

setup:
	cp -n .env.example .env 2>/dev/null || true
	$(MAKE) install

clean:
	rm -rf backend/__pycache__ frontend/.next frontend/node_modules commerceos.db
