export async function sendReminderEmail(
  to: string,
  subject: string,
  html: string
): Promise<void> {
  const { Resend } = await import('resend');
  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from: 'PlantKeeper <noreply@plantkeeper.app>',
    to,
    subject,
    html,
  });
}
