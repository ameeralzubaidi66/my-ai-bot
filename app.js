const { GoogleGenerativeAI } = require("@google/generative-ai");
const readline = require("readline");
const fs = require("fs"); // مكتبة قراءة الملفات

const genAI = new GoogleGenerativeAI("AIzaSyCZG7j9KiwA66ieFzxFu3h3vDV8aAiPAZY");

// 1. قراءة محتوى ملف info.txt
// سنقوم بقراءة النص وتحويله لسلسلة نصية (string)
const companyData = fs.readFileSync("info.txt", "utf8");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function startChat() {
  // 2. تزويد البوت بالبيانات التي قرأناها من الملف
  const model = genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash",
    systemInstruction: `
      أنت موظف خدمة عملاء محترف. 
      استخدم المعلومات التالية فقط للإجابة على العميل:
      ---
      ${companyData}
      ---
      إذا لم تجد الإجابة في النص أعلاه، قل بكل أدب: "أعتذر، ليس لدي علم بهذه المعلومة حالياً، يمكنك ترك رقمك لنتصل بك".
    `
  });

  const chat = model.startChat();

  console.log("--- الموظف الذكي متصل الآن ويقرأ من ملف info.txt ---");
  console.log("اسأل أي سؤال بناءً على ما كتبته في الملف:");

  const askQuestion = () => {
    rl.question("الزبون: ", async (userInput) => {
      if (userInput.toLowerCase() === "خروج") {
        rl.close();
        return;
      }

      try {
        const result = await chat.sendMessage(userInput);
        console.log("الموظف:", result.response.text());
      } catch (err) {
        console.error("خطأ:", err.message);
      }
      askQuestion();
    });
  };

  askQuestion();
}

startChat();