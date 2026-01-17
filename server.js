require('dotenv').config(); // هذا السطر يقرأ ملف الـ .env
const express = require('express');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');

const app = express();
const port = 3000;

// إعدادات السيرفر الأساسية
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 1. مفتاح الـ API الخاص بك
const API_KEY = process.env.GEMINI_API_KEY; 
const genAI = new GoogleGenerativeAI(API_KEY);

// 2. مخزن الجلسات (لحفظ ذاكرة كل مستخدم على حدة)
let sessions = {};

// 3. وظيفة لقراءة بيانات الشركة من ملف info.txt
function getCompanyData() {
    try {
        // قراءة الملف بتنسيق UTF-8 لدعم اللغة العربية
        return fs.readFileSync("info.txt", "utf8");
    } catch (e) {
        console.log("⚠️ تنبيه: لم يتم العثور على ملف info.txt، سيتم استخدام نص افتراضي.");
        return "نحن شركة رائدة في تقديم الحلول التقنية والذكاء الاصطناعي.";
    }
}

// 4. نقطة الاتصال الرئيسية (الدردشة)
app.post('/chat', async (req, res) => {
    const { message, sessionId } = req.body;

    // التحقق من وجود معرف للجلسة، إذا لم يوجد نستخدم معرفاً افتراضياً
    const id = sessionId || "guest_user";

    // إذا كانت الجلسة جديدة، ننشئ لها تاريخ فارغ في الذاكرة
    if (!sessions[id]) {
        sessions[id] = [];
    }

    console.log(`📩 رسالة من [${id}]: ${message}`);

    try {
        // تجهيز موديل Gemini 2.5 (الأكثر استقراراً في حسابك)
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash",
            systemInstruction: `أنت موظف خدمة عملاء محترف وودود جداً. 
            استخدم المعلومات التالية فقط للإجابة على الزبون:
            ---
            ${getCompanyData()}
            ---
            قواعد الرد:
            1. أجب باللغة العربية دائماً وبأسلوب مهذب.
            2. إذا سأل الزبون عن شيء خارج اختصاصك، اطلب منه ترك رقمه للتواصل مع الإدارة.
            3. تذكر سياق الكلام السابق مع الزبون.`
        });

        // بدء المحادثة باستخدام التاريخ الخاص بهذا المستخدم فقط
        const chat = model.startChat({
            history: sessions[id],
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;
        const botText = response.text();

        // تحديث ذاكرة الجلسة (إضافة سؤال المستخدم ورد البوت)
        sessions[id].push({ role: "user", parts: [{ text: message }] });
        sessions[id].push({ role: "model", parts: [{ text: botText }] });

        // الحفاظ على ذاكرة خفيفة (حفظ آخر 10 رسائل فقط)
        if (sessions[id].length > 10) {
            sessions[id] = sessions[id].slice(-10);
        }

        console.log(`✅ الرد على [${id}]: ${botText}`);
        
        // إرسال الرد النهائي للمتصفح
        res.json({ reply: botText });

    } catch (error) {
        console.error("❌ خطأ في النظام:", error.message);
        res.status(500).json({ reply: "عذراً، حدث خطأ فني بسيط. يرجى المحاولة مرة أخرى." });
    }
});

// 5. تشغيل الصفحة الرئيسية
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 6. انطلاق السيرفر
app.listen(port, () => {
    console.log(`
    ==================================================
    🚀 نظام خدمة العملاء الذكي جاهز للعمل!
    👤 دعم تعدد المستخدمين: مُفعل ✅
    🧠 نظام الذاكرة الذكية: مُفعل ✅
    🔗 الرابط: http://localhost:${port}
    ==================================================
    `);
});