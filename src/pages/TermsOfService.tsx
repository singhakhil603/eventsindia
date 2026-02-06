import Layout from "@/components/layout/Layout";

const TermsOfService = () => {
  return (
    <Layout>
      <div className="container py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
            Terms of Service
          </h1>
          <p className="mb-8 text-muted-foreground">
            Togedr Event Ticketing Platform — Effective Date: February 6, 2026
          </p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <p>
              Welcome to Togedr. These Terms of Service ("Terms") govern your access to and use of the Togedr platform, website, mobile applications, and related services (collectively, the "Platform" or "Services"). By accessing or using the Platform, you agree to be bound by these Terms.
            </p>
            <p>
              Please read these Terms carefully before using our Services. If you do not agree to these Terms, you must not access or use the Platform.
            </p>

            <section>
              <h2 className="text-xl font-semibold text-foreground">1. Definitions</h2>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>"Platform"</strong> or <strong>"Togedr"</strong> or <strong>"We"</strong> or <strong>"Us"</strong> refers to the Togedr event ticketing marketplace and its operators.</li>
                <li><strong>"Host"</strong> or <strong>"Event Organizer"</strong> refers to any individual or entity that creates and lists events on the Platform for ticket sales.</li>
                <li><strong>"User"</strong> or <strong>"Attendee"</strong> or <strong>"You"</strong> refers to any person who purchases tickets through the Platform.</li>
                <li><strong>"Event"</strong> refers to any activity, gathering, performance, or experience listed on the Platform by a Host.</li>
                <li><strong>"Ticket"</strong> refers to the digital authorization to attend an Event, purchased through the Platform.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">2. Nature of Service and Platform Role</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">2.1 Marketplace Platform Only</h3>
              <p>Togedr operates exclusively as a technology marketplace that facilitates connections between Event Hosts and potential Attendees. We provide the technological infrastructure, payment processing facilitation, and communication tools necessary for Events to be listed and Tickets to be sold.</p>
              
              <div className="mt-4 rounded-md bg-muted p-4">
                <p className="font-medium">IMPORTANT: Togedr is NOT:</p>
                <ul className="list-disc pl-6 mt-2 space-y-1">
                  <li>The organizer, operator, sponsor, or controller of any Event listed on the Platform</li>
                  <li>Responsible for the conduct, safety, quality, legality, or occurrence of any Event</li>
                  <li>A party to any contract between Hosts and Attendees</li>
                  <li>A guarantor of Event quality, Host reliability, or Attendee satisfaction</li>
                </ul>
              </div>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.2 Host Responsibility</h3>
              <p>All Events are solely created, managed, and operated by independent Hosts. Each Host is fully and exclusively responsible for:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Event planning, organization, and execution</li>
                <li>Obtaining all necessary permits, licenses, and approvals</li>
                <li>Ensuring Event safety and security</li>
                <li>Venue arrangements and accessibility</li>
                <li>Compliance with all applicable laws and regulations</li>
                <li>Quality and accuracy of Event information</li>
                <li>Management of Attendees at the Event</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">3. Account Registration and Eligibility</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">3.1 Account Creation</h3>
              <p>To purchase Tickets or list Events, you must create an account on the Platform. You agree to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Provide accurate, current, and complete information during registration</li>
                <li>Maintain and promptly update your account information</li>
                <li>Maintain the security and confidentiality of your account credentials</li>
                <li>Accept responsibility for all activities that occur under your account</li>
                <li>Immediately notify us of any unauthorized use of your account</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.2 Age Requirement</h3>
              <p>You must be at least 18 years of age to create an account and use the Platform independently. Users under 18 may only use the Platform with parental or guardian supervision.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.3 Account Suspension</h3>
              <p>We reserve the right to suspend or terminate any account that violates these Terms, engages in fraudulent activity, or for any other reason at our sole discretion.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">4. Ticket Purchase and Delivery</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">4.1 Digital Tickets</h3>
              <p>All Tickets purchased through Togedr are digital and will be delivered electronically to your email address and/or mobile number. No physical tickets will be mailed or provided.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.2 Ticket Validity</h3>
              <p>Each Ticket is valid only for the specific Event, date, time, and location stated on the Ticket. Tickets are non-transferable unless explicitly stated otherwise by the Host.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">4.3 Pricing and Fees</h3>
              <p>The total price displayed at checkout includes the ticket price set by the Host plus any applicable service fees, platform fees, payment processing fees, and taxes. All prices are in Indian Rupees (INR) unless otherwise stated.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">5. Payment Processing</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">5.1 Payment Processing</h3>
              <p>All payments are processed securely through our third-party payment service provider, Razorpay. By making a purchase, you agree to Razorpay's terms and conditions. We do not store your complete payment credentials on our servers.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.2 Payment Gateway Charges</h3>
              <p>Payment gateway charges imposed by Razorpay are non-refundable, even in cases where the Ticket purchase is refunded.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.3 Failed Transactions</h3>
              <p>If a payment transaction fails or is declined, no Ticket will be issued. If funds were debited but no Ticket was generated, please contact our support team immediately.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">6. Refunds and Cancellations</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">6.1 User-Initiated Cancellations</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>48+ hours before Event:</strong> Full refund (minus payment gateway charges)</li>
                <li><strong>Less than 48 hours:</strong> Subject to Host's specific refund policy</li>
                <li>No refunds for no-shows or after Event has commenced</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">6.2 Event Cancellation by Host</h3>
              <p>If a Host cancels an Event, all Attendees will receive a full refund including all fees.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">6.3 Event Postponement</h3>
              <p>Your Ticket will automatically be valid for the new date. You may request a refund within 7 days of being notified of the change.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">6.4 Refund Processing Time</h3>
              <p>All approved refunds will be processed within 5-7 business days from approval. Bank processing may take additional 5-10 business days.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">7. Prohibited Activities</h2>
              <p>You agree not to engage in:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Illegal activities or promoting unlawful behavior</li>
                <li>Events promoting violence, hatred, or discrimination</li>
                <li>Fraudulent activities or misrepresenting Event details</li>
                <li>Unauthorized commercial purposes or ticket scalping</li>
                <li>Circumventing security features of the Platform</li>
                <li>Violating intellectual property rights</li>
                <li>Harassing other Users, Hosts, or staff</li>
                <li>Introducing viruses or malicious code</li>
              </ul>
              <p className="mt-2">Violation may result in account termination, forfeiture of Tickets, and legal action.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">8. Limitation of Liability</h2>
              <div className="rounded-md bg-muted p-4">
                <p className="font-medium">IMPORTANT: THIS SECTION LIMITS OUR LIABILITY TO YOU.</p>
                <p className="mt-2">Togedr shall NOT be liable for any injury, loss, claim, damage, or any special, exemplary, punitive, incidental, or consequential damages arising from:</p>
                <ul className="list-disc pl-6 mt-2 space-y-1">
                  <li>Any Event accessed through the Platform</li>
                  <li>Accidents, injuries, illnesses, or death at any Event</li>
                  <li>Event quality, safety, legality, or occurrence</li>
                  <li>Event cancellations or changes by Hosts</li>
                </ul>
                <p className="mt-2">Maximum liability is limited to the total service fees paid for the specific transaction giving rise to the claim.</p>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">9. Indemnification</h2>
              <p>You agree to indemnify and hold harmless Togedr from any claims, liabilities, damages, losses, or fees arising from:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Your use or misuse of the Platform</li>
                <li>Your violation of these Terms</li>
                <li>Your violation of any rights of another party</li>
                <li>Your conduct at any Event</li>
                <li>Any dispute between you and a Host or other User</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">10. Chargebacks</h2>
              <p>If you initiate a chargeback for a Ticket purchase:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Your Ticket will be immediately invalidated</li>
                <li>Your account may be suspended or terminated</li>
                <li>You may be charged a chargeback processing fee</li>
              </ul>
              <p className="mt-2">We encourage you to contact our support team before initiating a chargeback.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">11. Intellectual Property</h2>
              <p>All content, features, and functionality of the Platform are the exclusive property of Togedr or its licensors and are protected by international copyright, trademark, and other intellectual property laws.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">12. Termination</h2>
              <p>You may terminate your account by contacting support. We may suspend or terminate your account immediately for Terms violations or at our discretion. Upon termination, all rights granted to you cease immediately.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">13. Modifications to Terms</h2>
              <p>We reserve the right to modify these Terms at any time. We will notify you of changes through the Platform or via email. Continued use after changes constitutes acceptance of the new Terms.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">14. Governing Law</h2>
              <p>These Terms shall be governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in India.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">15. Contact Information</h2>
              <p>If you have any questions about these Terms, please contact us:</p>
              <p className="mt-2">
                <strong>Email:</strong> support@gettogedr.com
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                BY USING THE TOGEDR PLATFORM, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND BY THESE TERMS OF SERVICE.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Last Updated: February 6, 2026</p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default TermsOfService;
