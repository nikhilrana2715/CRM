# CRM Application – A to Z Development Roadmap

> **उद्देश्य:** एक ऐसा modern, secure और scalable Customer Relationship Management (CRM) application बनाना जिसमें CRM Manager और उनकी team Leads, Customers, Contacts, Sales Opportunities, Activities, Follow-ups, Support और Business Reports को एक ही जगह manage कर सकें।
>
> **Design direction:** Soft, muted, low-glare interface — न बहुत deep blue, न चमकदार pure white। Warm grey, sage, muted teal और soft blue tones का उपयोग करें।

---

## 1. Project Vision और CRM का उद्देश्य

CRM केवल dashboard नहीं है। यह एक business application है जो customer के साथ पहली enquiry से लेकर sale, service और long-term relationship तक पूरी journey track करता है।

**मुख्य business goals**
- Leads को capture, assign, qualify और convert करना।
- Customer, company और contact information को एक central database में रखना।
- Sales pipeline, deal value, target और revenue track करना।
- Calls, emails, meetings, notes और follow-ups का record रखना।
- Customer complaints और support requests को manage करना।
- Manager को team performance और business health का clear overview देना।

**पहला नियम:** पहले एक usable MVP बनाएं। शुरुआत में हर possible feature जोड़ने के बजाय core workflow को end-to-end सही बनाएं।

## 2. Users, Roles और Permissions

| Role | मुख्य permissions |
|---|---|
| Super Admin | System configuration, all users, roles, master data और full access |
| CRM Manager | Team, leads, accounts, deals, reports और assignments manage करना |
| Sales Manager | अपनी team के leads, pipeline, targets और performance देखना |
| Sales Executive | Assigned leads/customers, own activities और deals manage करना |
| Support Executive | Assigned support tickets और customer interactions manage करना |
| Viewer / Management | केवल permitted dashboards और reports देखना |

**Permission design:** केवल menu hide करना security नहीं है। हर protected API पर backend permission check होना चाहिए। Record ownership और team-level access भी define करें।

## 3. Recommended Technology Stack

यह stack एक maintainable web CRM के लिए practical है और TypeScript का उपयोग frontend तथा backend दोनों में करता है।

| Layer | Recommended technology | क्यों? |
|---|---|---|
| UI/UX design | Figma | Wireframes, prototypes, design system |
| Frontend | React + Vite + TypeScript | Fast, component-based web application |
| Styling | Tailwind CSS | Consistent responsive styling |
| UI components | shadcn/ui + Radix UI | Accessible, reusable components |
| Icons | Lucide | Consistent interface icons |
| Forms | React Hook Form + Zod | Form handling और validation |
| Server state | TanStack Query | API caching, loading और refetching |
| Client state | Zustand (जहाँ जरूरी हो) | हल्का shared UI state |
| Charts | Recharts | Sales, pipeline और KPI charts |
| Routing | React Router | Application navigation |
| Backend | Node.js + Express + TypeScript | REST APIs और business logic |
| API validation | Zod | Request data validation |
| Database | PostgreSQL | Relational CRM data और reliable transactions |
| ORM | Prisma | Database models, migrations और queries |
| Authentication | Secure session या short-lived access token + rotating refresh token | User authentication |
| File storage | S3-compatible object storage | Attachments, documents और exports |
| Background jobs | BullMQ + Redis (बाद के चरण में) | Emails, imports और scheduled jobs |
| API documentation | OpenAPI / Swagger | API reference और testing |
| Testing | Vitest, React Testing Library, Supertest, Playwright | Unit, API और end-to-end tests |
| Version control | Git + GitHub | Source control और collaboration |
| Deployment | Docker + managed hosting / company server | Repeatable deployment |

**ध्यान दें:** शुरुआत में Redis, microservices और Kubernetes जरूरी नहीं हैं। पहले modular monolith बनाएं। उपयोग और scale बढ़ने पर ही infrastructure बढ़ाएं।

## 4. CRM Modules और Application Scope

### 4.1 Dashboard

- Total Leads, New Leads और Qualified Leads
- Open Opportunities और Won Deals
- Revenue, Monthly Target और Target Achievement
- Lead Conversion Rate और Sales Pipeline
- Monthly Sales Trend
- Team Performance
- Recent Activities और Upcoming Follow-ups
- Support Ticket Summary

Dashboard पर filters रखें: Date range, Team, Sales Owner, Lead Source और Status। हर KPI का formula स्पष्ट और consistent हो।

