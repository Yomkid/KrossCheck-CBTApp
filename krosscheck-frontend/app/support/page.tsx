// src/app/(dashboard)/support/page.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, Phone, Globe, MessageCircle } from 'lucide-react';
import { XIcon } from 'lucide-react'; // X (Twitter) icon

export default function SupportPage() {
  const handleContactClick = (type: string, value: string) => {
    switch (type) {
      case 'email':
        window.location.href = `mailto:${value}`;
        break;
      case 'phone':
        window.location.href = `tel:${value}`;
        break;
      case 'website':
      case 'twitter':
        window.open(value, '_blank');
        break;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Need Help?</h1>
          <p className="text-muted-foreground text-sm md:text-base">
            We're here to assist you. Reach out through any of these channels.
          </p>
        </div>

        {/* Main Contact Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-primary" />
              Contact Support
            </CardTitle>
            <CardDescription>
              Get in touch with our support team
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Website */}
            <Button
              variant="outline"
              className="w-full justify-start h-auto py-4"
              onClick={() => handleContactClick('website', 'https://krosscheckapp.com')}
            >
              <Globe className="h-5 w-5 mr-3 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">Visit Our Website</div>
                <div className="text-xs text-muted-foreground">krosscheckapp.com</div>
              </div>
            </Button>

            {/* Phone */}
            <Button
              variant="outline"
              className="w-full justify-start h-auto py-4"
              onClick={() => handleContactClick('phone', '09047407332')}
            >
              <Phone className="h-5 w-5 mr-3 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">Call Us</div>
                <div className="text-xs text-muted-foreground">09047407332</div>
              </div>
            </Button>

            {/* Email */}
            <Button
              variant="outline"
              className="w-full justify-start h-auto py-4"
              onClick={() => handleContactClick('email', 'support@krosscheckapp.com')}
            >
              <Mail className="h-5 w-5 mr-3 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">Email Us</div>
                <div className="text-xs text-muted-foreground">support@krosscheckapp.com</div>
              </div>
            </Button>

            {/* X (Twitter) */}
            <Button
              variant="outline"
              className="w-full justify-start h-auto py-4"
              onClick={() => handleContactClick('twitter', 'https://x.com/krosscheckapp')}
            >
              <XIcon className="h-5 w-5 mr-3 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">Follow Us on X</div>
                <div className="text-xs text-muted-foreground">@krosscheckapp</div>
              </div>
            </Button>
          </CardContent>
        </Card>

        {/* Additional Info */}
        <Card className="bg-gradient-to-br from-primary/5 to-blue-50 border-primary/20">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Our support team is available 24/7 to help you with any questions or issues.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}