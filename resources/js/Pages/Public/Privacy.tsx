import React from 'react';
import { Head } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';

export default function Privacy() {
  return (
    <PublicLayout title="Privacy Policy — Coin Security">
      <Head title="Privacy" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Legal"
          title="Privacy policy"
          description="How Coin Security handles information shared through our website and services."
        />
        <section className="bg-white py-12 dark:bg-gray-950 sm:py-16">
          <div className="mx-auto max-w-4xl divide-y divide-gray-200 px-5 dark:divide-gray-800 sm:px-8">
            <article className="py-6 first:pt-0">
              <h2 className="text-xl font-semibold text-gray-950 dark:text-gray-100">Information we collect</h2>
              <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                We may collect contact details and messages you submit through our forms for the purpose of responding
                to inquiries and providing services.
              </p>
            </article>
            <article className="py-6">
              <h2 className="text-xl font-semibold text-gray-950 dark:text-gray-100">How we use information</h2>
              <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                We use your information to provide services, respond to requests, improve our operations, and comply
                with legal obligations.
              </p>
            </article>
            <article className="py-6">
              <h2 className="text-xl font-semibold text-gray-950 dark:text-gray-100">Data security</h2>
              <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                We use reasonable safeguards to protect your information from unauthorized access or disclosure.
              </p>
            </article>
            <article className="py-6 last:pb-0">
              <h2 className="text-xl font-semibold text-gray-950 dark:text-gray-100">Questions</h2>
              <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                Contact us at{' '}
                <a
                  className="font-medium text-coin-700 underline underline-offset-4 dark:text-coin-300"
                  href="mailto:info@coinsecuritymw.com"
                >
                  info@coinsecuritymw.com
                </a>{' '}
                if you have questions about this policy.
              </p>
            </article>
          </div>
        </section>
      </PageContainer>
    </PublicLayout>
  );
}
