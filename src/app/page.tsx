'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Calendar, Sparkles, ArrowRight } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleGetStarted = () => {
    setIsLoading(true);
    // For now, navigate directly to dashboard
    // In production, this would handle Google OAuth
    setTimeout(() => {
      router.push('/login');
    }, 500);
  };

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="flex flex-col items-center justify-center min-h-[80vh] text-center">
          {/* Logo/Icon */}
          <div className="mb-8 animate-fade-in-scale">
            <div className="relative">
              <div className="absolute inset-0 shadow-glow rounded-full"></div>
              <div className="relative bg-gradient-to-br from-purple-600 to-pink-600 p-6 rounded-full">
                <Heart className="w-16 h-16 text-white animate-heartbeat" />
              </div>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Plan Perfect Dates
            <br />
            <span className="gradient-text">Together</span>
          </h1>

          {/* Subheading */}
          <p className="text-xl md:text-2xl text-secondary mb-12 max-w-2xl animate-fade-in" style={{ animationDelay: '0.2s' }}>
            Find free time, discover your mood, and get personalized date ideas that you&apos;ll both love.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mb-20 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <button
              onClick={handleGetStarted}
              disabled={isLoading}
              className="btn btn-primary text-lg px-8 py-4 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="spinner w-5 h-5 border-2"></div>
                  Loading...
                </>
              ) : (
                <>
                  Get Started
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
            <button className="btn btn-secondary text-lg px-8 py-4">
              Learn More
            </button>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
            {/* Feature 1 */}
            <div className="card card-interactive animate-fade-in" style={{ animationDelay: '0.4s' }}>
              <div className="flex flex-col items-center text-center">
                <div className="bg-gradient-to-br from-purple-600 to-purple-700 p-4 rounded-xl mb-4">
                  <Calendar className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Smart Calendar Sync</h3>
                <p className="text-secondary text-sm">
                  Connect your Google Calendars to find when you&apos;re both free automatically.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="card card-interactive animate-fade-in" style={{ animationDelay: '0.5s' }}>
              <div className="flex flex-col items-center text-center">
                <div className="bg-gradient-to-br from-pink-600 to-pink-700 p-4 rounded-xl mb-4">
                  <Heart className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Mood Questionnaire</h3>
                <p className="text-secondary text-sm">
                  Answer quick questions about how you&apos;re feeling and what you&apos;re in the mood for.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="card card-interactive animate-fade-in" style={{ animationDelay: '0.6s' }}>
              <div className="flex flex-col items-center text-center">
                <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-4 rounded-xl mb-4">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-2">AI Suggestions</h3>
                <p className="text-secondary text-sm">
                  Get personalized date ideas based on your moods, interests, and mutual preferences.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Hearts Animation */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-20">
        <div className="heart-float" style={{ left: '10%', animationDelay: '0s' }}>
          <Heart className="w-6 h-6 text-pink-500" />
        </div>
        <div className="heart-float" style={{ left: '30%', animationDelay: '2s' }}>
          <Heart className="w-4 h-4 text-purple-500" />
        </div>
        <div className="heart-float" style={{ left: '50%', animationDelay: '4s' }}>
          <Heart className="w-5 h-5 text-pink-400" />
        </div>
        <div className="heart-float" style={{ left: '70%', animationDelay: '1s' }}>
          <Heart className="w-4 h-4 text-purple-400" />
        </div>
        <div className="heart-float" style={{ left: '90%', animationDelay: '3s' }}>
          <Heart className="w-6 h-6 text-pink-500" />
        </div>
      </div>

      <style jsx>{`
        .heart-float {
          position: absolute;
          bottom: -50px;
          animation: floatUp 10s infinite ease-in;
        }

        @keyframes floatUp {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 0.6;
          }
          90% {
            opacity: 0.6;
          }
          100% {
            transform: translateY(-100vh) rotate(360deg);
            opacity: 0;
          }
        }
      `}</style>
    </main>
  );
}
