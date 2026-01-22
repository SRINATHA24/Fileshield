# FileShield Application Flowcharts

## 1. Complete Application Workflow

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

## 2. Encryption Flowchart

```mermaid
flowchart TD
    A[File Upload Request] --> B[Generate Unique File ID]
    B --> C[Generate 256-bit Encryption Key]
    C --> D[Generate 128-bit IV]
    D --> E[Create AES-256-CBC Cipher]

    E --> F[Read File as Stream]
    F --> G[Encrypt File Data]
    G --> H[Prepend IV to Encrypted Data]
    H --> I[Save as .enc file on Disk]

    I --> J[Store Key in Database]
    J --> K[Delete Original Unencrypted File]
    K --> L[File Successfully Encrypted]
```

## 3. Decryption Flowchart

```mermaid
flowchart TD
    A[Download Request] --> B{OTP Verified?}
    B -->|No| C[Return Access Denied]
    B -->|Yes| D[Retrieve Encryption Key from DB]

    D --> E[Read IV from Encrypted File]
    E --> F[Create AES-256-CBC Decipher]
    F --> G[Stream Encrypted File]
    G --> H[Decrypt Data Stream]
    H --> I[Set Response Headers]

    I --> J[Pipe Decrypted Stream to Response]
    J --> K[Increment Download Count]
    K --> L[Schedule File Deletion]
    L --> M[File Successfully Downloaded]
```

## 4. OTP Verification Flowchart

```mermaid
flowchart TD
    A[Recipient Accesses Secure Link] --> B[Load OTP Page]
    B --> C[Enter Email Address]
    C --> D[Click Send OTP]

    D --> E[Validate Email Format]
    E --> F{Valid Email?}
    F -->|No| G[Show Email Error]
    F -->|Yes| H[Generate 6-digit OTP]

    H --> I[Store OTP in Database]
    I --> J[Set 10-minute Expiry]
    J --> K[Send OTP Email]

    K --> L{Email Sent?}
    L -->|No| M[Show Send Error]
    L -->|Yes| N[Show Success Message]

    N --> O[Display OTP Input Field]
    O --> P[Enter OTP Code]
    P --> Q[Click Verify OTP]

    Q --> R[Retrieve Stored OTP]
    R --> S{Check Expiry}
    S -->|Expired| T[Show Expiry Error]
    S -->|Valid| U{OTP Matches?}

    U -->|No| V[Show Invalid OTP Error]
    U -->|Yes| W[Mark File as Verified]
    W --> X[Redirect to Download]

    G --> Y[Error Handling]
    M --> Y
    T --> Y
    V --> Y
```

## 5. File Upload Validation Flowchart

```mermaid
flowchart TD
    A[File Selected] --> B[Check File Size]
    B --> C{Size ≤ 100MB?}
    C -->|No| D[Reject: File Too Large]
    C -->|Yes| E[Check File Extension]

    E --> F{Has Extension?}
    F -->|No| G[Reject: No Extension]
    F -->|Yes| H{Extension Allowed?}

    H -->|No| I[Check Blocked List]
    I --> J{In Blocked List?}
    J -->|Yes| K[Reject: Dangerous File Type]
    J -->|No| L[Reject: File Type Not Allowed]

    H -->|Yes| M[File Validation Passed]
    M --> N[Proceed with Upload]

    D --> O[Error Handling]
    G --> O
    K --> O
    L --> O
```

## 6. Background Cleanup Flowchart

```mermaid
flowchart TD
    A[Timer: Every 5 Minutes] --> B[Query Expired Files]
    B --> C{Expired Files Found?}
    C -->|No| D[Wait for Next Cycle]
    C -->|Yes| E[Get File IDs]

    E --> F[Loop Through Files]
    F --> G[Construct Encrypted File Path]
    G --> H{File Exists on Disk?}
    H -->|Yes| I[Delete Encrypted File]
    H -->|No| J[Log Missing File]

    I --> K[Continue Loop]
    J --> K
    K --> L{More Files?}
    L -->|Yes| F
    L -->|No| M[Delete Database Records]

    M --> N[Log Cleanup Summary]
    N --> D
```

## 7. Error Handling Flowchart

```mermaid
flowchart TD
    A[Error Occurs] --> B{Error Type?}

    B -->|Validation Error| C[Return 400 Bad Request]
    B -->|File Not Found| D[Return 404 Not Found]
    B -->|OTP Invalid| E[Return 403 Forbidden]
    B -->|Email Auth Failed| F[Return 500 with Auth Message]
    B -->|Database Error| G[Return 500 Internal Error]
    B -->|File System Error| H[Return 500 File Error]

    C --> I[Log Error Details]
    D --> I
    E --> I
    F --> I
    G --> I
    H --> I

    I --> J[Send Error Response]
    J --> K[Cleanup Resources if Needed]
    K --> L[Error Handled]
```

## ASCII Art Flowcharts

### Simple Upload Flow:
```
┌─────────────┐
│ User Upload │
└──────┬──────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐
│ Validation  │───▶│ Encryption  │
│ & Security  │    │ AES-256     │
└──────┬──────┘    └──────┬──────┘
       │                  │
       ▼                  ▼
┌─────────────┐    ┌─────────────┐
│ Database    │    │ File        │
│ Storage     │    │ Storage     │
└──────┬──────┘    └──────┬──────┘
       │                  │
       └──────────────────┘
              │
              ▼
       ┌─────────────┐
       │ Success     │
       │ Response    │
       └─────────────┘
```

### Download Flow:
```
┌─────────────┐
│ Secure Link │
└──────┬──────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐
│ OTP Page    │───▶│ Email OTP   │
│ Display     │    │ Send        │
└──────┬──────┘    └──────┬──────┘
       │                  │
       ▼                  ▼
┌─────────────┐    ┌─────────────┐
│ OTP Entry   │───▶│ Validation  │
│ & Submit    │    │ Check       │
└──────┬──────┘    └──────┬──────┘
       │                  │
       ▼                  ▼
┌─────────────┐    ┌─────────────┐
│ Access      │    │ Decryption  │
│ Granted     │    │ & Download  │
└──────┬──────┘    └──────┬──────┘
       │                  │
       └──────────────────┘
              │
              ▼
       ┌─────────────┐
       │ File        │
       │ Cleanup     │
       └─────────────┘
```

## Implementation Notes

### Tools for Creating Flowcharts:
1. **Mermaid Live Editor**: https://mermaid.live/
2. **Draw.io**: https://app.diagrams.net/
3. **Lucidchart**: https://www.lucidchart.com/
4. **Microsoft Visio**: Professional diagramming
5. **PlantUML**: Text-based diagramming

### Best Practices:
- Use consistent colors (Blue: User actions, Green: Success, Red: Errors)
- Include decision diamonds for conditional logic
- Show data flow with arrows
- Add swimlanes for different system components
- Include error paths and edge cases
- Label all steps clearly
- Export in multiple formats (PNG, PDF, SVG)

### Flowchart Components:
- **Rectangles**: Processes/Steps
- **Diamonds**: Decisions
- **Arrows**: Flow direction
- **Cylinders**: Data storage
- **Rounded rectangles**: Start/End points
- **Swimlanes**: Separate responsibilities

These flowcharts provide a comprehensive visual representation of the FileShield application's logic, security measures, and user interactions.
