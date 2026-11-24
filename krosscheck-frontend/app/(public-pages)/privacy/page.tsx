export default function PrivacyPolicy() {
  const lastUpdated = "November 25, 2026";

  return (
    <main className="max-w-4xl mx-auto px-4 py-12 prose prose-slate">
      <h1>Privacy Policy</h1>
      <p><strong>Last updated:</strong> {lastUpdated}</p>

      <p>
        KrossCheck ("we", "our", or "us") operates the website located at
        https://krosscheckapp.com (the "Service"). This Privacy Policy explains
        what information we collect, how we use it, how we store it, and the
        choices you have. By using the Service, you agree to the collection and
        use of information in accordance with this policy.
      </p>

      <h2>1. Information We Collect</h2>

      <h3>1.1 Information you provide directly</h3>
      <ul>
        <li><strong>Account information:</strong> your name, email address, phone number (optional), password (stored as a secure hash), and profile details you choose to add.</li>
        <li><strong>Authentication data:</strong> if you sign in with Google, we receive your Google account ID, email address, name, and profile picture URL from Google.</li>
        <li><strong>Payment information:</strong> when you purchase a subscription or wallet credit, payment is processed by Paystack. We receive a transaction reference, amount, and status. We do <strong>not</strong> store your card details.</li>
        <li><strong>Communications:</strong> messages you send to our support team, including through Tawk.to live chat.</li>
      </ul>

      <h3>1.2 Information collected automatically</h3>
      <ul>
        <li><strong>Usage data:</strong> pages visited, features used, timestamps, and referring URLs.</li>
        <li><strong>Device data:</strong> browser type, operating system, and IP address.</li>
        <li><strong>Cookies:</strong> session cookies to keep you logged in, and preference cookies to remember your settings.</li>
      </ul>

      <h3>1.3 Information from third parties</h3>
      <ul>
        <li><strong>Paystack:</strong> payment status and transaction metadata.</li>
        <li><strong>Tawk.to:</strong> live chat messages and the phone number you optionally provide during a chat.</li>
        <li><strong>Google:</strong> if you sign in with Google or if we send you transactional emails on your behalf.</li>
      </ul>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To create and manage your account.</li>
        <li>To process payments and maintain your wallet balance.</li>
        <li>To send transactional emails such as email verification, password resets, purchase receipts, and PIN delivery.</li>
        <li>To provide customer support through live chat and email.</li>
        <li>To detect and prevent fraud and abuse.</li>
        <li>To comply with legal obligations.</li>
      </ul>

      <h2>3. How We Use Google User Data</h2>
      <p>
        KrossCheck uses Google OAuth 2.0 and the Gmail API for two specific purposes:
      </p>
      <ul>
        <li><strong>Sign in with Google:</strong> to authenticate you and create your account. We receive only your basic profile information (name, email, profile picture).</li>
        <li><strong>Sending transactional emails:</strong> we use the Gmail API to send account-related emails (verification, password reset, receipts, PIN delivery) <strong>to you</strong>. We do <strong>not</strong> read your Gmail inbox, we do <strong>not</strong> access your Gmail messages, and we do <strong>not</strong> send emails to anyone on your behalf.</li>
      </ul>
      <p>
        KrossCheck's use and transfer of information received from Google APIs
        to any other app will adhere to the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2>4. How We Store and Protect Your Information</h2>
      <ul>
        <li>Your data is stored in a PostgreSQL database hosted on Neon (cloud database provider).</li>
        <li>Passwords are hashed using bcrypt and are never stored in plain text.</li>
        <li>All data in transit is encrypted using HTTPS/TLS.</li>
        <li>Access to production data is restricted to authorised administrators only.</li>
        <li>We retain your data for as long as your account is active, or as required by law.</li>
      </ul>

      <h2>5. How We Share Your Information</h2>
      <p>We do <strong>not</strong> sell your personal information. We share data only with:</p>
      <ul>
        <li><strong>Paystack</strong> — to process payments.</li>
        <li><strong>Tawk.to</strong> — to provide live chat support.</li>
        <li><strong>Neon</strong> — to host our database.</li>
        <li><strong>Google</strong> — for sign-in and transactional email delivery.</li>
        <li><strong>Law enforcement</strong> — only when legally required.</li>
      </ul>

      <h2>6. Your Rights</h2>
      <ul>
        <li><strong>Access:</strong> you can request a copy of the data we hold about you.</li>
        <li><strong>Correction:</strong> you can update your profile information at any time in your account settings.</li>
        <li><strong>Deletion:</strong> you can request deletion of your account and personal data by emailing <a href="mailto:support@krosscheckapp.com">support@krosscheckapp.com</a>. We will respond within 30 days.</li>
        <li><strong>Revoke Google access:</strong> you can revoke KrossCheck's access to your Google account at any time by visiting{" "}
          <a href="https://myaccount.google.com/permissions">https://myaccount.google.com/permissions</a>.
        </li>
      </ul>

      <h2>7. Cookies</h2>
      <p>
        We use essential cookies to keep you signed in and to remember your
        preferences. You can disable cookies in your browser, but some parts of
        the Service may not function correctly.
      </p>

      <h2>8. Children's Privacy</h2>
      <p>
        The Service is not directed to children under 13. We do not knowingly
        collect personal information from children under 13. If you believe a
        child has provided us with personal information, contact us and we will
        delete it.
      </p>

      <h2>9. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. We will notify you
        of material changes by posting the new policy on this page and updating
        the "Last updated" date.
      </p>

      <h2>10. Contact Us</h2>
      <p>
        If you have questions about this Privacy Policy, contact us at{" "}
        <a href="mailto:support@krosscheckapp.com">support@krosscheckapp.com</a>.
      </p>
    </main>
  );
}