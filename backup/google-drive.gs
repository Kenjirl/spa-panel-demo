/**
 * Cadangan harian panel spa ke Google Drive, dalam format Excel.
 * Google Apps Script menolak sintaks JavaScript yang lebih baru, seperti 1_000, "?." dan "??".
 * Cara pasang: lihat backup/README.md. Jalankan "mulai" satu kali, sisanya otomatis setiap hari.
 */
function mulai() {
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === "cadanganHarian") ScriptApp.deleteTrigger(trigger);
  }
  cadanganHarian();
  ScriptApp.newTrigger("cadanganHarian").timeBased().everyDays(1).atHour(2).create();
}

function cadanganHarian() {
  try {
    const data = ambilData();
    const zone = data.settings[0].time_zone;
    const now = Utilities.formatDate(new Date(), zone, "yyyy-MM-dd'T'HH:mm");
    const folder = folderCadangan();
    simpanExcel(folder, `${PREFIX}${now.replace("T", " ").replace(":", ".")}`, buatLembar(data, now));
    // Only after a good backup, so old copies stay when new ones fail.
    hapusYangLama(folder);
  } catch (error) {
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      "Cadangan panel spa GAGAL",
      `Cadangan hari ini tidak tersimpan. Cadangan sebelumnya tetap ada di Google Drive.\n\n${error}`,
    );
    throw error;
  }
}

const FOLDER = "Cadangan Panel Spa";
const PREFIX = "Cadangan ";
const KEEP_DAYS = 30;

function ambilData() {
  const setup = PropertiesService.getScriptProperties().getProperty("KUNCI");
  if (!setup) throw new Error("KUNCI belum diisi di Script properties.");
  const { url, key, secret } = JSON.parse(setup);
  const response = UrlFetchApp.fetch(`${url}/rest/v1/rpc/backup`, {
    method: "post",
    contentType: "application/json",
    headers: { apikey: key },
    payload: JSON.stringify({ secret }),
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) throw new Error(`Database menjawab ${response.getResponseCode()}.`);
  const data = JSON.parse(response.getContentText());
  if (!data || !data.settings || data.settings.length !== 1) throw new Error("Data dari database tidak lengkap.");
  return data;
}

function folderCadangan() {
  const properties = PropertiesService.getScriptProperties();
  const id = properties.getProperty("FOLDER_ID");
  if (id) {
    try {
      const folder = DriveApp.getFolderById(id);
      if (!folder.isTrashed()) return folder;
    } catch (_error) {
      // The folder was deleted, so a new one is made below.
    }
  }
  const folder = DriveApp.createFolder(FOLDER);
  properties.setProperty("FOLDER_ID", folder.getId());
  return folder;
}

function simpanExcel(folder, name, sheets) {
  const book = SpreadsheetApp.create(name);
  try {
    sheets.forEach(({ title, formats, rows }, index) => {
      const sheet = index === 0 ? book.getSheets()[0].setName(title) : book.insertSheet(title, index);
      // Formats go first: plain text keeps the 0 of 0812 and stops notes from being read as dates or formulas.
      formats.forEach((format, column) => {
        sheet.getRange(1, column + 1, rows.length, 1).setNumberFormat(format);
      });
      sheet.getRange(1, 1, rows.length, formats.length).setValues(rows);
      sheet.getRange(1, 1, 1, formats.length).setFontWeight("bold");
      sheet.setFrozenRows(1);
      if (title !== "Data") sheet.autoResizeColumns(1, formats.length);
    });
    SpreadsheetApp.flush();
    const response = UrlFetchApp.fetch(`https://docs.google.com/spreadsheets/d/${book.getId()}/export?format=xlsx`, {
      headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    });
    folder.createFile(response.getBlob().setName(`${name}.xlsx`));
  } finally {
    DriveApp.getFileById(book.getId()).setTrashed(true);
  }
}

/** Goes to the Drive bin, where Google keeps it for another 30 days. */
function hapusYangLama(folder) {
  const limit = Date.now() - KEEP_DAYS * 86400000;
  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    if (file.getName().startsWith(PREFIX) && file.getDateCreated().getTime() < limit) file.setTrashed(true);
  }
}

const TEXT = "@";
const DATE = "dd/mm/yyyy";
const TIME = "hh:mm";
const MONEY = "#,##0";
const NUMBER = "0";

const BAYAR = { tunai: "Tunai", qris: "QRIS", transfer: "Transfer" };
const JENIS = {
  bahan: "Bahan & produk",
  sewa: "Sewa",
  utilitas: "Listrik & air",
  gaji: "Gaji",
  peralatan: "Peralatan",
  lainnya: "Lainnya",
};
const STATUS = { booking: "Booking", hadir: "Hadir", tidak_datang: "Tidak Datang", batal: "Batal" };

