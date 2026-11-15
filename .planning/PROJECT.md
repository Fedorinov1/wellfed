# Well Fed

## What This Is

Well Fed is a comprehensive backend REST API for a restaurant management and online ordering system, developed as an academic university project. It streamlines both dine-in operations and online deliveries by covering menu cataloging, table reservations, multi-item order tracking, delivery couriers, ingredient inventory control, and business sales analytics.

## Core Value

A robust, strictly layered Spring Boot REST backend with full CRUD, custom JPQL analytics, scheduled automation, and explicit business entity assignment patterns for complete restaurant operations.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Module 1: Carte & Categories (Plat, Categorie) with full CRUD, pricing, availability, and derived Spring Data queries.
- [ ] Module 2: Tables & Reservations (TableRestaurant, Reservation) with booking management, derived queries, and status handling.
- [ ] Module 3: Orders (Commande, LigneCommande) with dish association, multi-item order tracking, and order lifecycle states.
- [ ] Module 4: Deliveries & Couriers (Livreur, Livraison) with driver assignment and delivery dispatch tracking.
- [ ] Module 5: Inventory & Stock (Ingredient) linked to dishes with quantity tracking, threshold alerts, and recipe associations.
- [ ] Module 6: Sales Analytics with custom JPQL queries for revenue aggregation, best-selling dishes, and order statistics.
- [ ] Service Layer Implementation of 6 business assignment/unassignment patterns (cascade save, 1-1 / N-1 setter assignment, collection .add(), parent creation with existing child, unassignment via null, and collection .remove()).
- [ ] Scheduled Automation (@EnableScheduling): auto-canceling expired unconfirmed reservations, logging low-stock ingredient alerts.
- [ ] Automatic Database Seeding (CommandLineRunner) preloaded with realistic demo data across all modules for immediate grading & testing.
- [ ] API Documentation & Testing with OpenAPI / Swagger UI (springdoc-openapi).

### Out of Scope

- User Authentication & Authorization (Spring Security / JWT) — Kept open deliberately for frictionless academic grading and Swagger UI testing.
- Frontend Web/Mobile Application — Project is scoped strictly as a backend REST API.
- Payment Gateway Integration (Stripe/PayPal) — Payment status is handled logically within order entities without third-party gateways.

## Context

- Academic university project emphasizing Spring Boot best practices, JPA relationship mastery, and query techniques.
- Architecture: Strict layered architecture (Entities, Repositories, Services, REST Controllers).
- Frameworks & Libraries: Java 17, Spring Boot 3.x, Maven, Spring Data JPA, MySQL, Lombok, springdoc-openapi.
- Entity naming convention: French entity classes (`Plat`, `Categorie`, `TableRestaurant`, `Reservation`, `Commande`, `LigneCommande`, `Livreur`, `Livraison`, `Ingredient`).
- API endpoint convention: French REST paths (`/api/plats`, `/api/categories`, `/api/tables`, `/api/reservations`, `/api/commandes`, `/api/livraisons`, `/api/livreurs`, `/api/ingredients`, `/api/analytics`).

## Constraints

- **Tech Stack**: Java 17, Spring Boot 3.x, Maven, Spring Data JPA, MySQL — Mandated academic requirements.
- **Architecture**: Strict 4-layer architecture (Entities -> Repositories -> Services -> Controllers).
- **ORM Patterns**: Must implement all 6 relationship assignment/unassignment patterns across service classes.
- **Query Types**: Must demonstrate derived queries (`findBy...`), custom JPQL (`@Query`, `@Param`, `@Modifying`, `@Transactional`).
- **Automation**: Must use `@EnableScheduling` and `@Scheduled` background tasks.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| No Spring Security / Open Endpoints | Simplifies evaluation and Swagger UI testing for university grading | — Pending |
| Automatic CommandLineRunner Data Seeder | Enables instant demo and testing of all modules without manual setup | — Pending |
| French REST paths matching French Entities | Consistency across codebase and HTTP routes (`/api/plats`, `/api/commandes`, etc.) | — Pending |
| MySQL with Spring Data JPA | Mandated tech stack requirement for persistence | — Pending |
| springdoc-openapi for Swagger UI | Standard OpenAPI documentation tool for Spring Boot 3 | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-15 after initialization*
