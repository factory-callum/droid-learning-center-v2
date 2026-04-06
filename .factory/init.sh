#!/bin/bash
set -e

cd /home/ec2-user/workspace/droid-learning-center-v2

# Install dependencies
npm install

# Create data directory for SQLite database
mkdir -p data

# Add data directory to gitignore if not already there
if ! grep -q "^data/" .gitignore 2>/dev/null; then
  echo "data/" >> .gitignore
fi

# Run database migrations if drizzle is set up
if [ -f "drizzle.config.ts" ]; then
  npx drizzle-kit push 2>/dev/null || echo "Note: DB push skipped (schema may not exist yet)"
fi

# Run seed if seed script exists
if [ -f "src/db/seed.ts" ]; then
  npx tsx src/db/seed.ts 2>/dev/null || echo "Note: Seed skipped (may not exist yet)"
fi

echo "Init complete."
