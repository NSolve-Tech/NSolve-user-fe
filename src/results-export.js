import { strToU8, zipSync } from "fflate";

const columns = [
  ["No", 8],
  ["Nama Siswa", 26],
  ["Kelas", 14],
  ["Mata Pelajaran", 20],
  ["Judul Ujian", 32],
  ["Nilai", 12],
  ["KKM", 10],
  ["Status", 14],
  ["Benar", 10],
  ["Salah", 10],
  ["Kosong", 10],
  ["Waktu Submit", 23],
];

export function sortExamResults(results, order) {
  const sorted = [...results];
  const compareName = (first, second) =>
    first.fullName.localeCompare(second.fullName, "id", { sensitivity: "base" });
  sorted.sort((first, second) => {
    if (order === "name-desc") return compareName(second, first);
    if (order === "score-desc" || order === "score-asc") {
      if (first.score === null || first.score === undefined) {
        return second.score === null || second.score === undefined ? compareName(first, second) : 1;
      }
      if (second.score === null || second.score === undefined) return -1;
      const difference = order === "score-desc"
        ? second.score - first.score
        : first.score - second.score;
      return difference || compareName(first, second);
    }
    if (order === "submitted-asc" || order === "submitted-desc") {
      if (!first.submittedAt) return second.submittedAt ? 1 : compareName(first, second);
      if (!second.submittedAt) return -1;
      const difference = Date.parse(first.submittedAt) - Date.parse(second.submittedAt);
      if (Number.isFinite(difference) && difference !== 0) {
        return order === "submitted-asc" ? difference : -difference;
      }
    }
    return compareName(first, second);
  });
  return sorted;
}

function submittedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function resultValues(result, index, includeSchool = false) {
  const values = [
    index + 1,
    result.fullName,
    result.className,
    result.subject,
    result.examTitle,
    Number(result.score),
    Number(result.kkm),
    Number(result.score) >= Number(result.kkm) ? "Lulus" : "Remedial",
    Number(result.correctCount),
    Number(result.wrongCount),
    Number(result.unansweredCount),
    submittedDate(result.submittedAt),
  ];
  if (includeSchool) values.splice(3, 0, result.schoolName);
  return values;
}

