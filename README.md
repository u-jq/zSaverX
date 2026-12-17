# zSaverX

**Find smarter. Shop fresher.**

## The Story Behind zSaverX

The idea for zSaverX came from a frustrating grocery shopping experience.

After visiting three different supermarkets looking for yogurt, I realised that many of the available products were already approaching their expiry dates. Despite spending time travelling between supermarkets, I still couldn't find the products I wanted with a reasonable amount of remaining shelf life.

It made me realise that grocery shopping isn't just about finding the lowest price. Knowing where products are available, how much they cost and when they expire can be just as important.

That experience inspired me to build zSaverX — an application that brings supermarket price comparison and product expiry tracking together, helping shoppers make more informed decisions before leaving home.

## Project Overview

zSaverX is a grocery product comparison and expiry tracking web application designed to help consumers make smarter shopping decisions.

The application allows users to compare product prices across FairPrice, Cold Storage and Giant outlets in Hougang, Sengkang and Serangoon. Users can also check product expiry dates, identify near-expiry deals and compare available inventory across different supermarket locations.

Beyond consumer features, zSaverX includes inventory management capabilities for employees, customer-submitted expiry reports, role-based access control and audit logging.

The project was developed to explore how web applications, backend APIs, relational databases and cloud infrastructure can work together to solve a practical everyday problem.

### Demo Data and Expiry Dates

zSaverX currently uses simulated inventory data for demonstration purposes. Expiry dates are generated dynamically using relative day offsets rather than representing verified, fixed expiry dates from actual supermarket inventory.

This approach keeps the demonstration data relevant whenever the project is viewed, regardless of when it is accessed.

**Important:** The expiry information is illustrative and should not be treated as verified product expiry information or used to make real purchasing decisions.

For a production deployment, the inventory model would need to use actual fixed expiry dates supplied and verified by the relevant stores.
## Features

### Customer Features
- Search for grocery products across multiple supermarkets.
- Compare product prices across FairPrice, Cold Storage and Giant.
- Filter products by supermarket, location and category.
- Sort products by lowest price, highest price, earliest expiry and latest expiry.
- View near-expiry deals with configurable expiry filters.
- View product availability and inventory batches across different locations.
- Save favourite products.
- Submit expiry reports for products with potentially incorrect expiry information.

### Employee & Inventory Management
- Manage inventory quantities and expiry dates.
- Update product discount percentages.
- Monitor low-stock inventory using configurable stock thresholds.
- Monitor near-expiry inventory using configurable expiry thresholds.
- Review and approve customer-submitted expiry reports.
- Maintain inventory records at the individual batch level.

### Security & Backend
- User authentication and role-based access control.
- Backend-enforced customer and employee permissions.
- Employee branch-level access restrictions.
- Rate limiting on registration (5 requests/hour).
- Rate limiting on login (5 requests/minute).
- Rate limiting on password changes (5 requests/hour).
- Rate limiting on customer expiry report submissions (5 requests/hour).
- IP-based rate limiting using SlowAPI.
- In-memory rate-limit storage for the local demo environment.
- Audit logging for important inventory operations.
- REST API built with FastAPI.
- PostgreSQL database for relational data storage.

## Database Setup

zSaverX uses PostgreSQL for data storage.

The `database` folder contains the SQL files required to initialise the demo database:

- `schema.sql` – Creates the database tables, relationships, indexes and database functions.
- `seed.sql` – Populates the database with sample supermarket branches, products, listings and inventory batches.

### Setup Order

1. Create an empty PostgreSQL database named `zSaverX`.
2. Execute `database/schema.sql` against the database to create its structure.
3. Execute `database/seed.sql` against the same database to load the sample data.
4. Configure the database connection variables in `expiry-finder/.env`.
5. Start the FastAPI backend.

**Important:** Do not execute both `schema.sql` and `user_features.sql`. The latter was an outdated alternative schema and has been removed from the repository.

## Technology Stack

| Component | Technology | Purpose |
|---|---|---|
| Frontend | HTML | Application structure |
| Frontend | CSS | Layout and styling |
| Frontend | JavaScript | Interactive features and API integration |
| Backend | Python | Application logic |
| Backend Framework | FastAPI | REST API development |
| Database | PostgreSQL | Relational data storage |
| Database Driver | Psycopg | Python-to-PostgreSQL connectivity |
| Environment Configuration | python-dotenv | Managing environment variables |
| Version Control | Git | Source code version control |
| Code Hosting | GitHub | Repository hosting and project management |

### Key Technical Concepts

- RESTful API design
- Relational database design and SQL queries
- CRUD operations
- User authentication and authorisation
- Role-based access control (RBAC)
- Input validation and error handling
- Environment variable management
- Backend security and audit logging

## System Architecture

zSaverX follows a client-server architecture with a separate frontend, backend API and relational database.

### Application Components

1. **Frontend:** HTML, CSS and JavaScript provide the user interface and communicate with the backend through HTTP requests.
2. **Backend:** Python and FastAPI handle API requests, application logic, authentication, authorisation and inventory operations.
3. **Database:** PostgreSQL stores application data, including products, supermarket branches, inventory batches, user accounts and expiry reports.

### Request Flow

1. A user interacts with the frontend.
2. JavaScript sends an HTTP request to the FastAPI backend.
3. FastAPI validates the request and applies the relevant business logic and access controls.
4. The backend retrieves or updates information in PostgreSQL.
5. The API returns a response to the frontend.
6. The frontend displays the results to the user.

### Architecture Diagram

```mermaid
flowchart TD
    A["User"] <--> B["Frontend<br/>HTML, CSS, JavaScript"]
    B <-->|"HTTP / JSON"| C["Backend API<br/>Python + FastAPI"]
    C <-->|"SQL via Psycopg"| D[("PostgreSQL Database")]
The architecture diagram below illustrates the application's main components and their interactions.

*Deployment architecture will be documented separately after AWS deployment.*
## Architecture

Coming soon.

## Screenshots

Coming soon.

## Installation and Setup

Coming soon.

## Security

Coming soon.

## Future Improvements

Coming soon.
