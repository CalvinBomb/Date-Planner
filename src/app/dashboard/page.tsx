'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Heart,
    Calendar,
    Sparkles,
    Plus,
    Clock,
    TrendingUp,
    Users,
    MapPin
} from 'lucide-react';
import { DatePlan } from '@/lib/types';
import { format } from 'date-fns';
import { supabase } from '@/lib/supabase';

export default function Dashboard() {
    const router = useRouter();
    const [upcomingDates, setUpcomingDates] = useState<DatePlan[]>([]);
    const [stats, setStats] = useState({
        upcomingDates: 0,
        completedDates: 12,
        favoriteActivities: 8,
    });
    const [isMounted, setIsMounted] = useState(false);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        setIsMounted(true);
        checkUser();
    }, []);

    const checkUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            setUser(user);
            loadDatePlans(user.id);
            subscribeToPlans(user.id);
        } else {
            // For now, fallback to localStorage if no user (dev mode without auth)
            loadFromLocalStorage();
        }
    };

    const loadFromLocalStorage = () => {
        const plansData = localStorage.getItem('date-plans');
        if (plansData) {
            const plans: DatePlan[] = JSON.parse(plansData);
            processPlans(plans);
        }
    };

    const loadDatePlans = async (userId: string) => {
        const { data: plans } = await supabase
            .from('date_plans')
            .select('*')
            .order('selected_time->>start', { ascending: true });

        if (plans) {
            // Transform snake_case DB fields to camelCase types if needed, 
            // but our DB schema matches the types mostly.
            // We need to cast the JSONB fields back to our types
            const typedPlans = plans.map(p => ({
                ...p,
                selectedTime: p.selected_time, // DB uses snake_case
                activity: p.activity
            })) as DatePlan[];

            processPlans(typedPlans);
        }
    };

    const subscribeToPlans = (userId: string) => {
        const subscription = supabase
            .channel('date_plans_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'date_plans'
                },
                (payload) => {
                    // Reload all plans on any change for simplicity
                    loadDatePlans(userId);
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    };

    const processPlans = (plans: DatePlan[]) => {
        // Filter for upcoming dates (future dates only)
        const now = new Date();
        const upcoming = plans.filter(plan => {
            const planDate = new Date(plan.selectedTime.start);
            return planDate > now && plan.status === 'planned';
        }).sort((a, b) =>
            new Date(a.selectedTime.start).getTime() - new Date(b.selectedTime.start).getTime()
        );

        setUpcomingDates(upcoming);
        setStats(prev => ({
            ...prev,
            upcomingDates: upcoming.length,
        }));
    };

    // Show loading until client-side hydrated
    if (!isMounted) {
        return (
            <main className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="spinner mx-auto mb-4"></div>
                    <p className="text-secondary">Loading dashboard...</p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen py-8">
            <div className="container mx-auto px-4">
                {/* Header */}
                <div className="flex justify-between items-center mb-12 animate-fade-in">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-bold mb-2">
                            <span className="gradient-text">Welcome Back!</span>
                        </h1>
                        <p className="text-secondary text-lg">
                            Ready to plan your next amazing date?
                        </p>
                    </div>
                    <div className="hidden md:flex items-center gap-3">
                        <div className="flex items-center gap-2 glass px-4 py-2 rounded-full">
                            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                            <span className="text-sm">Calendar Connected</span>
                        </div>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <div className="card animate-fade-in" style={{ animationDelay: '0.1s' }}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-secondary text-sm mb-1">Upcoming Dates</p>
                                <h3 className="text-3xl font-bold">{stats.upcomingDates}</h3>
                            </div>
                            <div className="bg-gradient-to-br from-purple-600 to-purple-700 p-4 rounded-xl">
                                <Calendar className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>

                    <div className="card animate-fade-in" style={{ animationDelay: '0.2s' }}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-secondary text-sm mb-1">Dates Together</p>
                                <h3 className="text-3xl font-bold">{stats.completedDates}</h3>
                            </div>
                            <div className="bg-gradient-to-br from-pink-600 to-pink-700 p-4 rounded-xl">
                                <Heart className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>

                    <div className="card animate-fade-in" style={{ animationDelay: '0.3s' }}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-secondary text-sm mb-1">Favorite Activities</p>
                                <h3 className="text-3xl font-bold">{stats.favoriteActivities}</h3>
                            </div>
                            <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-4 rounded-xl">
                                <Sparkles className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main CTA */}
                <div className="mb-12 animate-fade-in-scale" style={{ animationDelay: '0.4s' }}>
                    <div className="glass-strong rounded-2xl p-8 md:p-12 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 to-pink-600/20"></div>
                        <div className="relative z-10">
                            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                <div>
                                    <h2 className="text-3xl md:text-4xl font-bold mb-3">
                                        Plan Your Next Date
                                    </h2>
                                    <p className="text-secondary text-lg max-w-2xl">
                                        Take a quick questionnaire to discover personalized date ideas based on your current moods and preferences.
                                    </p>
                                </div>
                                <button
                                    onClick={() => router.push('/questionnaire')}
                                    className="btn btn-primary text-lg px-8 py-4 flex items-center gap-2 shadow-glow whitespace-nowrap"
                                >
                                    <Plus className="w-5 h-5" />
                                    Start Planning
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Upcoming Dates */}
                <div className="mb-12">
                    <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Clock className="w-6 h-6 text-purple-400" />
                        Upcoming Dates
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {upcomingDates.length > 0 ? (
                            upcomingDates.map((plan, index) => {
                                const startDate = new Date(plan.selectedTime.start);
                                const endTime = new Date(plan.selectedTime.end);

                                return (
                                    <div
                                        key={plan.id}
                                        className={`card card-interactive ${index % 2 === 0 ? 'animate-slide-in-left' : 'animate-slide-in-right'}`}
                                    >
                                        <div className="flex gap-4">
                                            <div className="flex-shrink-0">
                                                <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex flex-col items-center justify-center">
                                                    <span className="text-sm font-semibold">{format(startDate, 'MMM')}</span>
                                                    <span className="text-2xl font-bold">{format(startDate, 'd')}</span>
                                                </div>
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-xl font-semibold mb-1">{plan.activity.name}</h3>
                                                <p className="text-secondary text-sm mb-2">
                                                    {format(startDate, 'EEEE, h:mm a')} - {format(endTime, 'h:mm a')}
                                                </p>
                                                {plan.location && plan.location !== 'TBD' && (
                                                    <p className="text-secondary text-sm mb-2 flex items-center gap-1">
                                                        <MapPin className="w-3 h-3" />
                                                        {plan.location}
                                                    </p>
                                                )}
                                                <div className="flex flex-wrap gap-2">
                                                    {plan.activity.type.map(cat => (
                                                        <span
                                                            key={cat}
                                                            className="px-2 py-1 bg-purple-600/20 text-purple-300 text-xs rounded-full capitalize"
                                                        >
                                                            {cat}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-span-2 text-center py-12">
                                <div className="text-secondary mb-4">
                                    <Calendar className="w-16 h-16 mx-auto mb-3 opacity-30" />
                                    <p className="text-lg">No upcoming dates planned yet</p>
                                    <p className="text-sm mt-2">Start planning your next date to see it here!</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Quick Actions */}
                <div>
                    <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <TrendingUp className="w-6 h-6 text-purple-400" />
                        Quick Actions
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <button
                            onClick={() => router.push('/questionnaire')}
                            className="card card-interactive text-left"
                        >
                            <div className="flex items-center gap-4">
                                <div className="bg-purple-600/20 p-3 rounded-xl">
                                    <Sparkles className="w-6 h-6 text-purple-400" />
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-1">Take Questionnaire</h3>
                                    <p className="text-secondary text-sm">Find new date ideas</p>
                                </div>
                            </div>
                        </button>

                        <button
                            className="card card-interactive text-left opacity-50 cursor-not-allowed"
                            title="Coming soon"
                        >
                            <div className="flex items-center gap-4">
                                <div className="bg-pink-600/20 p-3 rounded-xl">
                                    <Calendar className="w-6 h-6 text-pink-400" />
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-1">View Calendar</h3>
                                    <p className="text-secondary text-sm">See free time slots</p>
                                </div>
                            </div>
                        </button>

                        <button
                            onClick={() => router.push('/partner')}
                            className="card card-interactive text-left"
                        >
                            <div className="flex items-center gap-4">
                                <div className="bg-purple-600/20 p-3 rounded-xl">
                                    <Users className="w-6 h-6 text-purple-400" />
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-1">Partner Sync</h3>
                                    <p className="text-secondary text-sm">Connect with partner</p>
                                </div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </main>
    );
}
