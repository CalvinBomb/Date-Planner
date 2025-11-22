'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Copy, Check, ArrowRight, Link as LinkIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function PartnerSync() {
    const router = useRouter();
    const [inviteCode, setInviteCode] = useState<string | null>(null);
    const [partnerCode, setPartnerCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [partner, setPartner] = useState<any>(null);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            // Redirect to login if we had a login page, for now just return
            return;
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (profile) {
            setInviteCode(profile.invite_code);
            if (profile.partner_id) {
                loadPartner(profile.partner_id);
            }
        }
    };

    const loadPartner = async (partnerId: string) => {
        const { data } = await supabase
            .from('profiles')
            .select('email')
            .eq('id', partnerId)
            .single();
        setPartner(data);
    };

    const handleCopyCode = () => {
        if (inviteCode) {
            navigator.clipboard.writeText(inviteCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleConnect = async () => {
        if (!partnerCode) return;
        setIsLoading(true);
        setError(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            // Find partner by invite code
            const { data: partnerProfile, error: searchError } = await supabase
                .from('profiles')
                .select('id')
                .eq('invite_code', partnerCode)
                .single();

            if (searchError || !partnerProfile) {
                throw new Error('Invalid invite code');
            }

            if (partnerProfile.id === user.id) {
                throw new Error('You cannot connect with yourself!');
            }

            // Update current user's partner_id
            const { error: updateError } = await supabase
                .from('profiles')
                .update({ partner_id: partnerProfile.id })
                .eq('id', user.id);

            if (updateError) throw updateError;

            // Update partner's partner_id (mutual connection)
            const { error: partnerUpdateError } = await supabase
                .from('profiles')
                .update({ partner_id: user.id })
                .eq('id', partnerProfile.id);

            if (partnerUpdateError) throw partnerUpdateError;

            await loadProfile();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="min-h-screen py-8">
            <div className="container mx-auto px-4 max-w-2xl">
                <button
                    onClick={() => router.push('/dashboard')}
                    className="text-secondary hover:text-white mb-8 flex items-center gap-2 transition-colors"
                >
                    <ArrowRight className="w-4 h-4 rotate-180" />
                    Back to Dashboard
                </button>

                <div className="text-center mb-12 animate-fade-in">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 mb-6 shadow-glow">
                        <Users className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-4xl font-bold mb-4">Partner Sync</h1>
                    <p className="text-secondary text-lg">
                        Connect with your partner to share date ideas and see each other's schedules.
                    </p>
                </div>

                {partner ? (
                    <div className="card bg-green-500/10 border-green-500/20 text-center py-12 animate-fade-in">
                        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Check className="w-8 h-8 text-white" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Connected!</h2>
                        <p className="text-secondary">
                            You are synced with <span className="text-white font-semibold">{partner.email}</span>
                        </p>
                    </div>
                ) : (
                    <div className="space-y-8 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                        {/* Your Invite Code */}
                        <div className="card">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <LinkIcon className="w-5 h-5 text-purple-400" />
                                Your Invite Code
                            </h3>
                            <div className="flex gap-2">
                                <div className="flex-1 bg-white/5 rounded-xl px-4 py-3 font-mono text-lg text-center tracking-wider border border-white/10">
                                    {inviteCode || 'Loading...'}
                                </div>
                                <button
                                    onClick={handleCopyCode}
                                    className="btn btn-secondary px-4"
                                    title="Copy code"
                                >
                                    {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                                </button>
                            </div>
                            <p className="text-secondary text-sm mt-3 text-center">
                                Share this code with your partner so they can connect with you.
                            </p>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="h-px bg-white/10 flex-1"></div>
                            <span className="text-secondary text-sm font-medium">OR</span>
                            <div className="h-px bg-white/10 flex-1"></div>
                        </div>

                        {/* Enter Partner Code */}
                        <div className="card">
                            <h3 className="text-lg font-semibold mb-4">Enter Partner's Code</h3>
                            <div className="space-y-4">
                                <input
                                    type="text"
                                    value={partnerCode}
                                    onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                                    placeholder="Enter 7-character code"
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-lg focus:outline-none focus:border-purple-500 transition-colors text-center tracking-wider placeholder:tracking-normal"
                                    maxLength={7}
                                />
                                {error && (
                                    <p className="text-red-400 text-sm text-center">{error}</p>
                                )}
                                <button
                                    onClick={handleConnect}
                                    disabled={isLoading || !partnerCode}
                                    className="btn btn-primary w-full py-4 text-lg flex items-center justify-center gap-2"
                                >
                                    {isLoading ? (
                                        <div className="spinner w-5 h-5 border-2"></div>
                                    ) : (
                                        <>
                                            Connect Partner
                                            <ArrowRight className="w-5 h-5" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
