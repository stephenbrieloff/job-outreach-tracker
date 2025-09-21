# Job Outreach Tracker Deployment Guide

This guide outlines the steps to deploy the Job Outreach Tracker application to a production environment.

## Prerequisites

- Node.js 16+ 
- PostgreSQL 12+
- Git
- A domain name (optional)
- Web hosting service (Heroku, Vercel, AWS, DigitalOcean, etc.)

## Deployment Options

### Option 1: Local Deployment (Development)

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd job-outreach-tracker
   ```

2. Run the setup script:
   ```bash
   ./scripts/setup-dev.sh
   ```

3. Configure environment variables:
   ```bash
   # Edit the backend/.env file with your configuration
   nano backend/.env
   ```

4. Start the application:
   ```bash
   # Start backend
   cd backend
   npm run dev

   # In another terminal, start frontend
   cd frontend
   npm run dev
   ```

### Option 2: Production Deployment

#### Backend (Express API)

1. **Prepare the backend for deployment:**
   ```bash
   cd backend
   npm install
   npm run build  # If you add a build script for production
   ```

2. **Configure environment variables:**
   Set the following environment variables on your hosting platform:
   - `NODE_ENV=production`
   - `PORT=5000` (or as required by your hosting provider)
   - `DATABASE_URL=<your-production-database-url>`
   - `JWT_SECRET=<strong-random-secret>`
   - `REFRESH_TOKEN_SECRET=<another-strong-random-secret>`
   - `OPENAI_API_KEY=<your-api-key>`
   - `CORS_ORIGIN=<your-frontend-domain>`

3. **Deploy to your chosen platform:**

   **Heroku:**
   ```bash
   heroku create job-outreach-tracker-api
   git subtree push --prefix backend heroku main
   ```

   **DigitalOcean App Platform:**
   - Create a new app
   - Connect to your repository
   - Set the source directory to `/backend`
   - Configure environment variables
   - Deploy

   **AWS Elastic Beanstalk:**
   - Create a new application
   - Create a new environment (Web server environment)
   - Upload your code
   - Configure environment variables

#### Frontend (Next.js)

1. **Prepare the frontend for deployment:**
   ```bash
   cd frontend
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env.production` file with:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.com
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

4. **Deploy to your chosen platform:**

   **Vercel (recommended for Next.js):**
   ```bash
   npm install -g vercel
   vercel login
   vercel
   ```

   **Netlify:**
   ```bash
   npm install -g netlify-cli
   netlify login
   netlify deploy
   ```

#### Database (PostgreSQL)

1. **Set up a managed PostgreSQL database:**
   - **Heroku Postgres**: Attach to your Heroku app
   - **AWS RDS**: Create a PostgreSQL instance
   - **DigitalOcean Managed Databases**: Create a PostgreSQL cluster

2. **Run the migration script:**
   ```bash
   # Adjust as needed for your hosting environment
   psql postgresql://username:password@hostname:port/database_name -f database/schema.sql
   ```

## Continuous Integration/Deployment

### GitHub Actions Workflow (Optional)

Create a file at `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [ main ]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '16'
      - name: Install dependencies
        working-directory: ./backend
        run: npm ci
      - name: Run tests
        working-directory: ./backend
        run: npm test
      - name: Deploy to Heroku
        uses: akhileshns/heroku-deploy@v3.12.12
        with:
          heroku_api_key: ${{ secrets.HEROKU_API_KEY }}
          heroku_app_name: "job-outreach-tracker-api"
          heroku_email: ${{ secrets.HEROKU_EMAIL }}
          appdir: "backend"

  deploy-frontend:
    needs: deploy-backend
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
```

## SSL/TLS Configuration

Ensure your production deployment uses HTTPS:
- **Heroku**: SSL is provided automatically
- **Vercel/Netlify**: SSL is provided automatically
- **Custom server**: Use Let's Encrypt with Certbot
- **AWS**: Use AWS Certificate Manager

## Post-Deployment Tasks

1. **Create an admin user:**
   ```sql
   INSERT INTO users (email, password_hash, first_name, last_name, email_verified, is_active)
   VALUES ('admin@example.com', '<bcrypt-hashed-password>', 'Admin', 'User', true, true);
   ```

2. **Monitor application health:**
   - Set up monitoring with New Relic, Datadog, or your hosting provider's tools
   - Configure alerts for errors and performance issues

3. **Set up regular backups:**
   - Configure automated database backups
   - Store backups securely with appropriate retention policies

## Troubleshooting

### Common Issues

1. **Database connection errors:**
   - Verify connection string format
   - Check network access/firewall rules
   - Ensure database user has appropriate permissions

2. **CORS errors:**
   - Verify `CORS_ORIGIN` environment variable matches your frontend domain
   - Check for any proxy/gateway issues

3. **Authentication issues:**
   - Ensure JWT secrets are properly set
   - Check token expiration configuration

### Getting Help

If you encounter issues with deployment, please:
1. Check the application logs
2. Review environment variables
3. Open an issue in the GitHub repository with detailed information

## Security Considerations

1. **Environment variables:**
   - Never commit `.env` files to version control
   - Use a secret management service for production secrets

2. **Database security:**
   - Use strong passwords
   - Enable SSL connections
   - Restrict network access

3. **Regular updates:**
   - Keep dependencies updated
   - Apply security patches promptly
