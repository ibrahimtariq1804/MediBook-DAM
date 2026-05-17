/**
 * Generates MediBook DAM Project Report — docs/MediBook_DAM_Report.docx
 * Run from project root: node docs/generate_report.js
 */
const fs = require("fs");
const path = require("path");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  Header,
  Footer,
  PageNumber,
  AlignmentType,
  BorderStyle,
  WidthType,
  VerticalAlign,
  ShadingType,
  LevelFormat,
  convertInchesToTwip,
} = require("docx");

const OUT_PATH = path.join(__dirname, "MediBook_DAM_Report.docx");

const NAVY = "1B2A4A";
const VIOLET = "5B4FCF";
const BODY = "111827";
const HEADER_BG = "F0F2F8";
const BORDER = "D1D5DB";
const FONT = "Arial";
const BODY_SIZE = 22;
const H1_SIZE = 32;
const H2_SIZE = 26;
const COVER_TITLE = 84;
const COVER_SUB = 36;
const PAGE_WIDTH = convertInchesToTwip(8.27);
const PAGE_HEIGHT = convertInchesToTwip(11.69);
const MARGIN = convertInchesToTwip(1);

const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const cellBorders = {
  top: noBorder,
  bottom: noBorder,
  left: noBorder,
  right: noBorder,
};
const tableBorder = { style: BorderStyle.SINGLE, size: 1, color: BORDER };

function spacer(after = 200) {
  return new Paragraph({ spacing: { after } });
}

function bodyText(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 160, line: 276 },
    alignment: opts.align,
    children: [
      new TextRun({
        text,
        font: FONT,
        size: BODY_SIZE,
        color: BODY,
        bold: opts.bold,
        italics: opts.italics,
      }),
    ],
  });
}

function bulletItem(text) {
  return new Paragraph({
    spacing: { after: 100, line: 276 },
    numbering: { reference: "bullets", level: 0 },
    children: [new TextRun({ text, font: FONT, size: BODY_SIZE, color: BODY })],
  });
}

function heading1(text) {
  return new Paragraph({
    spacing: { before: 240, after: 120, line: 276 },
    border: {
      bottom: { color: VIOLET, size: 6, style: BorderStyle.SINGLE, space: 4 },
    },
    children: [
      new TextRun({ text, font: FONT, size: H1_SIZE, bold: true, color: NAVY }),
    ],
  });
}

function heading2(text) {
  return new Paragraph({
    spacing: { before: 200, after: 100, line: 276 },
    children: [
      new TextRun({ text, font: FONT, size: H2_SIZE, bold: true, color: VIOLET }),
    ],
  });
}

function dataTable(headers, rows, colWidths) {
  const total = colWidths.reduce((a, b) => a + b, 0);
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h, i) =>
        new TableCell({
          width: { size: colWidths[i], type: WidthType.DXA },
          shading: { fill: HEADER_BG, type: ShadingType.CLEAR },
          verticalAlign: VerticalAlign.CENTER,
          borders: {
            top: tableBorder,
            bottom: tableBorder,
            left: tableBorder,
            right: tableBorder,
          },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: h, font: FONT, size: BODY_SIZE, bold: true, color: NAVY }),
              ],
            }),
          ],
        })
    ),
  });
  const dataRows = rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell, i) =>
            new TableCell({
              width: { size: colWidths[i], type: WidthType.DXA },
              borders: {
                top: tableBorder,
                bottom: tableBorder,
                left: tableBorder,
                right: tableBorder,
              },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: String(cell), font: FONT, size: BODY_SIZE, color: BODY }),
                  ],
                }),
              ],
            })
        ),
      })
  );
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [headerRow, ...dataRows],
  });
}

function coverDetailRow(label, value) {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 2800, type: WidthType.DXA },
        borders: cellBorders,
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: label, font: FONT, size: BODY_SIZE, bold: true, color: NAVY }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 4000, type: WidthType.DXA },
        borders: cellBorders,
        children: [
          new Paragraph({
            children: [new TextRun({ text: value, font: FONT, size: BODY_SIZE, color: BODY })],
          }),
        ],
      }),
    ],
  });
}

