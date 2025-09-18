let editMode = false;
let selectedRow = null;
let editIndex = null;
let total = 0;

// ===============================
// Service Worker
// ===============================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(reg => console.log('Service Worker registered:', reg))
      .catch(err => console.error('Service Worker registration failed:', err));
  });
}

// ===============================
// پکینگ جدید
// ===============================
function newPacking() {
  const tableBody = document.getElementById("tableBody");
  tableBody.innerHTML = "";
  initEmptyRows();
  total = 0;
  document.getElementById("totalVolume").textContent = "0";

  // پاک‌سازی عنوان
  const listTitleInput = document.getElementById("listTitle");
  listTitleInput.value = "";
  const titleDisplay = document.getElementById("titleDisplay");
  if (titleDisplay) titleDisplay.textContent = "";

  document.getElementById("packingForm").reset();
  document.getElementById("editMessage").style.display = "none";

  disableEditMode();
  console.log("✅ newPacking called");
}

// ===============================
// ذخیره و لود پکینگ
// ===============================
function savePacking() {
  const title = document.getElementById("listTitle").value.trim();
  if (!title) {
    alert("عنوان لیست را وارد کنید.");
    return;
  }
  const tableBody = document.getElementById("tableBody");
  const table = tableBody.innerHTML;
  const totalVal = document.getElementById("totalVolume").textContent;
  const data = { title, table, total: totalVal };
  localStorage.setItem("paksaz-" + title, JSON.stringify(data));
  alert("✅ ذخیره شد.");
}

function loadPacking() {
  const title = prompt("عنوان پکینگ برای بارگذاری:");
  if (!title) return;
  const saved = localStorage.getItem("paksaz-" + title);
  if (!saved) return alert("❌ پکینگی با این عنوان ذخیره نشده.");
  const data = JSON.parse(saved);
  const tableBody = document.getElementById("tableBody");
  document.getElementById("listTitle").value = data.title;
  tableBody.innerHTML = data.table;
  document.getElementById("totalVolume").textContent = data.total;
  total = +data.total;
}

