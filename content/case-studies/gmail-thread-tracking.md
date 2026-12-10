---
kind: study
title: Gmail thread tracking
slug: gmail-thread-tracking
metaTitle: "Gmail Thread Tracking | OLIANT"
metaDescription: "A Gmail thread-tracking app for a client, on Google Cloud and AWS Lambda, with infrastructure as code in OpenTofu (the open-source fork of Terraform)."
eyebrow: Case study
h1: Gmail thread tracking
intro: "A Gmail thread-tracking app for a client, on Google Cloud and AWS Lambda, with infrastructure as code in OpenTofu (the open-source fork of Terraform)."
summary: "A client's users needed to email their contacts from the platform and then copy replies back by hand. We built a Gmail thread-tracking app on Google Cloud and AWS Lambda, with infrastructure as code in OpenTofu (the open-source fork of Terraform)."
sections:
  - heading: Problem
    style: prose
    items:
      - text: "A client's users needed to email their contacts without leaving the platform, and then copy replies back into it by hand. That was slow and error-prone."
  - heading: What we built
    style: prose
    items:
      - text: "We built a Gmail integration that lets a client's users start conversations from the app's own interface, using their own Google Workspace accounts. Every reply, forward and new participant on those threads is then captured, analyzed and saved automatically."
      - text: "Users connect their Gmail account once, through Google-verified OAuth with sensitive-scope permissions. The app never reads the inbox: it only follows threads the user started through the app, and ignores everything else."
  - heading: How it runs
    style: prose
    items:
      - text: "The Gmail side runs on Google Cloud. The Gmail API sends as the user and receives change notifications. Cloud Pub/Sub streams those inbox events to the backend. Google Cloud IAM service accounts secure every Google-side call."
      - text: "The client's serverless backend is AWS Lambda, fronted by API Gateway. It receives the Google Cloud events and keeps a record of every tracked thread in PostgreSQL."
      - text: "The Google Cloud environment is described in OpenTofu, so it can be reviewed, repeated and handed over."
  - heading: Result
    style: prose
    items:
      - text: "The integration is live in production for the client. Threads started in the app are captured without someone copying each reply across by hand."
cta:
  title: Start with one workflow
  text: "Tell us which process takes too much time or goes wrong too often. We'll map it with you and show what can be automated and what needs a person."
  label: Book a workflow review
  href: /contact-us
related:
  - title: AI Engineering
    href: /solutions/ai-engineering
  - title: AI Quality
    href: /solutions/ai-quality
order: 1
updated: "2026-12-10"
---
