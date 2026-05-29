async function addLecture(event){
    event.preventDefault(); // منع إعادة تحميل الصفحة

    // التحقق من التوكن واستخراج prof_id
    const userData = checkToken();
    if (!userData) {
        return; // إذا كان التوكن غير صالح، يتم الخروج من الدالة
    }

    const prof_id = userData.id;

    // بناء FormData للإرسال مع الملف (PocketBase يتطلب FormData لرفع الملفات)
    const rawForm = new FormData(event.target);
    const title       = rawForm.get('title');
    const description = rawForm.get('description');
    const pdf_lec     = rawForm.get('pdf_lec');

    // التحقق من وجود ملف PDF
    if (!pdf_lec || pdf_lec.size === 0) {
        alert('الرجاء اختيار ملف PDF أولاً.');
        return;
    }

    const data = new FormData();
    data.append('title',       title);
    data.append('description', description);
    data.append('prof_id',     prof_id);
    data.append('Subject',     userData.Subject || '');
    data.append('pdf_lec',     pdf_lec);          // ← الملف يُرفع هنا بشكل صحيح

    try {
        // إرسال البيانات إلى PocketBase عبر FormData
        const record = await pb.collection('Lectures').create(data);

        alert('تمت إضافة المحاضرة بنجاح!');
        fetchLectures(); // تحديث قائمة المحاضرات
        event.target.reset(); // مسح النموذج
    } catch (error) {
        console.error('فشل في إضافة المحاضرة:', error);
        alert('حدث خطأ أثناء إضافة المحاضرة.');
    }
}

// إضافة حدث للنموذج عند الإرسال
document.getElementById('addLectureForm').addEventListener('submit', addLecture);