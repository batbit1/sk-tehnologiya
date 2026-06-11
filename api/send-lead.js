/* =========================================================================
   Vercel Serverless Function — приём заявки и отправка в Telegram.
   Токен и chat_id берутся из переменных окружения Vercel (Settings → Environment
   Variables), а НЕ из кода — поэтому они не попадают в репозиторий и не видны
   в браузере.
     TELEGRAM_BOT_TOKEN  — токен бота от @BotFather
     TELEGRAM_CHAT_ID    — id чата/пользователя/группы для получения заявок
   (CommonJS — работает на Vercel без package.json "type":"module".)
   ========================================================================= */

const escapeMd = (s) =>
  String(s == null ? "" : s).replace(/([_*\[\]()~`>#+\-=|{}.!])/g, "\\$1");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  // Body может прийти строкой — подстрахуемся
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  const type = String(body.type || "").trim();
  const comment = String(body.comment || "").trim();

  // Серверная валидация
  if (!name || phone.replace(/\D/g, "").length < 10 || !type) {
    return res.status(400).json({ ok: false, error: "Проверьте поля формы." });
  }

  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

  // Демо-режим: переменные окружения ещё не заданы
  if (!BOT_TOKEN || !CHAT_ID) {
    console.warn("Telegram env vars not set — demo mode. Lead:", { name, phone, type });
    return res.status(200).json({ ok: true, demo: true });
  }

  const text =
    "🌿 *Новая заявка — СК Технология*\n\n" +
    `👤 *Имя:* ${escapeMd(name)}\n` +
    `📞 *Телефон:* ${escapeMd(phone)}\n` +
    `🏗 *Тип проекта:* ${escapeMd(type)}\n` +
    (comment ? `💬 *Комментарий:* ${escapeMd(comment)}\n` : "") +
    `\n🕑 ${new Date().toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })}`;

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text, parse_mode: "Markdown" }),
    });
    const json = await tgRes.json();
    if (!json.ok) {
      console.error("Telegram API error:", json.description);
      return res.status(502).json({ ok: false, error: "Не удалось отправить заявку." });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("send-lead error:", err);
    return res.status(500).json({ ok: false, error: "Внутренняя ошибка." });
  }
};
