## Overview :)

You can either follow the **quickstart guide** in the README or refer to the **detailed technical guide** available on Google Docs [here](https://docs.google.com/document/d/1uVawQeAhOAtwpeVv551-eER8wQk6Hb6I-nOdvikqTiI/edit?usp=sharing#WasserDB-NYU-Inventory-System).

This project is an internal inventory management system for NYU staff. It is built using a modern tech stack and is hosted on Heroku.

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, Drizzle ORM, PostgreSQL
- **Frontend**: React, Vite, Tailwind CSS
- **Hosting**: Heroku (backend and frontend)

## Prerequisites

- Node.js (v20.x)
- npm (v6.x or later)
- PostgreSQL (for local development)

## Setup Instructions

1. **Clone the repository:**

   ```bash
   git clone <repository-url>
   cd WasserDB-NYU-Inventory-System
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Set up environment variables:**

   - Create a `.env` file in the root directory.
   - Add the following variables:
     ```
     DATABASE_URL=postgres://<username>:<password>@<host>:<port>/<database>?ssl=true
     ```

4. **Run the database migrations:**

   ```bash
   npm run db:push
   ```

5. **Start the development server:**

   ```bash
   npm run dev
   ```

6. **Build for production:**

   ```bash
   npm run build
   ```

7. **Start the production server:**
   ```bash
   npm start
   ```

## Usage

- The application will be available at `http://localhost:5050` in development mode.
- For production, the application is hosted on Heroku.

## Deployment

- The application is automatically deployed to Heroku when changes are pushed to the main branch.
- Ensure that the Heroku environment variables are set correctly.

## Troubleshooting

- If you encounter SSL certificate issues, ensure that your `.env` file has the correct `DATABASE_URL` with `?ssl=true`.
- For local development, you can use `NODE_TLS_REJECT_UNAUTHORIZED=0` to bypass SSL certificate validation (not recommended for production).

## Contact

For any issues or questions, please contact the internal support team.
