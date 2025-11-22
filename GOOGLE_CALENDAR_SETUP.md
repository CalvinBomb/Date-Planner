# Google Calendar Integration Guide

This guide will help you set up Google Calendar integration for the Date Scheduler app.

## Overview

The app currently includes placeholder functions for Google Calendar integration. Follow these steps to enable full functionality:

1. Set up Google Cloud Project
2. Enable Google Calendar API
3. Create OAuth 2.0 credentials
4. Configure environment variables
5. Implement API calls

## Step-by-Step Setup

### 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click **"Select a project"** → **"New Project"**
3. Enter project name: `date-scheduler` (or your preferred name)
4. Click **"Create"**
5. Wait for the project to be created
6. Select your new project from the dropdown

### 2. Enable Google Calendar API

1. In the Google Cloud Console, go to **"APIs & Services"** → **"Library"**
2. Search for **"Google Calendar API"**
3. Click on **"Google Calendar API"** in the results
4. Click **"Enable"**
5. Wait for the API to be enabled

### 3. Configure OAuth Consent Screen

1. Go to **"APIs & Services"** → **"OAuth consent screen"**
2. Select **"External"** user type
3. Click **"Create"**
4. Fill in the required fields:
   - **App name**: Date Scheduler
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **"Save and Continue"**
6. On the Scopes page, click **"Add or Remove Scopes"**
7. Add the following scope:
   - `https://www.googleapis.com/auth/calendar.events`
8. Click **"Update"** → **"Save and Continue"**
9. Add test users (your email and your partner's email)
10. Click **"Save and Continue"**
11. Review and click **"Back to Dashboard"**

### 4. Create OAuth 2.0 Credentials

1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"Create Credentials"** → **"OAuth 2.0 Client ID"**
3. If prompted, configure the consent screen (already done in step 3)
4. Select **"Web application"** as application type
5. Enter a name: `Date Scheduler Web Client`
6. Under **"Authorized JavaScript origins"**, add:
   - `http://localhost:3000`
   - Your production domain (if deploying)
7. Under **"Authorized redirect URIs"**, add:
   - `http://localhost:3000/api/auth/callback/google`
   - Your production callback URL (if deploying)
8. Click **"Create"**
9. **IMPORTANT**: Save the **Client ID** and **Client Secret** that appear

### 5. Configure Environment Variables

1. In your project root, create a `.env.local` file:

```bash
# .env.local
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback/google
NEXTAUTH_SECRET=your_random_secret_here
NEXTAUTH_URL=http://localhost:3000
```

2. Generate a random secret for `NEXTAUTH_SECRET`:

```bash
# On Mac/Linux
openssl rand -base64 32

# On Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

3. Replace the placeholder values with your actual credentials

### 6. Install Required Dependencies

```bash
npm install next-auth @auth/core
```

### 7. Create API Routes

Create the following files:

#### `src/app/api/auth/[...nextauth]/route.ts`

```typescript
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'openid email profile https://www.googleapis.com/auth/calendar.events',
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      return session;
    },
  },
});

export { handler as GET, handler as POST };
```

#### `src/app/api/calendar/events/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { getServerSession } from 'next-auth';

export async function GET(request: NextRequest) {
  const session = await getServerSession();
  
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: session.accessToken });

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  try {
    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: new Date().toISOString(),
      maxResults: 10,
      singleEvents: true,
      orderBy: 'startTime',
    });

    return NextResponse.json(response.data.items);
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: session.accessToken });

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  try {
    const body = await request.json();
    const { summary, description, start, end, location } = body;

    const event = {
      summary,
      description,
      location,
      start: {
        dateTime: start,
        timeZone: 'America/Los_Angeles', // Adjust as needed
      },
      end: {
        dateTime: end,
        timeZone: 'America/Los_Angeles', // Adjust as needed
      },
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error creating calendar event:', error);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
```

### 8. Update Layout for Session Provider

Update `src/app/layout.tsx`:

```typescript
import { SessionProvider } from "next-auth/react";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
```

### 9. Update Landing Page with Sign In

Update `src/app/page.tsx`:

```typescript
'use client';
import { signIn } from 'next-auth/react';

// In your Get Started button:
<button
  onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
  className="btn btn-primary"
>
  Connect Google Calendar
</button>
```

### 10. Test the Integration

1. Restart your development server:
```bash
npm run dev
```

2. Click "Connect Google Calendar" on the landing page
3. Sign in with your Google account
4. Grant calendar permissions
5. You should be redirected to the dashboard
6. Calendar events will now sync!

## Troubleshooting

### "Redirect URI mismatch" error
- Double-check that the redirect URI in Google Cloud Console exactly matches your callback URL
- Make sure there are no trailing slashes

### "Access blocked: This app's request is invalid"
- Ensure you've configured the OAuth consent screen
- Add yourself as a test user
- Check that you've enabled the Google Calendar API

### "Invalid client" error
- Verify your `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are correct
- Make sure they're in `.env.local` and the server has been restarted

### Calendar events not appearing
- Check the browser console for errors
- Verify the access token is being passed correctly
- Ensure the calendar scope includes `calendar.events`

## Security Notes

> [!WARNING]
> - **Never commit `.env.local`** to version control
> - Add `.env.local` to `.gitignore`
> - Keep your Client Secret secure
> - Rotate credentials if exposed

## Production Deployment

When deploying to production:

1. Add production domain to OAuth consent screen
2. Update authorized origins and redirect URIs
3. Set environment variables in your hosting platform:
   - Vercel: Project Settings → Environment Variables
   - Netlify: Site Settings → Environment Variables
4. Update `NEXTAUTH_URL` to your production domain

## Additional Resources

- [Google Calendar API Documentation](https://developers.google.com/calendar/api/guides/overview)
- [NextAuth.js Documentation](https://next-auth.js.org)
- [OAuth 2.0 Best Practices](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-security-topics)

---

Need help? Check the [Next.js documentation](https://nextjs.org/docs) or [Google Cloud support](https://cloud.google.com/support).
