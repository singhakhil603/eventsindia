import Layout from "@/components/layout/Layout";

const HostAgreement = () => {
  return (
    <Layout>
      <div className="container py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
            Host Agreement
          </h1>
          <p className="mb-8 text-muted-foreground">
            Event Organizer Terms and Conditions — Effective Date: February 6, 2026
          </p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <p>
              This Host Agreement ("Agreement") is entered into between you ("Host," "Event Organizer," or "you") and Togedr ("Platform," "we," "us," or "our"). By creating an Event Organizer account and listing events on the Togedr platform, you agree to be bound by this Agreement and all applicable laws and regulations.
            </p>

            <section>
              <h2 className="text-xl font-semibold text-foreground">1. Host Eligibility and Registration</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.1 Eligibility Requirements</h3>
              <p>To become a Host on Togedr, you must:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Be at least 18 years of age</li>
                <li>Have the legal capacity to enter into binding contracts</li>
                <li>Possess all necessary rights and authority to organize events</li>
                <li>Complete the KYC (Know Your Customer) verification process</li>
                <li>Provide accurate and complete registration information</li>
                <li>Maintain valid bank account details for payouts</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.2 KYC Requirements</h3>
              <p>Before you can receive payouts, you must complete our KYC process by submitting:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Government-issued photo ID (Aadhaar Card, PAN Card, Passport, or Driver's License)</li>
                <li>PAN (Permanent Account Number) card details</li>
                <li>Bank account verification documents</li>
                <li>GST registration certificate (if applicable)</li>
                <li>Business registration documents (for corporate entities)</li>
                <li>Address proof</li>
              </ul>
              <p className="mt-2">Payouts will not be processed until KYC verification is complete and approved.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.3 Account Maintenance</h3>
              <p>You agree to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Keep your account information current and accurate</li>
                <li>Promptly update any changes to your contact details, bank account, or business registration</li>
                <li>Maintain the security and confidentiality of your account credentials</li>
                <li>Notify us immediately of any unauthorized access to your account</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">2. Event Listing Requirements</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.1 Accurate Event Information</h3>
              <p>You must provide accurate, complete, and truthful information about your events, including:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Event name, date, time, and duration</li>
                <li>Complete venue address and location details</li>
                <li>Accurate event description and program details</li>
                <li>Ticket pricing and availability</li>
                <li>Age restrictions or requirements</li>
                <li>Accessibility information</li>
                <li>Cancellation and refund policies</li>
                <li>Any special requirements or conditions</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.2 Prohibited Content</h3>
              <p>You must NOT list events that:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Involve illegal activities or promote unlawful behavior</li>
                <li>Promote violence, hatred, discrimination, or harassment</li>
                <li>Involve the distribution or consumption of illegal drugs</li>
                <li>Include weapons or dangerous materials without proper authorization</li>
                <li>Involve unlicensed gambling or betting activities</li>
                <li>Contain explicit sexual content or promote adult services</li>
                <li>Are fraudulent, misleading, or deceptive in nature</li>
                <li>Violate intellectual property rights of third parties</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.3 Content Rights and Licensing</h3>
              <p>By uploading event content to the Platform, you:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Grant Togedr a non-exclusive, worldwide, royalty-free license to use, display, and promote your content</li>
                <li>Represent that you own or have the necessary rights to all uploaded content</li>
                <li>Warrant that your content does not infringe on any third-party rights</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">3. Host Responsibilities</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.1 Legal Compliance</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Obtaining all necessary permits, licenses, and approvals</li>
                <li>Complying with all applicable local, state, and national laws</li>
                <li>Adhering to venue rules, regulations, and capacity limits</li>
                <li>Meeting all health, safety, and fire code requirements</li>
                <li>Complying with accessibility laws and regulations</li>
                <li>Obtaining proper insurance coverage as required</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.2 Event Safety and Security</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Ensuring the safety and security of all attendees, staff, and participants</li>
                <li>Implementing appropriate crowd management and emergency protocols</li>
                <li>Providing adequate security personnel when required</li>
                <li>Maintaining a safe and accessible venue</li>
                <li>Having emergency response plans and first aid provisions</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.3 Event Delivery and Quality</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Delivering the event as described in your listing</li>
                <li>Maintaining professional standards of service and quality</li>
                <li>Starting and ending the event at scheduled times</li>
                <li>Providing advertised amenities, services, and experiences</li>
                <li>Honoring all ticket types and pricing tiers</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.4 Communication with Attendees</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Responding promptly to attendee inquiries and concerns</li>
                <li>Providing timely updates about event changes</li>
                <li>Clearly communicating event policies</li>
                <li>Processing refund requests in accordance with your stated policies</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.5 Tax Obligations</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Calculating, collecting, and remitting all applicable taxes (GST, service tax, entertainment tax, etc.)</li>
                <li>Maintaining accurate financial records for tax purposes</li>
                <li>Filing all required tax returns and declarations</li>
                <li>Complying with all tax laws and regulations applicable to your events</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">4. Payouts, Commissions, and Payment Terms</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.1 Platform Commission</h3>
              <p>Togedr charges a platform commission on ticket sales. The commission structure will be clearly communicated during the event listing process and may include:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>A percentage-based commission on ticket sales</li>
                <li>Fixed platform fees</li>
                <li>Payment processing fees (charged by Razorpay)</li>
              </ul>
              <p className="mt-2">The commission will be automatically deducted from your gross ticket revenue before payout.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.2 Payout Schedule</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Standard Payout:</strong> T+2 days after event completion</li>
                <li>Funds will be transferred to your verified bank account</li>
                <li>A detailed payout statement will be provided for each transaction</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.3 Payout Holds and Delays</h3>
              <p>Togedr reserves the right to hold or delay payouts in the following circumstances:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Suspected fraudulent activity or policy violations</li>
                <li>Pending investigation of chargebacks or payment disputes</li>
                <li>Incomplete or unverified KYC documentation</li>
                <li>Outstanding refunds or disputes with attendees</li>
                <li>Events that have not yet been completed or verified</li>
                <li>Bank account verification issues</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.4 Chargeback Policy (Critical)</h3>
              <div className="rounded-md bg-muted p-4">
                <p>If a chargeback occurs (when an attendee disputes a charge with their bank):</p>
                <ul className="list-disc pl-6 mt-2 space-y-1">
                  <li>The chargeback amount will be deducted from your next payout</li>
                  <li>This is a mandatory requirement for Razorpay compliance</li>
                  <li>You will be notified of any chargebacks and provided an opportunity to contest them</li>
                  <li>Excessive chargebacks may result in account suspension or termination</li>
                  <li>If your account has insufficient funds, you agree to repay the chargeback amount to Togedr</li>
                </ul>
              </div>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.5 Refund Processing</h3>
              <p>When you approve a refund for an attendee:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>The refund amount (including fees) will be deducted from your next payout</li>
                <li>Platform commission on refunded tickets will be credited back to you</li>
                <li>Payment gateway fees are generally non-refundable</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">5. Refund and Cancellation Policies</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.1 Setting Refund Policies</h3>
              <p>You may set your own refund policy for your events, subject to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Your refund policy must be clearly stated in your event listing</li>
                <li>You must honor your stated refund policy</li>
                <li>Refund policies must comply with applicable consumer protection laws</li>
                <li>Platform default refund policy applies if you do not specify a custom policy</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.2 Event Cancellation by Host</h3>
              <p>If you cancel an event for any reason, you MUST:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Notify Togedr and all ticket holders immediately</li>
                <li>Provide full refunds to all attendees (including all fees)</li>
                <li>Process refunds within 5-7 business days</li>
                <li>Clearly communicate the reason for cancellation</li>
              </ul>
              <p className="mt-2 text-destructive font-medium">Failure to issue full refunds for cancelled events may result in account suspension, withholding of payouts, and legal action.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">6. Indemnification (Critical)</h2>
              <div className="rounded-md bg-muted p-4">
                <p className="font-medium">THIS IS ONE OF THE MOST IMPORTANT SECTIONS OF THIS AGREEMENT.</p>
                <p className="mt-2">You agree to indemnify, defend, and hold harmless Togedr from any claims, liabilities, damages, losses, costs, or fees arising from:</p>
                <ul className="list-disc pl-6 mt-2 space-y-1">
                  <li>Your events, including any injury, death, or property damage</li>
                  <li>Your violation of any laws, regulations, or third-party rights</li>
                  <li>Your breach of this Agreement or any other Togedr policies</li>
                  <li>Any claims brought by attendees related to your events</li>
                  <li>Inaccurate, misleading, or fraudulent event information</li>
                  <li>Intellectual property infringement related to your event content</li>
                  <li>Tax liabilities, fines, or penalties arising from your events</li>
                  <li>Failure to obtain necessary permits, licenses, or insurance</li>
                  <li>Any negligence, misconduct, or unsafe practices at your events</li>
                </ul>
                <p className="mt-2">This indemnification obligation survives the termination of this Agreement.</p>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">7. Prohibited Activities</h2>
              <p>As a Host, you must NOT engage in:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Hosting illegal events or events that promote illegal activities</li>
                <li>Organizing unsafe or dangerous events without proper safety measures</li>
                <li>Engaging in discriminatory practices</li>
                <li>Misrepresenting event details, ticket availability, or pricing</li>
                <li>Creating duplicate or fraudulent event listings</li>
                <li>Manipulating reviews, ratings, or feedback</li>
                <li>Refusing legitimate refund requests without valid reason</li>
                <li>Using attendee information for purposes other than event management</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">8. Account Suspension and Termination</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">8.1 Suspension by Togedr</h3>
              <p>Togedr reserves the right to suspend or terminate your Host account immediately if:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>You violate this Agreement or any Togedr policies</li>
                <li>You engage in fraudulent or illegal activities</li>
                <li>You receive excessive complaints from attendees</li>
                <li>You fail to maintain adequate quality or safety standards</li>
                <li>You have excessive chargebacks or refund disputes</li>
                <li>We determine that your presence poses a risk to the Platform or users</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">8.2 Effect of Suspension or Termination</h3>
              <p>Upon suspension or termination:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Your event listings will be removed from the Platform</li>
                <li>You must honor all existing ticket purchases</li>
                <li>Pending payouts may be held for investigation</li>
                <li>You remain liable for any outstanding obligations or claims</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">9. Limitation of Platform Liability</h2>
              <div className="rounded-md bg-muted p-4">
                <p className="font-medium">TOGEDR IS A MARKETPLACE PLATFORM ONLY. WE:</p>
                <ul className="list-disc pl-6 mt-2 space-y-1">
                  <li>Are NOT the organizer, operator, or controller of your events</li>
                  <li>Are NOT responsible for event quality, safety, or legality</li>
                  <li>Do NOT guarantee ticket sales or attendance numbers</li>
                  <li>Are NOT liable for any losses, damages, or claims arising from your events</li>
                </ul>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">10. Governing Law and Dispute Resolution</h2>
              <p>This Agreement shall be governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in India. Both parties agree to attempt to resolve disputes through good faith negotiation before pursuing legal action.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">11. Contact Information</h2>
              <p>For questions about this Host Agreement, please contact:</p>
              <p className="mt-2">
                <strong>Email:</strong> support@gettogedr.com<br />
                <strong>Host Support:</strong> hosts@gettogedr.com
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                BY CREATING A HOST ACCOUNT AND LISTING EVENTS ON TOGEDR, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND BY THIS HOST AGREEMENT.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Last Updated: February 6, 2026</p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default HostAgreement;
