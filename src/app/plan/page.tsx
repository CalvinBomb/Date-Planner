'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Heart,
    Calendar,
    Clock,
    MapPin,
    DollarSign,
    StickyNote,
    CheckCircle,
    ArrowLeft,
    Sparkles,
} from 'lucide-react';
import { SuggestionScore, DatePlan, Activity } from '@/lib/types';
import { format, addDays } from 'date-fns';
import { supabase } from '@/lib/supabase';

export default function Plan() {
    const router = useRouter();
    const [selectedActivities, setSelectedActivities] = useState<SuggestionScore[]>([]);
    const [selectedActivity, setSelectedActivity] = useState<SuggestionScore | null>(null);
    const [selectedDate, setSelectedDate] = useState<string>('');
    const [selectedTime, setSelectedTime] = useState<string>('');
    const [location, setLocation] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    useEffect(() => {
        loadLovedActivities();
    }, []);

    const loadLovedActivities = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }

            // Fetch votes where vote_type is 'love'
            // We need to join with generated_suggestions to get the activity data
            // Supabase JS client doesn't support deep joins easily with just .select() unless we defined relationships well
            // But we can fetch votes then fetch suggestions

            const { data: votes } = await supabase
                .from('votes')
                .select('suggestion_id')
                .eq('user_id', user.id)
                .eq('vote_type', 'love');

            if (!votes || votes.length === 0) {
                // No loved activities, redirect to suggestions
                router.push('/suggestions');
                return;
            }

            const suggestionIds = votes.map(v => v.suggestion_id);

            const { data: suggestions } = await supabase
                .from('generated_suggestions')
                .select('*')
                .in('id', suggestionIds);

            if (suggestions) {
                const parsedActivities: SuggestionScore[] = suggestions.map(s => ({
                    activity: s.activity_data as Activity,
                    score: s.score,
                    matchReasons: s.match_reasons,
                    id: s.id
                }));
                setSelectedActivities(parsedActivities);

                // Pre-select the first one
                if (parsedActivities.length > 0) {
                    setSelectedActivity(parsedActivities[0]);
                }
            }
        } catch (error) {
            console.error('Error loading activities:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Generate time slots based on activity's time preferences
    const generateTimeSlots = () => {
        const slots: string[] = [];
        const timeRanges: { [key: string]: string[] } = {
            morning: ['08:00', '09:00', '10:00', '11:00'],
            afternoon: ['12:00', '13:00', '14:00', '15:00', '16:00'],
            evening: ['17:00', '18:00', '19:00', '20:00'],
            night: ['21:00', '22:00'],
        };

        if (selectedActivity) {
            selectedActivity.activity.timeOfDay.forEach((time) => {
                if (timeRanges[time]) {
                    slots.push(...timeRanges[time]);
                }
            });
        }

        return slots.length > 0 ? slots : ['09:00', '12:00', '15:00', '18:00'];
    };

    // Generate next 14 days
    const generateDateOptions = () => {
        const dates: Date[] = [];
        const today = new Date();

        for (let i = 1; i <= 14; i++) {
            dates.push(addDays(today, i));
        }

        return dates;
    };

    const handleSavePlan = async () => {
        if (!selectedActivity || !selectedDate || !selectedTime) {
            alert('Please fill in all required fields');
            return;
        }

        setIsSaving(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            const startDateTime = new Date(`${selectedDate}T${selectedTime}`);
            const endDateTime = new Date(
                startDateTime.getTime() + selectedActivity.activity.estimatedDuration * 60000
            );

            // Save to Supabase
            const { error } = await supabase
                .from('date_plans')
                .insert({
                    user_id: user.id,
                    activity: selectedActivity.activity,
                    selected_time: {
                        start: startDateTime.toISOString(),
                        end: endDateTime.toISOString(),
                        date: selectedDate,
                    },
                    location: location || 'TBD',
                    status: 'planned'
                });

            if (error) throw error;

            setIsSaving(false);
            setShowSuccess(true);

            // Navigate to dashboard after a moment
            setTimeout(() => {
                router.push('/dashboard');
            }, 2000);

        } catch (error) {
            console.error('Error saving plan:', error);
            alert('Failed to save date plan. Please try again.');
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <main className="min-h-screen flex items-center justify-center">
                <div className="spinner"></div>
            </main>
        );
    }

    if (showSuccess) {
        return (
            <main className="min-h-screen flex items-center justify-center">
                <div className="text-center animate-fade-in-scale">
                    <div className="mb-6">
                        <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-glow">
                            <CheckCircle className="w-12 h-12 text-white" />
                        </div>
                    </div>
                    <h2 className="text-4xl font-bold mb-4">
                        <span className="gradient-text">Date Planned!</span>
                    </h2>
                    <p className="text-secondary text-lg">
                        Your perfect date is all set. Redirecting to dashboard...
                    </p>
                </div>
            </main>
        );
    }

    const timeSlots = generateTimeSlots();
    const dateOptions = generateDateOptions();

    return (
        <main className="min-h-screen py-8">
            <div className="container mx-auto px-4 max-w-4xl">
                {/* Header */}
                <div className="mb-8 animate-fade-in">
                    <button
                        onClick={() => router.back()}
                        className="btn btn-ghost mb-4 flex items-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Suggestions
                    </button>
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="gradient-text">Plan Your Date</span>
                    </h1>
                    <p className="text-secondary text-lg">
                        Choose the details for your perfect date
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column - Activity Selection */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Activity Selection */}
                        <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-purple-400" />
                                Choose Your Activity
                            </h2>
                            <div className="space-y-3">
                                {selectedActivities.map((suggestion) => (
                                    <button
                                        key={suggestion.activity.id}
                                        onClick={() => setSelectedActivity(suggestion)}
                                        className={`card card-interactive w-full text-left ${selectedActivity?.activity.id === suggestion.activity.id
                                            ? 'ring-2 ring-purple-500 shadow-glow'
                                            : ''
                                            }`}
                                    >
                                        <div className="flex items-start gap-4">
                                            <div className="flex-shrink-0 bg-gradient-to-br from-purple-600 to-pink-600 p-3 rounded-xl">
                                                <Heart className="w-6 h-6 text-white" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="font-bold mb-1">{suggestion.activity.name}</h3>
                                                <p className="text-secondary text-sm line-clamp-2">
                                                    {suggestion.activity.description}
                                                </p>
                                            </div>
                                            {selectedActivity?.activity.id === suggestion.activity.id && (
                                                <CheckCircle className="w-6 h-6 text-purple-400 flex-shrink-0" />
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Date Selection */}
                        <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-purple-400" />
                                Select a Date
                            </h2>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                                {dateOptions.map((date) => {
                                    const dateStr = format(date, 'yyyy-MM-dd');
                                    const isSelected = selectedDate === dateStr;
                                    return (
                                        <button
                                            key={dateStr}
                                            onClick={() => setSelectedDate(dateStr)}
                                            className={`card card-interactive p-3 ${isSelected ? 'ring-2 ring-purple-500 shadow-glow' : ''
                                                }`}
                                        >
                                            <div className="text-center">
                                                <div className="text-xs text-secondary mb-1">
                                                    {format(date, 'EEE')}
                                                </div>
                                                <div className="text-2xl font-bold">
                                                    {format(date, 'd')}
                                                </div>
                                                <div className="text-xs text-secondary">
                                                    {format(date, 'MMM')}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Time Selection */}
                        <div className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <Clock className="w-5 h-5 text-purple-400" />
                                Select a Time
                            </h2>
                            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                                {timeSlots.map((time) => {
                                    const isSelected = selectedTime === time;
                                    return (
                                        <button
                                            key={time}
                                            onClick={() => setSelectedTime(time)}
                                            className={`card card-interactive p-3 ${isSelected ? 'ring-2 ring-purple-500 shadow-glow' : ''
                                                }`}
                                        >
                                            <div className="text-center font-semibold">{time}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Location */}
                        <div className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <MapPin className="w-5 h-5 text-purple-400" />
                                Location (Optional)
                            </h2>
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="Enter a location or venue"
                                className="input"
                            />
                        </div>

                        {/* Notes */}
                        <div className="animate-fade-in" style={{ animationDelay: '0.5s' }}>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <StickyNote className="w-5 h-5 text-purple-400" />
                                Notes (Optional)
                            </h2>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add any special notes or reminders..."
                                rows={4}
                                className="input resize-none"
                            />
                        </div>
                    </div>

                    {/* Right Column - Summary */}
                    <div className="lg:col-span-1">
                        <div className="glass-strong rounded-2xl p-6 sticky top-8 animate-fade-in" style={{ animationDelay: '0.6s' }}>
                            <h2 className="text-xl font-bold mb-6">Date Summary</h2>

                            {selectedActivity && (
                                <div className="space-y-4">
                                    <div>
                                        <div className="text-sm text-secondary mb-1">Activity</div>
                                        <div className="font-semibold">{selectedActivity.activity.name}</div>
                                    </div>

                                    {selectedDate && (
                                        <div>
                                            <div className="text-sm text-secondary mb-1">Date</div>
                                            <div className="font-semibold">
                                                {format(new Date(selectedDate), 'EEEE, MMMM d, yyyy')}
                                            </div>
                                        </div>
                                    )}

                                    {selectedTime && (
                                        <div>
                                            <div className="text-sm text-secondary mb-1">Time</div>
                                            <div className="font-semibold">
                                                {selectedTime} ({selectedActivity.activity.estimatedDuration} min)
                                            </div>
                                        </div>
                                    )}

                                    {location && (
                                        <div>
                                            <div className="text-sm text-secondary mb-1">Location</div>
                                            <div className="font-semibold">{location}</div>
                                        </div>
                                    )}

                                    <div className="pt-4 border-t border-white/10">
                                        <div className="text-sm text-secondary mb-2">Budget</div>
                                        <div className="flex items-center gap-2">
                                            <DollarSign className="w-4 h-4 text-purple-400" />
                                            <span className="font-semibold">
                                                {selectedActivity.activity.budgetLevel.join(', ')}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleSavePlan}
                                        disabled={!selectedDate || !selectedTime || isSaving}
                                        className={`btn btn-primary w-full mt-6 ${!selectedDate || !selectedTime || isSaving
                                            ? 'opacity-50 cursor-not-allowed'
                                            : ''
                                            }`}
                                    >
                                        {isSaving ? (
                                            <>
                                                <div className="spinner w-4 h-4 border-2"></div>
                                                Saving...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle className="w-5 h-5" />
                                                Confirm Date Plan
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}

                            {!selectedActivity && (
                                <p className="text-secondary text-sm text-center py-8">
                                    Select an activity to see the summary
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
