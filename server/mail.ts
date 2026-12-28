// Sends the sign-up code through Brevo's web API, because free hosting plans block the usual mail ports.
// Without BREVO_API_KEY and MAIL_FROM no code can be delivered, so sign-up skips that step.
export const canSendMail = () => Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

export async function sendCode(email: string, code: string): Promise<void> {
  const response = await fetch(process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json" },
    body: JSON.stringify({
      sender: { name: "Baseraa", email: process.env.MAIL_FROM },
      to: [{ email }],
      subject: "Your Baseraa sign-up code",
      textContent: `Your sign-up code is ${code}. It works for 5 minutes.\n\nIf you did not ask for this, ignore this message.`,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    console.error(`Could not send a sign-up code: the mail service answered ${response.status}`);
    throw new Error("We could not send the code. Please try again later.");
  }
}