### 4.2 Leads Management

Lead एक संभावित customer या business enquiry है।

**Fields:** Lead Name, Company, Phone, Email, Location, Industry, Lead Source, Requirement, Estimated Value, Owner, Priority, Status, Created Date, Next Follow-up.

**Actions:** Create, Edit, Assign, Qualify, Disqualify, Add Note, Schedule Follow-up, Import, Export और Convert.

Suggested statuses: New → Contacted → Qualified → Proposal → Converted / Lost. वास्तविक business process के अनुसार stages बदल सकते हैं।

### 4.3 Accounts / Companies

- Company name और business details
- Industry, address, website और GST/company identifier (जहाँ आवश्यक और उचित हो)
- Account owner और account status
- Linked contacts, deals, activities और support tickets

### 4.4 Contacts

- Contact name, designation, phone और email
- Linked account/company
- Preferred communication method
- Contact owner और interaction history

### 4.5 Opportunities / Deals

- Deal name, linked account और primary contact
- Deal value, expected close date और probability
- Pipeline stage, owner और source
- Competitor, notes और next action

**Pipeline example:** Discovery → Requirement Confirmed → Proposal Sent → Negotiation → Won / Lost. Stage changes का history log रखें।

### 4.6 Activities और Follow-ups

- Calls, emails, meetings, tasks और notes
- Due date, reminder, priority और assigned user
- Related lead, account, contact या opportunity
- Pending, Completed, Cancelled और Overdue status

### 4.7 Sales Management

- Sales target और actual achievement
- Revenue by month, team और employee
- Won/Lost deal analysis
- Forecast और pipeline value
- Top customers और top-performing executives

### 4.8 Customer Service / Support

- Ticket number, customer, issue category और description
- Priority, status, assignee और due date
- Resolution notes और response history
- Resolution time और SLA status (यदि business में SLA लागू हो)

### 4.9 Reports & Analytics

- Lead source report
- Lead conversion report
- Sales funnel और pipeline aging
- Revenue और target achievement
- Salesperson performance
- Customer activity और retention indicators
- Support ticket report

### 4.10 Admin और Master Data

- User management और role/permission management
- Lead sources, industries, regions और categories
- Pipeline stages और ticket categories
- Organization settings, timezone और currency
- Audit log और system configuration

**Optional later modules:** Marketing campaign management, email integration, WhatsApp integration, AI lead scoring, customer portal, mobile app और advanced forecasting. इन्हें MVP में तभी जोड़ें जब वास्तविक requirement हो।

## 5. Complete CRM Workflow

```mermaid
flowchart TD
    A[New Enquiry / Lead Capture] --> B[Duplicate Check & Assignment]
    B --> C[Contact the Lead]
    C --> D{Qualified?}
    D -- No --> E[Disqualify / Nurture]
    D -- Yes --> F[Convert to Account + Contact]
    F --> G[Create Opportunity / Deal]
    G --> H[Discovery & Requirement]
    H --> I[Proposal / Quotation]
    I --> J[Negotiation]
    J --> K{Deal Result}
    K -- Won --> L[Won Deal & Revenue]
    K -- Lost --> M[Lost Reason & History]
    L --> N[Customer Follow-up / Support]
    N --> O[Customer Relationship & Retention]
```

हर step पर owner, timestamp और activity history save करें। Lead convert होने पर duplicate account/contact न बने; existing record link करने का विकल्प दें।

## 6. UI/UX Design Strategy

### 6.1 Visual Direction: Soft, Calm, Professional

