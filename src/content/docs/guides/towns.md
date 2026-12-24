---
title: "Homesteads, Towns and Wars"
description: "How to claim land on Mysterria, found a town or nation, pay its taxes and go to war."
---

**Claim ground, and nobody else can build there, break anything or open your chests.** Alone you own a small house with a lock. With friends, it is the same lock on a whole street, with a shared purse.

The game calls every claim a **land**. A small one is a **Homestead**.

## Your first Homestead

1. Go outside the cities and stand where the middle should be.
2. Type `/lands create` and a name.
3. Pay a small price. You start with almost enough.

You now own a square of land around you. You can add more pieces next to it, up to a limit.

**Do this before you put down your first chest.** Outside a claim, anyone can open it.

## Growing into a town

Invite people with `/lands trust` and their name. Every member lets you claim more ground. With five people you can start raising the level of your land, which gives you more space and cheaper upkeep.

## What it costs to keep

Every two weeks your land pays **upkeep** from its bank. If the bank is too empty, the money comes from the owner's own purse. If that is not enough either, **you lose ground**: the pieces you claimed last are given up, as many as you couldn't pay for. A new land pays nothing in its first two weeks, and the game warns you during the last week if the bank is too empty.

## War

Only towns with **at least five members on both sides** can go to war. If you live alone or with a few friends, nobody can declare war on you. Joining a nation changes that: its wars are your wars too, and you can lose your land in them.

A war is announced a day ahead. What the loser pays depends on the goal the attacker chose, from an hour of open chests to losing all claims.

## Good to know

* **You can keep your Homestead and still join a town.** You own one land at most, and you can be a member of others.
* **Your chests are safe, your body isn't.** Dying at home is an ordinary death.
* **Give your animals a name tag.** Named animals and villagers inside a claim take no damage from Beyonder powers.
* **Nobody can fight you at home**, unless the owner allows fighting there or you are at war.
* **The fifth member changes things.** From then on you can level up your land, and other towns can declare war on it.

## Where to find it

`/lands` opens almost everything: your land, the map, members, roles and invitations. The bank has no button. To put money in, type `/lands bank deposit` and the amount.

## In depth

### Prices

|     | Coppets |
|-----|---------|
| Found a land, 9 chunks included | 32      |
| Each further chunk | about 28 for the first one, and 2 more each time |
| Upkeep for each chunk, every two weeks | 12      |
| Rename | 512     |
| Hand the land to somebody else | 256     |

A full Homestead has 16 chunks. That is about 270 coppets once, and 192 every two weeks.

### Where you can't claim

* In a city or close to it, and on ground that is kept for a future city.
* At sea, and on any ground where PvP is allowed.
* Right next to another land, unless its owner lets you.
* Anywhere but the Overworld.

New chunks must touch the land you already have.

### What each role may do

| Role | What they can do at first |
|------|---------------------------|
| **Member** | build, break, farm, use chests and doors, pay into the bank |
| **Admin** | the same, and invite, remove and manage people |
| **Nation, Ally** | use doors and buttons, but not chests |
| **Everybody else** | walk in                   |

The owner can change all of this under **Roles**. You can also trust a visitor for a limited time: `/lands trust Jonas 3d`.

### Levels

You pay once from the land's bank and press **Level up**. A level is never lost.

| Level | Needs | Price | More chunks in total |
|-------|-------|-------|----------------------|
| **Homestead** |       |       |                      |
| **Hamlet** | 5 members | 8,192 | 50                   |
| **Parish** | 5     | 16,384 | 100                  |
| **Borough** | 5     | 32,768 | 150                  |
| **Domain** | 5     | 65,536 | 200                  |

Each level also makes upkeep a tenth cheaper. Every trusted member adds five chunks on top.

### Taxes

The owner can ask each member for up to 10 coppets every two weeks. **A member who can't pay is removed from the land.** Look at the tax before you join.

### Nations

A **Domain** can found a nation for 32,768 coppets with `/nations create`. Up to twenty lands can join. They pay their nation instead of upkeep, and a land that can't pay has to leave the nation.

### War, step by step

Both sides need five members, and their levels may be at most one apart. A nation counts with its own nation level, which starts at one, so a new nation can attack even a Homestead or a Hamlet. The attacker needs 5,000 coppets in the bank, and at least one defender must be online when war is declared. A new land can't be attacked on its first day.

1. The attacker marks the other land as an enemy and declares war, choosing how it is fought and what is at stake.
2. Both sides have **one day** to prepare.
3. The fight begins. Points come from beating enemies and from capturing flags. While it lasts, the two sides can attack each other almost everywhere except in cities.

| Goal | What the winner takes |
|------|-----------------------|
| **Raid** | for one hour, their people may open your chests and break common blocks |
| **Skirmish** | three quarters of the bank. Then neither side can be attacked for a week |
| **Annexation** | the loser loses all claims |
| **Vassalage** | the loser has to join the winner's nation |

The attacker can lose the same things. If you know you can't win a Skirmish, surrendering costs less than losing it.

A captured flag also frees that chunk from its owner. The winner doesn't get it.

### An example

Mira founds "Mira Shore" for 32 coppets and later adds the last seven chunks for about 238. She pays 192 every two weeks.

Four friends join, so there is room for more ground. They share the upkeep. They save 8,192 coppets and press **Level up to Hamlet**. The bank is empty now, but the level stays for good.

War has been possible since the fourth friend joined, because that made them five. If somebody declares it, they have a day to get ready.

## Common questions

**Can I be in two towns?** Yes, up to three. You can own a Homestead at the same time.

**Will my town be deleted if we can't pay?** No, but it shrinks: every chunk you can't pay for is lost, the newest first.

**I can't go to my land's spawn.** Teleporting to lands is switched off on purpose.

**How do I let everybody use something in my town?** Under **Roles**, choose **Untrusted**, and allow it there.

**I am stuck in somebody's land.** Type `/lands unstuck`.
