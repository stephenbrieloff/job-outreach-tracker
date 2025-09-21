import Head from 'next/head';
import Link from 'next/link';
import { 
  ChartBarIcon, 
  ClockIcon, 
  ChatBubbleLeftRightIcon,
  CheckCircleIcon 
} from '@heroicons/react/24/outline';

export default function Home() {
  const features = [
    {
      icon: ChartBarIcon,
      title: 'Track All Outreach',
      description: 'Keep track of every job application and networking attempt in one organized place.',
    },
    {
      icon: ClockIcon,
      title: 'Never Miss Follow-ups',
      description: 'Automated reminders ensure you never miss a critical follow-up opportunity.',
    },
    {
      icon: ChatBubbleLeftRightIcon,
      title: 'AI-Powered Messages',
      description: 'Generate personalized outreach messages with AI to save time and improve response rates.',
    },
    {
      icon: CheckCircleIcon,
      title: 'Analytics & Insights',
      description: 'Understand which strategies work best with detailed analytics on your outreach efforts.',
    },
  ];

  return (
    <>
      <Head>
        <title>Job Outreach Tracker - Organize Your Job Search</title>
        <meta name="description" content="Organize, track, and follow up on job applications and networking outreach. Never miss an opportunity again." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-50">
        {/* Header */}
        <header className="relative">
          <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-6">
              <div className="flex items-center">
                <h1 className="text-2xl font-bold text-primary-600">
                  Job Outreach Tracker
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <Link href="/auth/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link href="/auth/register" className="btn-primary">
                  Get Started
                </Link>
              </div>
            </div>
          </nav>
        </header>

        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
          <div className="text-center">
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-8">
              Take Control of Your{' '}
              <span className="text-primary-600">Job Search</span>
            </h1>
            <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto">
              Organize, track, and follow up on job applications and networking outreach. 
              Never miss an opportunity again with automated reminders and AI-powered message generation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register" className="btn-primary text-lg px-8 py-4">
                Start Tracking Free
              </Link>
              <Link href="#features" className="btn-secondary text-lg px-8 py-4">
                Learn More
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Streamline your job search process with powerful tools designed for modern job seekers.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="card hover:shadow-medium transition-shadow">
                <div className="card-body text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-4">
                    <feature.icon className="w-6 h-6 text-primary-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-primary-600 py-16">
          <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to Transform Your Job Search?
            </h2>
            <p className="text-xl text-primary-100 mb-8">
              Join thousands of job seekers who have organized their outreach and landed their dream jobs.
            </p>
            <Link href="/auth/register" className="btn bg-white text-primary-600 hover:bg-primary-50 text-lg px-8 py-4">
              Get Started Today
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-gray-900 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-white mb-4">
                Job Outreach Tracker
              </h3>
              <p className="text-gray-400 mb-8">
                Organize your job search. Track your progress. Land your dream job.
              </p>
              <div className="flex justify-center space-x-8">
                <Link href="/privacy" className="text-gray-400 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="text-gray-400 hover:text-white transition-colors">
                  Terms of Service
                </Link>
                <Link href="/contact" className="text-gray-400 hover:text-white transition-colors">
                  Contact
                </Link>
              </div>
              <div className="mt-8 pt-8 border-t border-gray-800">
                <p className="text-gray-400">
                  © 2024 Job Outreach Tracker. All rights reserved.
                </p>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