आपकी requirement के अनुसार pure white (#FFFFFF) को पूरे page background के रूप में इस्तेमाल न करें। बहुत dark navy भी न रखें। हल्के tinted surfaces और readable dark text का उपयोग करें।

**Suggested color tokens**

| UI purpose | Color | Hex |
|---|---|---|
| Main page background | Warm mist | `#EEF1ED` |
| Sidebar background | Soft sage grey | `#E3E9E4` |
| Main card / surface | Pale neutral | `#F5F6F2` |
| Alternate surface | Light stone | `#E9EEEA` |
| Primary text | Deep charcoal green | `#263430` |
| Secondary text | Muted slate | `#64736D` |
| Primary action | Muted teal | `#527C73` |
| Primary hover | Deeper muted teal | `#42685F` |
| Secondary accent | Dusty blue | `#8298B2` |
| Warm accent | Soft terracotta | `#C18D72` |
| Border / divider | Quiet grey-green | `#D6DED8` |
| Success | Muted green | `#5F9678` |
| Warning | Soft amber | `#C69A52` |
| Error | Muted red | `#B96F6B` |

रंगों को status बताने का एकमात्र तरीका न बनाएं—text label या icon भी रखें। Final implementation से पहले text/background contrast WCAG AA के अनुसार जाँचें।

### 6.2 Layout Guidelines

- Left sidebar: collapsible, clear icons और short labels.
- Top bar: global search, notifications, help और user profile.
- Main content: page title, date filter, team filter और primary action.
- KPI cards: एक जैसे dimensions, concise metric और comparison period.
- Charts: labels, legends, tooltips और accessible colors.
- Tables: search, sort, filter, pagination और column controls.
- Forms: logical sections, inline validation और save/cancel actions.
- Empty states: data न होने पर helpful instructions दिखाएं.

### 6.3 UX Rules

1. User को हर समय पता हो कि वह किस module और record पर है।
2. Important actions के लिए clear confirmation और success/error feedback दें।
3. Forms में required fields स्पष्ट दिखाएं; errors field के पास दिखें।
4. Long forms को sections या steps में बाँटें।
5. Desktop, tablet और mobile layouts test करें।
6. Keyboard navigation, focus indicator और accessible labels दें।
7. Loading, empty, error, permission-denied और offline states design करें।
8. Delete जैसे destructive action में confirmation और जरूरत के अनुसार soft delete रखें।

## 7. Screens / Pages का Blueprint

| Page | Main UI elements |
|---|---|
| Login | Email, password, forgot password, sign in |
| Dashboard | KPI cards, charts, filters, activities |
| Lead List | Search, filters, table, import, export, add lead |
| Lead Detail | Profile, status, owner, activity timeline, notes |
| Accounts | Company list और account profile |
| Contacts | Contact list और linked account |
| Opportunities | Kanban pipeline और deal table |
| Activities | Calendar/list view, reminders और task status |
| Sales | Targets, revenue, forecast और team breakdown |
| Support | Ticket queue, priority, assignment और resolution |
| Reports | Filterable charts और downloadable reports |
| User & Roles | User list, role assignment और permissions |
| Settings | Organization, pipeline, categories और preferences |

## 8. Frontend Development Roadmap

### Step 1 – Project Setup

- React + Vite + TypeScript project बनाएं।
- Tailwind CSS और shadcn/ui configure करें।
- ESLint और Prettier setup करें।
- Environment variables और Git repository configure करें।

### Step 2 – Design System

- Color, typography, spacing, radius और shadow tokens बनाएं।
- Button, Input, Select, Dialog, Card, Badge, Table और Toast components बनाएं।
- Responsive sidebar, topbar और page layout बनाएं।

### Step 3 – Routing और App Shell

- Public routes: Login, Forgot Password.
- Protected routes: Dashboard और CRM modules.
- Role-based navigation बनाएं, लेकिन backend authorization भी अनिवार्य रखें।
- 404, unauthorized और error pages बनाएं।

### Step 4 – Reusable Components

- DataTable, FilterBar, SearchBox, DateRangePicker
- KPI Card, Chart Card, Status Badge
- Activity Timeline, User Avatar, Empty State
- Confirm Dialog, Form Drawer और Pagination

### Step 5 – Module Screens

पहले Leads → Lead Detail → Accounts/Contacts → Opportunities → Activities बनाएं। उसके बाद Sales Reports, Support और Admin screens जोड़ें।

### Step 6 – API Integration

- Axios instance या typed fetch client बनाएं।
- हर API में loading, error और success states रखें।
- TanStack Query से server data cache और refresh करें।
- Form submit पर client और server दोनों तरफ validation रखें।

## 9. Backend Architecture

शुरुआत में **Modular Monolith** रखें: एक backend application, लेकिन हर business module अलग folder/service में। इससे development सरल रहेगा और बाद में modules को अलग करना संभव होगा।

**Request flow**

```text
Browser / React UI
       |
       | HTTPS REST API
       v
Express API
  |-- Authentication & Authorization
  |-- Request Validation
  |-- Route / Controller
  |-- Service (Business Rules)
  |-- Repository / Prisma
       |
       v
PostgreSQL Database
       |
       +---- Object Storage (attachments)
       +---- Email Provider (notifications)
       +---- Redis / Worker (later, async jobs)
```

### Backend responsibilities

- Authentication और session/token lifecycle
- Role-based और record-level authorization
- Request validation और normalized error responses
- Business rules: lead conversion, deal stage transitions, duplicate checks
- Pagination, filtering, sorting और search
- Transaction handling और database consistency
- Audit logging और activity history
- File validation और secure storage
- Email/notification triggers
- Rate limiting और API monitoring

### Suggested API design

REST API को version करें: `/api/v1/...`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/logout` | Logout |
| GET | `/api/v1/me` | Current user |
| GET / POST | `/api/v1/leads` | List / create leads |
| GET / PATCH / DELETE | `/api/v1/leads/:id` | Read / update / archive a lead |
| POST | `/api/v1/leads/:id/assign` | Assign lead |
| POST | `/api/v1/leads/:id/convert` | Convert qualified lead |
| GET / POST | `/api/v1/accounts` | List / create accounts |
| GET / POST | `/api/v1/contacts` | List / create contacts |
| GET / POST | `/api/v1/opportunities` | List / create deals |
| PATCH | `/api/v1/opportunities/:id/stage` | Update deal stage |
| GET / POST | `/api/v1/activities` | List / create activities |
| GET | `/api/v1/reports/sales` | Sales report data |
| GET / POST | `/api/v1/tickets` | Support tickets |

**API standards:** consistent status codes, request schemas, pagination metadata, UTC timestamps, clear error codes और OpenAPI documentation रखें। Sensitive fields को response में अनावश्यक रूप से expose न करें।

## 10. Database Design

CRM relational application है, इसलिए PostgreSQL अच्छा fit है। शुरुआती entities:

| Table | Important columns / relationship |
|---|---|
| `users` | id, name, email, password_hash, status, role_id |
| `roles` | id, name |
| `permissions` | id, permission_key, description |
| `role_permissions` | role_id, permission_id |
| `teams` | id, team_name, manager_id |
| `team_members` | team_id, user_id |
| `leads` | id, name, company_name, email, phone, source_id, status, owner_id |
| `accounts` | id, company_name, industry, address, owner_id |
| `contacts` | id, account_id, name, email, phone, designation |
| `opportunities` | id, account_id, contact_id, name, amount, stage, probability, close_date, owner_id |
| `activities` | id, type, subject, due_at, status, owner_id, related_record_type, related_record_id |
| `tickets` | id, account_id, contact_id, subject, priority, status, assignee_id |
| `lead_sources` | id, source_name |
| `attachments` | id, storage_key, file_name, mime_type, uploaded_by |
| `audit_logs` | id, user_id, action, entity_type, entity_id, created_at |

**Database rules**
- हर table में primary key रखें; आवश्यक जगह foreign keys और indexes जोड़ें।
- Email/phone पर duplicate policy business requirement के अनुसार बनाएं।
- `created_at`, `updated_at` और जरूरत पड़ने पर `deleted_at` रखें।
- पैसे को floating-point में store न करें; `numeric/decimal` use करें और currency field रखें।
- Relationships को स्पष्ट रखें; एक company के कई contacts और opportunities हो सकते हैं।
- Lead conversion को transaction में करें, ताकि partial records न बनें।
- यदि यह multi-company SaaS होगा, तो tenant/org isolation को शुरुआत से schema और authorization में design करें।
- Database migrations version control में रखें; production database को manually बदलने से बचें।

## 11. Security और Data Protection

CRM में customer और business contact data रहता है; security को बाद में जोड़ने वाला feature न समझें।

- Password hashing के लिए Argon2id या bcrypt जैसे established password hash का उपयोग करें; password plain text में कभी न रखें।
- HTTPS अनिवार्य रखें। Cookies use हों तो `HttpOnly`, `Secure`, `SameSite` और CSRF protection configure करें।
- Short-lived access token और rotating refresh token का design करें, यदि token-based auth चुनें। Tokens को localStorage में रखना avoid करें।
- Backend पर RBAC और record ownership checks लागू करें।
- Login और sensitive endpoints पर rate limiting रखें।
- SQL injection, XSS, CSRF और IDOR risks से बचने के लिए framework protections और secure patterns अपनाएं।
- File upload में size, extension, MIME type और file signature validate करें; executable files block करें।
- Secrets को `.env` या secret manager में रखें; Git में commit न करें।
- Audit logs, backups, restore tests और access review रखें।
- केवल आवश्यक personal data collect करें; retention/deletion policy और applicable privacy requirements की legal review कराएं।

## 12. Validation, Error Handling और Logging

- Frontend validation user experience बेहतर बनाती है; backend validation अंतिम authority है।
- API errors का common format रखें: `code`, `message`, `details`, `requestId`.
- Server logs में password, access token या sensitive personal information न लिखें।
- Unexpected error के लिए generic message दिखाएं; detailed stack trace केवल secure server logs में रखें।
- सभी महत्वपूर्ण changes पर audit trail रखें: किस user ने, कब, क्या बदला।

## 13. Testing और Quality Assurance

| Test type | क्या test होगा? |
|---|---|
| Unit tests | Calculations, validation और business rules |
| API integration tests | Login, permissions, CRUD और database transactions |
| Component tests | Forms, tables, filters और UI states |
| End-to-end tests | Lead create → qualify → convert → deal win workflow |
| Security tests | Authorization, IDOR, injection, rate limiting, upload validation |
| Performance tests | Large lead lists, report queries और concurrent users |
| Responsive/accessibility tests | Mobile/tablet, keyboard, focus और contrast |
| UAT | Actual CRM users से business acceptance |

**Important test cases:** duplicate lead, unauthorized record access, invalid stage transition, lost/won reason, lead conversion rollback, overdue activity, deleted user ownership और large import failure.

## 14. Deployment और DevOps

### Environments

- **Local:** Developer machine.
- **Development/Staging:** Team testing और UAT.
- **Production:** Actual CRM users.

### Deployment checklist

1. Git branches और pull request review process बनाएं।
2. CI pipeline में lint, type-check और tests चलाएं।
3. Dockerfile और separate frontend/backend configuration बनाएं।
4. Managed PostgreSQL या secured company database configure करें।
5. Environment-specific secrets server पर सुरक्षित रखें।
6. HTTPS, domain, firewall और CORS policy configure करें।
7. Production migration से पहले database backup लें।
8. Logs, uptime, API errors और resource usage monitor करें।
9. Scheduled backups और restore drill test करें।
10. Release rollback procedure document करें।

**Hosting choice:** Internal company use के लिए approved LAN/server environment चुनें। Public internet/SaaS use के लिए managed cloud hosting, managed database और object storage पर विचार करें। Production में database को सीधे public internet पर expose न करें।

## 15. Suggested Project Folder Structure

```text
crm-platform/
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/              # app setup, providers, routes
│       ├── assets/
│       ├── components/       # shared UI components
│       ├── features/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── leads/
│       │   ├── accounts/
│       │   ├── contacts/
│       │   ├── opportunities/
│       │   ├── activities/
│       │   ├── sales/
│       │   ├── support/
│       │   └── reports/
│       ├── hooks/
│       ├── lib/              # API client, utilities
│       ├── types/
│       └── styles/
├── backend/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── leads/
│       │   ├── accounts/
│       │   ├── contacts/
│       │   ├── opportunities/
│       │   ├── activities/
│       │   ├── tickets/
│       │   └── reports/
│       ├── shared/
│       ├── app.ts
│       └── server.ts
├── database/
│   ├── schema.prisma
│   └── seed/
├── docs/                     # requirements, ERD, API notes
├── .env.example
├── docker-compose.yml
└── README.md
```

इस structure को अपनी team size और project जरूरत के हिसाब से adjust करें। हर module में route/controller, service, validation schema और tests रखें।

## 16. Build Order – Practical Phase-wise Roadmap

नीचे दिए गए समय अनुमान हैं, fixed deadline नहीं। एक developer, part-time work या team size के अनुसार duration बदल सकता है।

| Phase | Main work | Expected output |
|---|---|---|
| 0. Discovery | Users, requirements, workflow, MVP scope | Approved requirement document |
| 1. UX Planning | Sitemap, user flows, wireframes | Low-fidelity screens |
| 2. UI Design | Colors, typography, components, prototype | Figma design system + clickable prototype |
| 3. Foundation | Repo, frontend/backend setup, DB connection | Running base application |
| 4. Auth & Admin | Login, users, roles, permissions | Secure user access |
| 5. CRM Core | Leads, accounts, contacts, activities | Working customer records |
| 6. Sales | Opportunities, stages, target, revenue | Working sales pipeline |
| 7. Dashboard | KPIs, filters, charts, reports | Manager overview |
| 8. Support | Tickets and resolution tracking | Support workflow |
| 9. Quality | Tests, security review, UAT, fixes | Release candidate |
| 10. Launch | Backup, deployment, monitoring, training | Production CRM |

**Recommended MVP release:** Login/Roles, Leads, Accounts, Contacts, Opportunities, Activities/Follow-ups, basic Dashboard और Audit Log. Support, advanced reports और automation अगले release में जोड़ सकते हैं।

## 17. Dashboard KPI Definitions

Dashboard बनाने से पहले formulas तय करें, ताकि अलग-अलग screens पर अलग numbers न दिखें।

| KPI | Suggested definition |
|---|---|
| Total Leads | Selected period/filter में बनाए गए eligible leads |
| Qualified Leads | वे leads जो qualified status में हैं |
| Open Opportunities | वे deals जो Won/Lost नहीं हैं |
| Won Deals | Selected period में Won हुई deals |
| Revenue | Won deals का recognized/approved amount — accounting policy के अनुसार |
| Conversion Rate | Converted leads ÷ eligible leads × 100 |
| Target Achievement | Actual sales ÷ sales target × 100 |
| Overdue Activities | Due date बीत चुकी और incomplete activities |
| Ticket Resolution Rate | Resolved tickets ÷ total closed tickets × 100 |

हर KPI के साथ selected date range, timezone और filters लागू हों। Revenue और bookings को एक ही metric न मानें जब तक business definition यही न हो।

## 18. UI Performance और Accessibility

- Large tables के लिए server-side pagination, sorting और filtering रखें।
- Search में debounce और database indexes का उपयोग करें।
- Charts में बहुत अधिक series न रखें; tooltip और text summary उपलब्ध कराएं।
- Images और attachments को optimize करें।
- Proper heading order, semantic HTML, keyboard navigation और visible focus states दें।
- Text contrast, button size और form labels जाँचें।
- Slow network पर skeleton/loading state और retry action दें।

## 19. Go-Live से पहले Final Checklist

- [ ] Business workflow और MVP scope approved हैं।
- [ ] सभी roles और permissions documented हैं।
- [ ] Figma prototype पर key users की feedback ली गई है।
- [ ] Core workflows end-to-end काम करते हैं।
- [ ] Frontend और backend validation active है।
- [ ] No critical/high security issue open है।
- [ ] Database backup और restore test सफल है।
- [ ] Error logging और monitoring configured हैं।
- [ ] Staging/UAT sign-off मिल गया है।
- [ ] User guide और admin guide उपलब्ध हैं।
- [ ] Production rollback plan तैयार है।

## 20. सबसे अच्छा Development Sequence

इस क्रम में काम करना सबसे practical रहेगा:

**Requirements → User Flow → Wireframe → Figma UI → Database ERD → Backend Foundation → Authentication/RBAC → Frontend Shell → Leads → Accounts/Contacts → Opportunities → Activities → Dashboard → Reports → Support → Testing → Security Review → Deployment.**

एक बार में पूरा CRM code न करें। हर module को छोटे, testable deliverables में बनाएं। पहले end-to-end lead-to-deal workflow सही करें; फिर dashboard और advanced features जोड़ें।

---

## Appendix A – Design System Quick Tokens

```css
:root {
  --app-bg: #EEF1ED;
  --sidebar-bg: #E3E9E4;
  --surface: #F5F6F2;
  --surface-muted: #E9EEEA;
  --text-primary: #263430;
  --text-secondary: #64736D;
  --primary: #527C73;
  --primary-hover: #42685F;
  --accent-blue: #8298B2;
  --accent-warm: #C18D72;
  --border: #D6DED8;
  --success: #5F9678;
  --warning: #C69A52;
  --danger: #B96F6B;
  --card-radius: 14px;
  --control-radius: 10px;
}
```

इन tokens को शुरुआत में centralize करें; बाद में पूरे application का look बदलना आसान होगा। Final contrast testing और real-device review के बाद ही इन्हें production theme मानें।

## Appendix B – Important Project Documents

1. Product Requirement Document (PRD)
2. Sitemap और User Flow Diagram
3. Figma Wireframes और High-fidelity Prototype
4. Database ER Diagram (ERD)
5. API Contract / OpenAPI Specification
6. Role-Permission Matrix
7. Test Plan और UAT Checklist
8. Deployment और Backup Runbook
9. User Manual और Admin Manual

**Final advice:** CRM की success केवल सुंदर dashboard से नहीं आती। सही data model, simple workflow, reliable permissions, accurate reports और team adoption सबसे महत्वपूर्ण हैं। पहले users की वास्तविक प्रक्रिया समझें, फिर उसी के अनुसार screens और features बनाएं।
