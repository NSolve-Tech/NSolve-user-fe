import assert from "node:assert/strict";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import {
  createActivityWorkbook,
  createResultsWorkbook,
  sortExamResults,
} from "./results-export.js";

test("exports activity events with active question and auto-submission status", () => {
  const workbook = unzipSync(createActivityWorkbook([{
    studentName: "Leon Raffael",
    className: "XI F 1",
    examTitle: "Ujian Kimia",
    activityLabel: "Beralih tab",
    questionNumber: 9,
    questionPrompt: "Berapa hasil reaksi tersebut?",
    occurredAt: "2026-12-05T01:20:01.000Z",
    autoSubmitted: true,
  }]));
  const sheet = strFromU8(workbook["xl/worksheets/sheet1.xml"]);

  assert.match(sheet, /<t xml:space="preserve">Nama Siswa<\/t>/);
  assert.match(sheet, /<t xml:space="preserve">Leon Raffael<\/t>/);
  assert.match(sheet, /<t xml:space="preserve">XI F 1<\/t>/);
  assert.match(sheet, /<t xml:space="preserve">Soal 9<\/t>/);
  assert.match(sheet, /<t xml:space="preserve">Berapa hasil reaksi tersebut\?<\/t>/);
  assert.match(sheet, /<t xml:space="preserve">Ujian dikumpulkan otomatis<\/t>/);
});

test("exports submitted results and per-class ranking sheets as an XLSX archive", () => {
  const workbook = unzipSync(createResultsWorkbook([{
    resultId: "result-1",
    fullName: "Angel Asmara",
    classId: "class-9",
    className: "XI F 9",
    schoolId: "school-1",
    schoolName: "SMAN 2",
    subject: "Kimia",
    examTitle: "Ulangan Harian Kimia",
    score: 85,
    kkm: 75,
    correctCount: 17,
    wrongCount: 3,
    unansweredCount: 0,
    submittedAt: "2026-11-29T02:00:00.000Z",
  }]));
  const workbookXml = strFromU8(workbook["xl/workbook.xml"]);
  const resultSheet = strFromU8(workbook["xl/worksheets/sheet1.xml"]);
  const summarySheet = strFromU8(workbook["xl/worksheets/sheet2.xml"]);

  assert.match(workbookXml, /name="Nilai"/);
  assert.match(workbookXml, /name="Rekap Nilai Kelas"/);
  assert.match(resultSheet, /<t xml:space="preserve">Waktu Submit<\/t>/);
  assert.match(resultSheet, /<t xml:space="preserve">Angel Asmara<\/t>/);
  assert.match(resultSheet, /<t xml:space="preserve">Lulus<\/t>/);
  assert.match(resultSheet, /<c r="L2" s="2"><v>/);
  assert.match(summarySheet, /<t xml:space="preserve">Rangking<\/t>/);
  assert.match(summarySheet, /<t xml:space="preserve">Rata-rata kelas<\/t>/);
});

test("adds school identity when exporting across all schools", () => {
  const workbook = unzipSync(createResultsWorkbook([{
    fullName: "Siswa",
    classId: "class-1",
    className: "XI F 1",
    schoolName: "Sekolah & Contoh",
    subject: "Kimia",
    examTitle: "Ujian",
    score: 90,
    kkm: 75,
    correctCount: 9,
    wrongCount: 1,
    unansweredCount: 0,
    submittedAt: "2026-11-29T02:00:00.000Z",
  }], { includeSchool: true }));
  const resultSheet = strFromU8(workbook["xl/worksheets/sheet1.xml"]);

  assert.match(resultSheet, /<t xml:space="preserve">Sekolah<\/t>/);
  assert.match(resultSheet, /Sekolah &amp; Contoh/);
  assert.match(resultSheet, /<c r="M2" s="2"><v>/);
});

test("sort options order by score or submission time and export remedial status", () => {
  const results = [
    { fullName: "Budi", score: 70, kkm: 75, submittedAt: "2026-11-29T00:00:00.000Z" },
    { fullName: "Angel", score: 95, kkm: 75, submittedAt: "2026-11-29T01:00:00.000Z" },
  ];
  assert.deepEqual(sortExamResults(results, "score-desc").map((result) => result.fullName), ["Angel", "Budi"]);
  assert.deepEqual(sortExamResults(results, "submitted-asc").map((result) => result.fullName), ["Budi", "Angel"]);
  const workbook = unzipSync(createResultsWorkbook([{
    ...results[0],
    classId: "class-1",
    className: "XI F 1",
    subject: "Kimia",
    examTitle: "Ujian",
    correctCount: 7,
    wrongCount: 3,
    unansweredCount: 0,
  }]));
  assert.match(strFromU8(workbook["xl/worksheets/sheet1.xml"]), /<t xml:space="preserve">Remedial<\/t>/);
});

test("keeps students without a submission after submitted results when sorting", () => {
  const results = [
    { fullName: "Budi", score: null, submittedAt: null },
    { fullName: "Cici", score: 70, submittedAt: "2026-11-29T00:00:00.000Z" },
    { fullName: "Angel", score: 95, submittedAt: "2026-11-29T01:00:00.000Z" },
  ];

  assert.deepEqual(
    sortExamResults(results, "score-asc").map((result) => result.fullName),
    ["Cici", "Angel", "Budi"],
  );
  assert.deepEqual(
    sortExamResults(results, "submitted-desc").map((result) => result.fullName),
    ["Angel", "Cici", "Budi"],
  );
});
