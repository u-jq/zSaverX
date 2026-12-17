# zSaverX — Development Journal

This journal documents the development process behind zSaverX, including engineering decisions, technical challenges, debugging experiences and lessons learned.

The goal is to record not only what was implemented, but also why certain decisions were made and how problems were solved.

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

---

## 5. Lessons Learned

### Never Trust Frontend Validation Alone

While developing zSaverX, I learned that frontend validation should not be treated as the only layer of protection.

Features such as customer expiry reports, registration forms and employee inventory updates accept information from users. Although frontend validation helps guide users and prevent common input mistakes, it can potentially be bypassed or manipulated.

Important validation rules and permission checks must therefore also be enforced by the backend before accepting data or performing sensitive operations.

For example, an employee should not be able to update another branch's inventory simply by manipulating frontend requests.

**Key Takeaway:** The frontend improves the user experience, but the backend must enforce the application's security rules. Never assume that data or requests coming from the frontend are trustworthy.

---

## 6. Future Improvements

Document features and improvements that may be considered for future versions.