const pageHeader = new Header({
  children: [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: noBorder,
        bottom: noBorder,
        left: noBorder,
        right: noBorder,
        insideHorizontal: noBorder,
        insideVertical: noBorder,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: cellBorders,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: "MediBook — DAM Project Report",
                      font: FONT,
                      size: 18,
                      color: NAVY,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              borders: cellBorders,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({ text: "Spring 2026", font: FONT, size: 18, color: BODY }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
});

const pageFooter = new Footer({
  children: [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "Page ", font: FONT, size: 18, color: BODY }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: BODY }),
        new TextRun({ text: " of 6", font: FONT, size: 18, color: BODY }),
      ],
    }),
  ],
});

const coverSection = {
  properties: {
    page: {
      size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
      margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
    },
  },
  children: [
    spacer(400),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "[Your University Name]",
          font: FONT,
          size: 24,
          color: BODY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: "Database Administration and Management (DAM)",
          font: FONT,
          size: 22,
          color: BODY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({ text: "Semester: Spring 2026", font: FONT, size: 22, color: BODY }),
      ],
    }),
    spacer(200),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "MediBook",
          font: FONT,
          size: COVER_TITLE,
          bold: true,
          color: NAVY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "Appointment Booking System",
          font: FONT,
          size: COVER_SUB,
          color: VIOLET,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: "A Full-Stack Database-Driven Healthcare Scheduling Platform",
          font: FONT,
          size: 22,
          italics: true,
          color: BODY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      border: {
        bottom: { color: VIOLET, size: 12, style: BorderStyle.SINGLE, space: 1 },
      },
      children: [new TextRun({ text: " ", font: FONT, size: 8 })],
    }),
    spacer(200),
    new Table({
      width: { size: 6800, type: WidthType.DXA },
      alignment: AlignmentType.CENTER,
      borders: {
        top: noBorder,
        bottom: noBorder,
        left: noBorder,
        right: noBorder,
        insideHorizontal: noBorder,
        insideVertical: noBorder,
      },
      rows: [
        coverDetailRow("Submitted By:", "[Your Name]"),
        coverDetailRow("Student ID:", "[Your ID]"),
        coverDetailRow("Instructor:", "[Instructor Name]"),
        coverDetailRow("Submission Date:", "17 May 2026"),
      ],
    }),
    spacer(1200),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "Tech Stack: SQL Server 2022 · Next.js 16 · TypeScript · NextAuth.js · Tailwind CSS",
          font: FONT,
          size: 20,
          color: BODY,
        }),
      ],
    }),
  ],
};

