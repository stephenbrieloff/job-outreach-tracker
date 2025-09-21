#!/bin/bash

# Job Outreach Tracker Development Setup Script

set -e

echo "🚀 Setting up Job Outreach Tracker development environment..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ and try again."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | sed 's/v//')
REQUIRED_VERSION="16.0.0"

if ! npx semver -r ">=$REQUIRED_VERSION" "$NODE_VERSION" &> /dev/null; then
    echo "❌ Node.js version $NODE_VERSION is not supported. Please install Node.js 16+ and try again."
    exit 1
fi

echo "✅ Node.js $NODE_VERSION detected"

# Check if PostgreSQL is installed and running
if command -v psql &> /dev/null; then
    echo "✅ PostgreSQL detected"
else
    echo "⚠️  PostgreSQL not found. Please install PostgreSQL 12+ and ensure it's running."
    echo "   On macOS: brew install postgresql && brew services start postgresql"
    echo "   On Ubuntu: sudo apt install postgresql postgresql-contrib"
    echo "   On Windows: Download from https://www.postgresql.org/download/"
fi

# Create database (optional)
read -p "Would you like to create the database? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    read -p "Enter PostgreSQL username (default: postgres): " DB_USER
    DB_USER=${DB_USER:-postgres}
    
    read -p "Enter database name (default: job_outreach_tracker): " DB_NAME
    DB_NAME=${DB_NAME:-job_outreach_tracker}
    
    echo "Creating database $DB_NAME..."
    createdb -U "$DB_USER" "$DB_NAME" 2>/dev/null || echo "Database may already exist"
    
    echo "Running database schema..."
    psql -U "$DB_USER" -d "$DB_NAME" -f database/schema.sql
    
    echo "✅ Database setup complete"
fi

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
echo "✅ Backend dependencies installed"

# Set up environment variables
if [ ! -f .env ]; then
    echo "📝 Setting up backend environment variables..."
    cp .env.example .env
    echo "⚠️  Please edit backend/.env with your actual configuration values"
fi

cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
echo "✅ Frontend dependencies installed"

cd ..

echo ""
echo "🎉 Setup complete! Next steps:"
echo ""
echo "1. Update backend/.env with your configuration:"
echo "   - Database credentials"
echo "   - JWT secrets"
echo "   - OpenAI API key (for AI features)"
echo ""
echo "2. Start the development servers:"
echo "   Backend:  cd backend && npm run dev"
echo "   Frontend: cd frontend && npm run dev"
echo ""
echo "3. Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:5000"
echo "   API Health: http://localhost:5000/health"
echo ""
echo "📚 Documentation:"
echo "   API Docs: docs/api.md"
echo "   README: README.md"
echo ""

echo "Happy coding! 🚀"
