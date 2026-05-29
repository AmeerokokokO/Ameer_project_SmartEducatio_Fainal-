/* ============================================
   SmartEdu Export Utilities
   PDF & Word Export for Conversations & Summaries
   ============================================ */

/**
 * Export text content to PDF
 * Uses jsPDF with manual Arabic text handling
 */
function exportToPDF(textContent, title = 'SmartEdu Document') {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        // Clean text from HTML tags
        const cleanText = textContent
            .replace(/<[^>]*>/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .trim();

        // Header
        doc.setFillColor(99, 102, 241);
        doc.rect(0, 0, 210, 30, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text('SmartEdu', 105, 15, { align: 'center' });

        doc.setFontSize(10);
        doc.text(title, 105, 23, { align: 'center' });

        // Date
        doc.setTextColor(100, 100, 100);
        doc.setFontSize(9);
        const date = new Date().toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        doc.text(date, 105, 38, { align: 'center' });

        // Content
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(11);

        const lines = doc.splitTextToSize(cleanText, 170);
        let y = 48;
        const pageHeight = 280;

        lines.forEach(line => {
            if (y > pageHeight) {
                doc.addPage();
                y = 20;
            }
            doc.text(line, 190, y, { align: 'right' });
            y += 7;
        });

        // Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text(`SmartEdu - Page ${i}/${pageCount}`, 105, 292, { align: 'center' });
        }

        // Save
        const filename = `SmartEdu_${title.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_')}.pdf`;
        doc.save(filename);

        return true;
    } catch (error) {
        console.error('PDF Export Error:', error);
        showToast('حدث خطأ أثناء تصدير PDF');
        return false;
    }
}

/**
 * Export text content to Word (DOCX)
 * Creates a basic Word document using Blob
 */
function exportToWord(textContent, title = 'SmartEdu Document') {
    try {
        // Clean text from HTML tags
        const cleanText = textContent
            .replace(/<[^>]*>/g, '\n')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\n{3,}/g, '\n\n')
            .trim();

        const date = new Date().toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        // Create Word document using HTML format (universally compatible)
        const htmlContent = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" 
                  xmlns:w="urn:schemas-microsoft-com:office:word" 
                  xmlns="http://www.w3.org/TR/REC-html40">
            <head>
                <meta charset="utf-8">
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        direction: rtl;
                        text-align: right;
                        padding: 20px 40px;
                        color: #1e293b;
                        line-height: 2;
                    }
                    .header {
                        text-align: center;
                        padding: 20px;
                        background: #6366f1;
                        color: white;
                        border-radius: 8px;
                        margin-bottom: 30px;
                    }
                    .header h1 { font-size: 24px; margin: 0; }
                    .header p { font-size: 14px; margin: 5px 0 0; opacity: 0.8; }
                    .date { text-align: center; color: #64748b; font-size: 12px; margin-bottom: 20px; }
                    .content { font-size: 14px; white-space: pre-wrap; }
                    .footer { text-align: center; color: #94a3b8; font-size: 10px; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>SmartEdu</h1>
                    <p>${title}</p>
                </div>
                <div class="date">${date}</div>
                <div class="content">${cleanText}</div>
                <div class="footer">تم الإنشاء بواسطة منصة SmartEdu التعليمية الذكية</div>
            </body>
            </html>
        `;

        const blob = new Blob(['\ufeff', htmlContent], {
            type: 'application/msword'
        });

        const filename = `SmartEdu_${title.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_')}.doc`;

        // Use FileSaver if available, fallback to manual
        if (typeof saveAs !== 'undefined') {
            saveAs(blob, filename);
        } else {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
        }

        return true;
    } catch (error) {
        console.error('Word Export Error:', error);
        showToast('حدث خطأ أثناء تصدير Word');
        return false;
    }
}
