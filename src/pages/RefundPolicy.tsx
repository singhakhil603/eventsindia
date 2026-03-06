import Layout from "@/components/layout/Layout";

const RefundPolicy = () => {
  return (
    <Layout>
      <div className="container py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
            Refund and Cancellation Policy
          </h1>
          <p className="mb-8 text-muted-foreground">
            Togedr Event Ticketing Platform — Effective Date: February 6, 2026
          </p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <p>
              This Refund and Cancellation Policy explains the conditions under which refunds are provided for ticket purchases made through the Togedr platform. Please read this policy carefully before purchasing tickets.
            </p>

            <section>
              <h2 className="text-xl font-semibold text-foreground">1. User-Initiated Cancellations</h2>
              <p>When you purchase a ticket through Togedr, you may request a cancellation and refund according to the following terms:</p>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.1 Cancellation 48 Hours or More Before Event</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Eligibility:</strong> Full refund available</li>
                <li><strong>Refund Amount:</strong> 100% of ticket price</li>
                <li><strong>Processing Fee:</strong> Payment gateway charges (typically 2-3%) are non-refundable</li>
                <li><strong>How to Cancel:</strong> Log into your account and cancel through 'My Tickets' or contact support</li>
                <li><strong>Processing Time:</strong> 5-7 business days from cancellation date</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.2 Cancellation Less Than 48 Hours Before Event</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Eligibility:</strong> Subject to Event Host's refund policy</li>
                <li><strong>Refund Amount:</strong> Varies by Host (may be full, partial, or no refund)</li>
                <li><strong>Alternative:</strong> Some Hosts may offer credit for future events instead of refund</li>
                <li><strong>How to Request:</strong> Contact the Event Host directly through the Platform or our support team</li>
                <li><strong>Processing Time:</strong> 5-7 business days after Host approval</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">1.3 No-Shows and Late Cancellations</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>No refunds will be provided if you fail to attend the event (no-show)</li>
                <li>No refunds will be provided after the event has commenced</li>
                <li>Cancellations made on the day of the event are typically non-refundable unless otherwise specified by the Host</li>
              </ul>

              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border border-border">
                  <thead className="bg-muted">
                    <tr>
                      <th className="border border-border px-4 py-2 text-left">Cancellation Timing</th>
                      <th className="border border-border px-4 py-2 text-left">Refund Amount</th>
                      <th className="border border-border px-4 py-2 text-left">Processing Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-border px-4 py-2">≥ 48 hours before</td>
                      <td className="border border-border px-4 py-2">Full refund (minus gateway fees)</td>
                      <td className="border border-border px-4 py-2">5-7 business days</td>
                    </tr>
                    <tr>
                      <td className="border border-border px-4 py-2">&lt; 48 hours before</td>
                      <td className="border border-border px-4 py-2">Per Host policy</td>
                      <td className="border border-border px-4 py-2">5-7 days after approval</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">2. Event Cancellation by Host</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.1 Full Cancellation</h3>
              <p>If an Event Host cancels an event for any reason:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>All attendees receive a 100% full refund automatically</li>
                <li>Refund includes the ticket price plus all service fees and taxes</li>
                <li>Notification will be sent via email and SMS immediately upon cancellation</li>
                <li>Refunds are processed automatically to the original payment method</li>
                <li>Processing time: 5-7 business days</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">2.2 Event Postponement or Rescheduling</h3>
              <p>If an event is postponed or rescheduled to a new date:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Your ticket automatically becomes valid for the new date</li>
                <li>You will be notified immediately via email and SMS with the new date details</li>
                <li>If you cannot attend the new date, you may request a full refund within 7 days of notification</li>
                <li>After the 7-day window, your ticket is considered final for the new date</li>
                <li>No refunds will be issued after accepting the new date or after the 7-day period expires</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">3. Special Circumstances and Exceptions</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.1 Duplicate or Erroneous Purchases</h3>
              <p>If you accidentally make duplicate purchases or are charged multiple times:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Contact our support team immediately at support@gettogedr.com</li>
                <li>Provide your order ID and transaction details</li>
                <li>After verification, we will process a full refund for duplicate transactions</li>
                <li>Processing time: 3-5 business days after verification</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.2 Payment Failure Issues</h3>
              <p>If payment was deducted but no ticket was generated:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Contact support within 24 hours with transaction details</li>
                <li>We will investigate with our payment processor</li>
                <li>If confirmed, we will either issue your ticket or process a full refund</li>
                <li>Resolution time: 2-5 business days</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">3.3 Medical Emergencies</h3>
              <p>In case of documented medical emergencies preventing attendance:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Contact support with a medical certificate or hospital admission proof</li>
                <li>We will work with the Event Host to arrange a refund or credit</li>
                <li>Final decision rests with the Event Host</li>
                <li>This is a courtesy consideration and not a guaranteed refund right</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">4. Non-Refundable Circumstances</h2>
              <p>Refunds will NOT be provided in the following situations:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>You fail to attend the event without canceling in advance (no-show)</li>
                <li>You are denied entry for failing to meet event requirements (age restrictions, dress code, identification, etc.)</li>
                <li>You are removed or ejected from the event due to your conduct or behavior</li>
                <li>You are dissatisfied with the event experience, quality, or content</li>
                <li>The event is disrupted or affected by circumstances beyond the Host's control (severe weather, natural disasters, government restrictions)</li>
                <li>You change your mind after the cancellation deadline</li>
                <li>You purchase the wrong ticket type and only discover this after the cancellation window</li>
                <li>You fail to read the event details before purchasing</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">5. Refund Processing Details</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.1 Processing Timeline</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Refund approval:</strong> Within 48 hours of valid cancellation request</li>
                <li><strong>Refund initiation:</strong> Within 5-7 business days after approval</li>
                <li><strong>Bank credit:</strong> Additional 5-10 business days depending on your bank</li>
                <li><strong>Total time:</strong> Typically 10-17 business days from cancellation to bank credit</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.2 Refund Method</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>All refunds are processed to the original payment method used for purchase</li>
                <li>Credit card refunds: Refunded to the same card</li>
                <li>Debit card refunds: Refunded to the same card/bank account</li>
                <li>UPI/Net Banking: Refunded to the linked account</li>
                <li>We cannot process refunds to a different payment method or account</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">5.3 Fees and Deductions</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Platform Service Fees:</strong> Refunded in full for Host-initiated cancellations</li>
                <li><strong>Payment Gateway Charges:</strong> Non-refundable (typically 2-3% of transaction value)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">6. How to Request a Refund</h2>

              <h3 className="mt-4 text-lg font-medium text-foreground">6.1 Through Your Account</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Log into your Togedr account</li>
                <li>Go to 'My Tickets' or 'Order History'</li>
                <li>Find the relevant ticket and click 'Request Cancellation'</li>
                <li>Provide a reason for cancellation (optional)</li>
                <li>Submit your request and receive a confirmation email</li>
              </ul>

              <h3 className="mt-4 text-lg font-medium text-foreground">6.2 Through Customer Support</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Email:</strong> support@gettogedr.com</li>
                <li><strong>Include:</strong> Order ID, Event name, Date of purchase, Reason for cancellation</li>
                <li><strong>Support hours:</strong> Monday-Saturday, 9 AM - 7 PM IST</li>
                <li><strong>Response time:</strong> Within 48 business hours</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">7. Refund Disputes and Appeals</h2>
              <p>If your refund request is denied or you disagree with the refund amount:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Contact our support team within 7 days of the decision</li>
                <li>Provide detailed reasons for your appeal</li>
                <li>Include any supporting documentation</li>
                <li>Your case will be reviewed by our escalation team</li>
                <li>Final decision will be communicated within 5-7 business days</li>
                <li>The decision of the escalation team is final</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">8. Important Notes</h2>
              <ul className="list-disc pl-6 space-y-1">
                <li>Each event may have a Host-specific refund policy that supersedes the platform default policy for cancellations made less than 48 hours before the event</li>
                <li>Always review the specific refund policy displayed on the event page before purchasing</li>
                <li>Refund processing times may be longer during peak periods or holidays</li>
                <li>Togedr is not responsible for delays in refund crediting caused by banks or payment providers</li>
                <li>This policy is subject to change. Changes will be communicated via email and will not affect purchases made before the change</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">9. Contact Information</h2>
              <p>For refund-related queries or assistance:</p>
              <p className="mt-2">
                <strong>Email:</strong> support@gettogedr.com<br />
                <strong>Support Hours:</strong> Monday-Saturday, 9 AM - 7 PM IST<br />
                <strong>Response Time:</strong> Within 48 business hours
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                BY PURCHASING TICKETS ON TOGEDR, YOU ACKNOWLEDGE THAT YOU HAVE READ AND UNDERSTOOD THIS REFUND AND CANCELLATION POLICY.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Last Updated: February 6, 2026</p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default RefundPolicy;
