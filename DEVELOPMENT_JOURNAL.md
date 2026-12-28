# zSaverX — Development Journal

This journal documents the development process behind zSaverX, including engineering decisions, technical challenges, debugging experiences and lessons learned.

The goal is to record not only what was implemented, but also why certain decisions were made and how problems were solved.

## Table of Contents

1. [Project Origin](#1-project-origin)
2. [Engineering Decisions](#2-engineering-decisions)
3. [Bugs, Debugging & Solutions](#3-bugs-debugging--solutions)
4. [Security Implementation](#4-security-implementation)
5. [Lessons Learned](#5-lessons-learned)
6. [Future Improvements](#6-future-improvements)
7. [Cloud Infrastructure & DevOps Progress](#7-cloud-infrastructure--devops-progress)
8. [Terraform Learning Journal](#8-terraform-learning-journal)

---

## 1. Project Origin

### The Problem

I visited three different supermarkets looking for yogurt, only to discover that many available products were approaching their expiry dates.

This experience inspired the idea of combining supermarket price comparison with product expiry tracking.

### Initial Goal

Build an application that allows consumers to check product availability, compare prices and review expiry information before travelling to a supermarket.

---

## 2. Engineering Decisions

Record important decisions made during development.

## Decision 1: Simplifying Homepage Product Discovery

**Problem:**

The homepage initially had difficulties presenting products and allowing customers to combine different filters effectively. Having separate filters for location, branch, category, price and expiry also made the search interface feel unnecessarily complicated.

**Options considered:**

- Keep separate filters for location, branch, category, price and expiry.
- Consolidate related filtering options into fewer controls.
- Display all available products by default and allow customers to narrow their results using search and filters.

**Decision made:**

I redesigned the homepage to display all available products by default, with a search bar and three main filter controls:

- Location
- Category
- Price / Expiry

I also introduced a Today's Deals section near the top of the homepage, allowing customers to see attractive near-expiry deals immediately without having to search for them.

The deals section initially displays three products, with an option to view more.

**Reasoning:**

I wanted customers to discover products immediately rather than having to configure several filters before seeing anything.

Consolidating the filters also made the interface cleaner and easier to navigate. Keeping three featured deals visible at a time creates a consistent layout with the homepage's three-column product grid.

**Outcome:**

The homepage now provides:

- All available products by default.
- A search bar for finding specific products.
- Three main filtering controls.
- A Today's Deals section for highlighting near-expiry opportunities.
- A cleaner browsing experience for customers, including guests who have not logged in.

**Lesson learned:**

A feature-rich interface is not necessarily a better interface. Reducing the number of visible controls can improve usability while still allowing customers to access the filtering options they need.

### Decision 2: Separating Customer and Employee Authentication

**Problem:**

zSaverX serves two different types of users: customers who browse supermarket products and employees who manage inventory.

Both user types have different responsibilities and should not have access to the same application functions.

**Options considered:**

- Use one shared login experience with identical access for all users.
- Use separate customer and employee login pages with role-specific access.
- Allow users to access functions based only on frontend visibility.

**Decision made:**

I implemented separate customer and employee login experiences, with different permissions based on their assigned roles.

Customers can access shopping-related features, such as browsing products, comparing prices, managing favourites and submitting expiry reports.

Employees can access inventory management functions, including updating stock quantities, expiry dates and discounts, as well as reviewing customer-submitted reports.

**Reasoning:**

Separating the two user experiences makes the application easier to navigate and helps prevent customers from accessing employee-only functions.

It also provides a foundation for implementing role-based access control (RBAC), ensuring that permissions are enforced by the backend rather than relying only on what the frontend displays.

**Outcome:**

zSaverX now supports customer and employee accounts with different application capabilities. Backend permission checks further restrict access to protected employee functions, including employee branch-level access restrictions.

**Lesson learned:**

Authentication and authorisation solve different problems. Authentication establishes who is logging in, while authorisation determines what that user is allowed to do.

### Decision 3: Implementing Customer Favourites

**Problem:**

Customers might find interesting products while browsing but may not be ready to purchase them immediately. Without a way to save products, they would need to search for the same products again whenever they returned to the application.

**Options considered:**

- Allow customers to browse products without saving them.
- Allow customers to mark products as favourites but provide no dedicated page to manage them.
- Implement a favourites feature with a dedicated page where customers can view and remove saved products.

**Decision made:**

I implemented an Add to Favourites feature that allows logged-in customers to save products.

I also created a dedicated My Favourites page where customers can view their saved products and remove products they no longer wish to keep.

**Reasoning:**

I wanted to make product discovery more convenient by allowing customers to keep track of products they are interested in.

A dedicated favourites page also gives customers control over their saved products without having to search for them again.

**Outcome:**

Customers can now:
- Add products to their favourites.
- View their saved products on the My Favourites page.
- Remove products directly from the favourites page.

**Lesson learned:**

A useful application should consider what users want to do after discovering information, not just how they initially find it. Persistent user-specific data also makes the application more useful across different visits.

### Decision 4: Introducing Customer-Submitted Expiry Reports

**Problem:**

Product expiry information can change as inventory moves and new stock arrives. Relying only on existing inventory records may result in outdated or inaccurate expiry information being displayed to customers.

**Options considered:**

- Rely entirely on employees to maintain expiry information.
- Allow customers to submit expiry reports to help identify potentially outdated inventory records.
- Allow customers to directly modify inventory expiry dates.

**Decision made:**

I implemented a customer expiry report submission feature that allows customers to report expiry information they observe at a supermarket.

I also introduced supermarket and branch dropdown selections to help customers identify where the reported product was found.

Submitted reports are reviewed by employees before being approved, rather than allowing customers to directly modify inventory records.

**Reasoning:**

Allowing customers to contribute expiry information creates another way to identify discrepancies between recorded inventory data and what is actually available in stores.

Using dropdown selections also helps standardise supermarket and branch information, reducing inconsistent or incorrectly entered locations.

Employee review provides an additional verification step before reported information affects inventory records.

**Outcome:**

Customers can submit expiry reports with supermarket and branch information. Employees can review and approve submitted reports, helping improve the accuracy of inventory expiry information.

**Lesson learned:**

User-generated information can improve data quality, but it should not automatically be treated as verified information. A review and approval process helps maintain data integrity.

### Decision 5: Adding Filters to Individual Product Comparisons

**Problem:**

The homepage allows customers to browse and filter multiple products. However, customers who already know which product they want need a more focused way to compare its availability, prices and expiry dates across different supermarkets and locations.

**Options considered:**

- Rely entirely on the homepage filters to narrow down product searches.
- Provide a dedicated product detail page with additional filters for individual product listings.

**Decision made:**

I implemented a dedicated product detail page where customers can view different supermarket listings for the selected product.

Within this page, customers can filter the available listings by location and compare prices and expiry dates. This allows them to focus on finding the most suitable listing for that particular product.

**Reasoning:**

The homepage and product detail page serve different browsing needs.

The homepage helps customers discover products, while the product detail page helps customers make a more focused purchasing decision.

Providing filters at the product level avoids requiring customers to repeatedly navigate between products when comparing different supermarket listings.

**Outcome:**

Customers can select an individual product and narrow down its supermarket listings by location, price and expiry date, making product comparison more convenient.

**Lesson learned:**

Different stages of a user's journey may require different filtering experiences. A general product search and an individual product comparison should not necessarily use the same interface.

### Decision 6: Implementing Employee Expiry Report Review and Approval

**Problem:**

Customer-submitted expiry reports cannot automatically be trusted as accurate inventory information. Employees need a way to review these submissions before any changes are made to existing inventory records.

Without an employee review process, incorrect or misleading submissions could affect the expiry information displayed to other customers.

**Options considered:**

- Allow customer submissions to update inventory immediately.
- Allow employees to view submitted reports without taking action.
- Implement an employee review workflow with options to approve or reject submissions.

**Decision made:**

I implemented an expiry report management page for employees where they can view customer-submitted reports and approve or reject them.

Approved reports are processed through the backend, which validates the relevant product, branch and inventory batch before updating the existing batch's expiry information.

Rejected reports do not update inventory records.

**Reasoning:**

I wanted to ensure that customer contributions could help improve inventory accuracy without giving customers direct control over official inventory records.

Requiring employee approval introduces a verification step and helps protect the integrity of the database.

**Outcome:**

Employees can review pending expiry reports and approve or reject them. Approved reports update the selected existing inventory batch rather than creating a duplicate batch.

**Lesson learned:**

A submission workflow should separate data collection from data verification. Backend validation is also essential because important inventory changes should never rely solely on frontend controls.

### Decision 7: Implementing Employee Inventory Management

**Problem:**

Product inventory information changes over time as stock is sold, replenished and updated. Without an inventory management interface, employees would have no convenient way to maintain accurate stock quantities, expiry dates and discount information.

**Options considered:**

- Keep inventory information static and rely on manually updating the database.
- Allow employees to manage inventory through a dedicated application interface.
- Allow all employees to update inventory across every branch.

**Decision made:**

I implemented an employee inventory management page that allows authorised employees to update inventory information, including:

- Stock quantities.
- Product expiry dates.
- Discount percentages.

Employee access is restricted according to their assigned branch.

**Reasoning:**

I wanted inventory information to be maintainable through the application rather than requiring direct database modifications.

Branch-level restrictions also help ensure employees only manage inventory within their assigned locations.

**Outcome:**

Employees can update inventory through the application, while backend access controls enforce their branch restrictions.

**Lesson learned:**

An inventory management system needs more than the ability to display information. It must also provide controlled ways to maintain accurate records while restricting who can modify them.

### Decision 8: Introducing Audit Logging

**Problem:**

Inventory records can be modified by employees, and expiry information can also be changed through approved customer reports.

Without an audit trail, it would be difficult to understand what changes were made, when they occurred and which actions were responsible for those changes.

**Options considered:**

- Store only the latest inventory information.
- Rely on employees to manually record important changes.
- Implement backend audit logging to record important application activities.

**Decision made:**

I implemented audit logging to record important activities and changes within the application.

This provides a record of significant actions, particularly inventory-related operations and report approval activities.

**Reasoning:**

I wanted to improve accountability and make it easier to investigate unexpected inventory changes.

Keeping an audit trail also provides visibility into important operations rather than relying entirely on the current database values.

**Outcome:**

Important application activities are recorded through the backend, providing an audit trail that can be reviewed when investigating changes or unexpected behaviour.

**Lesson learned:**

Maintaining the latest database state is not always enough. Systems that manage important records should also preserve a history of significant changes to support accountability and troubleshooting.

### Decision 9: Implementing Independent Inventory Monitoring

**Problem:**

Employees need to identify inventory that requires attention, but low stock and near-expiry products represent two different inventory concerns.

A product could have a large quantity remaining but be expiring soon. Similarly, a product could have very little stock remaining but still have a long shelf life.

Treating both conditions as the same inventory problem could cause employees to overlook important issues.

**Options considered:**

- Combine low-stock and near-expiry products into one inventory alert.
- Monitor low stock and near-expiry products independently, with separate filtering options and thresholds.

**Decision made:**

I implemented separate low-stock and near-expiry monitoring features for employees.

Employees can filter low-stock inventory using quantity thresholds and near-expiry inventory using expiry-day thresholds.

The dashboard figures also update dynamically based on the selected filters, allowing employees to see how many inventory records meet each condition.

**Reasoning:**

I wanted employees to distinguish between stock shortages and products that are approaching their expiry dates.

These conditions require different responses. Low stock may require replenishment, while near-expiry products may require closer monitoring or discount adjustments.

Keeping the filters and thresholds independent prevents one condition from being mistaken for the other.

**Outcome:**

Employees can independently monitor low-stock and near-expiry inventory, adjust the filtering thresholds and view updated figures based on their selections.

**Lesson learned:**

Different operational risks should be monitored independently, even when they involve the same inventory records. Dashboard metrics should also reflect the filters currently applied so that employees can make decisions using relevant information.

### Decision 10: Implementing a Change Password Feature

**Problem:**

Users need a way to update their account passwords without having to create a new account or rely on manual database changes.

**Options considered:**

- Require users to contact an administrator when they want to change their passwords.
- Allow users to change their passwords through a dedicated application page.

**Decision made:**

I implemented a Change Password page that allows users to update their account passwords through the application.

**Reasoning:**

I wanted to provide customers and employees with a convenient way to manage their own account credentials.

This also reduces the need for administrators to handle routine password changes manually.

**Outcome:**

Users can access a dedicated password management page to change their account passwords.

**Lesson learned:**

Account management is an important part of application security. Users should have convenient ways to manage their credentials, while password changes must be handled securely by the backend.
---

## 3. Bugs, Debugging & Solutions

Document significant bugs and how they were resolved.

### Bug 1: Missing Frontend-to-Backend API Connections

**What happened:**

During development, I encountered multiple situations where frontend features did not work as expected because the required API connections had not been implemented or correctly connected.

In some cases, the interface was already built, but the frontend was not communicating with the FastAPI backend to retrieve or submit the required information.

**Expected behaviour:**

Frontend interactions should send the appropriate HTTP requests to the backend, retrieve or update database information and display the results to the user.

**Actual behaviour:**

Some features appeared on the webpage but did not function correctly because the required API integration was missing.

**Investigation:**

I had to check whether frontend JavaScript was correctly calling the backend API endpoints and whether the backend was returning the expected responses.

**Root cause:**

The frontend interface and backend functionality had been developed without consistently completing the API integration between them.

**Solution:**

I connected the frontend features to the appropriate FastAPI endpoints and verified that requests and responses were working correctly.

**Lesson learned:**

Building a frontend interface does not automatically make a feature functional. Full-stack applications require proper communication between the frontend, backend and database.

### Bug 2: Filter Combinations Not Working Across Application Pages

**What happened:**

I encountered filtering issues across multiple pages in zSaverX, including the homepage, product detail page and employee inventory page.

For example:
- **Homepage:** Selecting a supermarket and then applying price sorting did not always produce the expected results.
- **Product detail page:** Combining location, price and expiry filtering did not consistently narrow down the selected product's listings.
- **Employee inventory page:** Combining inventory filters did not always produce the expected results.

**Expected behaviour:**

Users should be able to apply multiple relevant filters together. Each new selection should refine the existing results instead of replacing previously selected conditions.

**Actual behaviour:**

Some filter combinations failed to update the displayed results correctly or did not preserve previously selected conditions.

**Investigation:**

I reviewed the filtering and sorting logic across the affected pages, checking how each selection interacted with the existing results.

**Root cause:**

The filtering and sorting operations were not consistently composed to operate on the intended result sets.

**Solution:**

I revised the filtering logic so that relevant conditions are applied together before the final results are displayed. I also tested combinations of filters rather than testing each filter independently.

**Lesson learned:**

Filtering logic needs to be designed around how users combine selections. Testing individual controls alone does not guarantee that the complete filtering experience works correctly.

### Bug 3: CSS Rules Not Applying to Product Page Dropdown

**What happened:**

I encountered an issue where the product page dropdown did not display its intended CSS styling, even though the stylesheet was linked to the page.

**Expected behaviour:**

The dropdown should display the intended background colour and styling defined in the application's CSS file.

**Actual behaviour:**

The dropdown retained its default appearance. Although the stylesheet loaded and contained other CSS rules, the browser did not recognise the specific dropdown styling rule.

**Investigation:**

I used browser Developer Tools to inspect the loaded stylesheet and check whether the relevant CSS rule was present.

I also tested applying an inline style through JavaScript to confirm that the dropdown element itself could be styled.

**Root cause:**

The browser was not applying the original dropdown CSS rule as expected. The issue was isolated to the styling rule rather than the entire stylesheet failing to load.

**Solution:**

I simplified the dropdown CSS and replaced the problematic styling with a simpler set of rules. I then verified the appearance in the browser.

**Lesson learned:**

When CSS styling does not appear as expected, it is important to distinguish between a stylesheet loading failure, a CSS parsing issue and a selector or styling problem. Browser Developer Tools can help isolate the cause.

### Bug 4: API Connection Failure and Browser Caching Issues

**What happened:**

During the initial development and testing of zSaverX, the homepage failed to load product information from the backend.

**Expected behaviour:**

The frontend should communicate with the FastAPI backend, retrieve product information and display the results.

**Actual behaviour:**

The browser console displayed `ERR_CONNECTION_REFUSED` and `TypeError: Failed to fetch` when attempting to retrieve products from the API.

After correcting the API address, the updated application still did not display products immediately.

**Investigation:**

I used Chrome Developer Tools to inspect browser console errors and network requests.

I identified that the frontend was attempting to access an incorrect API address. After correcting the address, I investigated whether the browser was loading the latest JavaScript file.

**Root cause:**

Two separate issues were identified:

1. The frontend was using an incorrect API address, preventing communication with the backend.
2. The browser was serving an older cached version of `script.js`, preventing the latest frontend changes from appearing.

**Solution:**

I corrected the API URL in the frontend files and verified that the FastAPI backend was running.

I then disabled the browser cache through Developer Tools and reloaded the application to retrieve the updated JavaScript file.

**Outcome:**

The frontend successfully retrieved product information from the backend, and the homepage displayed the products correctly.

**Lesson learned:**

Not every application loading issue is caused by incorrect code. Browser Developer Tools can help distinguish between API connectivity problems, network failures and browser caching issues.

### Bug 5: Improving Partial and Case-Insensitive Product Search

**What happened:**

The product search function did not consistently return all relevant products when customers entered partial keywords or used different letter cases.

For example, searching for `yog` did not initially return all products containing the keyword yogurt.

**Expected behaviour:**

Customers should be able to find relevant products without entering the complete product name. Search results should also remain consistent regardless of whether the search term contains uppercase or lowercase letters.

**Actual behaviour:**

Some relevant products were missing from the search results, and searches could behave inconsistently depending on the entered text.

**Investigation:**

I reviewed the frontend search functionality and how product names were matched against customer search terms.

**Root cause:**

The original search implementation did not sufficiently support partial keyword matching and consistent case-insensitive comparisons.

**Solution:**

I improved the search logic to support partial keyword matching and normalised text comparisons so that uppercase and lowercase searches produce consistent results.

**Outcome:**

Customers can now enter partial product names, such as `yog`, to find matching products. Search results are also consistent regardless of letter casing.

**Lesson learned:**

Search functionality should account for how users naturally search for products. Supporting partial matching and case-insensitive comparisons makes product discovery more flexible and user-friendly.

### Bug 6: Website Not Displaying Correctly During Mobile Testing

**Problem:**

During the first round of testing on a mobile phone, the website did not display as expected. Instead of loading the homepage, the browser initially displayed a directory listing. Product information was also missing, and the product detail page appeared blank.

**Expected Behaviour:**

The mobile browser should display the zSaverX homepage, load product information from the backend API, and allow users to open individual product detail pages just like on a desktop browser.

**Investigation and Solution:**

I tested the website using my phone while it was hosted on my local development environment. I investigated the frontend hosting and backend connectivity issues, then made the necessary corrections to get the website and product information loading properly.

**Outcome:**

The homepage and product detail pages eventually displayed correctly on my phone, allowing me to test the application beyond my desktop environment.

**What I Learned:**

A website working on a developer's computer does not automatically mean it will work correctly on other devices. Testing across devices helps identify issues that may not be obvious during desktop development. I also learned the importance of checking frontend hosting and backend connectivity when testing a locally hosted application on a mobile device.

### Bug 7: Handling Expired Authentication Sessions

**Problem:**

The application used JWT access tokens with a limited validity period. However, an expired or invalid session could leave outdated login information in the frontend, potentially causing protected API requests to fail.

**Expected Behaviour:**

When an access token expires or becomes invalid, the application should recognise the unauthenticated session, clear outdated frontend session information and prevent users from continuing to access protected functions.

**Investigation and Solution:**

I implemented a backend authentication check through the `/auth/me` endpoint and updated the frontend to handle HTTP 401 Unauthorized responses.

The access token has a configured validity period of 60 minutes. When the backend rejects an expired or invalid session, the frontend clears the stored user information and CSRF token.

**Testing and Outcome:**

I temporarily reduced the token expiry period to one minute for testing. After logging in and waiting for the token to expire, I verified that the application recognised the expired session and handled it correctly.

I restored the configured token expiry period to 60 minutes after testing.

**Lesson learned:**

Authentication sessions need to be managed throughout their lifecycle. A successful login is not enough; applications must also handle expired and invalid sessions reliably.

### Bug 8: Improving Database Connection Management

**Problem:**

During code review, I identified database functions that manually opened and closed database connections and cursors. If an error occurred during database operations, manual cleanup could be missed.

**Risk:**

Unclosed database connections and cursors could consume resources unnecessarily and affect application reliability.

**Investigation and Solution:**

I updated the relevant database functions in `api.py` and `database.py` to use Python context managers for database connections and cursors.

This allows resources to be managed automatically when operations complete or encounter exceptions.

**Testing and Outcome:**

I ran Python syntax checks using `py_compile` and verified that the previous manual connection and cursor cleanup patterns were no longer present in the updated functions.

I also restarted the backend and tested the application's existing functionality to confirm that the changes did not break normal operations.

**Implementation limitation:**

The application still opens individual database connections when required. Connection pooling has not been implemented.

**Lesson learned:**

Database resource management is important for application reliability. Context managers provide a safer and cleaner way to manage connections and cursors, particularly when database operations encounter errors.

---

## 4. Security Implementation

Document security features, the risks they address and how they were implemented.

### Security-Related Issues and Improvements

This section documents security weaknesses identified during development and the measures implemented to address them.

#### Security Issue 1: Repeated Account Creation

**What happened:**

I identified that unrestricted account registration could potentially allow someone to repeatedly create accounts.

**Risk:**

Automated or excessive account creation could result in unnecessary accounts and abuse of the registration functionality.

**Solution:**

I implemented protections to restrict excessive account creation.

**Lesson learned:**

Public-facing registration features should include safeguards against automated abuse.

---

#### Security Issue 2: Repeated Login Attempts

**What happened:**

I identified that users could repeatedly attempt to log in without sufficient restrictions.

**Risk:**

Repeated login attempts could increase the risk of brute-force password guessing.

**Solution:**

I implemented rate limiting using SlowAPI to restrict repeated requests to sensitive endpoints.

The configured limits are:

- Registration: 5 requests per hour.
- Login: 5 requests per minute.
- Password changes: 5 requests per hour.
- Customer expiry report submissions: 5 requests per hour.

The rate limiter identifies requests using the client's IP address. I tested the login protection and confirmed that the sixth consecutive request was rejected with an HTTP 429 response.

**Implementation limitation:**

The current demo uses SlowAPI's default in-memory storage. This is suitable for the current single-instance portfolio deployment, but rate-limit counters are not shared between multiple backend instances and may reset when the backend restarts.

For a future production deployment with multiple backend instances, I would consider using Redis as shared rate-limit storage.

**Lesson learned:**

Rate limiting helps protect sensitive endpoints against excessive automated requests. However, its effectiveness also depends on how requests are identified and where rate-limit counters are stored.

---

#### Security Issue 3: Unauthorised Access to Protected Functions

**What happened:**

I identified the need to prevent customers from accessing employee-only functionality and employees from accessing inventory outside their assigned branches.

**Risk:**

Insufficient access restrictions could allow users to perform actions beyond their intended permissions.

**Solution:**

I implemented backend role-based access control and employee branch-level restrictions.

**Lesson learned:**

Access control must be enforced by the backend. Hiding buttons or pages in the frontend alone is not sufficient.

#### Security Issue 4: Improving Customer Expiry Report Input Validation

**What happened:**

Initially, the expiry report submission form allowed customers to enter information freely. This could result in inconsistent, incorrect or invalid supermarket and branch information being submitted.

**Risk:**

Unrestricted user input can introduce unreliable data into the application and make it difficult to match submitted reports with the correct inventory records.

**Expected behaviour:**

Customers should submit reports using valid and consistent information that can be checked against existing supermarket, branch and inventory records.

**Solution:**

I improved the report submission form by introducing dropdown selections for supermarket and branch information.

I also implemented backend validation to check relevant report information before an approved report can update an existing inventory batch.

**Outcome:**

Expiry report submissions now use more structured location information, while backend validation helps prevent invalid report data from being applied to inventory records.

**Lesson learned:**

Frontend input controls improve data consistency, but they should not replace backend validation. User-submitted information must be checked before it is allowed to affect important database records.

#### Security Issue 5: Implementing Email Format Validation

**What happened:**

During development, I identified that the registration form accepted almost any input in the email field. Users could register with values that were not valid email addresses.

**Risk:**

Accepting incorrectly formatted email addresses could result in invalid account information being stored in the database. It could also create problems for future account-related functions that rely on a valid email address.

**Expected behaviour:**

The registration process should check that users provide an appropriately formatted email address before creating an account.

**Solution:**

I improved the registration validation to reject incorrectly formatted email addresses before accepting account registration.

**Outcome:**

The registration process now applies email format validation, helping maintain more consistent account information.

**Lesson learned:**

User input should be validated before it is accepted by an application. Frontend validation improves the user experience, but backend validation is also necessary because frontend checks can be bypassed.

#### Security Issue 6: Preventing Accidental Exposure of Sensitive Files in GitHub

**Problem:**

During a review of the project repository, I discovered that several files that should remain local to my development environment were being tracked by Git. These included database backups (`backup.sql` and `database/seed_full_local_backup.sql`) and local editor configuration (`.vscode/settings.json`).

**Risk:**

If a repository is public, accidentally committing database backups or sensitive configuration files could expose information that should not be publicly accessible.

**Solution:**

I removed the unnecessary files from Git tracking and updated `.gitignore` to prevent these files from being accidentally included in future commits.

**Outcome:**

The files remained available in my local development environment but were no longer included in the latest repository commit.

**What I Learned:**

A public repository needs to be reviewed carefully before sharing. `.gitignore` helps prevent accidental commits, but it does not automatically remove files that were committed previously. Previously committed sensitive information may also remain accessible through Git history.

#### Security Issue 7: Improving Authentication and Session Security

**What happened:**

Initially, the application stored JWT access tokens in the browser's localStorage. Tokens accessible to JavaScript can potentially be exposed if an attacker successfully exploits a cross-site scripting (XSS) vulnerability.

**Risk:**

An exposed access token could allow an attacker to impersonate an authenticated user until the token expires or is invalidated.

**Solution:**

I migrated authentication from localStorage-based JWT storage to HttpOnly cookies.

The implementation includes:

- JWT access tokens stored in HttpOnly cookies.
- Cookie-based authentication validated by the backend.
- CSRF protection for authenticated state-changing requests using a CSRF token and request header.
- SameSite cookie configuration.
- Configurable Secure cookie settings for HTTPS deployment.
- Password hashing using Argon2.

The frontend no longer needs to read the JWT access token directly.

**Outcome:**

I tested customer and employee login, authenticated API requests, protected functions and logout. The cookie-based authentication flow and CSRF protection worked during local testing.

**Implementation limitation:**

Local development may use HTTP with the Secure cookie setting disabled. The deployed website now uses HTTPS, so the production configuration should enable the Secure attribute.

**Lesson learned:**

Authentication security involves more than generating JWTs. Token storage, cookie settings, CSRF protection and backend authorization must work together to protect authenticated sessions.
---

## 5. Lessons Learned

### 1. Never Trust Frontend Validation Alone

While developing zSaverX, I learned that frontend validation should not be treated as the only layer of protection.

Features such as customer expiry reports, registration forms and employee inventory updates accept information from users. Although frontend validation helps guide users and prevent common input mistakes, it can potentially be bypassed or manipulated.

Important validation rules and permission checks must therefore also be enforced by the backend before accepting data or performing sensitive operations.

For example, an employee should not be able to update another branch's inventory simply by manipulating frontend requests.

**Key Takeaway:** The frontend improves the user experience, but the backend must enforce the application's security rules. Never assume that data or requests coming from the frontend are trustworthy.

---

### 2. Authentication Requires More Than a Successful Login

During development, I learned that authentication involves more than checking a username and password.

The application also needs to protect authentication tokens, validate user sessions, handle expired tokens and ensure that protected API endpoints reject unauthorised requests.

I migrated JWT storage from localStorage to HttpOnly cookies and implemented CSRF protection for authenticated state-changing requests. I also tested how the application handles expired sessions.

**Key Takeaway:** Authentication is an ongoing process throughout a user's session. Secure token storage, session management, CSRF protection and backend authorization must work together.

---

### 3. Database Resources Must Be Managed Properly

While reviewing the backend, I learned that database connections and cursors should be managed carefully.

Manually opening and closing database resources can make code harder to maintain and may leave resources unclosed when errors occur.

I updated selected database functions to use Python context managers, which automatically manage the lifecycle of connections and cursors.

**Key Takeaway:** Database operations should be written with proper resource management. Small improvements in how connections are handled can make an application more reliable and maintainable.

---

### 4. Testing Must Include Failure Scenarios

Initially, I focused heavily on checking whether the application's main features worked as expected.

However, debugging and security testing taught me that successful workflows are only part of the testing process.

I also needed to test situations such as invalid login credentials, expired sessions, unauthorised access, excessive report submissions and rejected employee actions.

For example, I temporarily shortened the JWT expiry period to verify that expired sessions were handled correctly. I also tested rate limiting by exceeding the allowed number of requests.

**Key Takeaway:** Testing should cover both expected behaviour and failure scenarios. An application should not only work when users follow the intended workflow; it should also handle invalid requests and unexpected situations safely.

---

### 5. Application Configuration Should Be Separated from Source Code

During deployment preparation, I learned that application settings should not be permanently tied to the local development environment.

Database credentials, secret keys, cookie security settings and backend URLs may differ between local development and production.

I used environment variables for sensitive and environment-specific settings, added an `.env.example` template and centralised the frontend API configuration.

This makes it easier to prepare the application for deployment without repeatedly changing application code.

**Key Takeaway:** Separating configuration from source code improves maintainability, protects sensitive information and makes applications easier to deploy across different environments.

### 6. Understanding Browser and API Security

While improving zSaverX's authentication system, I learned that securing a web application involves understanding how browsers communicate with backend APIs and how access to those APIs is controlled.

One important concept was Cross-Origin Resource Sharing (CORS). Since the frontend and backend run on different origins during local development, I configured the backend to allow requests from the specific frontend origins used by the application.

I also learned that:

- **CORS:** Controls which browser origins are permitted to access responses from the backend. It is not a replacement for authentication or authorization.
- **Credentialed Requests:** Cookie-based authentication requires the frontend to include credentials in its API requests and the backend to allow credentials through CORS.
- **HttpOnly Cookies:** Prevent JavaScript from directly reading the authentication cookie, reducing the risk of token theft through certain XSS attacks.
- **Secure and SameSite Cookie Settings:** Help control when cookies are transmitted and whether they are sent over secure connections.
- **CSRF Protection:** Helps prevent unauthorised websites from making authenticated state-changing requests using a user's existing cookies.
- **Backend Authorization:** The backend must verify the authenticated user's role and permissions rather than relying on frontend page restrictions.
- **Secret Management:** JWT signing secrets and database credentials should be stored in environment variables instead of being hardcoded into application code.

For local development, I configured CORS to allow `http://127.0.0.1:5500` and `http://localhost:5500`, with credentials enabled. I also learned that the production frontend origin and HTTPS cookie settings must be configured appropriately during deployment.

**Key Takeaway:** Web application security involves multiple layers. CORS, cookies, CSRF protection, authentication, authorization and secret management solve different problems and must be configured correctly to work together.

---

## 6. Future Improvements

Although zSaverX currently demonstrates its main features and backend functionality, there are several areas that could be improved in future versions.

### 1. Website UI/UX Redesign ? Completed (28 December 2026)

I completed a frontend redesign of zSaverX and successfully deployed the updated interface to the live website.

The redesign covered both customer-facing and employee-facing pages. I updated the shared styling and page-specific CSS to create a more consistent visual experience across the application.

The work included:

- Refreshing the homepage and product comparison interface.
- Improving the presentation of customer pages, including favourites and submitted reports.
- Updating employee pages, including inventory management, report review and audit logs.
- Improving the visual consistency of account management pages, including password changes.
- Refining layouts and responsive styling across the frontend.

The redesign focused on the presentation layer. Existing application functionality, JavaScript interactions and backend API integrations were retained.

After local checks, I committed the changes, merged the work into the main branch and pushed the updates to GitHub. The GitHub Actions CI/CD workflow completed successfully and the redesigned website became live.

**Lesson learned:**

A frontend redesign is not only about changing colours and layouts. It is important to preserve existing functionality while updating shared styles and page-specific components. Testing the application after styling changes helps catch regressions before deployment.

### 2. Audit Log Improvements

The audit logging functionality could be enhanced to make inventory activities easier to monitor and investigate.

Potential improvements include:

- Adding search and filtering by employee, branch, action type and date.
- Improving the readability of audit log entries.
- Ensuring important inventory changes, including quantity, expiry date and discount updates, are recorded accurately.
- Adding pagination to make larger audit histories easier to browse.

### 3. More Realistic Grocery and Expiry Data

The current application uses sample supermarket listings and simulated expiry dates for demonstration purposes.

Future versions could explore obtaining verified product, pricing and expiry information from reliable data sources or supermarket partnerships.

This would make product comparisons more representative of actual shopping conditions and improve the usefulness of expiry information for customers.

### 4. Automated Testing

The current development process involved manually testing application features and checking whether changes affected existing functionality.

Future improvements could introduce automated testing, including:

- Backend API tests.
- Authentication and authorization tests.
- Database operation tests.
- Frontend functionality tests.
- Automated testing as part of the deployment process.

This would help identify regressions earlier and improve confidence when introducing new features.

### 5. Cloud Deployment and Infrastructure Improvements

zSaverX has now been deployed to AWS and is publicly accessible through its custom domain. The current portfolio deployment uses a single Amazon EC2 instance running Ubuntu Server 24.04 LTS.

The deployed portfolio architecture currently includes:

- An Amazon EC2 instance running Ubuntu Server 24.04 LTS and hosting the application and PostgreSQL database.
- Nginx serving the frontend and acting as a reverse proxy for the FastAPI backend.
- FastAPI running as a `systemd` service, with Uvicorn bound to the local server interface.
- PostgreSQL 16 running on the instance and not exposed directly to the public internet.
- DNS records for `zsaverx.com` and `www.zsaverx.com` pointing to the EC2 public IPv4 address.
- HTTPS for both domain names using a Let's Encrypt certificate managed by Certbot.
- Certbot's scheduled certificate-renewal task.
- AWS Systems Manager (SSM) Agent for instance management.
- The Amazon CloudWatch Agent publishing host-level memory and disk metrics to the `zSaverX` namespace.

The deployment process provided practical experience with Linux server administration, AWS security groups, DNS configuration, Nginx, `systemd`, TLS certificates, SSM, CloudWatch monitoring and troubleshooting a live application.

The current deployment is a single-instance portfolio environment. It demonstrates practical cloud operations but is not a highly available, multi-AZ architecture.

Further improvements could include:

- Evaluating Amazon S3 and CloudFront for static frontend hosting.
- Evaluating Amazon RDS for managed PostgreSQL hosting.
- Introducing Docker for consistent application packaging after a tested migration and rollback plan.
- Extending Terraform from learning exercises into a carefully reviewed infrastructure-as-code workflow.
- Expanding CloudWatch dashboards, logs, alarms and operational alerts.
- Testing database backup restoration and documenting disaster-recovery procedures.
- Improving deployment rollback testing and operational documentation.

### 6. Performance and Scalability

As the application grows, additional improvements may be needed to support more products, users and supermarket branches.

Potential improvements include:

- Implementing database connection pooling.
- Improving database query performance.
- Introducing pagination for larger product and audit log listings.
- Exploring Redis for shared rate-limit storage when running multiple backend instances.
- Monitoring API performance and database resource usage.

These improvements would help prepare the application for a larger deployment while maintaining reliability and responsiveness.

---

## 7. Cloud Infrastructure & DevOps Progress

This section records the cloud and delivery capabilities added after the initial application development. It distinguishes implemented work from future plans.

### 1. AWS Deployment and Linux Operations

I deployed zSaverX to an Amazon EC2 instance running Ubuntu Server 24.04 LTS in the AWS Singapore Region (`ap-southeast-1`).

The deployment required configuring and troubleshooting several connected services:

- Nginx to serve the frontend and reverse-proxy API requests.
- A FastAPI application process managed by `systemd`.
- PostgreSQL for application data.
- DNS records for the custom domain.
- HTTPS using Let's Encrypt and Certbot.
- AWS security group rules to control network access.
- AWS Systems Manager Agent for instance management.

This work helped me understand that deploying an application involves more than copying source code to a server. The operating system, network access, reverse proxy, application process, database, DNS and TLS configuration must work together.

### 2. Monitoring with Amazon CloudWatch

I configured the CloudWatch Agent on the EC2 instance and verified that host-level metrics were being published under the `zSaverX` namespace.

The monitored metrics include:

- `mem_used_percent`
- `mem_available_percent`
- `disk_used_percent`

This gave me practical experience monitoring operating-system resources rather than relying only on whether the website appeared to be working.

**Lesson learned:** Application availability and server health are related but different. Monitoring CPU, memory and disk utilisation can help identify resource pressure before it causes a visible service failure.

### 3. GitHub Actions CI/CD

I implemented a GitHub Actions workflow named `zSaverX CI/CD`.

The workflow contains separate checks for the backend and frontend, followed by a deployment job. The backend job installs Python dependencies, runs the automated test suite and performs Python compilation checks. The frontend job uses Node.js to perform JavaScript syntax checks.

The deployment job uses GitHub Actions OpenID Connect (OIDC) to obtain AWS access through an IAM role, then uses AWS Systems Manager to run the deployment process on EC2. The frontend is synchronised to the Nginx web root, the backend service is restarted, and the Nginx configuration is tested.

The workflow was configured so that a push to the main branch triggers the pipeline. The pipeline reached a successful state with all three jobs passing.

At the time of this journal update, the backend test suite contains eight passing tests. The current automated checks are a useful baseline, but they do not yet represent exhaustive integration, browser or end-to-end coverage.

**Security lesson:** Using OIDC avoids storing long-lived AWS access keys as GitHub repository secrets. IAM trust and permissions still need to be narrowly scoped and reviewed.

### 4. Deployment Safety and Rollback

The deployment workflow includes rollback-oriented handling so that a failed deployment can attempt to restore the previous application version. This is an important safeguard, but the rollback procedure should be deliberately tested in a controlled environment before being treated as fully validated.

A deployment that reports success is not, by itself, proof that every user workflow is healthy. Post-deployment checks and a documented recovery procedure remain important operational improvements.

### 5. Frontend Redesign and Deployment

On 28 December 2026, I completed a frontend redesign of zSaverX and deployed it to the live website.

The work involved updating shared and page-specific CSS across customer and employee interfaces while retaining the existing JavaScript interactions and backend API integrations.

I used Git to manage the changes, merged the completed work into the main branch and pushed it to GitHub. The GitHub Actions workflow then ran the configured checks and deployment process successfully.

This provided further practical experience with Git commits, merging changes, CI/CD execution and verifying a frontend update on a live cloud-hosted application.

**Lesson learned:** A successful deployment pipeline is an important part of the development workflow, but application changes should still be checked after deployment to confirm that the user-facing experience works as intended.

### 5. Infrastructure as Code Learning

I started a separate Terraform learning repository to practise infrastructure as code without changing the live zSaverX environment.

The learning project is maintained separately from the application repository. It includes reusable Terraform modules for EC2 and networking, environment-specific variable files and workspaces for development and production planning.

The Terraform configuration describes resources such as:

- A VPC with a `10.0.0.0/16` CIDR block.
- Public and private subnets.
- An Internet Gateway and route tables.
- Security group rules for web traffic.
- An EC2 instance module.
- Environment-specific instance sizing and tags.

I used `terraform fmt`, `terraform validate` and `terraform plan` to format, validate and preview infrastructure changes. The plan for the modular network and EC2 configuration showed 14 resources to add. This was a plan only; I did not apply those AWS resources.

The AWS profile used for the main learning project has read-only permissions. This provides a safe boundary for practising configuration and plan review without provisioning AWS infrastructure.

### 6. Terraform State Management Practice

To understand Terraform state without requiring AWS permissions, I created a separate local practice directory named `terraform-state-lab`.

In this isolated lab, I used Terraform's built-in `terraform_data` resource to practise the lifecycle of configuration and state:

- Initialising a Terraform working directory.
- Reviewing a plan before applying.
- Applying a local Terraform-managed change.
- Inspecting resources with `terraform state list` and `terraform state show`.
- Updating a resource and observing an in-place change.
- Removing a resource from configuration and observing Terraform plan its destruction.
- Restoring the configuration and recreating the resource.
- Running a final plan to confirm that the configuration and state matched.

The lab ended with a clean plan: `No changes. Your infrastructure matches the configuration.`

This exercise did not create or modify AWS infrastructure. It demonstrated how Terraform compares configuration with its state and why state files must be protected, backed up and excluded from source control.

**Lesson learned:** Terraform configuration describes the desired infrastructure, while state records Terraform's mapping of managed objects. A plan should be reviewed before any apply, especially when the plan includes replacement or destruction.

---

## 8. Terraform Learning Journal

The Terraform lessons have developed my understanding of infrastructure as code from basic configuration to reusable and environment-aware infrastructure design.

Topics covered include:

- Terraform initialisation, providers and the dependency lock file.
- Variables, variable files and outputs.
- Formatting and configuration validation.
- Data sources for reading information from AWS.
- Terraform modules and reusable resource definitions.
- Development and production variable files.
- Terraform workspaces and their relationship to state.
- VPC networking, public and private subnets, Internet Gateways, route tables and security groups.
- Terraform plans and how to interpret create, update and destroy actions.
- Terraform state inspection and resource lifecycle management.
- The difference between local practice resources and real AWS resources.

### Practical understanding gained

I learned that `terraform plan` is a preview, not a deployment. `terraform apply` performs the approved changes and updates Terraform state. Removing a resource from configuration can cause Terraform to plan its destruction, which is why reviewing the plan is essential.

I also learned that workspaces provide separate state instances but should not be treated as a complete security boundary between production and development environments. Stronger isolation may require separate accounts, credentials, backends and permissions.

### Current status and next steps

The main `terraform-learning` project has working EC2 and network modules and can generate plans using development and production variable files. No AWS resources have been applied from this project.

The separate `terraform-state-lab` has been used to practise a complete local resource lifecycle with the built-in `terraform_data` resource.

The next learning stages are to deepen practical knowledge of variables, locals, outputs, validation, safe plan review and reusable module design, followed by Linux, Docker, security and broader cloud operations topics.

**Key takeaway:** Infrastructure as code makes infrastructure changes reviewable and repeatable, but it also makes careful change control more important. A successful validation does not guarantee that a plan is safe; the planned actions must still be inspected.

