import PDFDocument from "pdfkit";

const SAGE = "#3f8f7c";
const INK = "#1a2b28";
const MUTE = "#6b7d78";
const LINE = "#dde6e2";

export function buildPrescription({ doctor, employee, appointment, items, notes, issued_at }) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    const W = doc.page.width;
    // header band
    doc.rect(0, 0, W, 6).fill(SAGE);
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(20).text("TeleHealth Corporate", 50, 40);
    doc.fillColor(MUTE).font("Helvetica").fontSize(10).text("Corporate telemedicine clinic", 50, 64);
    doc.fillColor(SAGE).font("Helvetica-Bold").fontSize(13).text("PRESCRIPTION", 0, 46, { align: "right", width: W - 50 });
    doc.fillColor(MUTE).font("Helvetica").fontSize(9).text(new Date(issued_at).toLocaleDateString(), 0, 64, { align: "right", width: W - 50 });

    doc.moveTo(50, 88).lineTo(W - 50, 88).strokeColor(LINE).stroke();

    // doctor + patient blocks
    let y = 104;
    doc.font("Helvetica-Bold").fontSize(8).fillColor(MUTE).text("PRESCRIBER", 50, y);
    doc.text("PATIENT", 320, y);
    doc.font("Helvetica-Bold").fontSize(12).fillColor(INK).text(`Dr. ${doctor.name}`, 50, y + 12);
    doc.text(employee.name, 320, y + 12);
    doc.font("Helvetica").fontSize(9.5).fillColor(MUTE)
      .text(doctor.specialty || "General Practice", 50, y + 28)
      .text(employee.department || "Employee", 320, y + 28);
    if (appointment) {
      doc.text(`Consult: ${new Date(appointment.scheduled_at).toLocaleString()}`, 320, y + 42);
    }

    y += 70;
    doc.moveTo(50, y).lineTo(W - 50, y).strokeColor(LINE).stroke();

    // Rx symbol + medications
    y += 18;
    doc.font("Helvetica-Bold").fontSize(28).fillColor(SAGE).text("℞", 50, y - 6);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Medications", 88, y + 4);
    y += 32;

    if (!items.length) {
      doc.font("Helvetica-Oblique").fontSize(10).fillColor(MUTE).text("No medications prescribed.", 60, y);
      y += 20;
    }
    items.forEach((it, i) => {
      doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text(`${i + 1}.  ${it.drug}`, 60, y);
      const detail = [it.dosage, it.frequency, it.duration].filter(Boolean).join("  ·  ");
      doc.font("Helvetica").fontSize(9.5).fillColor(MUTE).text(detail, 78, y + 15);
      y += 36;
    });

    if (notes) {
      y += 6;
      doc.moveTo(50, y).lineTo(W - 50, y).strokeColor(LINE).stroke();
      y += 14;
      doc.font("Helvetica-Bold").fontSize(8).fillColor(MUTE).text("NOTES", 50, y);
      doc.font("Helvetica").fontSize(10).fillColor(INK).text(notes, 50, y + 12, { width: W - 100 });
      y = doc.y + 10;
    }

    // signature
    const sy = Math.max(y + 40, doc.page.height - 130);
    doc.moveTo(W - 230, sy).lineTo(W - 50, sy).strokeColor(LINE).stroke();
    doc.font("Helvetica-Bold").fontSize(10).fillColor(INK).text(`Dr. ${doctor.name}`, W - 230, sy + 6, { width: 180, align: "center" });
    doc.font("Helvetica").fontSize(8).fillColor(MUTE).text("Digital signature", W - 230, sy + 20, { width: 180, align: "center" });

    doc.font("Helvetica").fontSize(8).fillColor(MUTE).text("Issued via TeleHealth Corporate — telemedicine platform", 50, doc.page.height - 60, { align: "center", width: W - 100 });

    doc.end();
  });
}
