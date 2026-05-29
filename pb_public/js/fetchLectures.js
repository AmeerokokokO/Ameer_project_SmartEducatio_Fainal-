async function fetchLectures() {
    const lecturesList = document.getElementById('lecturesList');
    const emptyState   = document.getElementById('emptyState');
    lecturesList.innerHTML = '';

    try {
        // التحقق من التوكن واستخراج prof_id
        const userData = checkToken();
        if (!userData) return;

        const prof_id = userData.id;

        // جلب المحاضرات الخاصة بالأستاذ
        const records = await pb.collection('Lectures').getFullList({
            filter: `prof_id = '${prof_id}'`,
            sort: '-created',
        });

        // تحديث عدادات الإحصائيات
        const totalLecturesEl = document.getElementById('totalLectures');
        const totalFilesEl    = document.getElementById('totalFiles');
        if (totalLecturesEl) totalLecturesEl.textContent = records.length;
        if (totalFilesEl)    totalFilesEl.textContent    = records.length;

        if (records.length === 0) {
            if (emptyState) emptyState.style.display = 'flex';
            return;
        }
        if (emptyState) emptyState.style.display = 'none';

        // بناء قائمة المحاضرات
        records.forEach((lecture) => {
            const pdfUrl = pb.files.getUrl(lecture, lecture.pdf_lec);
            const li = document.createElement('li');
            li.className = 'lecture-list-item';
            li.innerHTML = `
                <div class="lecture-info">
                    <strong class="lecture-title-text">${lecture.title}</strong>
                    <span class="lecture-desc-text">${lecture.description || ''}</span>
                </div>
                <div class="lecture-actions">
                    <button class="lec-btn lec-btn-view"   onclick="viewPdf('${pdfUrl}', '${lecture.title}')">
                        <i class="fas fa-eye"></i> عرض المحاضرة
                    </button>
                    <button class="lec-btn lec-btn-edit"   onclick="openEditForm('${lecture.id}')">
                        <i class="fas fa-edit"></i> تعديل المحاضرة
                    </button>
                    <button class="lec-btn lec-btn-delete" onclick="deleteLecture('${lecture.id}')">
                        <i class="fas fa-trash"></i> حذف المحاضرة
                    </button>
                </div>
            `;
            lecturesList.appendChild(li);
        });

    } catch (error) {
        console.error('فشل في جلب المحاضرات:', error);
        lecturesList.innerHTML = '<li>حدث خطأ أثناء جلب المحاضرات.</li>';
    }
}

// ─── عرض PDF في الكارد المخصص ───
function viewPdf(pdfUrl, title) {
    const card  = document.getElementById('pdfViewerCard');
    const frame = document.getElementById('pdfFrame');
    const heading = card ? card.querySelector('h2') : null;

    if (!card || !frame) return;

    // تحديث العنوان
    if (heading) heading.innerHTML = `<i class="fas fa-file-pdf"></i> ${title || 'عرض المحاضرة'}`;

    // تعيين مصدر الـ iframe وإظهار الكارد
    frame.src = pdfUrl;
    card.style.display = 'block';

    // التمرير للكارد تلقائياً
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}