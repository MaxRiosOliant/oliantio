import { site } from "@/config/site"

export const home = {
  insights: {
    title: "OLIANT’s Insights",
    text: "Dive into OLIANT's thought leadership, highlighting the trends, innovations, and insights that shape the ever-evolving tech landscape.",
    cta: "View All Posts",
    ctaHref: "/blog",
  },
  footer: {
    badge: {
      src: "/images/home/badge.avif",
      alt: "BBB Accredited Business",
      width: 366,
      height: 95,
    },
    formTitle: "Get in touch",
    formText:
      "Get insights from experts on building websites and increasing your visibility with Digital Marketing and SEO",
    contact: "Contact Us",
    contactHref: "/contact-us",
    schedule: "Schedule a Call",
    scheduleHref: "/schedule-a-call",
    emailLabel: "Your email address",
    terms:
      "I agree to receive the OLIANT newsletter and accept the Privacy Policy. You can unsubscribe at any time.",
    termsLink: "Privacy Policy",
    termsHref: "/privacy-policy",
    processingConsent: "I agree to the processing of my information as described in the Privacy Policy.",
    subscribe: "Subscribe",
    socialTitle: "Follow Us",
    social: [
      {
        label: "Facebook",
        href: site.social.facebook,
        icon: "/images/home/social-facebook.svg",
      },
      {
        label: "Instagram",
        href: site.social.instagram,
        icon: "/images/home/social-instagram.svg",
      },
      {
        label: "LinkedIn",
        href: site.social.linkedin,
        icon: "/images/home/social-linkedin.svg",
      },
      {
        label: "X",
        href: site.social.x,
        icon: "/images/home/social-x.svg",
      },
      {
        label: "YouTube",
        href: site.social.youtube,
        icon: "/images/home/social-youtube.svg",
      },
    ],
  },
} as const

export type HomeContent = typeof home
