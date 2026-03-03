#!/bin/bash
set -e

export PATH="/opt/homebrew/bin:$PATH"

PROJECT_DIR="/Users/callummiles/Documents/code/droid-learning-center-v2"

# Initialize git repo if not already
if [ ! -d "$PROJECT_DIR/.git" ]; then
  cd "$PROJECT_DIR"
  git init
  git add -A
  git commit -m "Initial project setup"
fi

# Install dependencies if node_modules missing
if [ ! -d "$PROJECT_DIR/node_modules" ]; then
  cd "$PROJECT_DIR"
  npm install
fi

echo "Environment ready."