function safeSheetName(name, usedNames) {
  const base = name.replace(/[\\/?*:[\]]/g, " ").trim().slice(0, 31) || "Rekap Kelas";
  let candidate = base;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const ending = ` ${suffix}`;
    candidate = `${base.slice(0, 31 - ending.length)}${ending}`;
    suffix += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function xmlEscape(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnName(index) {
  let name = "";
  let current = index;
  while (current > 0) {
    const remainder = (current - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    current = Math.floor((current - 1) / 26);
  }
  return name;
}

function excelDate(date) {
  return (date.getTime() - Date.UTC(1899, 11, 30)) / 86_400_000;
}

function cellXml(value, reference, header = false, date = false) {
  if (value instanceof Date) {
    return `<c r="${reference}" s="2"><v>${excelDate(value)}</v></c>`;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${reference}"${header ? ' s="1"' : ""}><v>${value}</v></c>`;
  }
  return `<c r="${reference}" t="inlineStr"${header ? ' s="1"' : ""}><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
}

function worksheetXml(rows, widths, { autoFilter = false } = {}) {
  const maxColumn = Math.max(1, ...rows.map((row) => row.length));
  const columnsXml = widths?.length
    ? `<cols>${widths.map((width, index) =>
      `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
    ).join("")}</cols>`
    : "";
  const rowsXml = rows.map((row, rowIndex) => {
    const cells = row.map((value, cellIndex) => cellXml(
      value,
      `${columnName(cellIndex + 1)}${rowIndex + 1}`,
      rowIndex === 0,
    )).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  const lastColumn = columnName(maxColumn);
  const filterXml = autoFilter ? `<autoFilter ref="A1:${lastColumn}1"/>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  ${columnsXml}<sheetData>${rowsXml}</sheetData>${filterXml}
</worksheet>`;
}

function makeClassSummarySheets(results) {
  const groups = new Map();
  for (const result of results) {
    const key = result.classId ?? `${result.schoolId ?? ""}:${result.className}`;
    const group = groups.get(key) ?? [];
    group.push(result);
    groups.set(key, group);
  }
  const usedNames = new Set(["nilai"]);
  return [...groups.values()].map((group) => {
    const sorted = [...group].sort((first, second) =>
      Number(second.score) - Number(first.score) ||
      first.fullName.localeCompare(second.fullName, "id", { sensitivity: "base" }));
    const className = sorted[0].className ?? "Kelas";
    const schoolName = sorted[0].schoolName;
    const title = groups.size === 1
      ? "Rekap Nilai Kelas"
      : [className, schoolName].filter(Boolean).join(" ");
    const scores = sorted.map((result) => Number(result.score));
    const passCount = sorted.filter((result) =>
      Number(result.score) >= Number(result.kkm)).length;
    const rows = [
      ["Rangking", "Nama", "Nilai"],
      ...sorted.map((result, index) => [index + 1, result.fullName, Number(result.score)]),
      [],
      ["Nilai tertinggi", Math.max(...scores)],
      ["Nilai terendah", Math.min(...scores)],
      ["Rata-rata kelas", scores.reduce((sum, score) => sum + score, 0) / scores.length],
      ["Jumlah remedial", sorted.length - passCount],
      ["Jumlah lulus", passCount],
    ];
    return {
      name: safeSheetName(title, usedNames),
      rows,
      widths: [22, 28, 14],
    };
  });
}

function buildXlsx(sheets) {
  const sheetContentTypes = sheets.map((_, index) =>
    `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  ).join("");
  const sheetItems = sheets.map((sheet, index) =>
    `<sheet name="${xmlEscape(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
  ).join("");
  const relationships = [
    ...sheets.map((_, index) =>
      `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
    ),
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
  ].join("");
  const entries = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetContentTypes}
</Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetItems}</sheets>
</workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships}</Relationships>`),
    "xl/styles.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="dd mmm yyyy hh:mm"/></numFmts>
  <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF176F6B"/><bgColor indexed="64"/></patternFill></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`),
  };
  sheets.forEach((sheet, index) => {
    const filter = index === 0;
    entries[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(
      worksheetXml(sheet.rows, sheet.widths, { autoFilter: filter }),
    );
  });
  return zipSync(entries, { level: 6 });
}

export function createResultsWorkbook(results, { includeSchool = false } = {}) {
  if (!results.length) throw new Error("Tidak ada hasil ujian untuk diekspor.");
  const exportColumns = includeSchool
    ? [...columns.slice(0, 3), ["Sekolah", 28], ...columns.slice(3)]
    : columns;
  const rows = [
    exportColumns.map(([header]) => header),
    ...results.map((result, index) => resultValues(result, index, includeSchool)),
  ];
  const sheets = [
    {
      name: "Nilai",
      rows,
      widths: exportColumns.map(([, width]) => width),
    },
    ...makeClassSummarySheets(results),
  ];
  return buildXlsx(sheets);
}

export async function exportResultsToExcel(results, fileName, options = {}) {
  const buffer = createResultsWorkbook(results, options);
  downloadWorkbook(buffer, fileName);
}

export async function exportActivityToExcel(events, fileName) {
  downloadWorkbook(createActivityWorkbook(events), fileName);
}

export function createActivityWorkbook(events) {
  if (!events.length) throw new Error("Tidak ada aktivitas untuk diekspor.");
  const rows = [
    ["Nama Siswa", "Kelas", "Ujian", "Aktivitas", "Soal Aktif", "Pertanyaan", "Waktu", "Status"],
    ...events.map((event) => [
      event.studentName,
      event.className ?? "—",
      event.examTitle,
      event.activityLabel,
      event.questionNumber ? `Soal ${event.questionNumber}` : "—",
      event.questionPrompt ?? "—",
      new Date(event.occurredAt).toLocaleString("id-ID"),
      event.autoSubmitted ? "Ujian dikumpulkan otomatis" : "Tercatat",
    ]),
  ];
  return buildXlsx([{
    name: "Aktivitas",
    rows,
    widths: [28, 14, 32, 34, 14, 60, 24, 28],
  }]);
}

function downloadWorkbook(buffer, fileName) {
  const url = URL.createObjectURL(new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printResultsReport({ title, subtitle, results, includeSchool = false }) {
  if (!results.length) throw new Error("Tidak ada hasil ujian untuk dicetak.");
  const printWindow = window.open("", "_blank");
  if (!printWindow) throw new Error("Izinkan pop-up untuk membuka laporan cetak.");
  printWindow.opener = null;
  const document = printWindow.document;
  document.title = title;
  const style = document.createElement("style");
  style.textContent = `
    @page { size: landscape; margin: 14mm; }
    body { font: 12px Arial, sans-serif; color: #17212b; }
    h1 { margin: 0 0 5px; font-size: 20px; }
    p { margin: 0 0 16px; color: #526170; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 6px; border: 1px solid #aeb8c2; text-align: left; }
    th { background: #e7f1f0; }
    @media print { tr { break-inside: avoid; } }
  `;
  const heading = document.createElement("h1");
  heading.textContent = title;
  const details = document.createElement("p");
  details.textContent = subtitle;
  const table = document.createElement("table");
  const head = document.createElement("thead");
  const headerRow = document.createElement("tr");
  const reportColumns = includeSchool
    ? [...columns.slice(0, 3), ["Sekolah"], ...columns.slice(3)]
    : columns;
  for (const [label] of reportColumns) {
    const cell = document.createElement("th");
    cell.textContent = label;
    headerRow.append(cell);
  }
  head.append(headerRow);
  const body = document.createElement("tbody");
  results.forEach((result, index) => {
    const row = document.createElement("tr");
    for (const value of resultValues(result, index, includeSchool)) {
      const cell = document.createElement("td");
      cell.textContent = value instanceof Date
        ? new Intl.DateTimeFormat("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(value)
        : String(value ?? "—");
      row.append(cell);
    }
    body.append(row);
  });
  table.append(head, body);
  document.head.append(style);
  document.body.append(heading, details, table);
  document.close();
  window.setTimeout(() => {
    printWindow.focus();
    printWindow.print();
  }, 200);
}

export function safeFilePart(value) {
  return value.trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "Semua";
}
