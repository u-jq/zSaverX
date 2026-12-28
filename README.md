# zSaverX

**Find smarter. Shop fresher.**

A grocery price comparison and expiry tracking web application built with Python, FastAPI, PostgreSQL and JavaScript.

**Live Demo:** [https://zsaverx.com](https://zsaverx.com)  
**WWW:** [https://www.zsaverx.com](https://www.zsaverx.com)  
**GitHub Repository:** [https://github.com/u-jq/zSaverX](https://github.com/u-jq/zSaverX)

> **Demo notice:** zSaverX is a portfolio project using simulated supermarket inventory data. Product expiry dates and availability are illustrative and are not verified information from actual supermarkets.

---

## The Story Behind zSaverX

The idea for zSaverX came from a frustrating grocery shopping experience.

After visiting three different supermarkets looking for yogurt, I realised that many of the available products were already approaching their expiry dates. Despite spending time travelling between supermarkets, I still couldn't find the products I wanted with a reasonable amount of remaining shelf life.

I have always been a practical person who enjoys identifying everyday problems and finding ways to solve them more efficiently. Rather than accepting this as just another frustrating shopping experience, I saw an opportunity to build something useful.

I wanted to create a solution that would help people make better-informed decisions, save time and reduce unnecessary trips between supermarkets.

It made me realise that grocery shopping isn't just about finding the lowest price. Knowing where products are available, how much they cost and when they expire can be just as important.

That experience inspired me to build **zSaverX** — an application that brings supermarket price comparison and product expiry tracking together, helping shoppers make more informed decisions before leaving home.

## Project Overview

zSaverX is a full-stack grocery product comparison and expiry tracking application.

Users can compare products across FairPrice, Cold Storage and Giant outlets in Hougang, Sengkang and Serangoon. They can check product prices, view inventory availability, identify near-expiry deals and compare expiry dates across different supermarket locations.

The application also includes employee inventory management, customer-submitted expiry reports, role-based access control and audit logging.

The project demonstrates the development and deployment of a web application involving frontend development, REST API design, relational database management, application security and AWS cloud infrastructure.

## Application Screenshots

### 1. Homepage and Product Discovery

The homepage allows users to browse grocery products, search for items and apply filters to compare available products.

![zSaverX Homepage](screenshots/homepage.png)

### 2. Product Comparison

![Product Comparison](screenshots/product%20comparison.png)

### 3. Customer Features

Customers can save favourite products, submit expiry reports and track the status of their submissions.

**My Favourites**

![My Favourites](screenshots/my%20fav.png)

**My Reports**

![My Reports](screenshots/my%20report.png)

**Submit an Expiry Report**

![Submit Expiry Report](screenshots/submit%20expiry%20report.png)

### 4. Employee Features

Employees can manage branch inventory, review customer-submitted reports and inspect audit logs.

**Inventory Management**

![Inventory Management](screenshots/inventory%20management.png)

**Review Product Reports**

![Review Product Reports](screenshots/review%20product%20report.png)

**Audit Logs**

![Audit Logs](screenshots/audit%20logs.png)

### 5. Account Management

![Change Password](screenshots/change%20password.png)

## Features

### Customer Features

- Browse grocery products across multiple supermarkets.
- Search for products by name.
- Compare prices across FairPrice, Cold Storage and Giant.
- Filter products by location, supermarket and category.
- Sort products by price and expiry date.
- View near-expiry deals.
- Compare product availability and inventory batches across locations.
- Save and manage favourite products.
- Submit expiry reports for potentially incorrect product information.
- View previously submitted reports and their review status.
- Change account passwords.

### Employee and Inventory Management

- View inventory assigned to the employee's supermarket branch.
- Update inventory quantities and expiry dates.
- Update product discount percentages.
- Monitor low-stock inventory using configurable thresholds.
- Monitor near-expiry and expired inventory.
- Filter and sort inventory records.
- Review customer-submitted expiry reports.
- Approve reports against selected existing inventory batches.
- Reject reports with review notes.
- View audit logs for important inventory operations.

### Backend and Security

- REST API developed using FastAPI.
- User authentication using JWT stored in HttpOnly cookies.
- Password hashing using Argon2.
- Backend-enforced role-based access control (RBAC).
- Branch-level employee access restrictions.
- CSRF protection for authenticated state-changing requests.
- Request validation using Pydantic.
- Rate limiting using SlowAPI.
- Audit logging for important inventory operations.
- Environment variables for sensitive configuration.

## Technology Stack

| Component | Technology | Purpose |
|---|---|---|
| Frontend | HTML | Application structure |
| Frontend | CSS | Layout and responsive styling |
| Frontend | JavaScript | Interactive features and API integration |
| Backend | Python | Application logic |
| Backend Framework | FastAPI | REST API development |
| Database | PostgreSQL | Relational data storage |
| Database Driver | Psycopg | Python-to-PostgreSQL connectivity |
| Authentication | PyJWT | JWT-based authentication |
| Password Security | pwdlib / Argon2 | Password hashing |
| Rate Limiting | SlowAPI | API request rate limiting |
| Web Server | Nginx | Static frontend hosting and reverse proxy |
| HTTPS | Let's Encrypt / Certbot | TLS certificate and automatic renewal |
| Cloud Platform | AWS EC2 | Application hosting |
| Operating System | Ubuntu Server 24.04 LTS | Cloud server environment |
| Process Management | systemd | Backend service management |
| CI/CD | GitHub Actions | Automated code checks and deployment workflow |
| AWS Authentication | IAM OIDC federation | Short-lived AWS credentials for GitHub Actions |
| Deployment Management | AWS Systems Manager (SSM) | Remotely runs deployment commands on EC2 |
| Monitoring | Amazon CloudWatch | EC2 metrics, dashboards and alarms |
| Version Control | Git | Source code version control |
| Code Hosting | GitHub | Repository hosting |

## System Architecture

zSaverX uses a client-server architecture consisting of a frontend, backend API and PostgreSQL database.

### Application Components

1. **Frontend:** HTML, CSS and JavaScript provide the user interface and communicate with the backend through HTTP requests.
2. **Web Server:** Nginx serves the frontend files and forwards API requests to the FastAPI application.
3. **Backend:** Python and FastAPI handle API requests, authentication, authorisation, validation and application logic.
4. **Database:** PostgreSQL stores users, products, supermarket branches, listings, inventory batches, favourites, expiry reports and audit logs.

### AWS Deployment Architecture

The application is deployed on an AWS EC2 instance running Ubuntu Server 24.04 LTS.

- **Amazon EC2:** Hosts the application and PostgreSQL database.
- **Nginx:** Serves the frontend and acts as a reverse proxy for backend API requests.
- **FastAPI / Uvicorn:** Runs as the `zsaverx.service` systemd service and listens locally on the server.
- **PostgreSQL:** Stores application data locally on the EC2 instance.

The database is not exposed directly to the public internet. External web requests reach Nginx, which handles frontend delivery and forwards API requests to the backend.

### Architecture Diagram

```mermaid
flowchart TD
    U["User Browser"]
    subgraph AWS["AWS Cloud"]
        EC2["Amazon EC2<br/>Ubuntu Server 24.04"]
        N["Nginx<br/>Frontend Hosting / Reverse Proxy"]
        F["Static Frontend<br/>HTML, CSS, JavaScript"]
        A["FastAPI + Uvicorn<br/>systemd Service"]
        DB[("PostgreSQL Database")]
    end

    U -->|"HTTP / HTTPS"| N
    N --> F
    N -->|"API Requests"| A
    A -->|"SQL via Psycopg"| DB
```

**Deployment note:** The public demo is available through the custom domain `zsaverx.com` and `www.zsaverx.com`. DNS records point to the EC2 instance, and HTTPS is enabled using a Let's Encrypt certificate managed by Certbot. Certbot's scheduled renewal task is enabled.

### CI/CD Deployment Workflow

GitHub Actions automates code validation and deployment to the EC2 instance when changes are pushed to the `main` branch.

The workflow contains three jobs:

1. **Backend check:** Sets up Python, installs the backend requirements, runs the automated pytest suite and compiles the Python source files to check for syntax errors.
2. **Frontend check:** Sets up Node.js and runs syntax checks against the frontend JavaScript files.
3. **Deployment:** Runs only after both checks pass and the workflow is triggered by a push to `main`.

The deployment job uses **GitHub Actions OIDC federation** to obtain temporary AWS credentials. It then uses **AWS Systems Manager (SSM)** to run the deployment script on EC2. This avoids storing long-lived AWS access keys as GitHub repository secrets.

The deployment script:

- Fetches and fast-forwards the EC2 working copy from the `main` branch.
- Synchronises frontend files to the Nginx web directory.
- Checks whether backend files have changed before restarting the FastAPI service.
- Installs backend dependencies only when `requirements.txt` has changed.
- Tests the Nginx configuration before completing deployment.
- Checks the backend API health using the products endpoint.

Frontend changes are published without unnecessarily restarting the backend. Backend changes trigger a service restart, while documentation-only changes do not require a backend restart.

**Scope:** The workflow runs the existing backend pytest suite, Python compilation checks and frontend JavaScript syntax checks. These checks provide a useful baseline but do not replace comprehensive integration, browser or end-to-end testing. Database schema changes still require a separate, carefully managed migration process.

### Monitoring

The Amazon CloudWatch Agent runs on the EC2 instance and publishes infrastructure metrics to CloudWatch. CloudWatch dashboards and alarms are configured to support visibility into the server's operating condition.

## Security

Security was considered throughout the development and deployment of zSaverX.

### Implemented Security Measures

- Passwords are hashed using Argon2 rather than stored in plaintext.
- Authentication uses JWTs stored in HttpOnly cookies.
- CSRF tokens are required for authenticated state-changing requests.
- Backend dependencies enforce customer and employee permissions.
- Employee inventory and review operations are restricted to their assigned branch.
- Pydantic validates incoming API request data.
- SlowAPI applies rate limits to selected authentication and submission endpoints.
- Audit logs record important inventory operations.
- Sensitive configuration is stored in environment variables rather than committed to GitHub.
- PostgreSQL is not publicly exposed through the EC2 security group.

### Rate Limiting

The current application applies the following limits:

| Endpoint / Operation | Limit |
|---|---|
| Registration | 5 requests per hour |
| Login | 5 requests per minute |
| Password changes | 5 requests per hour |
| Expiry report submissions | 5 requests per hour |

### Known Security Limitations

- The current demo uses in-memory rate-limit storage. Limits are not shared across multiple backend instances.
- The application has not undergone a formal security audit.
- The current deployment is a single-EC2 portfolio environment, not a highly available production architecture.
- The project is a portfolio demonstration and is not intended for handling real supermarket inventory or sensitive production data.

## Database

zSaverX uses PostgreSQL to store relational application data.

The `database` directory contains the SQL files required to initialise the demo database:

| File | Purpose |
|---|---|
| `schema.sql` | Creates database tables, relationships, indexes and database functions. |
| `seed.sql` | Populates the database with sample branches, products, listings and inventory batches. |

### Demo Data and Expiry Dates

The application currently uses simulated inventory data for demonstration purposes.

Expiry dates are generated dynamically using relative day offsets rather than representing verified, fixed expiry dates from actual supermarket inventory.

This keeps the demonstration data relevant whenever the project is viewed.

**Important:** Expiry dates and stock information are illustrative only and should not be used to make real purchasing decisions.

A production implementation would require verified inventory data and fixed expiry dates supplied by participating supermarkets.

## Local Installation and Setup

### Prerequisites

- Python 3.12 or later.
- PostgreSQL.
- Git.
- A code editor such as Visual Studio Code.

### 1. Clone the Repository

```bash
git clone https://github.com/u-jq/zSaverX.git
cd zSaverX
```

### 2. Set Up the Backend

Open a terminal in the project directory:

```powershell
cd expiry-finder
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a local `.env` file inside the `expiry-finder` directory, using `.env.example` as a reference if available.

Configure the required database connection settings and a sufficiently strong JWT secret.

Do not commit `.env` files, passwords, private keys or other secrets to GitHub.

### 4. Initialise the Database

Create a PostgreSQL database named `zSaverX`.

From the repository root, execute the SQL files in the following order:

1. `database/schema.sql`
2. `database/seed.sql`

Only perform this initialisation sequence when setting up a fresh database. Do not run the seed file against an existing database without understanding its effects.

### 5. Start the Backend

From the `expiry-finder` directory, with the virtual environment activated:

```powershell
python -m uvicorn api:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at:

`http://127.0.0.1:8000`

FastAPI's interactive API documentation is available at:

`http://127.0.0.1:8000/docs`

### 6. Start the Frontend

Open a second terminal in the repository root:

```powershell
python -m http.server 5500 --directory .\frontend
```

Open the application at:

`http://127.0.0.1:5500`

**Note:** The local frontend and backend configuration is intended for local development. The deployed AWS environment uses Nginx to serve the frontend and proxy API requests.

## Development Journal

The development journal records the decisions, challenges and lessons learned while building zSaverX.

It includes:

- The original project motivation.
- Database and application design decisions.
- Frontend and backend integration challenges.
- Authentication and authorisation improvements.
- Security considerations.
- Bugs encountered and how they were resolved.

See [DEVELOPMENT_JOURNAL.md](DEVELOPMENT_JOURNAL.md).

## Future Improvements

### Application and User Experience

- Continue improving accessibility and responsive behaviour as the application evolves.
- Introduce type-ahead product search when submitting expiry reports.
- Support photo and video attachments for expiry reports during the testing phase.

### Product and Category Management

- Allow employees to review submissions for products not yet in the database instead of automatically rejecting them.
- Allow employees to approve valid reports involving new products and create the corresponding product records.
- Support creating new product categories when required.
- Add an additional confirmation step before creating a new category to prevent accidental or duplicate categories.

### Data and Inventory

- Replace simulated inventory and expiry dates with verified supermarket data.
- Explore integrations with participating supermarkets.
- Improve inventory reporting and data consistency.

## Implemented Engineering Practices

- Deployed the FastAPI backend and PostgreSQL database on AWS EC2.
- Configured Nginx as a reverse proxy and systemd for backend service management.
- Implemented HTTPS using Let's Encrypt SSL certificates.
- Configured CloudWatch monitoring for EC2 memory and disk metrics.
- Implemented GitHub Actions CI/CD with automated backend API tests using pytest and FastAPI TestClient, frontend JavaScript syntax checks and deployment to EC2.
- Added backend API tests using pytest and FastAPI TestClient.
- Configured GitHub Actions authentication to AWS using OIDC and deployment through AWS Systems Manager.

## Future Improvements

- Integrate Terraform into zSaverX for infrastructure as code and repeatable environment provisioning.
- Expand automated backend testing and introduce comprehensive frontend tests.
- Evaluate Amazon S3 and CloudFront for frontend hosting.
- Evaluate Amazon RDS as a managed PostgreSQL database solution.
- Improve application scalability, database connection management and shared rate-limit storage.
- Introduce a controlled database migration process for future schema changes.

## Project Disclaimer

zSaverX is an independently developed portfolio project created for educational and demonstration purposes.

The supermarket names are used to represent sample shopping locations. The application is not affiliated with, endorsed by or connected to FairPrice, Cold Storage or Giant.

All inventory, pricing and expiry information is simulated and should not be treated as actual supermarket data.