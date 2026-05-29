/* ============================================================
   SmartEdu — AI Creative Tools v2.0
   5 أدوات ذكاء اصطناعي إبداعية ومبهرة
   ============================================================ */

// ─── Fallback config (used only if main page vars are unavailable) ───
const CT_GROQ_KEY = 'YOUR_GROQ_API_KEY_HERE';
const CT_GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const CT_GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// ─── Utility: Get lecture text from global scope ───
function getLectureText() {
    // window.currentLectureText is set by Chat_PDF.html inline script
    return (window.currentLectureText && window.currentLectureText.trim())
        ? window.currentLectureText
        : null;
}

function getLectureTitle() {
    return (window.currentLectureTitle && window.currentLectureTitle.trim())
        ? window.currentLectureTitle
        : 'المحاضرة';
}

// ─── Core AI Query — routes to selected model (Gemini / Groq / OpenRouter) ───
async function creativeAIQuery(prompt) {
    // Read current model from parent page globals
    const models = window.AI_MODELS || {};
    const modelKey = window.currentModel || 'groq/llama-3.3-70b';
    const modelInfo = models[modelKey];
    const provider = modelInfo?.provider || 'groq';

    const systemMessage = 'أنت مساعد تعليمي ذكي ومتخصص. أجب دائماً باللغة العربية. عند طلب JSON أرجع JSON صحيحاً فقط.';

    // ─── Gemini ───
    if (provider === 'gemini') {
        const geminiKey = window.GEMINI_API_KEY || '';
        const geminiUrl = window.GEMINI_API_URL || CT_GEMINI_URL;
        const resp = await fetch(`${geminiUrl}?key=${geminiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: systemMessage + '\n\n' + prompt }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 8000, topP: 1 }
            })
        });
        if (!resp.ok) {
            const err = await resp.text();
            console.error('[CreativeTools] Gemini error:', err);
            throw new Error(`Gemini API error: ${resp.status}`);
        }
        const data = await resp.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!content) throw new Error('Empty response from Gemini');
        return content;
    }

    // ─── Groq / OpenRouter (OpenAI-compatible) ───
    const isGroq = provider === 'groq';
    const apiUrl = isGroq
        ? (window.GROQ_API_URL || CT_GROQ_URL)
        : (window.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions');
    const apiKey = isGroq
        ? (window.GROQ_API_KEY || CT_GROQ_KEY)
        : (window.OPENROUTER_API_KEY || '');
    const modelName = isGroq
        ? (modelInfo?.groqModel || 'llama-3.3-70b-versatile')
        : modelKey;

    const resp = await fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            ...(isGroq ? {} : { 'HTTP-Referer': window.location.origin, 'X-Title': 'SmartEdu Creative Tools' })
        },
        body: JSON.stringify({
            model: modelName,
            messages: [
                { role: 'system', content: systemMessage },
                { role: 'user', content: prompt }
            ],
            max_tokens: 8000,
            temperature: 0.7,
            stream: false
        })
    });

    if (!resp.ok) {
        const err = await resp.text();
        console.error('[CreativeTools] API error:', err);
        throw new Error(`API error: ${resp.status}`);
    }

    const data = await resp.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty response from AI model');
    return content;
}


// ─── Toast helper ───
function ctShowToast(msg) {
    if (typeof showToast === 'function') { showToast(msg); return; }
    const t = document.createElement('div');
    t.style.cssText = 'position:fixed;bottom:30px;left:50%;transform:translateX(-50%);background:#6366f1;color:#fff;padding:12px 24px;border-radius:14px;z-index:99999;font-size:15px;box-shadow:0 8px 30px rgba(99,102,241,.4);';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
}

// ─── JSON parser — tolerant of markdown fences ───
function safeParseJSON(text) {
    if (!text) return null;
    // Strip markdown fences
    let clean = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    // Find first [ or {
    const start = clean.search(/[\[{]/);
    if (start > 0) clean = clean.slice(start);
    // Find last ] or }
    const last = Math.max(clean.lastIndexOf(']'), clean.lastIndexOf('}'));
    if (last !== -1) clean = clean.slice(0, last + 1);
    try { return JSON.parse(clean); } catch { return null; }
}

/* ================================================================
   1. 🧬 محلل الفهم الحقيقي (Deep Understanding Analyzer)
   ================================================================ */
let duaState = {
    questions: [],
    answers: [],
    currentQ: 0,
    difficulty: 1,
    score: 0,
    total: 5
};

document.getElementById('deepUnderstandBtn')?.addEventListener('click', openDeepUnderstand);

async function openDeepUnderstand() {
    const lec = getLectureText();
    if (!lec) { ctShowToast('⚠️ يرجى تحميل محاضرة أولاً'); return; }
    const modal = document.getElementById('deepUnderstandModal');
    modal.classList.add('active');
    const content = document.getElementById('deepUnderstandContent');
    content.innerHTML = `
        <div class="dua-loading">
            <div class="dua-brain">
                <div class="brain-pulse"></div>
                <i class="fas fa-brain"></i>
            </div>
            <p class="dua-loading-text">الذكاء الاصطناعي يحلل مستوى المعرفة المطلوب...</p>
        </div>`;

    const prompt = `أنت مدرس خبير متخصص. بناءً على محتوى المحاضرة التالية، اصنع 5 أسئلة سوكراطية تدريجية (من سهل إلى صعب جداً) لقياس الفهم الحقيقي — وليس الحفظ.

محتوى المحاضرة:
${lec.substring(0, 8000)}

أرجع JSON فقط بهذا الشكل:
\`\`\`json
[
  {"q": "السؤال 1 (سهل جداً)", "level": 1, "hint": "تلميح قصير", "idealAnswer": "الإجابة المثالية"},
  {"q": "السؤال 2 (سهل)", "level": 2, "hint": "تلميح قصير", "idealAnswer": "الإجابة المثالية"},
  {"q": "السؤال 3 (متوسط)", "level": 3, "hint": "تلميح قصير", "idealAnswer": "الإجابة المثالية"},
  {"q": "السؤال 4 (صعب)", "level": 4, "hint": "تلميح قصير", "idealAnswer": "الإجابة المثالية"},
  {"q": "السؤال 5 (صعب جداً/تطبيقي)", "level": 5, "hint": "تلميح قصير", "idealAnswer": "الإجابة المثالية"}
]
\`\`\``;

    try {
        const raw = await creativeAIQuery(prompt);
        const questions = safeParseJSON(raw);
        if (!questions || !Array.isArray(questions)) throw new Error('Invalid JSON');
        duaState = { questions, answers: [], currentQ: 0, difficulty: 1, score: 0, total: questions.length };
        renderDuaQuestion(content);
    } catch (e) {
        content.innerHTML = `<div class="ct-error"><i class="fas fa-exclamation-triangle"></i><p>حدث خطأ في إنشاء الأسئلة. حاول مرة أخرى.</p></div>`;
    }
}

function renderDuaQuestion(container) {
    const { questions, currentQ } = duaState;
    if (currentQ >= questions.length) { renderDuaResult(container); return; }
    const q = questions[currentQ];
    const levels = ['', '🟢 سهل جداً', '🟡 سهل', '🟠 متوسط', '🔴 صعب', '🔥 تطبيقي عميق'];
    const brainFill = ((currentQ / questions.length) * 100).toFixed(0);
    container.innerHTML = `
        <div class="dua-wrapper">
            <div class="dua-progress-section">
                <div class="dua-brain-meter">
                    <svg viewBox="0 0 120 120" class="brain-svg">
                        <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(99,102,241,0.15)" stroke-width="10"/>
                        <circle cx="60" cy="60" r="54" fill="none"
                            stroke="url(#brainGrad)" stroke-width="10"
                            stroke-dasharray="${(brainFill / 100) * 339} 339"
                            stroke-dashoffset="0" stroke-linecap="round"
                            style="transform:rotate(-90deg);transform-origin:center;transition:stroke-dasharray 1s ease"/>
                        <defs>
                            <linearGradient id="brainGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stop-color="#6366f1"/>
                                <stop offset="100%" stop-color="#8b5cf6"/>
                            </linearGradient>
                        </defs>
                        <text x="60" y="55" text-anchor="middle" fill="#e2e8f0" font-size="18" font-weight="800">${brainFill}%</text>
                        <text x="60" y="72" text-anchor="middle" fill="#94a3b8" font-size="9">فهم</text>
                    </svg>
                </div>
                <div class="dua-progress-info">
                    <span class="dua-level-badge level-${q.level}">${levels[q.level]}</span>
                    <span class="dua-counter">سؤال ${currentQ + 1} من ${duaState.total}</span>
                </div>
            </div>
            <div class="dua-question-card">
                <div class="dua-q-icon"><i class="fas fa-question"></i></div>
                <p class="dua-question-text">${q.q}</p>
            </div>
            <div class="dua-hint-toggle" id="duaHintToggle">
                <i class="fas fa-lightbulb"></i> عرض تلميح
            </div>
            <div class="dua-hint-box hidden" id="duaHintBox">💡 ${q.hint}</div>
            <textarea class="dua-answer-input" id="duaAnswerInput" placeholder="اكتب إجابتك هنا بصدق وتفكير عميق..." rows="4"></textarea>
            <div class="dua-actions">
                <button class="dua-submit-btn" id="duaSubmitBtn">
                    <i class="fas fa-check"></i> تحقق من إجابتي
                </button>
            </div>
            <div class="dua-feedback hidden" id="duaFeedback"></div>
        </div>`;

    document.getElementById('duaHintToggle').addEventListener('click', () => {
        document.getElementById('duaHintBox').classList.toggle('hidden');
    });
    document.getElementById('duaSubmitBtn').addEventListener('click', () => evaluateDuaAnswer(container, q));
}

async function evaluateDuaAnswer(container, q) {
    const answer = document.getElementById('duaAnswerInput').value.trim();
    if (!answer) { ctShowToast('يرجى كتابة إجابة أولاً'); return; }
    const btn = document.getElementById('duaSubmitBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التقييم...';

    const evalPrompt = `قيّم هذه الإجابة على سؤال من محاضرة جامعية:

السؤال: ${q.q}
الإجابة النموذجية: ${q.idealAnswer}
إجابة الطالب: ${answer}

أعط تقييماً من 0 إلى 100 وتغذية راجعة قصيرة ومشجعة. أرجع JSON فقط:
\`\`\`json
{"score": 75, "feedback": "إجابة جيدة! ...", "correct": true}
\`\`\``;

    try {
        const raw = await creativeAIQuery(evalPrompt);
        const result = safeParseJSON(raw) || { score: 60, feedback: 'إجابة معقولة، تحقق من الإجابة المثالية.', correct: false };
        duaState.score += result.score;
        duaState.answers.push({ question: q.q, answer, score: result.score, feedback: result.feedback, ideal: q.idealAnswer });
        const feedback = document.getElementById('duaFeedback');
        feedback.className = `dua-feedback ${result.score >= 60 ? 'feedback-good' : 'feedback-needs-work'}`;
        feedback.innerHTML = `
            <div class="dua-score-badge">${result.score}%</div>
            <p>${result.feedback}</p>
            <div class="dua-ideal"><strong>الإجابة المثالية:</strong> ${q.idealAnswer}</div>
            <button class="dua-next-btn" id="duaNextBtn">
                ${duaState.currentQ + 1 < duaState.total ? 'السؤال التالي <i class="fas fa-arrow-left"></i>' : 'عرض تقرير الفهم <i class="fas fa-chart-bar"></i>'}
            </button>`;
        feedback.classList.remove('hidden');
        document.getElementById('duaNextBtn').addEventListener('click', () => {
            duaState.currentQ++;
            renderDuaQuestion(container);
        });
    } catch {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check"></i> تحقق من إجابتي';
        ctShowToast('⚠️ فشل التقييم، حاول مرة أخرى');
    }
}

function renderDuaResult(container) {
    const { answers, score, total } = duaState;
    const avg = Math.round(score / total);
    const emoji = avg >= 80 ? '🧠🔥' : avg >= 60 ? '🧠✨' : avg >= 40 ? '🤔' : '📚';
    const label = avg >= 80 ? 'فهم عميق ممتاز!' : avg >= 60 ? 'فهم جيد — استمر!' : avg >= 40 ? 'فهم أساسي — تحتاج مراجعة' : 'تحتاج دراسة أعمق';
    const neurons = Math.max(3, Math.floor(avg / 10));

    container.innerHTML = `
        <div class="dua-result">
            <div class="dua-result-brain">
                ${Array.from({ length: 10 }, (_, i) => `<div class="neuron ${i < neurons ? 'active' : ''}" style="animation-delay:${i * 0.1}s"></div>`).join('')}
            </div>
            <div class="dua-result-score">${avg}%</div>
            <div class="dua-result-emoji">${emoji}</div>
            <div class="dua-result-label">${label}</div>
            <div class="dua-brain-map">
                ${answers.map((a, i) => `
                    <div class="dua-answer-review">
                        <div class="dar-header">
                            <span class="dar-num">س${i + 1}</span>
                            <span class="dar-score" style="color:${a.score >= 60 ? '#10b981' : '#f87171'}">${a.score}%</span>
                        </div>
                        <p class="dar-q">${a.question}</p>
                        <p class="dar-feedback">${a.feedback}</p>
                    </div>`).join('')}
            </div>
            <button class="dua-restart-btn" id="duaRestartBtn">
                <i class="fas fa-redo"></i> إعادة التقييم
            </button>
        </div>`;
    document.getElementById('duaRestartBtn').addEventListener('click', () => openDeepUnderstand());
}

document.getElementById('closeDeepUnderstandModal')?.addEventListener('click', () => {
    document.getElementById('deepUnderstandModal').classList.remove('active');
});

/* ================================================================
   2. 🎙️ مدرّس AI صوتي تفاعلي (AI Voice Teacher)
   ================================================================ */
let voiceTeacher = {
    speaking: false,
    utterance: null,
    synth: window.speechSynthesis,
    recognition: null,
    explaining: false
};

document.getElementById('voiceTeacherBtn')?.addEventListener('click', openVoiceTeacher);

async function openVoiceTeacher() {
    const lec = getLectureText();
    if (!lec) { ctShowToast('⚠️ يرجى تحميل محاضرة أولاً'); return; }
    const modal = document.getElementById('voiceTeacherModal');
    modal.classList.add('active');
}

// ─── Voice Teacher: Start Explanation ───
document.getElementById('vtStartBtn')?.addEventListener('click', async () => {
    const lec = getLectureText();
    if (!lec) return;
    const content = document.getElementById('vtContent');
    content.innerHTML = '<div class="vt-loading"><div class="spinner-dots"><span></span><span></span><span></span></div><p>يُحضّر المدرس الشرح...</p></div>';
    document.getElementById('vtOverlay').style.display = 'flex';

    const prompt = `اشرح المحاضرة التالية شرحاً صوتياً واضحاً ومباشراً بالعربية، كأنك تتحدث مع طالب. استخدم أسلوباً محادثاً وودياً. قسّم الشرح إلى 5 نقاط رئيسية فقط، كل نقطة جملة أو جملتان. لا تستخدم رموز أو علامات خاصة.

المحاضرة: ${lec.substring(0, 6000)}

أرجع النص مباشرة بدون مقدمة.`;

    try {
        const explanation = await creativeAIQuery(prompt);
        const cleanText = explanation.replace(/[*#\[\]`]/g, '').replace(/\n+/g, ' ');
        const vtText = document.getElementById('vtText');
        if (vtText) vtText.textContent = cleanText.substring(0, 800);
        document.getElementById('vtOverlay').style.display = 'none';
        startVoiceSpeaking(cleanText, document.getElementById('vtAvatarWave'));
        document.getElementById('vtScriptBox')?.classList.remove('hidden');
        if (vtText) vtText.textContent = cleanText;
    } catch {
        document.getElementById('vtOverlay').style.display = 'none';
        ctShowToast('⚠️ فشل تحضير الشرح');
    }
});

function startVoiceSpeaking(text, waveEl) {
    if (!('speechSynthesis' in window)) { ctShowToast('متصفحك لا يدعم التحدث الصوتي'); return; }
    voiceTeacher.synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text.substring(0, 3000));
    utterance.lang = 'ar-SA';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    // Try to use an Arabic voice
    const voices = voiceTeacher.synth.getVoices();
    const arVoice = voices.find(v => v.lang.startsWith('ar'));
    if (arVoice) utterance.voice = arVoice;

    utterance.onstart = () => {
        voiceTeacher.speaking = true;
        waveEl?.classList.add('speaking');
        document.getElementById('vtPauseBtn')?.classList.remove('hidden');
        document.getElementById('vtStartBtn')?.classList.add('hidden');
    };
    utterance.onend = () => {
        voiceTeacher.speaking = false;
        waveEl?.classList.remove('speaking');
        document.getElementById('vtPauseBtn')?.classList.add('hidden');
        document.getElementById('vtStartBtn')?.classList.remove('hidden');
        document.getElementById('vtStartBtn').innerHTML = '<i class="fas fa-redo"></i> إعادة الشرح';
    };
    voiceTeacher.utterance = utterance;
    voiceTeacher.synth.speak(utterance);
}

document.getElementById('vtPauseBtn')?.addEventListener('click', () => {
    if (voiceTeacher.synth.paused) {
        voiceTeacher.synth.resume();
        document.getElementById('vtPauseBtn').innerHTML = '<i class="fas fa-pause"></i> إيقاف مؤقت';
    } else {
        voiceTeacher.synth.pause();
        document.getElementById('vtPauseBtn').innerHTML = '<i class="fas fa-play"></i> استئناف';
    }
});

document.getElementById('vtStopBtn')?.addEventListener('click', () => {
    voiceTeacher.synth.cancel();
    voiceTeacher.speaking = false;
    document.getElementById('vtAvatarWave')?.classList.remove('speaking');
    document.getElementById('vtPauseBtn')?.classList.add('hidden');
    document.getElementById('vtStartBtn')?.classList.remove('hidden');
});

// ─── Student Asks a Question via Voice / Text ───
document.getElementById('vtAskBtn')?.addEventListener('click', async () => {
    const input = document.getElementById('vtStudentInput');
    const question = input?.value?.trim();
    if (!question) { ctShowToast('اكتب سؤالك أولاً'); return; }
    input.value = '';
    voiceTeacher.synth.cancel();
    document.getElementById('vtAvatarWave')?.classList.remove('speaking');

    const lec = getLectureText();
    const answerPrompt = `أنت مدرس ودود. أجب على سؤال الطالب بناءً على المحاضرة بأسلوب محادثة مباشرة وبسيطة. سؤاله هو: "${question}"\n\nمن المحاضرة:\n${lec?.substring(0, 5000) || ''}`;
    const chatEl = document.getElementById('vtChat');
    if (chatEl) {
        chatEl.innerHTML += `<div class="vt-chat-msg user"><i class="fas fa-user"></i><span>${question}</span></div>
            <div class="vt-chat-msg ai" id="vtAiReply"><i class="fas fa-robot"></i><span><i class="fas fa-spinner fa-spin"></i></span></div>`;
        chatEl.scrollTop = chatEl.scrollHeight;
    }
    try {
        const answer = await creativeAIQuery(answerPrompt);
        const cleanAnswer = answer.replace(/[*#\[\]`]/g, '').replace(/\n+/g, ' ');
        const replyEl = document.getElementById('vtAiReply');
        if (replyEl) replyEl.querySelector('span').textContent = cleanAnswer;
        if (chatEl) chatEl.scrollTop = chatEl.scrollHeight;
        startVoiceSpeaking(cleanAnswer, document.getElementById('vtAvatarWave'));
    } catch { ctShowToast('⚠️ فشل الحصول على إجابة'); }
});

document.getElementById('closeVoiceTeacherModal')?.addEventListener('click', () => {
    voiceTeacher.synth.cancel();
    document.getElementById('voiceTeacherModal').classList.remove('active');
});

/* ================================================================
   3. 🔮 توقّع أسئلة الامتحان (Exam Oracle)
   ================================================================ */
document.getElementById('examOracleBtn')?.addEventListener('click', openExamOracle);

async function openExamOracle() {
    const lec = getLectureText();
    if (!lec) { ctShowToast('⚠️ يرجى تحميل محاضرة أولاً'); return; }
    const modal = document.getElementById('examOracleModal');
    modal.classList.add('active');
    const content = document.getElementById('examOracleContent');

    content.innerHTML = `
        <div class="eo-crystal-loading">
            <div class="eo-crystal">
                <div class="crystal-inner">
                    <div class="crystal-glow"></div>
                    <i class="fas fa-eye"></i>
                </div>
                <div class="crystal-ring r1"></div>
                <div class="crystal-ring r2"></div>
                <div class="crystal-ring r3"></div>
            </div>
            <p class="eo-loading-text">الكرة الكريستالية تحلل المحاضرة وتتوقع أسئلة الامتحان...</p>
        </div>`;

    const prompt = `أنت خبير في توقع أسئلة الامتحانات الجامعية. حلل هذه المحاضرة وتوقع أهم 8 أسئلة محتملة في الامتحان مع نسبة احتمال لكل سؤال.

محتوى المحاضرة:
${lec.substring(0, 9000)}

أرجع JSON فقط:
\`\`\`json
[
  {
    "question": "السؤال المتوقع",
    "probability": 90,
    "type": "نظري",
    "importance": "عالية جداً",
    "idealAnswer": "ملخص الإجابة النموذجية في 2-3 جمل"
  }
]
\`\`\`
الـ type يكون: نظري أو تطبيقي أو مقارنة أو تعريف
الـ importance يكون: عالية جداً أو عالية أو متوسطة`;

    try {
        const raw = await creativeAIQuery(prompt);
        const questions = safeParseJSON(raw);
        if (!questions || !Array.isArray(questions)) throw new Error('Invalid');
        renderExamOracle(content, questions);
    } catch {
        content.innerHTML = `<div class="ct-error"><i class="fas fa-exclamation-triangle"></i><p>تعذّر توقع الأسئلة. حاول مرة أخرى.</p></div>`;
    }
}

function renderExamOracle(container, questions) {
    const sorted = [...questions].sort((a, b) => b.probability - a.probability);
    const typeIcons = { 'نظري': 'fa-book', 'تطبيقي': 'fa-code', 'مقارنة': 'fa-balance-scale', 'تعريف': 'fa-tag' };

    container.innerHTML = `
        <div class="eo-header">
            <div class="eo-crystal-mini">
                <i class="fas fa-gem"></i>
            </div>
            <div>
                <h3 class="eo-title">توقعات الامتحان</h3>
                <p class="eo-subtitle">${sorted.length} سؤال متوقع — مرتبة حسب الأهمية</p>
            </div>
        </div>
        <div class="eo-questions-list">
            ${sorted.map((q, i) => `
                <div class="eo-question-card" style="animation-delay:${i * 0.1}s">
                    <div class="eo-q-header">
                        <div class="eo-q-rank">#${i + 1}</div>
                        <div class="eo-q-meta">
                            <span class="eo-type-badge"><i class="fas ${typeIcons[q.type] || 'fa-question'}"></i> ${q.type}</span>
                            <span class="eo-importance imp-${q.importance === 'عالية جداً' ? 'high' : q.importance === 'عالية' ? 'med' : 'low'}">${q.importance}</span>
                        </div>
                        <div class="eo-prob-ring">
                            <svg viewBox="0 0 60 60" class="eo-prob-svg">
                                <circle cx="30" cy="30" r="26" fill="none" stroke="rgba(99,102,241,0.2)" stroke-width="6"/>
                                <circle cx="30" cy="30" r="26" fill="none"
                                    stroke="${q.probability >= 80 ? '#10b981' : q.probability >= 60 ? '#f59e0b' : '#6366f1'}"
                                    stroke-width="6" stroke-linecap="round"
                                    stroke-dasharray="${(q.probability / 100) * 163.4} 163.4"
                                    stroke-dashoffset="0"
                                    style="transform:rotate(-90deg);transform-origin:center"/>
                            </svg>
                            <span class="eo-prob-text">${q.probability}%</span>
                        </div>
                    </div>
                    <p class="eo-q-text">${q.question}</p>
                    <details class="eo-answer-details">
                        <summary><i class="fas fa-key"></i> الإجابة النموذجية</summary>
                        <div class="eo-answer-content">${q.idealAnswer}</div>
                    </details>
                </div>`).join('')}
        </div>
        <div class="eo-export-bar">
            <button class="eo-export-btn" id="eoExportPdf"><i class="fas fa-file-pdf"></i> تصدير PDF</button>
            <button class="eo-export-btn" id="eoExportWord"><i class="fas fa-file-word"></i> تصدير Word</button>
        </div>`;

    document.getElementById('eoExportPdf')?.addEventListener('click', () => {
        const text = sorted.map((q, i) => `${i + 1}. ${q.question}\n   احتمالية: ${q.probability}%\n   إجابة: ${q.idealAnswer}\n`).join('\n');
        if (typeof exportToPDF === 'function') exportToPDF(text, 'أسئلة الامتحان المتوقعة');
        else ctShowToast('📄 جاري التصدير...');
    });
    document.getElementById('eoExportWord')?.addEventListener('click', () => {
        const text = sorted.map((q, i) => `${i + 1}. ${q.question}\nالاحتمالية: ${q.probability}%\nالإجابة: ${q.idealAnswer}\n\n`).join('');
        if (typeof exportToWord === 'function') exportToWord(text, 'أسئلة الامتحان المتوقعة');
        else ctShowToast('📝 جاري التصدير...');
    });
}

document.getElementById('closeExamOracleModal')?.addEventListener('click', () => {
    document.getElementById('examOracleModal').classList.remove('active');
});

/* ================================================================
   4. 🧩 بانٍ المعرفة التراكمية (Knowledge Builder)
   ================================================================ */
document.getElementById('knowledgeBuilderBtn')?.addEventListener('click', openKnowledgeBuilder);

async function openKnowledgeBuilder() {
    const lec = getLectureText();
    if (!lec) { ctShowToast('⚠️ يرجى تحميل محاضرة أولاً'); return; }
    const modal = document.getElementById('knowledgeBuilderModal');
    modal.classList.add('active');
    const content = document.getElementById('knowledgeBuilderContent');

    content.innerHTML = `
        <div class="kb-loading">
            <div class="kb-network-anim">
                ${Array.from({ length: 8 }, (_, i) => `<div class="kb-node-anim" style="animation-delay:${i * 0.2}s"></div>`).join('')}
            </div>
            <p>بانٍ المعرفة يحلل المفاهيم ويبني شبكتك المعرفية...</p>
        </div>`;

    const prompt = `حلل هذه المحاضرة واستخرج الشبكة المعرفية للمفاهيم الأساسية فيها. حدد الروابط بين المفاهيم وقوة هذه الروابط.

المحاضرة: ${lec.substring(0, 8000)}

أرجع JSON فقط:
\`\`\`json
{
  "centralConcept": "المفهوم الجوهري للمحاضرة",
  "nodes": [
    {"id": "n1", "label": "مفهوم 1", "type": "core", "description": "وصف قصير", "mastery": 80},
    {"id": "n2", "label": "مفهوم 2", "type": "supporting", "description": "وصف قصير", "mastery": 60},
    {"id": "n3", "label": "مفهوم 3", "type": "application", "description": "وصف قصير", "mastery": 40}
  ],
  "edges": [
    {"from": "n1", "to": "n2", "label": "يؤدي إلى", "strength": 0.9},
    {"from": "n1", "to": "n3", "label": "يُطبَّق في", "strength": 0.7}
  ],
  "insights": ["رؤية 1", "رؤية 2", "رؤية 3"],
  "studyPath": ["الخطوة 1", "الخطوة 2", "الخطوة 3"]
}
\`\`\`
الـ type: core أو supporting أو application أو prerequisite`;

    try {
        const raw = await creativeAIQuery(prompt);
        const data = safeParseJSON(raw);
        if (!data) throw new Error('Invalid');
        renderKnowledgeBuilder(content, data);
    } catch {
        content.innerHTML = `<div class="ct-error"><i class="fas fa-exclamation-triangle"></i><p>تعذّر بناء الشبكة المعرفية. حاول مرة أخرى.</p></div>`;
    }
}

function renderKnowledgeBuilder(container, data) {
    const typeColors = { core: '#8b5cf6', supporting: '#6366f1', application: '#10b981', prerequisite: '#f59e0b' };
    const typeLabels = { core: 'أساسي', supporting: 'داعم', application: 'تطبيقي', prerequisite: 'متطلب سابق' };

    container.innerHTML = `
        <div class="kb-wrapper">
            <div class="kb-central">
                <div class="kb-central-node">
                    <div class="kb-central-glow"></div>
                    <i class="fas fa-star"></i>
                    <span>${data.centralConcept}</span>
                </div>
            </div>
            <div class="kb-nodes-grid">
                ${(data.nodes || []).map(node => `
                    <div class="kb-node-card" style="--node-color: ${typeColors[node.type] || '#6366f1'}">
                        <div class="kb-node-header">
                            <span class="kb-node-type">${typeLabels[node.type] || node.type}</span>
                            <div class="kb-mastery-bar">
                                <div class="kb-mastery-fill" style="width:${node.mastery || 50}%"></div>
                            </div>
                        </div>
                        <h4 class="kb-node-label">${node.label}</h4>
                        <p class="kb-node-desc">${node.description}</p>
                    </div>`).join('')}
            </div>
            <div class="kb-connections">
                <h4><i class="fas fa-link"></i> الروابط بين المفاهيم</h4>
                <div class="kb-edges-list">
                    ${(data.edges || []).map(e => {
        const fromNode = (data.nodes || []).find(n => n.id === e.from);
        const toNode = (data.nodes || []).find(n => n.id === e.to);
        return `<div class="kb-edge-item">
                            <span class="kb-edge-from">${fromNode?.label || e.from}</span>
                            <span class="kb-edge-label"><i class="fas fa-arrow-left"></i> ${e.label}</span>
                            <span class="kb-edge-to">${toNode?.label || e.to}</span>
                            <div class="kb-edge-strength" style="width:${(e.strength || 0.5) * 100}%"></div>
                        </div>`;
    }).join('')}
                </div>
            </div>
            <div class="kb-insights">
                <h4><i class="fas fa-eye"></i> رؤى ذكية</h4>
                ${(data.insights || []).map((ins, i) => `
                    <div class="kb-insight-item" style="animation-delay:${i * 0.15}s">
                        <span class="kb-insight-num">${i + 1}</span>
                        <p>${ins}</p>
                    </div>`).join('')}
            </div>
            <div class="kb-study-path">
                <h4><i class="fas fa-route"></i> مسار الدراسة المُقترح</h4>
                <div class="kb-path-steps">
                    ${(data.studyPath || []).map((step, i) => `
                        <div class="kb-path-step" style="animation-delay:${i * 0.1}s">
                            <div class="kb-step-num">${i + 1}</div>
                            <p>${step}</p>
                        </div>`).join('')}
                </div>
            </div>
        </div>`;
}

document.getElementById('closeKnowledgeBuilderModal')?.addEventListener('click', () => {
    document.getElementById('knowledgeBuilderModal').classList.remove('active');
});

/* ================================================================
   5. 📊 مولّد المحتوى المرئي (Content Visualizer AI)
   ================================================================ */
document.getElementById('contentVisualizerBtn')?.addEventListener('click', openContentVisualizer);

function openContentVisualizer() {
    const lec = getLectureText();
    if (!lec) { ctShowToast('⚠️ يرجى تحميل محاضرة أولاً'); return; }
    document.getElementById('contentVisualizerModal').classList.add('active');
    renderCvHome();
}

function renderCvHome() {
    const content = document.getElementById('contentVisualizerContent');
    content.innerHTML = `
        <div class="cv-home">
            <p class="cv-intro">اختر نوع المحتوى المرئي الذي تريد توليده من المحاضرة:</p>
            <div class="cv-options-grid">
                <button class="cv-option-btn" id="cvTimeline">
                    <div class="cv-opt-icon" style="--c:#6366f1"><i class="fas fa-stream"></i></div>
                    <h4>خط زمني</h4>
                    <p>ترتيب الأحداث والمفاهيم زمنياً</p>
                </button>
                <button class="cv-option-btn" id="cvComparison">
                    <div class="cv-opt-icon" style="--c:#06b6d4"><i class="fas fa-columns"></i></div>
                    <h4>جدول مقارنة</h4>
                    <p>مقارنة المفاهيم والأنظمة</p>
                </button>
                <button class="cv-option-btn" id="cvFlowchart">
                    <div class="cv-opt-icon" style="--c:#8b5cf6"><i class="fas fa-project-diagram"></i></div>
                    <h4>مخطط انسيابي</h4>
                    <p>العمليات خطوة بخطوة</p>
                </button>
                <button class="cv-option-btn" id="cvKeyFacts">
                    <div class="cv-opt-icon" style="--c:#f59e0b"><i class="fas fa-fire"></i></div>
                    <h4>الحقائق الأساسية</h4>
                    <p>بطاقات المعلومات المهمة</p>
                </button>
            </div>
        </div>`;

    document.getElementById('cvTimeline')?.addEventListener('click', () => generateCV('timeline'));
    document.getElementById('cvComparison')?.addEventListener('click', () => generateCV('comparison'));
    document.getElementById('cvFlowchart')?.addEventListener('click', () => generateCV('flowchart'));
    document.getElementById('cvKeyFacts')?.addEventListener('click', () => generateCV('keyfacts'));
}

async function generateCV(type) {
    const lec = getLectureText();
    const content = document.getElementById('contentVisualizerContent');
    content.innerHTML = `<div class="cv-generating">
        <div class="cv-gen-icon"><i class="fas fa-magic"></i></div>
        <p>جاري توليد المحتوى المرئي...</p>
        <div class="cv-gen-progress"><div class="cv-gen-bar"></div></div>
    </div>`;

    const prompts = {
        timeline: `استخرج من المحاضرة التالية تسلسلاً زمنياً أو تدريجياً للمفاهيم أو الأحداث. أرجع JSON:\n\`\`\`json\n{"title":"عنوان الخط الزمني","items":[{"date":"التاريخ أو المرحلة","event":"الحدث أو المفهوم","detail":"تفصيل قصير","color":"#6366f1"}]}\n\`\`\`\nالمحاضرة:\n${lec?.substring(0, 7000)}`,
        comparison: `استخرج من المحاضرة مقارنة بين مفهومين أو نظامين رئيسيين. أرجع JSON:\n\`\`\`json\n{"title":"عنوان المقارنة","entityA":"الكيان الأول","entityB":"الكيان الثاني","criteria":[{"name":"معيار المقارنة","valueA":"قيمة الأول","valueB":"قيمة الثاني"}]}\n\`\`\`\nالمحاضرة:\n${lec?.substring(0, 7000)}`,
        flowchart: `استخرج من المحاضرة العملية أو الخطوات الرئيسية كمخطط انسيابي. أرجع JSON:\n\`\`\`json\n{"title":"عنوان العملية","steps":[{"id":1,"label":"الخطوة","description":"تفصيل","type":"process","next":[2]}]}\n\`\`\`\nنوع الخطوة: process أو decision أو start أو end\nالمحاضرة:\n${lec?.substring(0, 7000)}`,
        keyfacts: `استخرج من المحاضرة أهم 8 حقائق وأرقام ومعلومات جوهرية. أرجع JSON:\n\`\`\`json\n{"title":"عنوان","facts":[{"icon":"🔑","fact":"الحقيقة","detail":"تفصيل","color":"#6366f1"}]}\n\`\`\`\nالمحاضرة:\n${lec?.substring(0, 7000)}`
    };

    try {
        const raw = await creativeAIQuery(prompts[type]);
        const data = safeParseJSON(raw);
        if (!data) throw new Error('Invalid');
        switch (type) {
            case 'timeline': renderCvTimeline(content, data); break;
            case 'comparison': renderCvComparison(content, data); break;
            case 'flowchart': renderCvFlowchart(content, data); break;
            case 'keyfacts': renderCvKeyFacts(content, data); break;
        }
    } catch {
        content.innerHTML = `<div class="ct-error"><i class="fas fa-exclamation-triangle"></i>
            <p>تعذّر توليد المحتوى. حاول مرة أخرى.</p>
            <button class="dua-restart-btn" onclick="renderCvHome()">← عودة للخيارات</button></div>`;
    }
}

function renderCvTimeline(container, data) {
    container.innerHTML = `
        <div class="cv-result-header">
            <button class="cv-back-btn" onclick="renderCvHome()"><i class="fas fa-arrow-right"></i> خيارات أخرى</button>
            <h3>${data.title || 'الخط الزمني'}</h3>
        </div>
        <div class="cv-timeline">
            ${(data.items || []).map((item, i) => `
                <div class="cv-tl-item" style="animation-delay:${i * 0.12}s">
                    <div class="cv-tl-dot" style="background:${item.color || '#6366f1'}"></div>
                    <div class="cv-tl-line"></div>
                    <div class="cv-tl-content">
                        <div class="cv-tl-date">${item.date}</div>
                        <h4 class="cv-tl-event">${item.event}</h4>
                        <p class="cv-tl-detail">${item.detail}</p>
                    </div>
                </div>`).join('')}
        </div>`;
}

function renderCvComparison(container, data) {
    container.innerHTML = `
        <div class="cv-result-header">
            <button class="cv-back-btn" onclick="renderCvHome()"><i class="fas fa-arrow-right"></i> خيارات أخرى</button>
            <h3>${data.title || 'جدول المقارنة'}</h3>
        </div>
        <div class="cv-comparison-table">
            <div class="cv-cmp-header">
                <div class="cv-cmp-criterion">المعيار</div>
                <div class="cv-cmp-a"><i class="fas fa-circle" style="color:#6366f1"></i> ${data.entityA}</div>
                <div class="cv-cmp-b"><i class="fas fa-circle" style="color:#06b6d4"></i> ${data.entityB}</div>
            </div>
            ${(data.criteria || []).map((c, i) => `
                <div class="cv-cmp-row" style="animation-delay:${i * 0.08}s">
                    <div class="cv-cmp-criterion">${c.name}</div>
                    <div class="cv-cmp-a">${c.valueA}</div>
                    <div class="cv-cmp-b">${c.valueB}</div>
                </div>`).join('')}
        </div>`;
}

function renderCvFlowchart(container, data) {
    const typeIcons = { start: 'fa-play-circle', end: 'fa-stop-circle', decision: 'fa-question-circle', process: 'fa-cog' };
    container.innerHTML = `
        <div class="cv-result-header">
            <button class="cv-back-btn" onclick="renderCvHome()"><i class="fas fa-arrow-right"></i> خيارات أخرى</button>
            <h3>${data.title || 'المخطط الانسيابي'}</h3>
        </div>
        <div class="cv-flowchart">
            ${(data.steps || []).map((step, i) => `
                <div class="cv-fc-step type-${step.type}" style="animation-delay:${i * 0.12}s">
                    <div class="cv-fc-icon"><i class="fas ${typeIcons[step.type] || 'fa-circle'}"></i></div>
                    <div class="cv-fc-content">
                        <h4>${step.label}</h4>
                        <p>${step.description}</p>
                    </div>
                </div>
                ${(step.next && step.next.length && i < (data.steps.length - 1)) ? '<div class="cv-fc-arrow"><i class="fas fa-chevron-down"></i></div>' : ''}`).join('')}
        </div>`;
}

function renderCvKeyFacts(container, data) {
    container.innerHTML = `
        <div class="cv-result-header">
            <button class="cv-back-btn" onclick="renderCvHome()"><i class="fas fa-arrow-right"></i> خيارات أخرى</button>
            <h3>${data.title || 'الحقائق الأساسية'}</h3>
        </div>
        <div class="cv-keyfacts-grid">
            ${(data.facts || []).map((f, i) => `
                <div class="cv-fact-card" style="--fc:${f.color || '#6366f1'};animation-delay:${i * 0.1}s">
                    <div class="cv-fact-icon">${f.icon}</div>
                    <h4 class="cv-fact-text">${f.fact}</h4>
                    <p class="cv-fact-detail">${f.detail}</p>
                </div>`).join('')}
        </div>`;
}

document.getElementById('closeContentVisualizerModal')?.addEventListener('click', () => {
    document.getElementById('contentVisualizerModal').classList.remove('active');
});

// ─── Close all modals on overlay click ───
['deepUnderstandModal', 'voiceTeacherModal', 'examOracleModal', 'knowledgeBuilderModal', 'contentVisualizerModal'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
        if (e.target === el) el.classList.remove('active');
    });
});

console.log('✅ SmartEdu AI Creative Tools v2.0 loaded');
