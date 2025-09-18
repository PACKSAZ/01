// ثبت فونت Vazirmatn برای jsPDF
(function() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    console.error("❌ jsPDF پیدا نشد. مطمئن شوید jspdf.umd.min.js قبل از این فایل لود شده.");
    return;
  }
  const { jsPDF } = window.jspdf;
  try {
    jsPDF.API.events.push(['addFonts', function() {
      this.addFileToVFS("Vazirmatn-Regular.ttf", window.VazirmatnRegular);
      this.addFont("Vazirmatn-Regular.ttf", "Vazirmatn", "normal");
      this.addFileToVFS("Vazirmatn-Black.ttf", window.VazirmatnBlack);
      this.addFont("Vazirmatn-Black.ttf", "Vazirmatn", "bold");
    }]);
    console.log("✅ فونت Vazirmatn در jsPDF ثبت شد.");
  } catch (err) {
    console.error("❌ خطا در ثبت فونت:", err);
  }
})();
