---
title: "Homesteads, Towns and Wars"
description: "How to claim land on Mysterria so nobody can open your chests, how to turn it into a town, what it costs to keep and when somebody can declare war on you."
---

Claim the ground before you put down your first chest, because outside a claim anyone can open your chests and break your walls. Inside your claim, strangers can only walk around.

The game calls every claim a **land**. When you start alone, your land is a small one, called a **Homestead**.

## Claiming your first land

Leave the city, stand where the middle of your land should be and type `/lands create` and a name. This costs 32 coppets, and you start the game with almost that much. You now own a square of 9 chunks around you.

Later you can add more chunks, but each new one has to touch the land you already have. A Homestead can grow to 16 chunks. For all 16 you pay about 270 coppets in total.

You can't claim in or close to a city, on ground that is kept for a future city, at sea, or anywhere PvP is allowed. You also can't claim right next to another land, unless its owner lets you. All of this only works in the Overworld.

`/lands` opens the menu for almost everything else, with your land, the map, members, roles and invitations. You can't teleport to your land. If you get stuck in somebody else's land, type `/lands unstuck`.

<details>
<summary>What land costs</summary>

| What you pay for | Coppets |
|------------------|---------|
| Creating a land, with 9 chunks | 32 |
| Each further chunk | about 28 for the first one, then 2 more each time |
| Upkeep for each chunk, every two weeks | 12 |
| Renaming the land | 512 |
| Giving the land to somebody else | 256 |

</details>

## Paying for it every two weeks

Your land has its own bank, and every two weeks it pays **upkeep** from there. A full Homestead with 16 chunks pays 192 coppets. The first two weeks are free.

The bank has no button in the menu. To put money in, type `/lands bank deposit` and the amount. If the bank is too empty, the game warns you in the last week before you have to pay. If there still isn't enough on that day, the money comes from the owner's own [wallet](/guides/economy/).

**If the owner can't pay either, you lose ground.** You lose as many chunks as you couldn't pay for, starting with the ones you claimed last. The land itself isn't deleted.

## What is safe at home

Nobody can open your chests or fight you in your land, unless the owner allows it or you are at war. You can still die at home in other ways, and then it is an ordinary [death](/magic/death/).

Give your animals and villagers a name tag. Beyonder powers can't hurt them inside a claim if they have a name.

## Letting other people in

Invite somebody with `/lands trust` and their name, and they become a **Member**. They can build, break, farm, open chests and doors, and pay into the bank, so only trust people you would give your chests to. If a friend is only visiting, add a time. `/lands trust Jonas 3d` lets Jonas in for three days.

An **Admin** can do the same as a member and also invite, remove and manage people. Players from your nation and your allies can use doors and buttons, but not chests. The owner can change all of this under **Roles**. What you allow there for **Untrusted** counts for everybody.

You can own only one land, but you can be a member of others, up to three towns. You don't have to give up your Homestead to join a town.

Before you join, look at the tax. The owner can ask every member for up to 10 coppets every two weeks, and **a member who can't pay is removed from the land**.

## Growing into a town

Every person you trust gives you room for five more chunks. When you are five people, you can also raise the level of your land. You pay once from the land's bank and press **Level up**, and you never lose that level again.

The first level, **Hamlet**, costs 8,192 coppets. It gives you room for 50 more chunks. Every level makes the upkeep a tenth cheaper.

The highest level is **Domain**. A Domain can found a nation with `/nations create` for 32,768 coppets, and up to twenty lands can join it. They pay their nation instead of upkeep, and a land that can't pay has to leave the nation.

<details>
<summary>All levels and their prices</summary>

| Level | People needed | Price in coppets | More chunks in total |
|-------|---------------|------------------|----------------------|
| Homestead | none | none | none |
| Hamlet | 5 | 8,192 | 50 |
| Parish | 5 | 16,384 | 100 |
| Borough | 5 | 32,768 | 150 |
| Domain | 5 | 65,536 | 200 |

The five chunks for each trusted member come on top of this.

</details>

## When somebody can declare war on you

War needs at least five members on both sides, so nobody can declare war on you if you live alone or with up to three friends. **This changes when the fifth person joins your land, and also when you join a nation.** The nation's wars are your wars too, and you can lose your land in them.

There are a few more limits. A new land can't be attacked on its first day. The levels of the two lands can be at most one apart. A nation counts with its own nation level, which starts at one, so a new nation can attack even a Homestead or a Hamlet. The attacker needs 5,000 coppets in the bank, and at least one defender has to be online when the war is declared.

## How a war goes

The attacker marks the other land as an enemy, declares war, and chooses how it is fought and what the winner gets. Then both sides have one day to prepare.

You get points for beating enemies and for capturing flags. The two sides can attack each other almost everywhere except in cities. If you capture a flag, the enemy loses that chunk, but you don't get it.

What the loser pays depends on the goal the attacker chose, and the attacker can lose the same things.

After a **Raid**, the land is open for an hour. The winner's people may open the loser's chests and break common blocks. After a **Skirmish**, the winner takes three quarters of the loser's bank, and after that neither side can be attacked for a week. After an **Annexation**, the loser loses **all claims**, and after a **Vassalage**, the loser has to join the winner's nation.

If you know you can't win, surrender, because that costs less than losing.
