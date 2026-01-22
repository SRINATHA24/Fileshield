# FileShield Application Workflow Diagram

## Instructions for Creating Flow Diagram

To create a professional flow diagram for the FileShield application workflow, follow these steps:

### 1. Choose a Tool
- **Draw.io** (Free, web-based): Go to draw.io, create a new diagram
- **Lucidchart** (Free tier available): Online diagramming tool
- **Microsoft Visio** (Paid): Professional diagramming software
- **Mermaid** (Text-based): Use in Markdown files or online editors

### 2. Diagram Structure
- Use **swimlanes** to separate User Actions, Frontend, Backend, and Database
- Use **rectangles** for processes/steps
- Use **diamonds** for decision points
- Use **arrows** to show flow direction
- Use **cylinders** for data storage
- Color-code: Blue for user actions, Green for success paths, Red for errors

### 3. Key Elements to Include
- Start: User accesses application
- File upload process
- Server validation and encryption
- Link/QR generation
- Sharing phase
- Download request
- OTP verification
- File decryption and download
- Cleanup processes
- Error handling paths

### 4. Mermaid Flowchart Code
You can use this Mermaid code in a Markdown file or online Mermaid editor:

```mermaid
flowchart TD
    A[User accesses FileShield] --> B[Choose Upload Option]
    B --> C[Drag & Drop or Select File]
    C --> D[Client-side Validation]
    D --> E[Upload to /upload endpoint]

    E --> F[Server Validation]
    F --> G{Valid File?}
    G -->|No| H[Return Error]
    G -->|Yes| I[Generate File ID & Encryption Key]

    I --> J[Encrypt File with AES-256-CBC]
    J --> K[Store Encrypted File on Disk]
    K --> L[Save Metadata to Database]
    L --> M[Generate QR Code]
    M --> N[Return Links & QR to Frontend]

    N --> O[Display Success Page]
    O --> P[User Shares Link/QR]

    P --> Q[Recipient Accesses Secure Link]
    Q --> R[Load OTP Verification Page]
    R --> S[Enter Email Address]
    S --> T[Send OTP to Email]

    T --> U[Enter OTP Code]
    U --> V[Verify OTP with Server]
    V --> W{OTP Valid?}
    W -->|No| X[Show Error]
    W -->|Yes| Y[Mark File as Verified]

    Y --> Z[Redirect to Download]
    Z --> AA[Decrypt File on Server]
    AA --> BB[Stream File to User]
    BB --> CC[Increment Download Count]
    CC --> DD[Delete Encrypted File]

    DD --> EE[Background Cleanup Process]
    EE --> FF{Check Expiry}
    FF -->|Expired| GG[Delete from DB & Disk]
    FF -->|Active| HH[Continue Monitoring]

    H --> II[Error Handling]
    X --> II
```

### 5. Implementation Steps
1. Copy the Mermaid code above into a `.md` file or online editor
2. Adjust styling and layout as needed
3. Export as PNG/PDF for inclusion in reports
4. Add labels and descriptions for clarity

### 6. Alternative: ASCII Art Diagram
For simple documentation:

```
┌─────────────┐
│ User Upload │
└──────┬──────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐
│ Frontend    │───▶│ Backend     │
│ Validation  │    │ Processing  │
└──────┬──────┘    └──────┬──────┘
       │                  │
       │                  ▼
       │         ┌─────────────┐
       │         │ Encryption  │
       │         └──────┬──────┘
       │                │
       ▼                ▼
┌─────────────┐    ┌─────────────┐
│ Success     │    │ Database    │
│ Page        │    │ Storage     │
└──────┬──────┘    └──────┬──────┘
       │                  │
       ▼                  │
┌─────────────┐           │
│ Sharing     │◀──────────┘
└──────┬──────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐
│ Recipient   │───▶│ OTP         │
│ Access      │    │ Verification│
└──────┬──────┘    └──────┬──────┘
       │                  │
       ▼                  ▼
┌─────────────┐    ┌─────────────┐
│ Download    │    │ Decryption  │
└──────┬──────┘    └──────┬──────┘
       │                  │
       ▼                  ▼
┌─────────────┐    ┌─────────────┐
│ File        │    │ Cleanup     │
│ Delivery    │    │ Process     │
└─────────────┘    └─────────────┘
```

