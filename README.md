# DocuLens AI

DocuLens AI is a full-stack document assistant that helps people understand and work with their files. Upload documents to generate summaries, study notes, and plain-language explanations, or ask questions and receive answers grounded in retrieved document passages.

The application combines a React frontend, an Express API, MongoDB Atlas, and Google's Gemini API. It is designed to make long documents easier to explore while keeping chat answers scoped to the user's selected documents.

## Features

- Upload up to 10 files per request, up to 25 MB each: PDF, DOC/DOCX, PPT/PPTX, TXT, PNG, JPG/JPEG, and WEBP.
- Extract text from PDFs, Word documents, PowerPoint presentations, and plain-text files; run OCR on uploaded images.
- Generate document-aware summaries, notes, and explanations.
- Chat with selected documents and view the source files used to ground each answer.
- Retrieve relevant passages with Gemini embeddings and MongoDB Atlas Vector Search.
- Sign in with Google to save sessions, generated results, and chat history.
- Restore pending guest work on the same device and save it to an account after signing in.
- Configure a Gemini API key in the application. The server encrypts saved keys using AES-256-GCM.
- Switch between light and dark themes; the preference is saved in the browser.
- Install the frontend as a Progressive Web App (PWA).

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, Framer Motion |
| Frontend utilities | Axios, React Icons, React Markdown, Remark GFM |
| Backend | Node.js, Express 5, Mongoose, Multer |
| Database and search | MongoDB Atlas, Atlas Vector Search |
| AI generation | Google Gemini API, with a configurable model fallback chain |
| Embeddings | Gemini `gemini-embedding-001`, 768-dimensional vectors |
| Optional session titles | Groq API (`llama-3.1-8b-instant`) |
| Authentication | Google OAuth ID-token verification and application-issued JWTs |
| Document extraction | PDF.js, Mammoth, officeparser, Tesseract.js |
| Security and operations | Helmet, CORS allowlisting, express-rate-limit, cookie-parser |
| PWA | vite-plugin-pwa and Workbox |

## How it works

1. The frontend uploads files to the Express API.
2. The server validates file types and limits, then extracts text with a format-specific parser. Tesseract.js is used for standalone image uploads.
3. Extracted text is split into chunks of up to 6,000 characters with 200 characters of overlap.
4. Gemini creates 768-dimensional embeddings. Chunks and ownership metadata are stored in MongoDB.
5. For a chat question, the server embeds the query and searches the Atlas Vector Search index named `vector_index`, scoped to the selected documents and owner.
6. Retrieved passages are sent to Gemini as context. The response and source-file labels are returned to the frontend.
7. Summary, Notes, and Explain use the extracted document text as input to Gemini.

```mermaid
flowchart LR
    U[User] --> F[React frontend]
    F -->|Upload files| API[Express API]
    API --> E[Text extraction]
    E --> C[Chunking]
    C -->|Document embeddings| G[Gemini API]
    G --> D[(MongoDB Atlas DocumentChunk)]
    F -->|Question and selected document IDs| CHAT[Chat endpoint]
    CHAT -->|Query embedding| G
    CHAT --> VS[Atlas Vector Search]
    D --> VS
    VS --> R[Relevant passages]
    R -->|Context and question| G
    G -->|Grounded answer and sources| F
    E -->|Full extracted text| GEN[Summary, Notes, Explain]
    GEN --> G
    G --> F
```

Atlas must have a Vector Search index called `vector_index` on the `embedding` field with 768 dimensions. The index must support the metadata filters used by retrieval, including document and owner identifiers.

## Project architecture

