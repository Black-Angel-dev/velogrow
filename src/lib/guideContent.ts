// Generated from the VeloGrow user guide sources. Edit the Markdown source, then regenerate.

export interface GuideSection {
  id: string;
  title: string;
  /** Markdown body, without the title line. */
  body: string;
}

export const GUIDE_TITLE = 'VeloGrow User Guide';

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "welcome",
    title: "Welcome and how VeloGrow works",
    body: `VeloGrow is a marketplace where farmers and produce businesses sell to buyers, and where the money is protected until the goods arrive. It was built for Nigerian agricultural trade, so prices are in Naira (₦) and payouts go to Nigerian bank accounts.

## What you can do here

- **Sellers** list produce (maize, rice, tomatoes, soybeans and more), set one or more pricing packages, accept orders, dispatch goods, and withdraw money once a deal is cleared.
- **Buyers** browse listings, post demands for produce they want, order samples or bulk quantities, join group buys to get a lower price, fund escrow, confirm receipt, and rate sellers.
- **Cooperatives and organisations** can add team members with specific roles (manager, financial auditor, support officer) and approve payouts together.

## The core idea: escrow

When a buyer pays for a deal, the money goes into escrow. It is held by VeloGrow and the seller cannot touch it yet. The seller dispatches the goods and uploads delivery proof. The buyer then has 72 hours to inspect the goods. If the buyer confirms, the money is released to the seller. If the buyer disputes, an admin decides. If the buyer does nothing for 72 hours, the money is released automatically. Section 10 explains this in detail.

## The main parts of the website

| Area | Where to find it | What it is for |
|---|---|---|
| Dashboard | Home | Your summary: money, active deals, credit score, recent contracts |
| Nexus Hub | Nexus Hub | The marketplace: listings, buyer demands, quotes and prices |
| Contracts | Contracts | Every deal you are part of, with its chat and actions |
| Wallet | Wallet | Your available balance, withdrawals and transaction history |
| Analytics | Analytics | Sales and contract statistics for sellers |
| Team | Team | Members and roles for cooperative accounts |
| Support | Support | Vela, the AI assistant, and a way to reach the VeloGrow team |
| Settings | Settings | Profile, security, notifications, plan, display and legal |

## Test mode

While VeloGrow is being tested, payments and payouts may run through Paystack test mode. In test mode no real money moves. Your team will tell you when live payments are switched on.

## How to use this guide

Every section can be read on this page, or downloaded (Settings, Legal & Disputes, User Guide) as an HTML file for reading offline. The full guide is available as one file, in HTML for reading in a browser, or in Markdown for any text editor.
`,
  },
  {
    id: "account",
    title: "Creating your account and signing in",
    body: `## Signing up with email

1. Open VeloGrow and go to the sign-up form.
2. Enter your email and a password. The password must be at least 6 characters, and you must type it twice.
3. Choose your account type:
   - **Individual**: a farmer, trader or buyer acting for yourself.
   - **Cooperative / Organization**: a farmers' cooperative, company or group. Cooperatives can invite team members and need two approvers for large withdrawals (see section 17).
4. Choose your role: **Seller** (you sell produce) or **Buyer** (you buy produce).
5. Enter your details: first name, last name, username and organisation name if you chose cooperative.
6. Check your email and open the confirmation link. Until your email is confirmed, the account cannot sign in fully.

## Signing up or signing in with Google

Use the Google sign-in option. Your name is filled in from your Google account. If anything is missing (for example, your username), VeloGrow shows a **finish setup** step before you reach the dashboard.

## Signing in

Enter your email and password, then sign in. If you forget your password:

1. Choose **Forgot password**.
2. Enter your email. VeloGrow sends a one-time code to that address.
3. Enter the code, then choose a new password (at least 6 characters).

## Joining a cooperative through an invite

If a cooperative invited you, open the invite link from your email. The sign-up form remembers the invite, and when you finish you become a member of that cooperative with the role you were given. You will see a notification that you joined. See section 17.

## Keeping your account safe

- Do not share your password or the one-time codes that VeloGrow emails you. VeloGrow staff will never ask for them.
- Use **Settings → Security** to change your password and your email (see section 21).
- If you see a sign-in or activity you do not recognise, change your password immediately and contact the VeloGrow team (section 20).
`,
  },
  {
    id: "dashboard",
    title: "Your dashboard",
    body: `The dashboard is the first page after you sign in. It gives you a summary of your money and your deals.

## The four main cards

- **Available to withdraw (sellers).** Money from cleared deals that you can request to take out now. It excludes money still in escrow and money you have already requested or been paid.
- **Funds in Escrow (buyers).** Money you have paid into deals that are not yet complete.
- **Active contracts.** The number of deals that have not been cleared or cancelled yet.
- **Credit score.** Your trust score on VeloGrow, from 0 to 100. Section 15 explains how it changes.

The numbers update when a contract changes status, so the dashboard is a quick way to see what needs your attention.

## Recent contracts

The dashboard lists your most recent contracts with their status. Choose a contract to open it in **Contracts**, where you can act on it (section 9).

## Quick links

The dashboard links to the places you use most: Nexus Hub, your Contracts, your Wallet and Settings.

## Tips

- If your available balance looks wrong, check the **Transaction history** on the Wallet page (section 13). It lists every movement.
- The dashboard shows only your ten most recent contracts. The Contracts page shows all of them, with filters.
`,
  },
  {
    id: "profile",
    title: "Your profile and public seller page",
    body: `## Editing your profile

Go to **Settings → Profile**. You can change:

- **Organization name** (cooperatives): the name buyers see for your business, for example "Oyo State Farmers Co-op".
- **First name and last name.**
- **Username**: your public name on VeloGrow, used on listings, reviews and seller pages. Pick something people will recognise. It must be unique.
- **Phone number**: saved on your profile for contact.
- **Avatar**: a profile picture.

Your **email** is shown but cannot be changed on this page. Change it in **Settings → Security** (section 21).

Choose **Save Changes** after editing.

## Your public seller page

Anyone signed in to VeloGrow can open a seller's page from a listing or a review. The page shows:

- The seller's name or organization and username.
- Their average rating and the number of reviews.
- Their tier badge, if they have one (section 15).
- Their current listings.
- Their most recent reviews, with the reviewer's username and date.

Your credit score is shown to others only where the seller card displays it. Your email address and phone number are not shown on the public page.

## Why your username matters

Your username appears next to every review you leave and every listing you post. Changing it later is possible, but reviews keep the name they were written with.
`,
  },
  {
    id: "nexus-browse",
    title: "Nexus Hub: browsing the market",
    body: `Nexus Hub is the marketplace. Open it from the main menu.

## The tabs

- **Listings.** Produce that sellers have posted for sale. This is where buyers start.
- **Buyer Demands.** What buyers say they want to buy. Sellers can send a quote on a demand.
- **My Quotes.** Quotes you have sent (sellers) or received (buyers), and their status.
- **Prices.** Market price trends for each commodity (section 18).

Each tab remembers nothing from the others. When you switch tabs, the search text and the commodity and region filters reset, so a filter you set on Listings will not hide your Demands.

## Searching and filtering

- **Search** matches the listing title or the commodity name. It filters as you type, no need to press Enter.
- **Commodity** narrows to one produce type.
- **Region** narrows to a state or region the seller or buyer entered.

## Reading a listing card

Each card shows:

- The photo (a placeholder appears if there is no photo).
- The title and the commodity.
- The **price per unit** in ₦, and the unit (for example, per kg or per bag).
- Badges:
  - **Traceable**: the seller added farm, origin or harvest details, and the listing has a batch code.
  - **Group**: group buying is available on this listing (section 8).
  - **Promoted**: the seller paid to feature the listing.
  - **Perishable** or **Long-lasting**: how long the listing stays up (section 6).
  - **Sold out**: a contract has claimed the listing.

## Opening a listing

Select a card to open the full listing. You see:

- All photos, with arrows to move between them.
- The **packages** (pricing tiers). Select one to see what it includes, its price, its quantity and how many days delivery takes.
- The **sample** package, if the seller offers one.
- The **group buy** section, if the listing has group buying.
- The **Where this batch comes from** section: farm name, origin, harvest date and the batch code.
- The seller's rating, review count and tier badge.
- The most recent reviews on the seller.
- The **Message Seller** button (or **Order Sample** when a sample package is selected).

## Reading a buyer demand

Open a demand to see what the buyer wants: commodity, grade, quantity, unit, target price per unit (if given), timeline, region, notes and photos. An **Urgent** badge marks demands the buyer needs fast. Sellers use the **Send quote** button on a demand (section 7).

## Tips

- Use the Prices tab before you quote or buy, so you know what similar produce is selling for.
- Check the seller's rating and reviews before you pay anything.
- A listing with the **Traceable** badge shows where the produce came from. Ask questions in the contract chat before funding if you need more detail.
`,
  },
  {
    id: "listings",
    title: "Selling: creating and managing listings",
    body: `A listing is one product you want to sell. Create one from **Nexus Hub → Listings → New Listing**. Only sellers can create listings.

## The fields, in order

1. **Commodity.** The produce, for example Maize, Rice, Tomatoes, Soybeans.
2. **Grade.** The quality grade, for example Grade A.
3. **Title.** Optional. If you leave it blank, VeloGrow builds a title from the commodity and grade.
4. **Available quantity and unit.** How much you have, and in what unit (kg, bag, ton, crate).
5. **Region.** Where the produce is. Buyers filter by region.
6. **Photos.** Add clear photos of the produce.
7. **Farm and origin details (optional).** Farm name, origin location and harvest date. Adding these gives the listing the Traceable badge.
8. **Packages (pricing tiers).** See below. Every listing needs at least one package.
9. **Group buying (optional).** Minimum order and group price (section 8).
10. **How long it stays up.** Perishable or long-lasting (see below).

## Packages (pricing tiers)

A listing can have several packages. Each package is one way a buyer can buy from you, for example:

- "Small bag, 100 kg, ₦45,000, delivered in 3 days"
- "Bulk container, 5 tons, ₦900,000, delivered in 7 days"

Each package has:

- **Name.** What the buyer sees.
- **Price (₦).** The total price for that package.
- **Quantity and unit.** How much the package contains.
- **Delivery days.** How many days delivery takes.
- **Sample.** Tick this for a sample package (see section 8).
- **What's included.** A short description, for example "5 tons of Grade A maize, bagged, loaded at Oyo depot".

The listing's headline price per unit comes from the lowest package. Add as many packages as you want.

## Perishable or long-lasting

This is your choice as the seller. It decides whether the listing expires.

- **Perishable** (tomatoes, leafy vegetables, fresh fruit, fish). It expires after the number of days you choose: 7, 14, 21 or 30. If nobody claims it by then, it is removed automatically. You get a notification 3 days before it is removed. You can renew it from your listing card to start the countdown again.
- **Long-lasting** (rice, beans, garri, maize, cocoa, sesame). It stays up until it is claimed by a contract or sold out. It does not expire.

A listing that is claimed by a contract is never removed automatically while that contract is running.

## After you publish

- **Edit.** You can edit a long-lasting listing at any time. You can also edit a perishable listing; its expiry date stays the same unless you renew it.
- **Renew (perishable only).** Starts the countdown again for the same number of days.
- **Promote.** Pay to feature the listing for 7 days. The Promote button shows the price. Pro sellers get a discounted rate (section 16).
- **Delete.** Removes the listing from Nexus Hub.
- **Sold out.** When a buyer's contract claims the listing, it shows as sold out and no longer takes new orders.

## Batch codes

You do not type a batch code. VeloGrow creates one automatically when you publish, in the format VG, then 3 letters of the commodity, then the year and month, then 5 random characters. For example VG-MAI-2611-7F3A2 is a maize listing published in November 2026. Buyers see it on the listing, so a batch can be recognised later.

## Tips for sellers

- Use clear photos in daylight, showing the actual produce.
- Write what is included in each package. Buyers rely on it when they compare.
- Set delivery days honestly. Late delivery lowers your credit score (section 15).
- Keep your available quantity up to date. When it runs out, the listing will not be able to take new orders.
`,
  },
  {
    id: "demands",
    title: "Buying: posting demands and getting quotes",
    body: `A demand is a request from a buyer saying what they want to buy. Sellers respond with a quote. Use demands when you cannot find a listing that matches what you need.

## Posting a demand (buyers)

1. Go to **Nexus Hub → Buyer Demands** and choose **New Demand**.
2. Fill in:
   - **Commodity** and **grade**.
   - **Quantity** and **unit**.
   - **Target price per unit (₦).** Optional. Sellers see it, and it helps them decide whether to quote.
   - **Timeline.** For example "2 weeks" or "before the harvest season ends".
   - **Region.** Where you want the produce delivered or collected.
   - **Notes.** Anything else, such as packaging or quality needs.
   - **Photos.** Optional reference photos.
   - **Urgent.** Tick this if you need the produce quickly. Urgent demands are shown first.
3. Submit. The demand appears on the Buyer Demands tab while it is **open**.

Your demands stay visible until they are closed. If you cannot see a demand you posted, check that the search box and the filters are empty, because they hide items that do not match.

## Quoting a demand (sellers)

1. Open a demand and choose **Send quote**.
2. Enter the quantity you can supply, your price per unit and your delivery terms.
3. The total is calculated for you. Submit the quote.

You can see the quotes you have sent on **My Quotes**. A demand you have already quoted shows "Quote submitted" so you do not send duplicates.

## Accepting a quote (buyers)

When a seller quotes your demand, the quote appears on **My Quotes**. Accept the quote you want. VeloGrow then creates a contract between you and that seller, at the quoted price and quantity.

The new contract appears under **Contracts**, in the **Negotiating** stage. Go there to talk to the seller and then fund escrow (sections 9 and 10).

## When a demand closes

A demand that is no longer open is removed from the Buyer Demands list. Only open demands are shown to sellers.

## Tips

- Give a target price if you have one. Sellers respond faster to clear prices.
- Mark a demand urgent only when it really is urgent. It is shown above the others.
- Check the Prices tab (section 18) before you set a target price.
`,
  },
  {
    id: "buying",
    title: "Buying: samples, bulk orders and group buying",
    body: `There are three ways to buy from a listing. Each one starts a contract in the Negotiating stage.

## 1. Sample order

A sample is a small quantity, usually one per buyer, so you can check the quality before you commit to a bulk order.

- Sellers mark a package as a **sample** when they offer it (section 6).
- Select the sample package on the listing. The button changes to **Order Sample**.
- You can only have one open sample order per listing. Once the sample is cleared, you can order in bulk from the same listing.
- When a sample contract is cleared, the Contracts page shows an **Order in bulk** button that takes you back to the listing.

## 2. Bulk order (a regular package)

- Select the package you want.
- Choose **Message Seller**. VeloGrow opens a contract with that seller, at that package's price and quantity, and sends the seller a message saying you want that package.
- If you already have an open contract on the same listing, VeloGrow opens that one instead of creating a second.

## 3. Group buying

Some listings have group buying: a minimum order and a lower group price.

- The listing shows the **minimum order** and the **group price per unit**.
- Each buyer who joins is part of a group pool for that listing. Pools run for a limited time, and the card shows how many days are left.
- When the group reaches the minimum, every buyer gets their own contract at the group price. Each buyer then funds their own escrow.
- If the group does not reach the minimum in time, the pool closes and no contracts are created at the group price.

Group buying is how you get the discount: the group price is lower than the normal package price.

## What happens after you choose

In every case you land on the contract page, with the chat open. Talk to the seller there to confirm delivery details, then fund escrow when you are ready (section 9).

## Tips

- Order a sample before a large bulk order, especially for a new seller.
- Check the seller's rating and reviews first (section 14).
- Do not pay outside VeloGrow. Escrow protects you only when you fund the contract on the website.
`,
  },
  {
    id: "contracts",
    title: "Contracts: the full journey from negotiating to cleared",
    body: `A contract is one deal between one buyer and one seller. You see all your contracts under **Contracts**.

## The list

- Filter by **All**, **Active** (not yet cleared or cancelled), **Cleared** or **Disputed**.
- Each row shows the title, the status, the amount and the other party.

## The stages

A contract moves forward through these stages:

1. **Negotiating.** The contract has been created. Buyer and seller agree the details in the chat.
2. **Funded.** The buyer has paid into escrow. The seller can see the money is secured.
3. **Dispatched.** The seller has sent the goods.
4. **Inspection.** The seller has uploaded delivery proof. The buyer has 72 hours to check the goods.
5. **Cleared.** The buyer confirmed the goods, or the 72 hours passed without a dispute. The money is released to the seller.

Two other stages exist for exceptions:

- **Disputed.** The buyer raised a dispute during inspection (section 11).
- **Refunded.** An admin decided the buyer should get their money back (section 12).
- **Cancelled.** The database allows either party to cancel a contract that is still in Negotiating. If you need this, ask the VeloGrow team for help (section 20).

## What each party does at each stage

**Negotiating**
- Buyer: agree the details in the chat, then fund escrow with **Fund Escrow**. Payment goes through Paystack.
- Seller: agree the details and wait for funding.

**Funded**
- Seller: choose **Mark as Dispatched**, optionally add the driver's name and phone, then **Confirm Dispatch**.

**Dispatched**
- Seller: choose **Upload Delivery Proof**, add at least 2 photos of the goods as delivered and a short note of at least 10 characters, then **Upload & Start Inspection**.

**Inspection**
- Buyer: check the goods. Then choose **I've Received It, Release Funds** if they are fine, or **Dispute** if they are not (section 11).
- Seller: wait for the buyer. If the buyer disputes, respond with evidence within 48 hours.
- If the buyer does nothing for 72 hours, the money is released to the seller automatically.

**Cleared**
- Buyer: leave a review of the seller (section 14).
- Seller: the money is in your available balance. Withdraw it from the Wallet (section 13).

## The contract page

Open a contract to see:

- The **stage line**, showing where the deal is.
- The parties, quantity, unit price, total amount and the platform fee.
- The **inspection countdown** during Inspection.
- The **delivery proof** photos and note, when uploaded.
- The **event history**: every change of stage with the time and who made it.
- The **Messages** chat between the buyer and the seller. New messages appear straight away, and you see "typing…" when the other person is typing.
- The action buttons for your role at the current stage.

## Messages

Use the chat to agree quantity, delivery, collection points, driver details and any questions before funding. Keep disputes and evidence in the chat too, because it is part of the record an admin reads.

## Tips

- Do not move forward (funding, dispatching, releasing) until both sides agree what is being delivered.
- Upload clear delivery photos that show the quantity and condition of the goods.
- Check the event history if you are unsure what happened.
`,
  },
  {
    id: "escrow-fees",
    title: "Escrow and fees: where your money is",
    body: `## What escrow means

Escrow means the money is held by VeloGrow, not by the buyer or the seller, until the deal is complete. The seller cannot withdraw money that is still in escrow, and the buyer cannot take it back once it has been released (except through a dispute, section 11).

## Where the money goes, step by step

1. **Buyer funds the contract.** Payment goes through Paystack. The contract becomes Funded and the amount is held in escrow.
2. **Seller dispatches and uploads proof.** Money stays in escrow.
3. **Buyer confirms, or 72 hours pass.** The money is released. It moves into the seller's available balance, minus the platform fee.
4. **Seller withdraws.** The money leaves VeloGrow to the seller's bank account (section 13).

## Who sees what

- **Buyers** see "Funds in Escrow" on the dashboard: money they have paid into deals that are not yet cleared.
- **Sellers** see only **Available to withdraw** on the dashboard. Money from deals still in escrow is not counted there, because it is not theirs to take out yet.

## The platform fee

VeloGrow keeps a facilitation fee on each cleared deal.

- **Free plan:** a standard 5% fee.
- **Pro plan:** a lower fee (section 16).

The fee is taken when the money is released. The seller's share is shown in the Transaction history as "Released to you" after the fee. The buyer always pays the full contract amount.

## Automatic release after 72 hours

If the buyer does not confirm and does not dispute within 72 hours of delivery proof being uploaded, the system releases the money to the seller automatically. The check runs every hour, so the release can happen a little after the 72 hours. This protects sellers from buyers who go silent. If you are a buyer, check your goods within the window.

## What happens if something goes wrong

- A dispute stops the countdown and freezes the money (section 11).
- An admin can refund the buyer or release to the seller (section 12).
- If a payment fails or is abandoned before it is confirmed, the contract stays in Negotiating and no money is held. You can try funding again.

## Tips

- Only fund escrow through the contract page on VeloGrow.
- Keep a record of your payment reference, which you can find on the contract page.
- Check the contract's total amount and fee before you pay.
`,
  },
  {
    id: "disputes",
    title: "Disputes: when goods are wrong or missing",
    body: `A dispute is how a buyer says the goods were not delivered as agreed, and how the seller answers with evidence. An admin then decides.

## When you can dispute

- You are the **buyer** on a contract.
- The contract is in the **Inspection** stage, which is the 72 hours after the seller uploaded delivery proof.

You can dispute even if you have not seen the goods yet. If you have not received them, do not wait for the 72 hours to run out. Open the contract and dispute before the window ends. The reasons you can give include:

- The goods never arrived.
- The quantity is short.
- The grade or quality is not what was agreed.
- The goods are damaged, spoiled or contaminated.
- The delivery photos do not match the goods you received.

## How to dispute

1. Open the contract under **Contracts**.
2. Choose **Dispute**.
3. Describe what is wrong, clearly and specifically. Mention the quantity and what you saw.
4. Submit.

Your dispute is recorded in the event history of the contract.

## What happens next

- **The countdown stops.** The 72-hour window no longer runs, and the money stays frozen in escrow.
- **The seller has 48 hours to respond.** The seller sees the dispute and can add counter-evidence: more photos, delivery records, a driver's confirmation, or a message explaining what happened.
- **An admin reviews both sides.** The admin reads the contract, the event history, the chat, the delivery proof and the seller's response.
- **The admin decides.** The outcome is either that the money is released to the seller, or that the buyer is refunded (section 12).

## Dispute timeline in one list

1. Buyer opens a dispute within the 72-hour inspection window.
2. Funds and the countdown freeze straight away.
3. The seller has 48 hours to submit counter-evidence.
4. A human reviewer assesses both sides.
5. The resolution is either funds released to the seller or refunded to the buyer.

## Tips for sellers

- Respond within 48 hours. If you do not respond, the admin decides with only the buyer's side.
- Keep proof: photos of the goods as they were loaded, the delivery note, the driver's name and phone, and any messages with the buyer.
- Answer the buyer's specific claim. Do not just say the goods were delivered; show it.

## Tips for buyers

- Take photos and video of the goods when they arrive, before you sign for them.
- Write down the quantity you counted and any damage.
- Dispute early, with specific details. Vague disputes are harder to resolve.
- Remember that disputes are not a way to get out of a fair deal. Use them for real problems.

## Dispute and your credit score

A dispute you lose lowers your credit score. A dispute you win raises it slightly. Section 15 gives the exact numbers.
`,
  },
  {
    id: "refunds",
    title: "Refunds: how buyers get money back",
    body: `A refund only happens after a dispute is decided. You cannot ask for a refund directly on a contract that is not in dispute.

## Step by step

1. The buyer opens a dispute (section 11) and the seller responds.
2. A VeloGrow admin reviews the contract and chooses the outcome.
3. If the admin chooses **Refund Buyer**, VeloGrow sends the refund request to Paystack for the original payment.
4. Paystack sends the money back to the same payment method the buyer used. How long it takes to show up depends on the buyer's bank or card provider.
5. The contract changes to **Refunded**.
6. The refund appears in the buyer's **Transaction history** on the Wallet page as "Refunded to you", with a short note saying where it was sent.

## If the admin releases the money to the seller

The contract changes to **Cleared**, the money goes to the seller's available balance (minus the platform fee), and the seller can withdraw it (section 13).

## Refunds are not instant

- Paystack takes time to return money to a card or bank account.
- Your bank may take additional days to post it.
- If the refund has not appeared after the time your bank usually takes, check the reference on the contract page and contact your bank with it. You can also contact the VeloGrow team (section 20).

## Refunds and fees

When a buyer is refunded, the platform fee is not charged on that deal, because the seller does not receive the money. The buyer receives the amount they paid.

## Tips

- Keep your payment reference, which is on the contract page.
- Keep your messages with the seller in the contract chat. They are part of the dispute record.
`,
  },
  {
    id: "wallet",
    title: "Wallet, withdrawals and transaction history",
    body: `The Wallet page is where sellers take money out, and where both buyers and sellers see every movement of money.

## Sellers: available balance

- **Available** is the money you can withdraw now. It is cleared sales minus the platform fee, minus withdrawals you have already requested or been paid.
- **Request Withdrawal** opens the withdrawal form. You cannot withdraw more than the available amount.
- The **Withdrawal history** lists every request with its status.

## Requesting a withdrawal, step by step

1. Open **Wallet** and choose **Request Withdrawal**.
2. Enter the amount in ₦. It cannot be more than your available balance.
3. Choose your **bank** from the list.
4. Type your **10-digit account number**.
5. Choose **Verify account name**. VeloGrow asks the bank whether the account exists and fills in the name on the account. The name field is locked after this. If the account cannot be found, check the number and the bank, then verify again.
6. Choose **Submit Request**.

The Submit button stays blocked until the account name has been verified. If you change the account number after verifying, you must verify it again.

## What the statuses mean

- **Waiting for admin approval.** Your request is with VeloGrow. An admin checks it before anything is sent.
- **Approved.** The admin approved it. It is waiting to be paid to your bank.
- **Being sent to your bank.** Paystack has accepted the transfer. It is in progress.
- **Paid to your bank.** Paystack confirmed the money reached your bank.
- **Failed.** The transfer did not go through. The money is returned to your available balance, and you can request again.
- **Rejected.** An admin did not approve the request. The money stays in your available balance.
- **Cancelled.** The request was cancelled.

Your money is not lost while a request is being processed. It is held against that request, so you cannot withdraw it twice.

## Cooperative accounts

A cooperative withdrawal over ₦500,000 needs two approvals: the manager and a financial auditor. Both must approve before the request moves on. Smaller withdrawals need one admin approval.

## Buyers: escrow and refunds

The Wallet shows buyers:

- **Escrow-held contracts.** Deals you have funded that are not yet cleared.
- **Refunds.** Money returned to you after a dispute was decided in your favour.

## Transaction history

The **Transaction history** lists every movement of money on your account, newest first. It appears on the Wallet page for both buyers and sellers.

For each line you see:

- **What happened.** For example "You paid into escrow: Maize, Grade A", "Released to you: Maize, Grade A", "Refunded to you", or "Withdrawal to your bank".
- **When.** The date and time.
- **The amount.** A plus sign means money came in, a minus sign means money went out, and no sign means money is held or was not yet released.
- **A short note.** For example "Held until delivery is confirmed", "after the 5% platform fee", "Paid to your bank".

Use the history to check that every amount matches what you expected.

## Tips

- Withdraw to an account in your own name. VeloGrow checks the name against the bank.
- Check the Transaction history if a withdrawal looks wrong. Each request shows its current status.
- If a withdrawal has been "Being sent to your bank" for a long time, contact the VeloGrow team with the time you requested it (section 20).
`,
  },
  {
    id: "reviews",
    title: "Reviews and ratings",
    body: `Reviews show other people how a seller has performed. They are the main way buyers judge sellers.

## Who can leave a review

- Only the **buyer** on a contract can leave a review.
- A review can only be left after the contract is **Cleared**. This means the buyer confirmed the goods, or the 72 hours passed without dispute.
- One review per contract.

## What a review contains

- A rating from **1 to 5 stars**.
- An optional written comment.

Reviews are kept on the seller's profile, and your username is shown with your review.

## Where reviews appear

- **The seller's profile page**: the average rating, the number of reviews, and the most recent reviews with the reviewer's username.
- **The listing screen** in Nexus Hub: the seller's average rating and their most recent reviews, each with the reviewer's username.

## How the average is worked out

The average is the mean of all the ratings the seller has received. It is shown with one decimal place, for example 4.6 (12 reviews).

## Tips

- Sellers: deliver as agreed. Most reviews follow the goods, not the paperwork.
- Buyers: leave an honest review. It helps the next buyer and rewards good sellers.
- If a review is unfair or false, contact the VeloGrow team with the contract reference (section 20). Do not reply through the review itself.
`,
  },
  {
    id: "credit-tiers",
    title: "Credit score, seller tiers and badges",
    body: `## Your credit score

Your credit score is a trust number from 0 to 100. It starts at a base and changes as you complete deals.

| What happens | Change |
|---|---|
| Base score | 50 |
| Each completed contract | +2 |
| Delivery on time | +1 |
| You lose a dispute | -5 |
| You win a dispute | +2 |
| Maximum | 100 |

Labels used on the site:

- **Excellent**: 75 and above
- **Good**: 50 to 74
- **Building**: below 50

Every change is recorded as an event, with the amount and the reason. You can see the full history under **Settings → Financials & Payouts**, and the score breakdown there shows how the number is calculated.

## Seller tiers

Sellers move up tiers as they complete deals:

- **Standard**: the starting tier.
- **Tier 1**: after 4 completed deals.
- **Tier 2**: after 8 completed deals.
- **Pro**: after 18 completed deals (section 16 covers the Pro plan).

## Badges

- Tier 2 and Pro sellers show a **shield badge** with their tier on their profile and listings. It tells buyers the seller has a proven record.
- Standard and Tier 1 sellers do not show the badge yet.

## Tips

- Deliver on time to protect your score.
- Keep disputes rare. Losing one costs more than winning one gains.
- Your score is a guide for other people, not a fixed grade. Build it with honest deals.
`,
  },
  {
    id: "plan",
    title: "Pro plan",
    body: `Pro is the paid plan for sellers who want more visibility and lower fees. It costs **₦5,000 per month**.

## What Pro includes

- **Priority placement** in Nexus Hub search, so your listings appear higher.
- **A lower platform fee** on cleared deals than the standard fee.
- **Advanced analytics and buyer insights** on the Analytics page.
- **Discounted listing promotion.** Promote a listing for less than free-plan sellers pay.

The free plan keeps the standard 5% fee, basic analytics and standard placement.

## Upgrading to Pro

1. Go to **Settings → Plan**.
2. Choose **Pay ₦5,000/mo & Upgrade**.
3. You are taken to Paystack to pay by card or bank. Complete the payment.
4. You return to VeloGrow. VeloGrow confirms the payment with Paystack, and your plan changes to Pro. A notification confirms it.

If the page says the payment could not be started, read the message. It states the reason, for example that a payment key is not configured or that the request was rejected.

## Going back to the free plan

Choose **Switch to Free** on the Plan tab. Going back to Free takes effect immediately and needs no payment. Your Pro benefits stop straight away.

## Payments and receipts

Pro payments are made through Paystack. If a payment does not reflect on your plan, contact the VeloGrow team with the time and amount you paid (section 20).

## Tips

- Pro is worth it when you sell regularly and want buyers to find you first.
- Check your analytics for a month before deciding whether Pro pays for itself.
`,
  },
  {
    id: "team",
    title: "Cooperatives and team members",
    body: `Team management is for **cooperative and organisation accounts**. If you have an individual account, switch to a cooperative account in Settings to manage a team.

## Inviting a member

1. Go to **Team** and choose **Invite Member**.
2. Enter the person's email and choose their role.
3. Send the invite. The person receives an invite link.
4. They sign up or sign in using the link. Their membership shows as active once they accept.

A member who has been invited but has not accepted shows as **Invited** in the list.

## Roles and what each one can do

- **Manager.** Can create listings, approve withdrawals, and invite or remove team members. Managers can approve large cooperative payouts together with a financial auditor.
- **Admin.** Same access as a manager: approve payouts and manage listings.
- **Support Officer.** Has view access and can update contract status, for example marking a contract dispatched.
- **Financial Auditor.** Has view access to financial records and reviews disputes. Also needed to approve large cooperative withdrawals.

## Payout approvals

- Withdrawals up to ₦500,000 need one approval from VeloGrow.
- Withdrawals over ₦500,000 need a **manager and a financial auditor** to approve. Both approvals must be given by different people.

## Activity and payouts

The Team page has three tabs:

- **Members.** Who is in the team and their roles.
- **Payouts.** The organisation's withdrawal requests and their status.
- **Activity.** Recent actions taken by team members.

## Removing a member

Managers can remove a member from the Members tab. Removing someone stops their access immediately.

## Tips

- Give each person the lowest role they need.
- Invite a financial auditor for any cooperative that will withdraw large amounts.
- Remove members who leave the organisation as soon as they go.
`,
  },
  {
    id: "analytics-prices",
    title: "Analytics and the Prices tab",
    body: `## Analytics (sellers)

The Analytics page summarises your sales.

- **Cleared GMV.** The total value of your cleared contracts, that is, the money your deals have produced. The number under it is how many cleared contracts there are.
- **Average deal size.** Cleared value divided by the number of cleared contracts.
- **Total contracts.** Every contract you are part of, with the number currently in dispute.
- **Cleared volume, last 6 months.** A chart of how much you cleared each month.
- **Contract status.** A breakdown of how many contracts are in each stage.
- **Top commodities by value.** Which produce brings in the most money for you.

Pro sellers also get advanced analytics and buyer insights (section 16).

Use analytics to see which produce sells best, which months are busiest, and whether disputes are rising.

## The Prices tab (everyone)

The Prices tab shows what produce is being offered and sold for on VeloGrow, so you can judge a price.

### What each part means

- **Commodity** chooses the produce you are looking at.
- **Region** narrows the data to one area. Leave it empty for all areas.
- **Asking price line.** What sellers listed their packages at, grouped by week. This shows even when there is only one listing in a week.
- **Deal price line.** What buyers and sellers agreed on in actual contracts, grouped by week. It only shows a week when there are at least two deals, so a single deal cannot be mistaken for a market price.
- **Average, lowest and highest.** The average, lowest and highest price for the week, shown per unit.
- **How many (n).** The number of prices behind each figure. A small number means the figure can move a lot.

### When the numbers are added

- Asking prices are added when a seller publishes a listing package. They use the package price divided by its quantity, so the figure is per unit.
- Deal prices are added as deals are made. They reflect the price agreed in the contract.

### How to use it

- Sellers: compare your asking price with the average and the deal prices before you publish.
- Buyers: check whether a quote is in line with the average before you accept it.
- If there is no data for a commodity, the chart is empty. This means VeloGrow does not yet have enough activity for it.
`,
  },
  {
    id: "notifications",
    title: "Notifications",
    body: `## The bell

The bell at the top of the screen shows your notifications. A number on it means there are new ones. Choose a notification to open the page it is about. Notifications stay in the list so you can check them later.

## What triggers a notification

- **Contract updates.** A contract you are part of moves to a new stage, for example Funded, Dispatched or Inspection.
- **New contract messages.** Someone posts a message in a contract chat.
- **New buyer inquiries.** A buyer messages you about a listing.
- **Quotes.** A seller quotes your demand, or a buyer accepts your quote.
- **Listing expiry.** A perishable listing is 3 days from being removed. Also when a listing is removed.
- **Withdrawals.** Your request is approved, paid, or failed.
- **Disputes.** A dispute is opened on your contract or a decision is made.
- **Team.** You are invited to a cooperative, or someone joins your team.
- **Pro.** Your Pro upgrade is confirmed.
- **Account and system messages.** Important notices about your account.

## Email notifications

Go to **Settings → Notifications**. You can switch on or off:

- **Email notifications.** Contract updates, dispute alerts and important account activity. Recommended to keep on, because these are the messages you need to act on.
- **Marketing emails.** Product updates, tips and new feature announcements.

Turning off email notifications does not stop in-app notifications. You will still see them when you sign in.

## Tips

- Check the bell after each important step, especially during Inspection, when the 72-hour window is running.
- If you stop getting emails, check your spam folder, then check the email setting on the Notifications tab.
`,
  },
  {
    id: "support",
    title: "Support and Vela (AI assistant)",
    body: `## Vela: the AI assistant

Vela is the chat assistant on the **Support** page. It answers questions about VeloGrow: how escrow works, how to fund a contract, when money is released, how the credit score works, what the inspection window is, and how to dispute.

Vela gives suggested questions to start with. Tap one, or type your own question.

### Conversations

- Each conversation is saved in your browser, so when you return, Vela shows where you left off.
- **New chat** starts a fresh conversation.
- Older conversations are listed on the side. You can delete one.
- Conversations are saved on the device and browser you used. A different browser or device starts empty.

Vela explains VeloGrow and points you to the right page. It cannot see your personal contract details or move money.

## Talk to the VeloGrow team

If Vela cannot solve your problem, choose **Talk to the VeloGrow team**. This creates a support ticket that includes your conversation with Vela, so you do not have to repeat yourself.

- An admin reads the ticket and replies in the same chat.
- Replies appear straight away, without reloading the page.
- The admin may reply from VeloGrow's WhatsApp line. Those replies also appear in your chat.
- When the issue is solved, the ticket is marked resolved and the chat tells you so. Start a new chat for anything else.

## How to contact VeloGrow directly

- Email: velogrowescrow@gmail.com
- WhatsApp: +234 905 903 3855

When you contact the team, include:

- Your username and the email on your account.
- The contract reference, listing name or withdrawal request you are asking about.
- What you expected to happen and what actually happened, with the time.
- A screenshot of any error message.

Never send your password or one-time codes.
`,
  },
  {
    id: "settings",
    title: "Settings: reference for every tab",
    body: `Open **Settings** from the main menu. The tabs on the left are:

## Profile

Your organisation name (cooperatives), first and last name, username, phone number and avatar. Your email is shown here but is changed under Security. Choose **Save Changes** to keep your edits.

## Security

- **Change Email.** Enter the new email address. VeloGrow sends a code to the new address to confirm it, then the email changes.
- **Change Password.** Enter a new password (at least 6 characters) and confirm it.
- **Active Sessions.** Shows the device you are using now, and that it is active. VeloGrow does not yet offer a button to sign out other devices from this screen. If you think someone else has access, change your password and contact the VeloGrow team (section 20).

## Notifications

Email notifications (contract updates, dispute alerts and important account activity) and marketing emails (product updates and announcements). Switch each on or off. In-app notifications on the bell are not affected. See section 19.

## Financials & Payouts

- **Credit Score.** Your current score, its label (Excellent, Good or Building), and the calculation that explains how it changes (section 15).
- **Score history.** Every change to your score, with the amount and reason.

Withdrawals are not managed on this tab. Request and track them on the **Wallet** page (section 13).

## Plan (sellers only)

Shows your current plan (Free or Pro), what each plan includes, and the buttons to upgrade or switch back (section 16).

## Display

- **Size.** How large everything appears: Compact (the default on computers), Standard, or Comfortable.
- **Motion and effects.** Auto (adjusts to your device, recommended), Full (every visual effect on), or Light (fewer effects, smoothest on older phones).
- **Theme.** Light or dark, using the theme button at the top of the screen.

Choose the settings that make VeloGrow easiest to read on your screen. These choices are saved on your device.

## Legal & Disputes

- **Dispute Preferences.** A summary of how disputes work: the 72-hour window, the freeze, the 48-hour response for the seller, the review, and the outcome (section 11).
- **Legal Documents.** Links to the Privacy Policy, Terms of Service, Escrow Agreement and Dispute Policy.
- **User Guide.** This guide. Read any section on the page, download a single section, or download the whole guide as an HTML file (for reading offline in any browser) or as a Markdown file.

## Saving

Tabs with editable fields have a **Save** button. If you leave a tab without saving, your changes on that tab are lost.
`,
  },
  {
    id: "legal-privacy",
    title: "Legal documents, privacy and what others can see",
    body: `## The legal documents

Find these under **Settings → Legal & Disputes**:

- **Privacy Policy.** What information VeloGrow collects, how it is used, and your choices.
- **Terms of Service.** The rules for using VeloGrow.
- **Escrow Agreement.** How funds are held, released, refunded and the platform fee.
- **Dispute Policy.** How disputes are opened, answered and decided.

Read the Escrow Agreement and Dispute Policy before your first large deal. They are the rules that apply when money is held and when there is a disagreement.

This guide explains how VeloGrow works in practice. If the guide and a legal document ever disagree, the legal document applies.

## What VeloGrow stores

To run the marketplace, VeloGrow keeps:

- Your account details: email, username, names, organisation name and phone number.
- Your listings, demands, quotes and reviews.
- Your contracts, their stages, the event history and the chat messages in them.
- Payment references from Paystack, and the amounts paid, released, refunded and withdrawn.
- Withdrawal requests, including the bank name and account number and the verified account name.
- Your credit score history and seller tier.
- Support conversations and tickets you send to the team.

## What other people can see

- **Other signed-in users** can see your username, organisation name (if a cooperative), your listings, your reviews, your rating and your seller tier badge, because these are part of the marketplace.
- **Buyers and sellers in a contract** can see that contract, its messages, its photos and its event history.
- **VeloGrow admins** can see contracts, disputes, withdrawal requests and support tickets, in order to resolve them and keep the platform safe.
- Your email address and phone number are not shown on your public seller page.

## Your choices

- Change your username, name, phone number and avatar in Settings → Profile.
- Change your email in Settings → Security.
- Switch email notifications on or off in Settings → Notifications.
- Ask the VeloGrow team for help with your data (section 20). Contact them with the email address on your account.

## Keeping records

Keep your own copies of important information: payment references, contract references, delivery photos, and the messages that matter to a deal. This helps if a question comes up later, and it helps you if a dispute needs evidence.
`,
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting and error messages",
    body: `This section explains the messages you are most likely to see and what to do about them.

## Payments and funding

- **"Failed to send a request to the Edge Function".** The website could not reach the payment service at all. Refresh the page and try again. If it keeps happening, the service needs to be set up on the server. Tell the VeloGrow team the time and what you were doing.
- **"Edge Function returned a non-2xx status code".** The service was reached, but it refused the request. Current versions of VeloGrow show the real reason in the message. Read it; it will say what to fix.
- **"A real Paystack key is configured, pay through the real checkout".** You are on a test setup that tried to use demo funding. Use the normal Fund Escrow button, which opens the real checkout.
- **My payment went through but the contract is still Negotiating.** Wait a moment and refresh the contract. Payment confirmation can take a short while. If it still says Negotiating after a few minutes, contact the VeloGrow team with your payment reference.

## Withdrawals

- **"This account could not be verified at the selected bank".** The account number or bank does not match. Check the 10 digits and the bank name, then choose Verify account name again.
- **"Paystack could not match the bank account to a real bank account".** The bank and account number were refused. Check them with the account holder, then request again.
- **"Paystack refused the transfer" or "the VeloGrow Paystack balance is too low".** The payment could not be sent. Nothing was taken from your balance, so your money is still available. Try again later or contact the team.
- **"Request is approved, not pending".** The request has already been approved. Wait for it to be paid.
- **"Being sent to your bank" for a long time.** The bank is still processing. If it is more than a day or two, contact the team with the request time.
- **Payout shows Failed.** The money is back in your available balance. Request again.
- **"Withdrawal amount exceeds available balance".** Your available balance is lower than the amount. Check the Wallet for money still in escrow.

## Contracts and disputes

- **The Dispute button is missing.** It only appears to the buyer during Inspection, the 72 hours after delivery proof was uploaded.
- **The Upload button is missing.** It only appears to the seller after Mark as Dispatched.
- **The Release Funds button is missing.** It only appears to the buyer during Inspection.
- **Upload Delivery Proof fails.** You need at least 2 photos and a note of at least 10 characters.

## Listings and demands

- **My listing disappeared.** A perishable listing expires after the days you chose, if nobody claimed it. Renew it from its card to start the countdown again, or post it as long-lasting.
- **My demand is not showing.** Clear the search box and filters, and check that the demand is still open.
- **Message Seller does nothing.** Choose a package first, check your connection, and try again. If an error appears under the button, read it: it states the reason. Contact the team if it keeps happening.

## Messages and live updates

- **New messages take a moment to appear.** Chat updates in real time, with a short refresh as a backup. If nothing appears after a minute, refresh the page.
- **I cannot see "typing…".** Typing shows only when the other person is on the same chat at the same time.
- **Support replies do not appear.** Replies from the team appear in the support chat. If a reply is missing, check your internet connection and refresh.

## Sign-in

- **Email not confirmed.** Open the confirmation link in your email. Check your spam folder.
- **Forgot password code not arriving.** Check spam, wait a few minutes, then request a new code.
- **Google sign-in asks you to finish setup.** Fill in the missing details (for example, username) and continue.

## When to contact the team

Contact the VeloGrow team (section 20) when a problem involves money, a deal you cannot move forward, or an error you cannot fix. Include the screenshot, the time, and the reference of the contract, listing or request.
`,
  },
  {
    id: "glossary",
    title: "Glossary",
    body: `- **Available balance.** Money from cleared deals that a seller can withdraw now.
- **Batch code.** A code VeloGrow creates for each listing, for example VG-MAI-2611-7F3A2, so a batch can be traced.
- **Bulk order.** An order for a package's full quantity, as opposed to a sample.
- **Buyer demand.** A request from a buyer for produce they want to buy. Sellers reply with quotes.
- **Cleared.** A contract that is complete: the buyer confirmed the goods, or the 72 hours passed without dispute. The money is released to the seller.
- **Contract.** One deal between one buyer and one seller.
- **Credit score.** Your trust score on VeloGrow, from 0 to 100.
- **Dispatched.** The seller has sent the goods.
- **Dispute.** A buyer's formal objection to a delivery, which an admin decides.
- **Escrow.** Money held by VeloGrow until a deal is complete.
- **Event history.** The record of every change of stage on a contract.
- **Facilitation fee.** The platform fee taken from a cleared deal. 5% on the free plan, lower on Pro.
- **Funded.** The buyer has paid into escrow.
- **Group buying.** A way to buy at a lower group price, once enough buyers join.
- **Group price.** The lower price per unit for group buying.
- **Inspection.** The 72-hour window in which the buyer checks the goods.
- **Long-lasting.** A listing that stays up until it is claimed or sold out.
- **Minimum order.** The smallest quantity a group must reach before the group price applies.
- **Negotiating.** The stage where buyer and seller agree the details, before funding.
- **Package.** One pricing option on a listing, with its own quantity, price and delivery days.
- **Perishable.** A listing that expires after the number of days the seller chooses, if nobody claims it.
- **Pro.** The paid seller plan with priority placement and lower fees.
- **Promoted.** A listing the seller has paid to feature.
- **Quote.** A seller's offer in response to a buyer's demand.
- **Refunded.** The buyer has been paid back after a dispute.
- **Sample.** A small first order, usually one per buyer, to check quality.
- **Tier.** A seller's level, based on completed deals: Standard, Tier 1, Tier 2 or Pro.
- **Transaction history.** The list of every money movement on your Wallet page.
- **Vela.** VeloGrow's AI assistant on the Support page.
- **Withdrawal.** A request to move available money to your bank account.
`,
  },
];