/** The sheets as plain rows. No Google services in here, so it can be tested on a computer. */
function buatLembar(data, now) {
  // A database that is not updated yet has no expenses.
  data.expenses = data.expenses || [];
  const today = now.slice(0, 10);
  const days = (date) => Date.parse(`${date.slice(0, 10)}T00:00Z`) / 86400000;
  // Excel counts days since 30 December 1899, and a time is a part of a day.
  const tanggal = (date) => (date ? days(date) + 25569 : "");
  const jam = (dateTime) => (Number(dateTime.slice(11, 13)) * 60 + Number(dateTime.slice(14, 16))) / 1440;
  const teks = (value) => (/^[='+@-]/.test(value) && !/^\+?[\d\s()-]+$/.test(value) ? ` ${value}` : value || "");
  const byId = (rows) => new Map(rows.map((row) => [row.id, row]));
  const nama = (map, id) => (map.has(id) ? teks(map.get(id).name) : "");

  const customers = byId(data.customers);
  const treatments = byId(data.treatments);
  const therapists = byId(data.therapists);
  const rooms = byId(data.rooms);
  const visits = [...data.visits].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const settings = data.settings[0];

  // Deleted ones only stay in "Kunjungan" and in the "Data" sheet.
  const ada = (item) => !item.deleted_at;
  const people = data.customers.filter(ada).map((customer) => {
    const own = visits.filter((visit) => visit.customer_id === customer.id);
    const attended = own.filter((visit) => visit.status === "hadir");
    const lastDay = attended.length ? attended[attended.length - 1].starts_at.slice(0, 10) : "";
    // Same rule as followUps in src/lib/spa/rules.ts, checked by backup.test.ts.
    const due = attended
      .filter((visit) => visit.starts_at.startsWith(lastDay) && visit.next_visit_date)
      .sort((a, b) => a.next_visit_date.localeCompare(b.next_visit_date))[0];
    const next = own.find((visit) => visit.status === "booking" && visit.starts_at.slice(0, 10) >= today);
    const booked = next ? next.starts_at : null;
    return { customer, own, attended, lastDay, due, booked };
  });

  const followUps = people
    .filter(({ due }) => due)
    .map((person) => {
      const left = days(person.due.next_visit_date) - days(today);
      let status = "Mendatang";
      if (person.booked) status = "Sudah Booking";
      else if (left < 0) status = "Terlambat";
      else if (left <= 7) status = "Minggu Ini";
      return { ...person, left, status };
    })
    .sort(
      (a, b) =>
        Number(Boolean(a.booked)) - Number(Boolean(b.booked)) ||
        a.due.next_visit_date.localeCompare(b.due.next_visit_date),
    );

  // Same sums as monthSummary in src/lib/spa/finance.ts, checked by backup.test.ts.
  const komisi = (visit) => Math.round((visit.price * (visit.commission_percent || 0)) / 100);
  const jumlah = (rows, amountOf) => rows.reduce((sum, row) => sum + amountOf(row), 0);
  const attendedVisits = visits.filter((visit) => visit.status === "hadir");
  const expenses = data.expenses.filter(ada).sort((a, b) => a.spent_on.localeCompare(b.spent_on));
  const months = [
    ...new Set([
      ...attendedVisits.map((visit) => visit.starts_at.slice(0, 7)),
      ...expenses.map((expense) => expense.spent_on.slice(0, 7)),
    ]),
  ].sort();

  const lembar = (title, columns, rows) => ({
    title,
    formats: columns.map(([, format]) => format),
    rows: [columns.map(([name]) => name), ...rows],
  });
  const aktif = (item) => (item.active ? "Aktif" : "Nonaktif");
  const tables = ["settings", "customers", "treatments", "therapists", "rooms", "visits", "expenses"];

  return [
    lembar(
      "Pelanggan",
      [
        ["Nama", TEXT],
        ["Nomor HP", TEXT],
        ["Tanggal lahir", DATE],
        ["Catatan", TEXT],
        ["Jumlah hadir", NUMBER],
        ["Jumlah tidak datang", NUMBER],
        ["Kunjungan terakhir", DATE],
        ["Kunjungan berikutnya", DATE],
        ["Booking berikutnya", DATE],
      ],
      people.map(({ customer, own, attended, lastDay, due, booked }) => [
        teks(customer.name),
        teks(customer.phone),
        tanggal(customer.birthday),
        teks(customer.notes),
        attended.length,
        own.filter((visit) => visit.status === "tidak_datang").length,
        tanggal(lastDay),
        tanggal(due ? due.next_visit_date : null),
        tanggal(booked),
      ]),
    ),
    lembar(
      "Kunjungan",
      [
        ["Tanggal", DATE],
        ["Jam", TIME],
        ["Pelanggan", TEXT],
        ["Perawatan", TEXT],
        ["Terapis", TEXT],
        ["Ruangan", TEXT],
        ["Status", TEXT],
        ["Harga", MONEY],
        ["Cara bayar", TEXT],
        ["Komisi", MONEY],
        ["Kunjungan berikutnya", DATE],
        ["Catatan", TEXT],
      ],
      visits.map((visit) => [
        tanggal(visit.starts_at),
        jam(visit.starts_at),
        nama(customers, visit.customer_id),
        nama(treatments, visit.treatment_id),
        nama(therapists, visit.therapist_id),
        nama(rooms, visit.room_id),
        STATUS[visit.status],
        visit.price,
        BAYAR[visit.payment_method] || "",
        komisi(visit),
        tanggal(visit.next_visit_date),
        teks(visit.notes),
      ]),
    ),
    lembar(
      "Perawatan",
      [
        ["Nama", TEXT],
        ["Harga", MONEY],
        ["Lama (menit)", NUMBER],
        ["Kunjungan berikutnya (hari)", NUMBER],
        ["Status", TEXT],
      ],
      data.treatments
        .filter(ada)
        .map((item) => [
          teks(item.name),
          item.price,
          item.duration_minutes,
          item.revisit_days === null ? "" : item.revisit_days,
          aktif(item),
        ]),
    ),
    lembar(
      "Tindak Lanjut",
      [
        ["Pelanggan", TEXT],
        ["Nomor HP", TEXT],
        ["Kunjungan terakhir", DATE],
        ["Perawatan terakhir", TEXT],
        ["Jatuh tempo", DATE],
        ["Sisa hari", NUMBER],
        ["Status", TEXT],
        ["Booking", DATE],
      ],
      followUps.map(({ customer, lastDay, due, left, status, booked }) => [
        teks(customer.name),
        teks(customer.phone),
        tanggal(lastDay),
        nama(treatments, due.treatment_id),
        tanggal(due.next_visit_date),
        left,
        status,
        tanggal(booked),
      ]),
    ),
    lembar(
      "Keuangan",
      [
        ["Bulan", TEXT],
        ["Pemasukan", MONEY],
        ["Komisi terapis", MONEY],
        ["Pengeluaran", MONEY],
        ["Laba", MONEY],
      ],
      months.map((month) => {
        const paid = attendedVisits.filter((visit) => visit.starts_at.startsWith(month));
        const income = jumlah(paid, (visit) => visit.price);
        const commission = jumlah(paid, komisi);
        const spent = jumlah(
          expenses.filter((expense) => expense.spent_on.startsWith(month)),
          (expense) => expense.amount,
        );
        return [month, income, commission, spent, income - commission - spent];
      }),
    ),
    lembar(
      "Pengeluaran",
      [
        ["Tanggal", DATE],
        ["Jenis", TEXT],
        ["Jumlah", MONEY],
        ["Catatan", TEXT],
      ],
      expenses.map((expense) => [
        tanggal(expense.spent_on),
        JENIS[expense.category],
        expense.amount,
        teks(expense.notes),
      ]),
    ),
    lembar(
      "Pengaturan",
      [
        ["Pengaturan", TEXT],
        ["Isi", TEXT],
        ["Status", TEXT],
      ],
      [
        ["Dicadangkan pada", now.replace("T", " "), ""],
        ["Nama spa", teks(settings.spa_name), ""],
        ["Jam buka", settings.opening_time.slice(0, 5), ""],
        ["Jam tutup", settings.closing_time.slice(0, 5), ""],
        ["Zona waktu", settings.time_zone, ""],
        ["Pesan Tindak Lanjut", teks(settings.whatsapp_message), ""],
        ["Nomor WhatsApp booking", teks(settings.booking_phone), settings.booking_enabled ? "Aktif" : "Nonaktif"],
        ["Pesan booking", teks(settings.booking_message), ""],
        ...data.therapists.map((item) => [
          "Terapis",
          teks(item.name),
          `${aktif(item)}, komisi ${item.commission_percent || 0}%`,
        ]),
        ...data.rooms.map((item) => ["Ruangan", teks(item.name), aktif(item)]),
      ],
    ),
    // Exact records for restore.ts. The readable sheets cannot tell two customers with the same name apart.
    lembar(
      "Data",
      [
        ["Jangan diubah: untuk memulihkan data", TEXT],
        ["Isi", TEXT],
      ],
      [
        ["jumlah", JSON.stringify(Object.fromEntries(tables.map((table) => [table, data[table].length])))],
        ...tables.flatMap((table) => data[table].map((row) => [table, JSON.stringify(row)])),
      ],
    ),
  ];
}