```text
.
├── client/
│   ├── public/                 # App icons and PWA assets
│   ├── src/
│   │   ├── api/                # Frontend API clients
│   │   ├── components/         # UI, including upload/ workspace components
│   │   ├── constants/          # Document modes and shared constants
│   │   ├── context/            # Authentication and theme state
│   │   ├── hooks/              # Upload, session, and AI workflow hooks
│   │   └── utils/              # Reusable client-side helpers
│   ├── tests/                  # Frontend Node.js tests
│   ├── index.html
│   └── vite.config.js
├── docs/
│   └── screenshots/            # Existing project screenshots
└── server/
    ├── config/                 # Database connection
    ├── controllers/            # Request and business logic
    ├── middleware/             # Authentication, uploads, rate limits
    ├── models/                 # Mongoose models
    ├── routes/                 # Express route definitions
    ├── tests/                  # Backend Node.js tests
    ├── uploads/                # Temporary uploaded files
    ├── utils/                  # Extraction, embeddings, retrieval, helpers
    └── server.js               # Middleware and route setup
```

## Installation and setup

### Prerequisites

- Node.js `20.19+` or `22.12+` and npm.
- A MongoDB Atlas cluster.
- A configured Atlas Vector Search index as described above.
- A Google OAuth client ID for Google sign-in.
- A Gemini API key. Users enter their key in DocuLens AI; the application does not read a project-level `GEMINI_API_KEY`.
- An optional Groq API key for AI-generated session titles.

### Clone and install

Use your project repository URL in place of the placeholder:

```bash
git clone <repository-url>
cd <repository-directory>

cd server
npm ci

cd ../client
npm ci
```

There are no `.env.example` files in the repository. Create `server/.env` and `client/.env` locally using the variable names in the next section. Do not commit either file.

### Run locally

In one terminal:

```bash
cd server
npm run dev
```

The API listens on port `5000` by default.

In a second terminal:

```bash
cd client
npm run dev
```

Vite serves the frontend at `http://localhost:5173` by default. Set the Google OAuth authorized origins and redirect settings to match your local and deployed frontend configuration.

## Environment variables

The names and behavior below were checked against the current server and client code. Values are examples/placeholders only.

### `server/.env`

| Variable | Required for | Description |
| --- | --- | --- |
| `MONGO_URI` | Server operation | MongoDB Atlas connection string. |
| `GOOGLE_CLIENT_ID` | Google sign-in | OAuth client ID used to verify Google ID tokens. Use the same client ID as the frontend. |
| `JWT_SECRET` | Authenticated features | Secret used to sign and verify application JWTs. |
| `API_KEY_ENCRYPTION_SECRET` | Saving user Gemini keys | Secret used to derive the AES-256-GCM encryption key. Keep it stable while encrypted keys exist. |
| `KEY_FINGERPRINT_SECRET` | Saving user Gemini keys | Separate HMAC secret used for shared-key detection. |
| `PORT` | Optional | API port; defaults to `5000`. |
| `CLIENT_URL` | Production deployment | Allowed frontend origin for CORS; defaults to `http://localhost:5173`. |
| `GEMINI_MODELS` | Optional | Comma-separated Gemini generation model fallback list. |
| `GROQ_API_KEY` | Optional | Enables Groq-generated session titles; title generation is skipped if absent or unavailable. |
| `NODE_ENV` | Optional | Set to `production` when deploying; it affects secure device-cookie settings. |

Example template:

```env
MONGO_URI=<your-mongodb-atlas-connection-string>
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
JWT_SECRET=<a-long-random-secret>
API_KEY_ENCRYPTION_SECRET=<a-unique-random-secret>
KEY_FINGERPRINT_SECRET=<a-different-unique-random-secret>
PORT=5000
CLIENT_URL=http://localhost:5173
GEMINI_MODELS=<optional-comma-separated-model-list>
GROQ_API_KEY=<optional-groq-api-key>
NODE_ENV=development
```

### `client/.env`

| Variable | Required for | Description |
| --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Google sign-in | Google OAuth client ID used by the frontend. |
| `VITE_API_BASE_URL` | Optional | API base URL; defaults to `http://localhost:5000/api`. |

```env
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
VITE_API_BASE_URL=http://localhost:5000/api
```

## API reference

