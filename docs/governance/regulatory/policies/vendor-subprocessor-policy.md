---
title: 'Vendor and Subprocessor Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, soc2, iso27001, vendors, subprocessors]
review_cycle: quarterly
---

# Vendor and Subprocessor Policy

## Purpose

Define how GTCX selects, assesses, contracts with, and monitors third-party
vendors and subprocessors — especially those that store, process, or transmit
customer or sovereign data. This policy governs supplier risk; the subprocessor
inventory below lists only vendors verified in use, not an aspirational roster.

## Scope

All external service providers material to the security, availability, or
confidentiality of GTCX systems and data. It distinguishes **subservice
organizations** (whose controls GTCX relies on and carves out of its own
assurance boundary) from **billing/functional vendors**.

## Policy statements

1. No production data flows to a vendor before a risk assessment proportionate
   to the data class and the vendor's role is completed.
2. Subservice organizations must have independent assurance (e.g. SOC 2 / ISO 27001) reviewed at onboarding and at least annually; complementary user-entity
   controls (CUECs) are recorded and owned.
3. Data-processing terms (DPA), data-residency commitments, and breach-notice
   obligations must be in the contract for any vendor touching personal or
   sovereign data. DPA execution is a Class S (legal) gate.
4. This inventory is authoritative and updated on any add/change/remove. New
   subprocessors are announced through the customer-facing change process.
5. LLM providers are not contracted ad hoc; model traffic is routed and
   cost-governed through the baseline-os cost-router, which is the control point
   for provider selection and data handling.

## Subprocessor and vendor inventory (verified in use, 2026-07-03)

| Vendor                                             | Role                                                   | Data / scope                                                 | Category                            | Assurance action                                                                  |
| -------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------- | --------------------------------------------------------------------------------- |
| Amazon Web Services (af-south-1)                   | Primary cloud hosting, compute, storage, database, KMS | Hosts all production data; sovereign residency in af-south-1 | Subservice organization (carve-out) | Rely on AWS SOC/ISO reports; CUECs owned by GTCX                                  |
| Flutterwave                                        | Payments / billing processing                          | Billing data                                                 | Functional vendor                   | Payment-processor assurance review                                                |
| LLM providers (routed via baseline-os cost-router) | Model inference                                        | Prompt/response traffic per routing policy                   | Functional vendor (governed)        | Provider terms + data-handling verified at cost-router; see `baseline cost-route` |

No other subprocessors are asserted. Vendors not on this list are out of scope
until added by change.

## Implementing controls and evidence

| Control                                                 | Evidence path                                               | Status                                          |
| ------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| Subservice reliance on AWS (residency, encryption, KMS) | Control matrix CC6.6/6.7/P rows; live sovereign KMS aliases | designed                                        |
| LLM provider routing control point                      | baseline-os cost-router (`baseline cost-route --json`)      | designed                                        |
| Credential SoR + audited access to provider creds       | bridge-os Baseline vault (see repo credential policy)       | designed                                        |
| Vendor risk-assessment records                          | vendor assessment files                                     | requires operating evidence (Type II)           |
| Annual subservice report review                         | review log                                                  | requires operating evidence (Type II)           |
| Executed DPAs                                           | contract repository                                         | **PLANNED** (DPA execution, Class S legal gate) |

## Roles

- **Vendor owner:** fabric-os for infrastructure vendors; product owner for
  functional vendors.
- **Risk assessment:** agent:security-engineer, escalating to CISO.
- **Contract / DPA authority:** Legal (Class S).
- **LLM routing owner:** baseline-os.

## Review cadence

Quarterly inventory review; annual per-subservice assurance-report review; and
on any vendor add/change/remove.

## Mapped criteria

- **SOC 2:** CC9.2 (vendor and business-partner risk management), CC3.2 (risk
  identification), and the carve-out disclosures supporting CC6.x reliance on AWS.
- **ISO 27001 Annex A:** A.5.19, A.5.20, A.5.21, A.5.22 (supplier relationships,
  addressing security in agreements, ICT supply chain, monitoring and change),
  A.5.23 (cloud service security).
