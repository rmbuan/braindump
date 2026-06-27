import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWelcomeEmail(to: string, name: string) {
  await resend.emails.send({
    from: "Braindump <hello@braindump.app>",
    to,
    subject: "Welcome to Braindump!",
    html: `
      <h1>Welcome, ${name}!</h1>
      <p>Your braindump is ready. Start saving links and building your knowledge graph.</p>
      <p><a href="https://app.braindump.app">Go to your dashboard</a></p>
    `,
  });
}

export async function sendInviteEmail(to: string, fromName: string, collectionName: string) {
  await resend.emails.send({
    from: "Braindump <hello@braindump.app>",
    to,
    subject: `${fromName} shared a collection with you`,
    html: `
      <p>${fromName} shared the collection "<strong>${collectionName}</strong>" with you.</p>
      <p><a href="https://app.braindump.app">View on Braindump</a></p>
    `,
  });
}