All API routes are prefixed with `/api`. Routes marked **required** need a valid application JWT; **optional** routes support both signed-in and guest requests.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/upload` | Optional | Upload and process files. Accepts multipart form data with a `files` field. |
| `POST` | `/api/ai/generate` | Optional | Generate a Summary, Notes, or Explain response for an upload. |
| `POST` | `/api/ai/generate-from-session` | Required | Generate a response from a saved session. |
| `POST` | `/api/ai/chat` | Optional | Ask a question grounded in selected uploaded documents. |
| `POST` | `/api/ai/chat-from-session` | Required | Chat against a saved session and persist its conversation. |
| `POST` | `/api/auth/google` | Public | Verify a Google credential and issue an application JWT. |
| `GET` | `/api/auth/me` | Required | Return the authenticated user's profile. |
| `POST` | `/api/apikey` | Optional | Verify and save a Gemini API key for the current device/account. |
| `GET` | `/api/apikey/status` | Optional | Check whether a key is configured and return guest usage status. |
| `DELETE` | `/api/apikey` | Optional | Remove the current device's saved key. |
| `POST` | `/api/sessions` | Required | Save a session. |
| `GET` | `/api/sessions` | Required | List the authenticated user's sessions. |
| `GET` | `/api/sessions/:id` | Required | Load a session. |
| `PATCH` | `/api/sessions/:id` | Required | Save a generated response to a session. |
| `DELETE` | `/api/sessions/:id` | Required | Delete a session. |
| `POST` | `/api/guest-session` | Optional | Save pending guest work. |
| `GET` | `/api/guest-session` | Optional | Restore pending guest work. |
| `DELETE` | `/api/guest-session` | Optional | Clear pending guest work. |
| `POST` | `/api/guest-session/convert` | Required | Convert pending guest work to a saved session after sign-in. |
| `GET` | `/api/notifications` | Required | List the user's notifications. |
| `PATCH` | `/api/notifications/:id/read` | Required | Mark a notification as read. |
| `DELETE` | `/api/notifications/:id` | Required | Delete a notification. |

The server also provides `GET /` as a basic API status response. AI routes are rate-limited separately from the general API.

## Testing and quality checks

The project uses Node.js's built-in test runner; there is no `npm test` script.

Backend tests:

```bash
cd server
node --test tests/*.test.js
```

Frontend tests, lint, and production build:

```bash
cd client
node --test tests/*.test.js
npm run lint
npm run build
```

Unit tests do not replace testing against a configured MongoDB Atlas cluster, Google OAuth client, or Gemini/Groq services.

## Security considerations

- Google ID tokens are verified against the configured OAuth audience before an application JWT is issued.
- Authenticated routes require a valid JWT. Guest-capable routes use a stable device cookie and server-side ownership checks.
- Document chunks and saved sessions carry owner/session identifiers; vector retrieval is scoped to the relevant owner and selected documents.
- User-provided Gemini keys are encrypted server-side with AES-256-GCM. A separate HMAC secret is used for shared-key detection. The key is not stored in browser local storage.
- Guest request limits and API rate limits are enforced by the server.
- Keep `.env` files and all credential values out of source control. Use distinct, high-entropy values for `JWT_SECRET`, `API_KEY_ENCRYPTION_SECRET`, and `KEY_FINGERPRINT_SECRET`.
- AI output can be incomplete or incorrect; verify important information against the source documents.

## Screenshots

### Landing Page – Dark Theme
![Landing Page](docs/screenshots/landing-page.png)

### Landing Page – Light Theme
![Landing Page Light](docs/screenshots/landing-page-light.png)

### Document Workspace
![Document Workspace](docs/screenshots/document-workspace.png)

### Mobile Navigation
![Mobile Navigation](docs/screenshots/mobile-navigation.png)

## Future improvements

- Add streaming responses for chat and document analysis.
- Add page-level citations for supported document formats.
- Provide export options for generated summaries and notes.
- Expand OCR and layout extraction for images embedded in documents.
- Add end-to-end tests for upload, authentication, and session workflows.
- Move process-local upload state to shared storage before scaling across multiple server instances.

## Author

**Geetanjali Saini**

GitHub: [Geetanjalii-01](https://github.com/Geetanjalii-01)
