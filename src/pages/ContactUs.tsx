import Layout from "@/components/layout/Layout";
import { Mail, Phone, Clock, MapPin, MessageCircle, HelpCircle, CreditCard, Briefcase } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const ContactUs = () => {
  return (
    <Layout>
      <div className="container py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-2 font-serif text-3xl font-bold text-foreground md:text-4xl">
            Contact Us
          </h1>
          <p className="mb-8 text-muted-foreground">
            Company Details & Support — Last Updated: February 6, 2026
          </p>

          <div className="space-y-8">
            {/* Company Information */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Company Information</h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <p><strong>Brand Name:</strong> Togedr</p>
                    <p><strong>Website:</strong> www.gettogedr.com</p>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Customer Support */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Customer Support</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Mail className="h-5 w-5 text-primary" />
                      Email Support
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <a href="mailto:support@gettogedr.com" className="text-primary hover:underline">
                      support@gettogedr.com
                    </a>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Clock className="h-5 w-5 text-primary" />
                      Support Hours
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1 text-sm">
                    <p>Monday - Saturday: 9:00 AM - 7:00 PM IST</p>
                    <p>Sunday: 10:00 AM - 4:00 PM IST</p>
                    <p className="text-muted-foreground">Public Holidays: Email support (response within 48 hours)</p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* Response Time Commitment */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Response Time Commitment</h2>
              <Card>
                <CardContent className="pt-6">
                  <ul className="space-y-2 text-sm">
                    <li className="flex justify-between">
                      <span>Email inquiries</span>
                      <span className="text-muted-foreground">Response within 24-48 business hours</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Phone support</span>
                      <span className="text-muted-foreground">Immediate assistance during support hours</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Urgent payment issues</span>
                      <span className="text-muted-foreground">Priority response within 12 hours</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Refund requests</span>
                      <span className="text-muted-foreground">Processed within 5-7 business days</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </section>

            {/* Grievance Redressal */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Grievance Redressal</h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-4">
                    In accordance with Information Technology Act, 2000 and Consumer Protection Act, 2019, we have appointed a Grievance Redressal Officer to address user complaints and concerns.
                  </p>
                  <div className="space-y-2 text-sm">
                    <p><strong>Email:</strong> <a href="mailto:grievance@gettogedr.com" className="text-primary hover:underline">grievance@gettogedr.com</a></p>
                    <p><strong>Response Time:</strong> Within 48 business hours</p>
                    <p><strong>Resolution Time:</strong> Within 30 days of receiving complaint</p>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Specialized Support Contacts */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Specialized Support</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Briefcase className="h-5 w-5 text-primary" />
                      Event Host Support
                    </CardTitle>
                    <CardDescription>Event listing, payout queries, KYC verification</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <a href="mailto:hosts@gettogedr.com" className="text-primary hover:underline">
                      hosts@gettogedr.com
                    </a>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <HelpCircle className="h-5 w-5 text-primary" />
                      Technical Support
                    </CardTitle>
                    <CardDescription>Website/app issues, login problems, technical glitches</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <a href="mailto:tech@gettogedr.com" className="text-primary hover:underline">
                      tech@gettogedr.com
                    </a>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <CreditCard className="h-5 w-5 text-primary" />
                      Payment & Refund Support
                    </CardTitle>
                    <CardDescription>Payment failures, refund status, transaction disputes</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <a href="mailto:payments@gettogedr.com" className="text-primary hover:underline">
                      payments@gettogedr.com
                    </a>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <MessageCircle className="h-5 w-5 text-primary" />
                      Business Partnerships
                    </CardTitle>
                    <CardDescription>Collaborations, corporate events, sponsorships</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <a href="mailto:partnerships@gettogedr.com" className="text-primary hover:underline">
                      partnerships@gettogedr.com
                    </a>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* Legal and Compliance */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Legal and Compliance</h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-4">
                    For legal notices, cease and desist requests, copyright claims, or official correspondence:
                  </p>
                  <p className="text-sm">
                    <strong>Email:</strong> <a href="mailto:legal@gettogedr.com" className="text-primary hover:underline">legal@gettogedr.com</a>
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Attention: Legal Department / Compliance Officer
                  </p>
                </CardContent>
              </Card>
            </section>

            {/* Office Hours */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Office Hours</h2>
              <Card>
                <CardContent className="pt-6">
                  <ul className="space-y-1 text-sm">
                    <li className="flex justify-between">
                      <span>Monday - Friday</span>
                      <span className="text-muted-foreground">9:30 AM - 6:30 PM IST</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Saturday</span>
                      <span className="text-muted-foreground">10:00 AM - 2:00 PM IST</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Sunday and Public Holidays</span>
                      <span className="text-muted-foreground">Closed</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </section>

            {/* Important Notes */}
            <section>
              <h2 className="mb-4 text-xl font-semibold text-foreground">Important Notes</h2>
              <Card>
                <CardContent className="pt-6">
                  <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                    <li>For fastest resolution, always include your Order ID or Transaction ID when contacting support</li>
                    <li>For payment-related issues, include screenshots of bank statements or transaction confirmations</li>
                    <li>Event-specific queries should first be directed to the Event Host through the platform</li>
                    <li>All support communications are monitored for quality assurance and training purposes</li>
                  </ul>
                </CardContent>
              </Card>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ContactUs;
