# portfolio-yadav

A responsive portfolio website with an Express backend for contact form storage and an admin dashboard.

## Features

- Responsive portfolio landing page with mobile-first navigation
- Contact form submits to `/api/contact`
- Messages stored in `contact-data.json`
- Admin dashboard available at `/admin`
- Local `resume_gunjan.pdf` is included in the project
- Certificate images are included in `certificates/`
- Project screenshots/previews are included as SVG demo assets
- SEO files are included: `sitemap.xml` and `robots.txt`
- Local demo pages for Calculator, Snake Game, and Email Automation workflow
- Optional SMTP email notification support via environment variables

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Start the server:

```bash
npm start
```

3. Open in your browser:

```bash
http://localhost:3000
```

## Resume

`resume_gunjan.pdf` is now included in the project root and can be downloaded directly from the portfolio page.

## Contact Form

The portfolio contact form sends submissions to `/api/contact` and saves them in `contact-data.json`.

Backend features:

- Required field validation for name, email, project type, and message
- Email format validation
- Optional phone number storage
- Length limits to avoid oversized submissions
- Spam honeypot field
- Saved timestamp, read status, IP, and browser user agent
- Optional SMTP notification when email credentials are configured
- Health check available at `/api/health`

## Project Demos

- `calculator-app.html`
- `snake-game.html`
- `email-automation-demo.html`

## Admin Panel

Open:

```bash
http://localhost:3000/admin
```

Login with the default password:

```text
gunjan@2025
```

The admin panel shows message statistics and lets you mark messages as read or delete them.

## Email Notification Setup

To enable email notifications for new contact form messages, copy `.env.example` to `.env` and fill in your credentials:

```bash
copy .env.example .env
```

Then edit `.env` with your email settings.

Supported environment variables:

- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE`
- `EMAIL_TO`
- `ADMIN_PASSWORD`
- `PORT` (optional)
- `CONTACT_DB_FILE` (optional)

If you prefer manual environment variables, you can also run:

```bash
set SMTP_USER=your-email@gmail.com
set SMTP_PASS=your-app-password
set SMTP_HOST=smtp.gmail.com
set SMTP_PORT=465
set SMTP_SECURE=true
set EMAIL_TO=Xamxyadav3@gmail.com
npm start
```

## Deployment / Hosting

This app is ready for hosting as a Node.js service.

### Heroku

1. Install the Heroku CLI and log in.
2. Create a new Heroku app.
3. Push your repository to Heroku.
4. Add the environment variables in Heroku settings.

### Vercel

This project includes `vercel.json` and `api/index.js`, so Vercel can run the Express app as a serverless function.

1. Push this folder to GitHub.
2. Import the GitHub repository in Vercel.
3. Keep the default install command: `npm install`.
4. Leave the build command empty unless Vercel asks for one.
5. Add environment variables such as `ADMIN_PASSWORD`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_TO`.

Note: Vercel serverless file storage is temporary. For permanent production contact storage, connect MongoDB, Supabase, Neon, or another hosted database.

### Docker

Build and run locally or deploy to any Docker-compatible host:

```bash
docker build -t portfolio-yadav .
docker run -p 3000:3000 --env-file .env portfolio-yadav
```

### General notes

- The app reads `PORT` from the hosting environment, so it will work on most platforms.
- Keep `.env` secret and do not commit it to source control.