### 7. Detailed Step-by-Step Workflow

#### Phase 1: File Upload
1. **User Action**: Access FileShield application
2. **Frontend**: Display landing page with upload options
3. **User Action**: Select file via drag-and-drop or file picker
4. **Frontend**: Client-side validation (file type, size)
5. **Frontend**: Send file to `/upload` endpoint via POST

#### Phase 2: Server Processing
6. **Backend**: Validate file (type, size, dangerous extensions)
7. **Decision**: If invalid → Return error to frontend
8. **Backend**: Generate unique file ID and encryption key
9. **Backend**: Encrypt file using AES-256-CBC with random IV
10. **Backend**: Store encrypted file on disk (`uploads/` directory)
11. **Backend**: Save metadata to MySQL database
12. **Backend**: Generate QR code for secure download link
13. **Backend**: Return success response with links and QR data

#### Phase 3: Sharing
14. **Frontend**: Display success page with download link and QR code
15. **User Action**: Share link or QR code with recipient

#### Phase 4: Download Request
16. **Recipient Action**: Access secure link (`/secure/{fileId}`)
17. **Backend**: Serve OTP verification HTML page
18. **Recipient Action**: Enter email address
19. **Recipient Action**: Request OTP via "Send OTP" button
20. **Backend**: Generate 6-digit OTP and store in database
21. **Backend**: Send OTP email via Gmail SMTP
22. **Recipient Action**: Enter received OTP
23. **Backend**: Verify OTP against database (check expiry in UTC)

#### Phase 5: File Download
24. **Decision**: If OTP invalid → Show error message
25. **Backend**: Mark file as verified in database
26. **Backend**: Redirect to download endpoint
27. **Backend**: Decrypt file on-the-fly using stored key
28. **Backend**: Stream decrypted file directly to user
29. **Backend**: Increment download count
30. **Backend**: Delete encrypted file from disk after download

#### Phase 6: Cleanup
31. **Background Process**: Run every 5 minutes
32. **Decision**: Check for expired files (24+ hours old)
33. **Backend**: Delete expired records from database
34. **Backend**: Remove expired encrypted files from disk

### 8. Error Handling Flows
- **Invalid File Upload**: Return specific error messages
- **OTP Verification Failure**: Show expiry or invalid OTP messages
- **Email Sending Failure**: Log errors and return generic message
- **File Not Found**: Return 404 for expired/missing files
- **Network Errors**: Frontend handles fetch exceptions

### 9. Security Considerations in Workflow
- All files encrypted at rest with unique keys
- OTP required for all downloads
- 24-hour expiry prevents long-term storage
- File type restrictions prevent malware
- Automatic cleanup prevents data accumulation
- UTC timestamps ensure consistent expiry across timezones

### 10. Tools for Creating the Diagram

#### Online Tools:
- **Mermaid Live Editor**: https://mermaid.live/
- **Draw.io**: https://app.diagrams.net/
- **Lucidchart**: https://www.lucidchart.com/

#### Desktop Tools:
- **Microsoft Visio**
- **Draw.io Desktop**
- **Inkscape** (for custom SVG creation)

#### Steps to Create:
1. Choose your preferred tool
2. Copy the Mermaid code or recreate the flow manually
3. Add swimlanes for User, Frontend, Backend, Database
4. Use appropriate shapes for each step type
5. Color-code different phases
6. Add descriptive labels
7. Export in desired format (PNG, PDF, SVG)
8. Include in your project report

This workflow diagram will provide a clear visual representation of how FileShield processes files from upload to secure download, making it easier to understand the application's security and functionality for stakeholders and documentation purposes.
