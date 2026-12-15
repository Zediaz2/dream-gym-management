# Requirements — Dream Gym

Source of truth for what we know about the gym. **Confirmed** = told to us. **TBD** = unknown; build as a setting, do not guess.
Update this file whenever something new is learned.

## About
- Business: Dream Gym, small local gym (Philippines). Owner: Kuya Orlie. Employee at the counter: Kuya Dick (a substitute covers sometimes).
- Current process: notebook. Staff write the person's name and highlight members with a highlighter.
- Approach: build the system first, then pitch to the owner with a working demo, then pilot.

## Confirmed
| Area | Fact |
|---|---|
| Walk-in rates | Regular ₱40, Student ₱30 |
| Traffic | About 15+ people/day; peak from about 6pm onward |
| Membership | Monthly plan |
| Problem to solve | Expired/unpaid people slip in during busy hours; hard to see sales and members |
| Products | Protein powder and creatine, sold per sachet (drinks were also mentioned originally) |
| Stock tracking | Not needed |
| Payments | Cash and GCash (most customers use GCash). Maya maybe. No bank transfer |
| Receipts | Not needed |
| Printer | Not needed |
| Expenses | Must be tracked |
| Shift cash count | Wanted |
| Reports wanted | Daily sales, monthly profit, best-selling items, memberships expiring, attendance trends |
| Owner access | Owner wants to check sales from his phone (much better) |
| Roles | Owner / Staff / Relief with different access |
| Devices | Must run well on old, low-end devices |

## TBD (ask the owner; build as settings)
- Membership price (and any other plans/promos)
- Number of active members
- Pause/freeze rules and grace period after expiry
- Exact devices (OS, RAM, browser), internet reliability, brownout frequency
- Drinks: which ones, and prices
- Credit ("utang") to regulars
- Maya as a separate payment type
- Language preference: English, Filipino, or both
- Pricing/payment arrangement between us and the owner (business side)

## Permissions
| Action | Staff | Relief | Owner |
|---|---|---|---|
| Check in, walk-in, product sale, payment | Yes | Yes | Yes |
| Open / close shift | Yes | Yes | Yes |
| Add / renew member | Yes | Yes | Yes |
| Record expense | Yes | No | Yes |
| Void a transaction | Request only | No | Yes |
| Change prices / rates / products | No | No | Yes |
| See profit and full reports | No | No | Yes |
| Manage users | No | No | Yes |

## Business rules (draft — confirm)
- Member status: **Active** (expiry in the future), **Expiring** (within 5 days, configurable), **Expired**.
- Expired members cannot be checked in; staff must renew or charge as walk-in.
- Expected shift cash = starting cash + cash sales − cash expenses paid from the till. Variance = counted − expected.
- Profit = income − expenses (restocking is recorded as an expense because stock is not tracked).