const mainSection = {
  properties: {
    page: {
      size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
      margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
    },
  },
  headers: { default: pageHeader },
  footers: { default: pageFooter },
  children: [
    heading1("Abstract"),
    bodyText(
      "MediBook is a full-stack web-based appointment booking system developed as part of the Database Administration and Management course. The system demonstrates enterprise-level database design principles including Third Normal Form (3NF) normalization, stored procedures, triggers, transaction management, index optimization, and concurrency control — all implemented on SQL Server 2022. The frontend is built with Next.js 16, React 19, TypeScript, and Tailwind CSS, connected to the database via the mssql Node.js package with connection pooling. MediBook allows patients to register, log in, book appointments, manage their bookings, and process payments. An admin panel provides system-wide oversight. Four key database experiments were conducted: concurrency isolation testing, index performance benchmarking, normalization comparison, and backup/recovery validation."
    ),
    heading1("Introduction"),
    bodyText(
      "Manual appointment scheduling in healthcare settings leads to double bookings, lost records, inconsistent data, and poor patient experience. MediBook addresses these problems through a relational database management system that enforces data integrity at the database layer — not just at the application layer."
    ),
    bodyText("The core DAM concepts demonstrated in this project include:"),
    bulletItem(
      "3NF normalized schema design across 9 interrelated tables"
    ),
    bulletItem(
      "Stored procedures for all critical operations (booking, cancellation, registration)"
    ),
    bulletItem(
      "Triggers for automated business logic (double-booking prevention, auto-refund on cancellation, audit logging, UpdatedAt timestamp management)"
    ),
    bulletItem("Composite and filtered indexes for query performance"),
    bulletItem("Transaction isolation levels to prevent concurrency anomalies"),
    bulletItem("Full and differential backup/recovery strategy"),
    bodyText(
      "This report documents the system architecture, database design decisions, experiment results, and application features."
    ),

    heading1("System Architecture"),
    bodyText("MediBook follows a three-tier architecture:"),
    bodyText(
      "Tier 1 — Presentation: Next.js 16 pages with React 19 components, styled with Tailwind CSS. Pages: Landing, Login, Register, Dashboard, Book Appointment (multi-step), Payments, Admin Dashboard, User Management."
    ),
    bodyText(
      "Tier 2 — Application Logic: Next.js API routes handle all server-side logic. NextAuth.js v5 manages JWT-based authentication. The mssql package provides connection pooling to SQL Server."
    ),
    bodyText(
      "Tier 3 — Database: SQL Server 2022 with database AppointmentBookingDB under schema 'app'. All business logic is enforced here via stored procedures, triggers, and constraints."
    ),
    bodyText(
      "Data flow: Browser → Next.js Page → API Route → mssql Connection Pool → SQL Server Stored Procedure → app schema tables → Response JSON → UI update."
    ),

    heading1("Database Design"),
    bodyText("The database contains 9 tables all in 3NF:"),
    dataTable(
      ["Table Name", "Primary Key", "Purpose"],
      [
        ["app.Roles", "RoleID", "Defines user roles (Admin, Patient)"],
        ["app.Users", "UserID", "Patient and admin accounts"],
        ["app.Staff", "StaffID", "Doctor/staff profiles"],
        ["app.Services", "ServiceID", "Medical services offered"],
        ["app.StaffServices", "(composite)", "Many-to-many: staff ↔ services"],
        ["app.TimeSlots", "SlotID", "Available appointment time slots"],
        ["app.Appointments", "AppointmentID", "Core booking records"],
        ["app.Payments", "PaymentID", "Payment records per appointment"],
        ["app.AuditLogs", "AuditID", "Full audit trail of all changes"],
      ],
      [2200, 1800, 4360]
    ),
    spacer(),
    bodyText(
      "3NF Justification: Every non-key attribute depends on the whole primary key and nothing but the primary key. Staff name is stored once in app.Staff — not repeated in every Appointment row. Service price lives in app.Services — changing it updates everywhere instantly. This eliminates update anomalies, insertion anomalies, and deletion anomalies."
    ),
    heading2("Stored Procedures (6)"),
    bodyText(
      "sp_RegisterUser, sp_GetUserByEmail, sp_BookAppointment, sp_CancelAppointment, sp_GetAvailableSlots, sp_GetUserAppointments"
    ),
    bodyText(
      "Using stored procedures instead of raw SQL queries provides: parameterized input (SQL injection prevention), execution plan caching (performance), centralized business logic, and reduced network traffic."
    ),

    heading1("Triggers"),
    dataTable(
      ["Trigger Name", "Event", "Purpose"],
      [
        [
          "trg_PreventOverlappingAppointments",
          "BEFORE INSERT/UPDATE on Appointments",
          "Checks if the TimeSlot is already booked. Raises error if conflict detected. Prevents double-booking at the database level.",
        ],
        [
          "trg_UpdatedAt",
          "AFTER UPDATE on multiple tables",
          "Automatically sets UpdatedAt = GETDATE() on any row update.",
        ],
        [
          "trg_AuditLog",
          "AFTER INSERT/UPDATE/DELETE on Appointments",
          "Inserts a record into app.AuditLogs capturing table name, operation, old/new values, user, timestamp.",
        ],
        [
          "trg_AutoRefundOnCancellation",
          "AFTER UPDATE on Appointments",
          "When status changes to Cancelled, sets PaymentStatus to Refunded and logs to AuditLogs.",
        ],
      ],
      [2200, 2400, 3760]
    ),
    spacer(),
    bodyText(
      "The trg_AutoRefundOnCancellation trigger is the most advanced — it joins across Appointments and Payments tables, validates that a completed payment exists, updates it atomically within the same transaction, and writes two AuditLog entries. This ensures data consistency regardless of which application or user initiates the cancellation."
    ),

    heading1("Index Strategy"),
    dataTable(
      ["Index Name", "Table", "Columns", "Type", "Purpose"],
      [
        ["IX_Appointments_UserID", "Appointments", "UserID", "Non-clustered", "Fast patient appointment lookup"],
        [
          "IX_Appointments_StaffID_Date",
          "Appointments",
          "StaffID, AppointmentDate",
          "Composite",
          "Optimizes staff schedule queries",
        ],
        ["IX_Slots_Date", "TimeSlots", "SlotDate", "Non-clustered", "Fast available slot retrieval"],
        [
          "(Filtered index)",
          "Appointments",
          "AppointmentStatus='Pending'",
          "Filtered",
          "Optimizes pending-only queries",
        ],
      ],
      [2000, 1400, 2200, 1400, 2160]
    ),
    spacer(),
    bodyText(
      "Before indexing: full table scan on Appointments required reading all rows. After indexing: index seek reduces I/O by approximately 80-90% on large datasets. This was demonstrated in database/08_index_performance.sql using SET STATISTICS IO ON and SET STATISTICS TIME ON."
    ),

    heading1("Concurrency Control"),
    bodyText("SQL Server isolation levels tested in database/07_concurrency_experiments.sql:"),
    heading2("READ UNCOMMITTED — Dirty Read Problem"),
    bodyText(
      "Transaction A updates a slot to 'Booked' but has not committed. Transaction B reads the slot and sees it as 'Booked' — a dirty read. If Transaction A rolls back, Transaction B acted on false data."
    ),
    heading2("SERIALIZABLE — Fix"),
    bodyText(
      "With SERIALIZABLE isolation, Transaction B waits until Transaction A commits or rolls back before reading. No dirty reads, no phantom reads."
    ),
    heading2("Double-Booking Prevention"),
    bodyText(
      "Even with SERIALIZABLE isolation, two simultaneous transactions could pass validation before either commits. Our trg_PreventOverlappingAppointments trigger fires AFTER each INSERT, catches the conflict, and raises an error — guaranteeing that at most one booking per slot succeeds even under maximum concurrency."
    ),

    heading1("Application Features"),
    bodyText("MediBook has the following pages and features:"),
    bodyText(
      "Landing Page: Hero section introducing MediBook with feature cards highlighting smart scheduling, secure auth, and the auto-refund trigger capability."
    ),
    bodyText(
      "Authentication: Register (Full Name, Email, Phone, Password with validation), Login (email + password, bcrypt verification, JWT session). Role-based: Patient or Admin. Session persists 30 days."
    ),
    bodyText(
      "Dashboard: Personalized greeting, 4 stat cards (Total Booked, Confirmed, Pending, Cancelled), appointments table with status badges, cancel action with confirmation dialog and automatic refund notification via toast."
    ),
    bodyText(
      "Book Appointment (Multi-step): Step 1 — Select service; Step 2 — Select doctor; Step 3 — Pick date and slot; Step 4 — Review and confirm. Real-time slot availability from sp_GetAvailableSlots."
    ),
    bodyText(
      "Payments Page: Payment history table, summary cards (Total Paid, Refunded, Pending), inline payment modal with method selection (Cash/Card/Online)."
    ),
    bodyText(
      "Admin Dashboard: System-wide stats, all appointments management (Confirm/Cancel/Complete/Delete), user management table with search."
    ),
    bodyText(
      "UI/UX: Dark theme (#0a0a0f background), violet accent (#7c6dfa), Syne + DM Sans fonts, animated stat cards, slide-in transitions, toast notifications, confirmation dialogs, skeleton loading states."
    ),

    heading2("Normalization Comparison (Experiment 09)"),
    dataTable(
      ["Aspect", "Denormalized (Flat Table)", "MediBook 3NF Design"],
      [
        ["Update staff name", "UPDATE every appointment row (N rows)", "UPDATE 1 row in app.Staff"],
        [
          "Delete appointment",
          "May lose service info if last record",
          "Service data always preserved in app.Services",
        ],
        ["Storage", "Repeated data wastes space", "Each fact stored exactly once"],
        ["Consistency", "Risk of partial updates", "Enforced by FK constraints"],
        ["Query complexity", "Simple (one table)", "Requires JOINs but gains flexibility"],
      ],
      [2200, 2800, 3360]
    ),

    heading1("Experiments Summary"),
    dataTable(
      ["Experiment", "Script", "What Was Tested", "DAM Concept", "Result"],
      [
        [
          "Concurrency & Isolation",
          "07_concurrency_experiments.sql",
          "Dirty reads, SERIALIZABLE, double-booking",
          "Transaction isolation",
          "Trigger + SERIALIZABLE prevents conflicts",
        ],
        [
          "Index Performance",
          "08_index_performance.sql",
          "Before/after query I/O",
          "Query optimization",
          "Non-clustered index reduced logical reads",
        ],
        [
          "Normalization Demo",
          "09_normalization_demo.sql",
          "Flat table vs 3NF",
          "Normalization (1NF/2NF/3NF)",
          "3NF eliminated update anomalies",
        ],
        [
          "Backup & Recovery",
          "10_backup_recovery.sql",
          "Full/differential backup, restore",
          "Database administration",
          "Full + differential strategy documented",
        ],
      ],
      [1400, 1600, 1800, 1400, 2560]
    ),

    heading1("Conclusions"),
    bodyText(
      "MediBook successfully demonstrates all core Database Administration and Management concepts in a real-world full-stack application:"
    ),
    bulletItem("A 9-table 3NF schema eliminates redundancy and enforces referential integrity"),
    bulletItem("6 stored procedures centralize business logic and prevent SQL injection"),
    bulletItem(
      "4 triggers automate double-booking prevention, audit logging, timestamp management, and payment refunds"
    ),
    bulletItem("Composite and filtered indexes measurably improve query performance"),
    bulletItem(
      "Transaction isolation experiments prove that SERIALIZABLE + trigger-level enforcement is required for robust concurrency control"
    ),
    bulletItem("Full and differential backup strategy ensures data recoverability"),
    bodyText(
      "Future enhancements: email/SMS notifications for appointment reminders, multi-branch support with location-based filtering, analytics dashboard with booking trends, and integration with payment gateways for real online transactions."
    ),

    heading1("References"),
    bodyText(
      "1. Microsoft Corporation. (2024). SQL Server 2022 documentation. https://docs.microsoft.com/sql"
    ),
    bodyText(
      "2. Ramakrishnan, R., & Gehrke, J. (2003). Database management systems (3rd ed.). McGraw-Hill."
    ),
    bodyText(
      "3. Elmasri, R., & Navathe, S. B. (2015). Fundamentals of database systems (7th ed.). Pearson."
    ),
    bodyText("4. Next.js Team. (2024). Next.js 14 documentation. https://nextjs.org/docs"),
    bodyText("5. NextAuth.js Contributors. (2024). NextAuth.js v5 documentation. https://authjs.dev"),
    bodyText(
      "6. Connolly, T., & Begg, C. (2014). Database systems: A practical approach to design, implementation, and management (6th ed.). Pearson."
    ),
    bodyText(
      "7. Gray, J., & Reuter, A. (1992). Transaction processing: Concepts and techniques. Morgan Kaufmann."
    ),
    bodyText(
      "8. Silberschatz, A., Korth, H. F., & Sudarshan, S. (2019). Database system concepts (7th ed.). McGraw-Hill."
    ),
  ],
};

async function main() {
  const doc = new Document({
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "\u2022",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } },
            },
          ],
        },
      ],
    },
    sections: [coverSection, mainSection],
  });

  const buffer = await Packer.toBuffer(doc);
  if (!Buffer.isBuffer(buffer) || buffer.length < 1000) {
    throw new Error("Generated document buffer is invalid or too small");
  }
  fs.writeFileSync(OUT_PATH, buffer);
  console.log("Report generated: " + OUT_PATH);
  console.log("File size: " + buffer.length + " bytes");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
