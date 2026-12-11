---
kind: study
title: Contractor payments in Latin America, automated without losing control.
slug: agentic-contractor-payments
metaTitle: "Agentic Payment Automation With Human Approval | OLIANT"
metaDescription: "An agentic workflow that prepares, batches and pays contractor payments through AstroPay, with human approval and Face ID before any money moves. Now running 400 payments a month in its pilot."
eyebrow: "Case study · AI Engineering · Human Operations"
h1: Contractor payments in Latin America, automated without losing control.
intro: "Pilot · Mexico · AstroPay · 400 payments a month"
summary: "400 payments a month in Mexico: prepared and batched by an agent, approved by people, authorised with Face ID, and reconciled in Odoo automatically."
sections:
  - heading: Client
    style: prose
    items:
      - text: "A company that pays contractors across Latin America for specific jobs. Client name to be announced when the platform launches formally (February 2027)."
  - heading: The problem
    style: prose
    items:
      - text: "Contractors are paid many small amounts for specific jobs, and each payment has to match an approved bill, go out in the right batch, and be recorded back in accounting. By hand it's slow and error-prone; fully automatic is too risky when money moves."
  - heading: What we built
    style: steps
    items:
      - title: Prepare
        text: "On request, the agent calculates the exact amount per person, finds the bills to pay in Odoo and marks them ready to pay, following the client's own business rules."
      - title: Batch
        text: "It groups the bills into batches by country and pay period, creates each batch in Odoo, and sends it to the responsible person for approval."
      - title: Approve
        text: "A person approves every batch. Nothing moves without that approval."
      - title: Verify
        text: "The transfer request goes to a secured service on AWS Lambda that checks where the request came from and that the batch exists and is approved. It then sends a short-lived, one-time link by SMS to an approver's phone with the batch details."
      - title: Authorise
        text: "The approver confirms the transfer is legitimate and authorises it with Face ID. A second check confirms their identity and that the request hasn't expired."
      - title: Pay and reconcile
        text: "The agent sends each payment through AstroPay's API, waits for confirmation, and marks every bill in Odoo as paid with its payment details."
  - heading: Built-in control
    style: prose
    items:
      - text: "Checkpoints at every stage let the team retry, pause or cancel the workflow."
  - heading: Where people stay in the loop
    style: prose
    items:
      - text: "Batch approval, and transfer authorisation with a one-time SMS link plus Face ID."
  - heading: Stack
    style: prose
    items:
      - text: "AI agent · Odoo · AstroPay API · AWS Lambda · SMS verification · Face ID"
  - heading: Results
    style: prose
    items:
      - text: "The pilot in Mexico sends 400 payments a month through AstroPay, every one approved by a person, authorised with Face ID and reconciled in Odoo."
  - heading: What's next
    style: prose
    items:
      - text: "The same agentic system is built to grow: more payments in Mexico, more Latin American countries through AstroPay, and a second gateway, Cresium in Argentina. Bills are routed to the right gateway and paid in separate batches."
cta:
  title: Start with one workflow
  text: "Tell us which process takes too much time or goes wrong too often. We'll map it with you and show what can be automated and what needs a person."
  label: Book a workflow review
  href: /contact-us
related:
  - title: AI Engineering
    href: /solutions/ai-engineering
  - title: Human Operations
    href: /solutions/human-operations
order: 2
updated: "2026-12-10"
---
