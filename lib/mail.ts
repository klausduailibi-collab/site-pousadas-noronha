import nodemailer from "nodemailer";

export const mailReady = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_TO);

/** Envio pelo Gmail (senha de app criada pelo Klaus e colada nas variáveis do Railway). */
export async function sendMail(subject: string, html: string, to = process.env.MAIL_TO || "") {
  const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await t.sendMail({ from: `Central Estrela <${process.env.SMTP_USER}>`, to, subject, html });
}
