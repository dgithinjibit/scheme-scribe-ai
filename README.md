#  Scheme Scribe AI
### CBC-Compliant Scheme of Work, Lesson Plan & Exam Generation Engine

[![React 18](https://img.shields.io/badge/Frontend-React_18_%2B_Vite-61dafb.svg)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript_5-blue.svg)](https://www.typescriptlang.org)
[![CBC Compliant](https://img.shields.io/badge/Pedagogy-KICD_%26_TSC_Ready-emerald.svg)](#pedagogical-rigor--cbc-compliance)
[![AI Architecture](https://img.shields.io/badge/AI_Engine-Gemini_2.5_Flash_%2B_Groq_Fallback-orange.svg)](#dual-provider-ai-engine)
[![Tests Passing](https://img.shields.io/badge/Vitest-Passing-brightgreen.svg)](#testing--verification)

**Scheme Scribe AI** automates the preparation of termly Schemes of Work, Lesson Plans, and Competency-Based Assessments for Kenyan primary and secondary schools. Built strictly around KICD (Kenya Institute of Curriculum Development) designs and TSC (Teachers Service Commission) quality standards, it turns hours of repetitive administrative paperwork into instant, inspection-ready documents.

---

## For Educators & School Leadership (Executive Summary)

### What Scheme Scribe AI Does
- **Generates Full-Term Schemes of Work:** Delivers weekly and termly schemes tailored to the official Kenyan school calendar (Weeks 1–11), including mid-term assessment and revision breaks.
- **Strict CBC / TSC Inspection Ready:** Matches official TSC audit columns: *Week, Lesson, Strand, Sub-Strand, Lesson Learning Outcomes (LLOs), Learning Experiences, Key Inquiry Questions, Learning Resources, Assessment Methods, and Reflection*.
- **Pioneering Emerging Tech Pathways:** Includes full CBC-structured curriculum designs for **Artificial Intelligence (Grades 6–12)** and **Blockchain & Digital Assets (Grades 6–12)** alongside traditional subjects (English, Kiswahili, Mathematics, Agriculture, Creative Arts, etc.).
- **Interactive & Printable Assessments:** Generates Grade 1–9 exams locked strictly to the term's scope with dual modes: interactive computer-based testing with AI marking, or clean, printable paper sheets.
- **Direct DOCX & Print Export:** Generates standardized Microsoft Word (`.docx`) tables and high-contrast printable formats ready for official stamp approvals.

### Pedagogical Guarantees
| Guarantee | Implementation in Scheme Scribe AI |
| :--- | :--- |
| **Strict KSA Outcome Sequence** | Every sub-strand outcome is ordered strictly into: **(a) Knowledge**, **(b) Skills**, and **(c) Attitudes**. |
| **Verified KICD Resources** | Lower primary (Grades 1–3) references exclusively cite official **KLB Visionary** titles; never generic placeholders. |
| **Banned Informal Verbs** | Replaces informal phrasing (e.g., *"carry out"*, *"find out"*, *"learn about"*) with sanctioned Bloom/CBC verbs (*"practice"*, *"identify"*, *"demonstrate"*). |
| **Age-Appropriate Progression** | Grade 6 emerging tech focuses on unplugged real-world analogies, escalating systematically to practical labs in Senior School. |

---

## For Engineers & System Architects (Technical Specification)

### System Architecture Overview

```text
[Teacher / Browser UI]
         │
         ├── Google OAuth / Lovable Cloud Auth Session
         ├── Dynamic CBC Curriculum Selector (Grades 1-12)
         │
         ▼
[Supabase / Lovable Cloud Edge Functions]
         │
         ├── POST /generate-scheme ──┐
         ├── POST /generate-exam   ──┼──> Dual-Provider AI Adapter
         └── POST /mark-exam       ──┘    │
                                          ├── Primary: Google Gemini 2.5 Flash (1M TPM)
                                          └── Fallback: Groq (openai/gpt-oss-120b)
                                                (bounded retry on 429 TPM exhaustion)
                                          │
                                          ▼
                         [12 Deterministic Guardrails Pipeline]
                                  │ (JSON schema validator)
                                  │ (KSA domain sequence enforcement)
                                  │ (Banned verb sanitization)
                                  │ (Echo/hallucination filter)
                                  ▼
                    [Inspection-Ready Scheme / Exam Payload]
