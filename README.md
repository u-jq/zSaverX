# zSaverX

**Find smarter. Shop fresher.**

## The Story Behind zSaverX

The idea for zSaverX came from a frustrating grocery shopping experience.

After visiting three different supermarkets looking for yogurt, I realised that many of the available products were already approaching their expiry dates. Despite spending time travelling between supermarkets, I still couldn't find the products I wanted with a reasonable amount of remaining shelf life.

I have always been a practical person who enjoys identifying everyday problems and finding ways to solve them more efficiently. Rather than accepting this as just another frustrating shopping experience, I saw an opportunity to build something useful. I wanted to create a solution that would help people make better-informed decisions, save time and reduce unnecessary trips between supermarkets.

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
- JWT-based authentication using HttpOnly cookies.
- CSRF protection for authenticated state-changing requests.
- Password hashing using Argon2.
- Configurable secure cookie settings for HTTPS deployment.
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

**Important:** Only execute `schema.sql` followed by `seed.sql` when setting up a fresh database. Do not execute obsolete SQL backup files such as `user_features_obsolete_backup.sql`. These files are not part of the required database setup.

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
```

*Deployment architecture will be documented separately after AWS deployment.*

## Screenshots

### 1.Homepage

![zSaverX Homepage](screenshots/homepage.png)
![zSaverX Homepage all products](screenshots/homepage%202.png)
![zSaverX Hompeage with filter](screenshots/homepage%20with%20filters.png)
![zSaverX Hompeage with filter](screenshots/homepage%20with%20filters%202.png)

### 2. Employee Features

![Employee Dashboard](screenshots/employee%20-%20check%20inventory%20page.png)
![Employee Audit Logs](screenshots/employee%20-%20audit%20logs%20page.png)
![Employee Check Reports](screenshots/employee%20-%20review%20report.png)
![Change password](screenshots/change%20password.png)

### 3. Customer Features

![Customer Favourites](screenshots/customer%20-%20favourite%20page.png)
![Customer Submit report](screenshots/customer%20-%20submit%20expiry%20report.png)
![Customer Check report](screenshots/customer%20-%20check%20reports.png)
![Change password](screenshots/change%20password.png)

## Installation and Setup

### Prerequisites

- Python 3.14 (development environment)
- PostgreSQL.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/u-jq/zSaverX.git
cd zSaverX
```

### 2. Set Up the Backend

Open a terminal in the project folder and run:

```powershell
cd expiry-finder
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### 3. Configure Environment Variables

While inside the `expiry-finder` folder, create your local `.env` file using `.env.example` as a reference.

Update the database credentials and JWT secret with your own values. Do not commit your `.env` file to GitHub.

### 4. Set Up the Database

Create a PostgreSQL database named `zSaverX`.

From your preferred PostgreSQL client, execute these files in order against that database:

1. `database/schema.sql`
2. `database/seed.sql`

### 5. Start the Backend

From the `expiry-finder` folder, with the virtual environment activated:

```powershell
python -m uvicorn api:app --reload --host 127.0.0.1 --port 8000
```

### 6. Start the Frontend

Open a separate terminal in the project root and run:

```powershell
python -m http.server 5500 --directory .\frontend
```

Open the application at:

http://127.0.0.1:5500

**Important:** This is a local development setup. AWS deployment instructions will be added after deployment.

## Security

zSaverX includes several security measures to protect user accounts, application data and backend operations.

- JWT authentication using HttpOnly cookies.
- CSRF protection for authenticated state-changing requests.
- Argon2 password hashing.
- Backend-enforced role-based access control.
- Employee branch-level access restrictions.
- Input validation and error handling.
- IP-based rate limiting using SlowAPI.
- Audit logging for important inventory operations.
- Environment variables for sensitive configuration.

### Security Limitations

- The local development environment uses HTTP. Secure cookies must be enabled when deploying over HTTPS.
- Rate limiting currently uses in-memory storage and is not shared across multiple backend instances.
- The application is a portfolio demonstration and has not undergone a formal security audit.

### Employee Access Control

Employee accounts are assigned to a specific supermarket branch. Employees can only access and manage inventory and review operations within their assigned branch.

This demonstrates:
- Role-based access control (RBAC) between customers and employees.
- Branch-level data access restrictions.
- Backend authorization to prevent employees from accessing other branches' data.

**Demo limitation:** The AWS demo employee account is assigned to one branch for demonstration purposes. Other branches remain available for customer product browsing and price comparison.

## Future Improvements

- **UI/UX Improvements:** Further refine the interface, navigation and mobile responsiveness.
- **Audit Log Enhancements:** Add more search and filtering options, improve readability and introduce pagination.
- **Realistic Inventory Data:** Replace simulated inventory and expiry dates with verified data from participating supermarkets.
- **Automated Testing:** Introduce automated backend API tests and frontend testing.
- **Cloud Deployment:** Deploy the frontend using AWS S3 and CloudFront, host the backend on EC2 and use Amazon RDS for PostgreSQL.
- **Infrastructure as Code:** Use Terraform to manage and reproduce cloud infrastructure.
- **Monitoring:** Introduce AWS CloudWatch for application and infrastructure monitoring.
- **CI/CD:** Implement GitHub Actions to automate testing and deployment.
- **Performance and Scalability:** Explore database connection pooling, query optimisation and Redis for shared rate-limit storage.

### Expiry Report Submission Enhancements
- Support photo and video attachments when submitting expiry reports during the testing phase, allowing customers to provide visual evidence of product expiry information.
- Introduce type-ahead search for product selection to help customers find products more easily when submitting expiry reports.
- Remove automatic rejection when a submitted product is not found in the existing database. Allow employees to review these submissions instead.

### Product and Category Management
- Allow employees to approve valid expiry reports involving new products that are not yet in the database.
- Support creating a new product category when approving a new product that does not fit an existing category.
- Introduce an additional confirmation step before creating a new category to prevent accidental or duplicate category creation.