// ===============================
// ذخیره به صورت عکس (JPEG)
// ===============================
async function saveJPEG() {
  const table = document.querySelector("table");
  if (!table) return alert("❌ جدولی برای ذخیره وجود ندارد.");

  const rows = Array.from(table.querySelectorAll("tbody tr.filled"));
  if (!rows.length) return alert("❌ جدولی برای ذخیره وجود ندارد.");

  if (rows.length > 10) {
    alert("⚠ جدول بزرگ است. از گزینه PDF استفاده کنید.");
    return;
  }

  let sandbox = document.getElementById("renderSandbox");
  sandbox.innerHTML = "";

  const tempTable = document.createElement("table");
  tempTable.innerHTML = `
    <thead>${table.querySelector("thead").innerHTML}</thead>
    <tbody>${rows.map(r => r.outerHTML).join("")}</tbody>
  `;
  tempTable.style.fontSize = "12px";
  sandbox.appendChild(tempTable);

  try {
    const canvas = await html2canvas(tempTable, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
    const link = document.createElement("a");
    link.download = "packing.jpeg";
    link.href = canvas.toDataURL("image/jpeg", 0.9);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error("خطا در ذخیره عکس:", err);
    alert("❌ خطا در ذخیره عکس.");
  } finally {
    sandbox.innerHTML = "";
  }
}

// ===============================
// ذخیره به صورت PDF
// ===============================
async function savePDF() {
  const table = document.querySelector("table");
  if (!table) return alert("❌ جدولی برای ذخیره وجود ندارد.");

  if (!window.jspdf || typeof window.jspdf.jsPDF !== "function") {
    alert("❌ کتابخانه jsPDF پیدا نشد. مطمئن شوید jspdf.umd.min.js درست لود شده.");
    return;
  }

  const jsPDF = window.jspdf.jsPDF;

  const rows = Array.from(table.querySelectorAll("tbody tr.filled"));
  if (!rows.length) return alert("❌ جدولی برای ذخیره وجود ندارد.");

  const title = document.getElementById("titleDisplay")?.textContent
             || document.getElementById("listTitle")?.value
             || "";

  const totalCount = rows.reduce((sum, r) => sum + (parseFloat(r.cells[1]?.textContent) || 0), 0);
  const totalVolume = document.getElementById("totalVolume").textContent;

  const pdf = new jsPDF("p", "mm", "a4");
  const rowsPerPage = 10;
  const sandbox = document.getElementById("renderSandbox");

  for (let i = 0; i < rows.length; i += rowsPerPage) {
    const chunk = rows.slice(i, i + rowsPerPage);

    const tempTable = document.createElement("table");
    tempTable.innerHTML = `
      <thead>${table.querySelector("thead").innerHTML}</thead>
      <tbody>${chunk.map(r => r.outerHTML).join("")}</tbody>
    `;
    sandbox.innerHTML = "";
    sandbox.appendChild(tempTable);

    const canvas = await html2canvas(tempTable, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/png");

    if (i > 0) pdf.addPage();

    // عنوان
    if (title) {
      try { pdf.setFont("Vazirmatn", "normal"); } catch (e) {}
      pdf.setFontSize(14);
      pdf.text(title, 105, 15, { align: "center" });
    }

    // جدول
    pdf.addImage(imgData, "PNG", 10, 25, 190, 0);

    // جمع‌ها در آخرین صفحه
    if (i + rowsPerPage >= rows.length) {
      try { pdf.setFont("Vazirmatn", "normal"); } catch (e) {}
      pdf.setFontSize(12);
      pdf.text(`جمع تعداد شاخه: ${totalCount}`, 14, 285);
      pdf.text(`جمع متراژ: ${totalVolume}`, 105, 285, { align: "center" });
    }
  }

  pdf.save("packing.pdf");
  sandbox.innerHTML = "";
}

// ===============================
// حالت ویرایش
// ===============================
function enableEditMode() {
  editMode = true;
  document.getElementById("editMessage").style.display = "block";
  document.getElementById("deleteBtn").style.display = "none";
  document.getElementById("moveBtn").style.display = "none";
}

function disableEditMode() {
  editMode = false;
  if (selectedRow) selectedRow.classList.remove("selected-row");
  selectedRow = null;
  editIndex = null;
  document.getElementById("deleteBtn").style.display = "none";
  document.getElementById("moveBtn").style.display = "none";
  document.getElementById("packingForm").reset();
  document.getElementById("editMessage").style.display = "none";
}

// ===============================
// جابجایی و حذف ردیف
// ===============================
function moveRowToPosition() {
  const tableBody = document.getElementById("tableBody");
  if (!editMode || editIndex === null) {
    alert("⚠ لطفاً حالت ویرایش را فعال و یک ردیف انتخاب کنید.");
    return;
  }
  const targetPosition = prompt("شماره ردیف مقصد (1 تا " + tableBody.children.length + "):");
  const targetIndex = parseInt(targetPosition) - 1;
  if (isNaN(targetIndex) || targetIndex < 0 || targetIndex >= tableBody.children.length) {
    alert("❌ شماره ردیف نامعتبر است.");
    return;
  }
  const row = tableBody.children[editIndex];
  tableBody.insertBefore(row, tableBody.children[targetIndex]);
  disableEditMode();
}

function deleteRow() {
  const tableBody = document.getElementById("tableBody");
  if (editIndex !== null) {
    tableBody.children[editIndex].remove();
    disableEditMode();
    while (tableBody.children.length < 10) {
      const emptyTr = document.createElement("tr");
      emptyTr.innerHTML = "<td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td>";
      tableBody.appendChild(emptyTr);
    }
  }
}

// ===============================
// جدول و فرم
// ===============================
function initEmptyRows() {
  const tableBody = document.getElementById("tableBody");
  tableBody.innerHTML = "";
  for (let i = 0; i < 10; i++) {
    const tr = document.createElement("tr");
    tr.innerHTML = "<td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td>";
    tableBody.appendChild(tr);
  }
}

function appendRow(volume, count, length, width, height, isBundle = false) {
  const tableBody = document.getElementById("tableBody");
  const tr = document.createElement("tr");
  tr.classList.add("filled");

  const filledRows = [...tableBody.querySelectorAll("tr.filled")];
  const nonBundleCount = filledRows.filter(r => r.cells[5]?.textContent !== '"').length;
  const rowNumber = isBundle ? '"' : nonBundleCount + 1;

  tr.innerHTML = `<td>${volume}</td><td>${count}</td><td>${length}</td><td>${width}</td><td>${height}</td><td>${rowNumber}</td>`;

  tr.onclick = () => {
    if (editMode) {
      if (selectedRow) selectedRow.classList.remove("selected-row");
      selectedRow = tr;
      tr.classList.add("selected-row");
      document.getElementById("height").value = height;
      document.getElementById("width").value = width;
      document.getElementById("length").value = length;
      document.getElementById("count").value = count;
      document.getElementById("isBundle").checked = rowNumber === '"';
      editIndex = [...tableBody.children].indexOf(tr);
      document.getElementById("deleteBtn").style.display = "inline-block";
      document.getElementById("moveBtn").style.display = "inline-block";
    }
  };

  const emptyRowIndex = [...tableBody.children].findIndex(r => r.cells[0]?.textContent.trim() === "" || r.cells[0]?.textContent.trim() === "\u00A0");
  if (emptyRowIndex !== -1) tableBody.replaceChild(tr, tableBody.children[emptyRowIndex]);
  else tableBody.appendChild(tr);

  while (tableBody.children.length < 10) {
    const emptyTr = document.createElement("tr");
    emptyTr.innerHTML = "<td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td>";
    tableBody.appendChild(emptyTr);
  }
}

// ===============================
// DOM Ready
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  initEmptyRows();

  const menuIcon = document.querySelector(".menu-icon");
  if (menuIcon) menuIcon.addEventListener("click", () => document.getElementById("sideMenu").classList.toggle("show"));

  document.getElementById("setTitleBtn").addEventListener("click", () => {
    const title = document.getElementById("listTitle").value.trim();
    if (!title) return alert("⚠ لطفاً عنوان لیست را وارد کنید.");
    let titleDisplay = document.getElementById("titleDisplay");
    if (!titleDisplay) {
      titleDisplay = document.createElement("div");
      titleDisplay.id = "titleDisplay";
      titleDisplay.style.textAlign = "center";
      titleDisplay.style.fontWeight = "bold";
      titleDisplay.style.fontSize = "18px";
      titleDisplay.style.marginBottom = "10px";
      document.getElementById("outputArea").prepend(titleDisplay);
    }
    titleDisplay.textContent = title;
  });

  document.getElementById("packingForm").onsubmit = function(e) {
    e.preventDefault();
    const h = +document.getElementById("height").value;
    const w = +document.getElementById("width").value;
    const l = +document.getElementById("length").value;
    const c = +document.getElementById("count").value;
    const isBundle = document.getElementById("isBundle").checked;

    if ([h,w,l,c].some(v => isNaN(v) || v <= 0)) {
      alert("❌ مقادیر معتبر وارد کنید.");
      return;
    }

    const v = ((h * w * l * c) / 10000).toFixed(3);
    total += +v;
    document.getElementById("totalVolume").textContent = total.toFixed(3);

    if (editIndex !== null) {
      document.getElementById("tableBody").children[editIndex].remove();
      editIndex = null;
    }

    appendRow(v, c, l, w, h, isBundle);
    this.reset();
    disableEditMode();
  };
});
