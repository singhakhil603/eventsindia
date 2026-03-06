import Layout from "@/components/layout/Layout";

const PrivacyPolicy = () => {
  return (
    <Layout>
      <div className="container py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
            Privacy Policy
          </h1>
          <p className="mb-8 text-muted-foreground">
            Togedr Event Ticketing Platform — Effective Date: February 6, 2026
          </p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <p>
              At Togedr ("we," "our," "us," or "Platform"), we are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our event ticketing platform, website, mobile applications, and related services.
            </p>
            <p>
              By accessing or using Togedr, you consent to the data practices described in this Privacy Policy. If you do not agree with our policies and practices, please do not use our Platform.
            </p>

            <section>
              <h2 className="text-xl font-semibold text-foreground">1. Information We Collect</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">1.1 Account Information</h3>
              <p>When you create an account on Togedr, we collect:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Full name</li>
                <li>Email address</li>
                <li>Phone number</li>
                <li>City and location information</li>
                <li>Password (stored in encrypted format)</li>
                <li>Profile picture (if provided)</li>
                <li>Date of birth (for age verification)</li>
                <li>Communication preferences</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.2 Transaction and Payment Information</h3>
              <p>When you purchase tickets or conduct transactions on the Platform, we collect:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Ticket purchase history and details</li>
                <li>Transaction dates, amounts, and order IDs</li>
                <li>Billing address</li>
                <li>Payment method information (processed securely via Razorpay)</li>
                <li>Last four digits of credit/debit card (for transaction reference only)</li>
              </ul>
              <p className="mt-2 rounded-md bg-muted p-4 text-sm">
                <strong>Important:</strong> We do NOT store complete credit card, debit card, or net banking credentials on our servers. All payment information is processed and stored securely by our third-party payment processor, Razorpay, in compliance with PCI DSS requirements.
              </p>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.3 Host Information</h3>
              <p>If you register as an Event Host or organizer, we additionally collect:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>KYC documentation, including government-issued ID proof</li>
                <li>Bank account details for payouts</li>
                <li>GST registration number (if applicable)</li>
                <li>PAN card details</li>
                <li>Business registration documents (if applicable)</li>
                <li>Event details, descriptions, images, and promotional materials</li>
                <li>Payout transaction history</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.4 Usage Data and Analytics</h3>
              <p>We automatically collect certain information about your device and how you interact with our Platform:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>IP address and approximate geographic location</li>
                <li>Device type, operating system, and browser type</li>
                <li>Browsing behavior, pages viewed, and time spent on pages</li>
                <li>Search queries and event preferences</li>
                <li>Referral sources and click patterns</li>
                <li>Cookies and similar tracking technologies</li>
                <li>Mobile device identifiers</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.5 Communications and Correspondence</h3>
              <p>When you contact us or communicate through the Platform, we collect:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Email correspondence and support tickets</li>
                <li>Chat messages with customer support</li>
                <li>Feedback, reviews, and ratings</li>
                <li>Survey responses</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">2. How We Use Your Information</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">2.1 Providing and Managing Services</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Creating and managing your account</li>
                <li>Processing ticket purchases and issuing digital tickets</li>
                <li>Facilitating communication between Hosts and Attendees</li>
                <li>Processing refunds and cancellations</li>
                <li>Facilitating payouts to Event Hosts</li>
                <li>Providing customer support and responding to inquiries</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.2 Personalization and Recommendations</h3>
              <p>Displaying relevant events based on your location and preferences</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.3 Security and Fraud Prevention</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Detecting, preventing, and investigating fraudulent transactions or activities</li>
                <li>Verifying user identities through KYC processes</li>
                <li>Monitoring for suspicious behavior or policy violations</li>
                <li>Protecting the security and integrity of the Platform</li>
                <li>Enforcing our Terms of Service and other policies</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.4 Communication and Marketing</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Sending transactional emails (order confirmations, tickets, receipts)</li>
                <li>Notifying you about upcoming events and ticket availability</li>
                <li>Sending promotional communications about new features and services (with your consent)</li>
                <li>Responding to your inquiries and support requests</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.5 Analytics and Improvement</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Analyzing Platform usage and user behavior to improve our services</li>
                <li>Conducting research and development for new features</li>
                <li>Measuring the effectiveness of our marketing campaigns</li>
                <li>Generating aggregated, anonymized statistics and insights</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.6 Legal Compliance</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Complying with applicable laws, regulations, and legal processes</li>
                <li>Responding to lawful requests from public authorities</li>
                <li>Maintaining records for tax and accounting purposes</li>
                <li>Protecting our rights, property, and safety, and those of our users</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">3. How We Share Your Information</h2>
              <p>We do NOT sell, rent, or trade your personal information to third parties. However, we may share your information in the following circumstances:</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.1 With Event Hosts</h3>
              <p>When you purchase a ticket for an event, we share with the Host:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Your name</li>
                <li>Email address</li>
                <li>Phone number</li>
                <li>Number of tickets purchased</li>
                <li>Any special requirements or notes you provide</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.2 With Payment Processing Partners</h3>
              <p>We share necessary payment information with Razorpay, our secure payment gateway provider, to process your transactions. Razorpay is PCI DSS compliant and maintains the highest standards of payment security.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.3 With Service Providers</h3>
              <p>We may share information with trusted third-party service providers who assist us in operating the Platform, such as:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Cloud hosting and storage providers</li>
                <li>Email and SMS communication services</li>
                <li>Analytics and data processing services</li>
                <li>Customer support and CRM platforms</li>
                <li>Identity verification and KYC service providers</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.4 For Legal Reasons</h3>
              <p>We may disclose your information if required to do so by law or in response to valid legal processes, government requests, or to protect our rights and safety.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.5 Business Transfers</h3>
              <p>In the event of a merger, acquisition, or sale of assets, your information may be transferred to the successor entity. We will notify you via email or prominent notice before your information becomes subject to a different privacy policy.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">4. Data Retention</h2>
              <p>We retain your personal information only for as long as necessary to fulfill the purposes outlined in this Privacy Policy:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Transaction records:</strong> Minimum 7 years (tax and accounting compliance)</li>
                <li><strong>KYC documents:</strong> As required by law (typically 5-7 years after account closure)</li>
                <li><strong>Support communications:</strong> 2-3 years for quality assurance</li>
                <li><strong>Marketing communications:</strong> Until you opt out or unsubscribe</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">5. Your Rights and Choices</h2>
              
              <h3 className="mt-4 text-lg font-medium text-foreground">5.1 Access and Portability</h3>
              <p>You have the right to request access to the personal information we hold about you and to receive a copy of your data in a portable format.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.2 Correction and Update</h3>
              <p>You can update your account information at any time through your account settings.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.3 Deletion (Right to be Forgotten)</h3>
              <p>You may request deletion of your account and associated personal information by contacting us at support@gettogedr.com. Deletion requests may take up to 30 days to process.</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.4 Opt-Out of Marketing</h3>
              <p>You can unsubscribe from promotional emails by clicking the "Unsubscribe" link in any marketing email or by adjusting your communication preferences.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">6. Data Security</h2>
              <p>We implement industry-standard security measures to protect your personal information:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>End-to-end encryption for sensitive data transmission (SSL/TLS)</li>
                <li>Secure password hashing and storage</li>
                <li>Regular security audits and vulnerability assessments</li>
                <li>Access controls and authentication mechanisms</li>
                <li>Secure payment processing through PCI DSS-compliant partners</li>
                <li>Employee training on data protection and privacy</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">7. Children's Privacy</h2>
              <p>The Togedr Platform is not intended for use by individuals under the age of 18 without parental or guardian consent and supervision. We do not knowingly collect personal information from children under 18 without such consent.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">8. Cookies and Tracking Technologies</h2>
              <p>We use cookies and similar tracking technologies to enhance your experience on the Platform. Cookies help us:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Remember your login credentials and preferences</li>
                <li>Understand how you interact with the Platform</li>
                <li>Analyze traffic and usage patterns</li>
                <li>Personalize content and advertisements</li>
                <li>Detect and prevent fraud</li>
              </ul>
              <p className="mt-2">You can control cookie settings through your browser preferences.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">9. Changes to This Privacy Policy</h2>
              <p>We may update this Privacy Policy from time to time. When we make material changes, we will update the "Effective Date" and notify you via email or through a prominent notice on the Platform.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">10. Contact Information</h2>
              <p>If you have any questions, concerns, or requests regarding this Privacy Policy, please contact us:</p>
              <p className="mt-2">
                <strong>Email:</strong> support@gettogedr.com
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                BY USING THE TOGEDR PLATFORM, YOU ACKNOWLEDGE THAT YOU HAVE READ AND UNDERSTOOD THIS PRIVACY POLICY AND AGREE TO ITS TERMS.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Last Updated: February 6, 2026</p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default PrivacyPolicy;
