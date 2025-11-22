// Google Calendar Integration
// This is a placeholder implementation. In production, you'll need to:
// 1. Set up Google Cloud Project
// 2. Enable Google Calendar API
// 3. Create OAuth 2.0 credentials
// 4. Add authorized redirect URIs

import { CalendarEvent, TimeSlot } from './types';

// Mock data for demonstration
export const mockCalendarEvents: CalendarEvent[] = [
    {
        id: '1',
        summary: 'Team Meeting',
        start: '2025-11-25T10:00:00',
        end: '2025-11-25T11:00:00',
        userId: 'user-1',
    },
    {
        id: '2',
        summary: 'Lunch with Client',
        start: '2025-11-25T12:00:00',
        end: '2025-11-25T13:30:00',
        userId: 'user-1',
    },
    {
        id: '3',
        summary: 'Gym',
        start: '2025-11-25T18:00:00',
        end: '2025-11-25T19:00:00',
        userId: 'user-2',
    },
];

/**
 * Initialize Google Calendar OAuth flow
 * In production, this would redirect to Google's OAuth consent screen
 */
export async function initializeGoogleAuth(): Promise<void> {
    // TODO: Implement actual Google OAuth flow
    console.log('Google Calendar authentication would start here');

    // Example OAuth flow:
    // const oauth2Client = new google.auth.OAuth2(
    //   CLIENT_ID,
    //   CLIENT_SECRET,
    //   REDIRECT_URI
    // );
    // const authUrl = oauth2Client.generateAuthUrl({
    //   access_type: 'offline',
    //   scope: ['https://www.googleapis.com/auth/calendar.readonly'],
    // });
    // window.location.href = authUrl;
}

/**
 * Fetch calendar events for a user
 * In production, this would call the Google Calendar API
 */
export async function fetchCalendarEvents(
    userId: string,
    startDate: Date,
    endDate: Date
): Promise<CalendarEvent[]> {
    // TODO: Implement actual Google Calendar API call
    console.log(`Fetching events for ${userId} from ${startDate} to ${endDate}`);

    // Example API call:
    // const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    // const response = await calendar.events.list({
    //   calendarId: 'primary',
    //   timeMin: startDate.toISOString(),
    //   timeMax: endDate.toISOString(),
    //   singleEvents: true,
    //   orderBy: 'startTime',
    // });
    // return response.data.items;

    // Return mock data for now
    return mockCalendarEvents.filter(event => event.userId === userId);
}

/**
 * Find free time slots that work for both users
 */
export function findMutualFreeTime(
    events1: CalendarEvent[],
    events2: CalendarEvent[],
    startDate: Date,
    endDate: Date,
    minDurationMinutes: number = 60
): TimeSlot[] {
    const freeSlots: TimeSlot[] = [];
    const allEvents = [...events1, ...events2].sort(
        (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
    );

    let currentTime = new Date(startDate);
    const endTime = new Date(endDate);

    // Working hours: 9 AM to 10 PM
    const workingHoursStart = 9;
    const workingHoursEnd = 22;

    while (currentTime < endTime) {
        const currentHour = currentTime.getHours();

        // Skip non-working hours
        if (currentHour < workingHoursStart || currentHour >= workingHoursEnd) {
            currentTime.setHours(currentHour < workingHoursStart ? workingHoursStart : 0);
            currentTime.setMinutes(0);
            if (currentHour >= workingHoursEnd) {
                currentTime.setDate(currentTime.getDate() + 1);
            }
            continue;
        }

        // Find next event
        const nextEvent = allEvents.find(
            event => new Date(event.start) > currentTime
        );

        if (nextEvent) {
            const slotEnd = new Date(nextEvent.start);
            const durationMinutes =
                (slotEnd.getTime() - currentTime.getTime()) / (1000 * 60);

            if (durationMinutes >= minDurationMinutes) {
                freeSlots.push({
                    start: new Date(currentTime),
                    end: slotEnd,
                    date: currentTime.toISOString().split('T')[0],
                });
            }

            currentTime = new Date(nextEvent.end);
        } else {
            // No more events, add remaining time as free slot
            const dayEnd = new Date(currentTime);
            dayEnd.setHours(workingHoursEnd, 0, 0, 0);

            const durationMinutes =
                (dayEnd.getTime() - currentTime.getTime()) / (1000 * 60);

            if (durationMinutes >= minDurationMinutes) {
                freeSlots.push({
                    start: new Date(currentTime),
                    end: dayEnd,
                    date: currentTime.toISOString().split('T')[0],
                });
            }

            currentTime.setDate(currentTime.getDate() + 1);
            currentTime.setHours(workingHoursStart, 0, 0, 0);
        }
    }

    return freeSlots;
}

/**
 * Create a calendar event
 * In production, this would create an event in Google Calendar
 */
export async function createCalendarEvent(
    summary: string,
    description: string,
    startTime: Date,
    endTime: Date,
    location?: string
): Promise<string> {
    // TODO: Implement actual Google Calendar API call
    console.log('Creating calendar event:', {
        summary,
        description,
        startTime,
        endTime,
        location,
    });

    // Example API call:
    // const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    // const event = {
    //   summary,
    //   description,
    //   location,
    //   start: { dateTime: startTime.toISOString() },
    //   end: { dateTime: endTime.toISOString() },
    // };
    // const response = await calendar.events.insert({
    //   calendarId: 'primary',
    //   requestBody: event,
    // });
    // return response.data.id;

    // Return mock event ID
    return `event-${Date.now()}`;
}

/**
 * Check if user has calendar connected
 */
export function isCalendarConnected(): boolean {
    // TODO: Check actual OAuth token validity
    // For now, return a mock value
    const hasToken = localStorage.getItem('google-calendar-token');
    return !!hasToken;
}

/**
 * Disconnect calendar
 */
export function disconnectCalendar(): void {
    localStorage.removeItem('google-calendar-token');
    localStorage.removeItem('google-refresh-token');
}
