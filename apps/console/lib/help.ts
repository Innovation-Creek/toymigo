// The staff guide shown at /help. Bodies use the same Markdown subset as CMS pages (markdownToDoc).
// Words in **bold** are labels on the screens: change them here when a screen changes.
import { markdownToDoc } from '@toymigo/core';
import { slugify } from './form';

export type HelpTopic = { slug: string; title: string; summary: string; who: string; body: string };

export const HELP_TOPICS: HelpTopic[] = [
  {
    slug: 'getting-started',
    title: 'Getting started',
    summary: 'Sign in, find your way around and see who can do what.',
    who: 'Everyone',
    body: `
## Sign in for the first time

You need a staff account and an authenticator app on your phone, such as Google Authenticator, Microsoft Authenticator or 1Password.

1. Open the console and enter your email and password, then press **Continue**.
2. Scan the QR code with your authenticator app. If you can't scan it, type the key shown under the code into the app.
3. Enter the 6-digit code from the app and press **Verify**.

You land on the Dashboard. From now on, signing in asks for your password and a new 6-digit code.

## If your code doesn't work

- Codes change every 30 seconds. Wait for the next one and type it in straight away.
- Set your phone's date and time to automatic. A clock that is wrong makes wrong codes.
- Check you are reading the ToyMigo entry in the app, not another account.

If you lost or changed your phone, see [Locked out of the console](/help/support#locked-out-of-the-console).

## What each role can do

Your roles are shown under your email in the menu. You only see the parts of the console your roles open.

- **admin**: everything, including settings, promo codes and approving refunds.
- **catalogue_manager**: products, prices, stock, photos, categories, collections, brands and reviews.
- **content_editor**: home screen, announcements, banners, pages and FAQs.
- **fulfilment**: orders and Fulfilment. Packs orders, books couriers and moves orders along.
- **support**: orders. Looks up orders and requests refunds.

One person can hold more than one role.

## Read the Dashboard

- **Last 7 days** counts paid orders and the money they brought in, delivery fees included. Unpaid, failed and cancelled orders are left out.
- **To book (Speedaf / EMS)** is how many orders are waiting for a waybill number.
- **Orders by status** opens the matching list when you press a status.
- **Paid sales, last 30 days**, best sellers and orders by courier show for admin, support and fulfilment staff.

If you only have the catalogue or content role, the order numbers stay at 0 because you can't see orders.

## Keep the console safe

- Never share your password or your codes. Each person needs their own account, so changes are recorded against the right name.
- Press **Log out** when you finish on a shared computer.
- When someone leaves the team, ask for their access to be removed the same day.
`,
  },
  {
    slug: 'products',
    title: 'Products and photos',
    summary: 'Add a ride-on, set its price, colours and photos, and publish it.',
    who: 'Catalogue managers and admins',
    body: `
## Add a product

1. Open [Catalogue](/catalogue) and scroll to **New product**.
2. Fill in the name, category, SKU, price, boxed weight and longest box side. Your SKU is your own stock code, and no two items can share one.
3. Add a photo and describe it, if you have one ready.
4. Press **Create draft**.

The full editor opens. Customers can't see the product yet. Finish it in this order:

1. Under **Details**, write the description and fill in the specs, ages and safety notes. Press **Save details**.
2. Under **Variants, prices and stock**, add the box width and height and any other colours.
3. Add stock. New products start with 0, so they show as sold out until you do. See [Add stock](/help/stock#add-stock).
4. Under **Photos**, add the rest of the pictures.
5. Change **Status** to **Published** and press **Save details**.

The product now shows on the website and in the app.

## Measure the box, not the toy

Speedaf and EMS delivery fees are worked out from the boxed weight and size, and Yango uses them to price the trip. Wrong numbers mean the wrong fee, or no delivery option at all. Weigh and measure the packed box.

## Change a price

1. Open [Catalogue](/catalogue).
2. Type the new price beside the variant, for example 2500.00, and press **Save** next to it.

Orders already placed keep the price the customer saw.

To show a price cut, open the product and put the old price in **Was (GH₵)**. It must be higher than the price. Only use a price you really charged.

## Add a colour

1. Open the product and find **Add a variant**.
2. Enter a new SKU, the colour, price, weight and box size, then press **Add variant**.
3. Add stock with **Restock**.
4. Under **Photos**, set **Colour** on the matching picture. Customers see that picture when they pick the colour.

## Add and arrange photos

- Use JPG, PNG or WebP files up to 5 MB each.
- **Position** 0 is the main photo on product cards. Higher numbers come after it.
- The description is read aloud to customers who can't see the picture. Say what it shows, such as "Red jeep, side view".
- **Remove photo** deletes the picture for good. Keep your own copy.

## Format a description

- Leave a blank line to start a new paragraph.
- Start a line with ## for a heading, or with - for a bullet point.
- Under **Features**, write one per line, up to 12 lines of 60 characters. The first one is highlighted on the product card.

## Hide or remove a product

Products are never deleted, because past orders refer to them.

- **Draft** hides a product you are still working on.
- **Scheduled** publishes it by itself at the time in **Publish at**. Set this in the product's own editor.
- **Published** shows it to customers.
- **Archived** takes it off sale. Choose this for a ride-on you no longer sell.

To stop selling one colour only, open the product, tick **Hidden** on that variant and press **Save**.

The status box in the product list doesn't have Scheduled. Don't press **Save** there on a scheduled product, or it goes back to draft.

## Put a product first

Tick **Featured on Home** in the product's editor. Featured ride-ons come first in product lists. To choose exactly which products a home row shows, use a [collection](/help/organise#make-a-collection).
`,
  },
  {
    slug: 'stock',
    title: 'Stock',
    summary: 'Add units, mark items out of stock and understand reserved stock.',
    who: 'Catalogue managers and admins',
    body: `
## How stock works

The Catalogue list shows two numbers for each variant, **on hand / reserved**.

- On hand is what you have in the store room.
- Reserved is held for customers who are at the payment step. If they don't pay within 30 minutes, the units are let go, usually a few minutes after that.
- Available is on hand minus reserved. This is what customers can buy.

When a customer pays, the units leave on hand by themselves. Don't take them off by hand.

## Add stock

1. Open [Catalogue](/catalogue) and find the variant.
2. Type how many units came in, for example 10.
3. Choose **Restock** and press **Apply**.

The number goes up by 10. You enter the change, not the new total.

## Mark an item out of stock

There is no out-of-stock switch. The website and app show **Sold out** when nothing is available.

1. Work out how many are available: on hand minus reserved.
2. Type that number with a minus sign, for example -4.
3. Choose **Correction** and press **Apply**.

To bring it back, add stock with **Restock**. Customers who asked for a back-in-stock alert are then lined up to be told.

If you won't sell the item again, [archive it](/help/products#hide-or-remove-a-product) instead.

## Choose the right reason

- **Restock**: new units arrived.
- **Return**: a customer's unit came back and is fit to sell.
- **Correction**: a count was wrong, or a unit is damaged or lost. Only this one can take units away.

Add a **Note** in the product's editor to say why, such as "2 damaged in store".

## Put stock back after a cancelled order

Cancelling or refunding a paid order doesn't put the units back. When the toy is in the store room and fit to sell, add it with **Return**.

## When stock won't go down

You can't remove units that are reserved, or go below 0. If you see "That would make stock negative", wait for the reservation to end or remove fewer units.
`,
  },
  {
    slug: 'organise',
    title: 'Categories, collections, brands and reviews',
    summary: 'Group products so parents can find them, and approve reviews.',
    who: 'Catalogue managers and admins',
    body: `
## Category or collection?

- A category is a type of ride, such as jeeps. Customers browse and filter by it. Every product needs at least one.
- A collection is a list you pick by hand, such as Christmas gifts. Use it for a home row or a page.

## Add or hide a category

1. Open [Categories](/catalogue/categories).
2. Type a name beside **New category**, set the position and press **Add**.

Lower positions show first. Untick **Visible** and press **Save** to hide a category. Its products stay on sale.

## Make a collection

1. Open [Collections](/catalogue/collections).
2. Type a name beside **New collection** and press **Create (as draft)**.
3. Choose a product under **Add a product** and press **Add**. Repeat for each one.
4. To change the order, edit the position numbers and press **Move**.
5. Set **Status** to **Published** and press **Save**.

A collection doesn't show anywhere until you use it. Add it to the [home screen](/help/content#arrange-the-home-screen) or to a [page](/help/content#edit-a-page). Only published products in it are shown.

## Add a brand

1. Open [Brands](/catalogue/brands).
2. Type a name, add a logo if you have one and press **Add**.
3. Open each product of that brand, choose it under **Brand** and press **Save details**.

**Archive** removes a brand from the list of choices. Products that already use it keep it.

## Approve reviews

Only customers who bought a ride-on can review it, and nothing shows until you approve it.

1. Open [Reviews](/catalogue/reviews). New ones are under **Waiting**.
2. Press **Approve** to show a review, or **Reject** to keep it hidden.

You can change your mind later: open the **Approved** or **Rejected** tab. Approve honest reviews even when they are critical. Reject abuse, adverts, and anything that gives away personal details such as a phone number.
`,
  },
  {
    slug: 'content',
    title: 'Website and app content',
    summary: 'Change the home screen, announcements, banners, pages and FAQs.',
    who: 'Content editors and admins',
    body: `
## Arrange the home screen

The home screen is a stack of sections, shown on the website and in the app.

1. Open [Content](/content).
2. Under **Add a section**, choose a type and press **Add as draft**.
3. Set its position, title and, for a product rail, the **Collection** to show.
4. Set **Status** to **Published** and press **Save**.

The three types are:

- **Hero banners**: the large pictures from the Banners screen.
- **Category tiles**: your visible categories.
- **Product rail**: a row of products from one collection. The app shows only the first published rail.

To take a section away, set it to **Archived**. It then leaves this list, so choose **Draft** if you want it back later.

## Post an announcement

The announcement bar sits at the top of the website.

1. Open [Content](/content) and scroll to **Announcement bar**.
2. Type your message in **New announcement**. Add a link if it helps, such as /info/delivery.
3. Set **From** and **Until** if it should start and stop by itself.
4. Set **Status** to **Published** and press **Add**.

Only one shows at a time: the newest published one inside its dates.

## Add a banner

1. Open [Banners](/content/banners) and scroll to **New banner**.
2. Describe the picture in **Image description (alt text)**.
3. Add a phone image, about twice as wide as it is tall. Add a desktop image too if you can, about three times as wide as it is tall.
4. Set the link, position and dates.
5. Set **Status** to **Published** and press **Add**.

Images can be JPG, PNG or WebP, up to 5 MB each. If the banner doesn't show, check that the home screen has a published **Hero banners** section and that today is inside the banner's dates.

**Delete banner** can't be undone. To rest a banner, set it to **Draft**.

## Edit a page

Pages such as Delivery, Returns, Terms and Privacy live on the website at addresses that start with /info/.

1. Open [Pages](/content/pages) and choose a page.
2. Change the text. Use **Add block** for more text, a product grid, an FAQ list or a button, and the arrows to move blocks.
3. Press **Save page**.
4. Press **Preview saved version** to check it.

Saving a published page changes it for customers at once. For a new page, stay on **Draft** until the preview looks right. Preview links work for 15 minutes; press the button again for a fresh one.

The app shows only the text blocks of a page. The website shows every block.

## Go back to an older version

Every save of a page is kept. Open the page, find the version under **History** and press **Restore**. This brings back the title, summary and content. The status doesn't change.

## Schedule something

- For pages, products and collections, set **Status** to **Scheduled** and fill in **Publish at**.
- For banners and announcements, set **Status** to **Published** and use **From** and **Until**.

All times are Accra time.

## Add a question to the FAQs

1. Open [FAQs](/content/faqs) and scroll to the empty form at the bottom.
2. Choose a group, then type the question and the answer.
3. Press **Add**.

The question shows on any page that has an **FAQ list** block for that group. Untick **Shown** and press **Save** to hide one.

## Write links

- For a page on our own site, start with a slash: /info/delivery.
- For another website, use the full address starting with https://.
- In text, write the words in square brackets and the address in round brackets, with no space between them.
`,
  },
  {
    slug: 'orders',
    title: 'Orders and delivery',
    summary: 'Take an order from paid to delivered, with Yango, Speedaf or EMS.',
    who: 'Fulfilment staff and admins',
    body: `
## What each status means

- **Awaiting payment**: the customer hasn't paid, or an admin hasn't confirmed their transfer yet.
- **Paid**: the money is confirmed. Start packing.
- **Payment failed**: nobody paid in time. There is nothing to do.
- **On hold**: money came in but something is wrong. See [An order is on hold](/help/orders#an-order-is-on-hold).
- **Packing**: someone is preparing it. Pay-on-delivery orders start here, before they are paid.
- **Ready for dispatch**: boxed and waiting for the courier.
- **Out for delivery**: the courier has it.
- **Delivered**: the customer has it.
- **Delivery failed**: the courier couldn't hand it over.
- **Cancelled**: stopped before delivery.
- **Refunded**: all the money went back.

Paystack marks online orders as paid. An admin confirms the others: see [Confirm an offline payment](/help/orders#confirm-an-offline-payment). A screenshot from the customer is never proof. Never send goods for an order that is still Awaiting payment.

## Confirm an offline payment

For orders paid by MoMo or bank transfer, and for pay on delivery. Only admins can do this, and your name is saved with it.

1. Open [Orders](/orders). Unpaid ones are listed under **Offline payments to confirm**.
2. Check the MoMo or bank account itself, not a message or screenshot from the customer. Look for the order number and the exact amount.
3. Open the order, enter the **Transaction ID** and the **Amount received**, and press **Confirm payment**.

If the amount is wrong, don't confirm it. Call the customer and ask for the rest, or send the money back. If you confirm a late payment and the toy has sold out, the order goes On hold.

## Send a pay-on-delivery order

1. Pack it and book Yango as usual. The order shows how much the customer owes.
2. Tell the courier not to hand over the toy until you call. The courier doesn't take money for us.
3. When the courier arrives, the customer sends the money by MoMo. An admin checks the account and confirms it on the order.
4. Tell the courier to hand over the toy.

If the customer refuses it or doesn't pay, have the toy brought back. If the order says Out for delivery, press **Mark delivery failed**. When the toy is back and fit to sell, press **Mark cancelled**: its units go back on sale by themselves, so don't add them again.

## Find an order

Open [Orders](/orders) and type all or part of the order number, or choose a status, then press **Filter**. The list shows the 100 newest matches. You can't search by customer name or phone, so ask for the order number. It starts with TM-.

## Send an Accra order with Yango

1. Open [Fulfilment](/fulfilment) and choose a paid order.
2. Press **Mark packing** and pack the toy.
3. Check the item and colour against the order, then press **Mark ready for dispatch**.
4. When the box is ready to be collected, press **Book Yango courier**. This sends a real courier.
5. Hand over the box.

The order moves to Out for delivery and then Delivered by itself as Yango reports progress. Press **Refresh courier status** to check now.

## Send an order with Speedaf or EMS

These couriers don't connect to the console, so you book them yourself and update the order by hand.

1. Open [Fulfilment](/fulfilment) and choose the order.
2. Press **Mark packing**, pack it, then press **Mark ready for dispatch**.
3. Take the parcel to the courier, or have it collected. Keep the receipt.
4. On the order, enter the waybill number and what the courier charged us, then press **Record waybill**.
5. Press **Mark out for delivery**.
6. When the courier confirms delivery, press **Mark delivered**.

Check the waybill number before you save it. It can't be changed in the console afterwards.

Follow up on these orders every day. They stay on Out for delivery until someone marks them delivered, and the customer's thank-you code is only made then.

## A delivery failed

1. Call the customer and agree what to do.
2. To try again, press **Mark ready for dispatch**. The console can't book a second courier for the same order, so arrange the new trip with the courier yourself.
3. Move the order along by hand: **Mark out for delivery**, then **Mark delivered**.

If the customer no longer wants it, [refund the order](/help/refunds#refund-a-customer).

## An order is on hold

The customer paid, but the amount didn't match or the last unit had already gone. The money is with us, so act the same day.

1. Look at the payment under **Items** and compare it with the total.
2. Call the customer and explain.
3. Request a refund. An order on hold can be cancelled or refunded, but not sent. If they still want a toy, ask them to order again.

## Cancel an order

You can cancel a paid order until it is ready for dispatch. If it is ready, press **Mark packing** first. Then:

1. Press **Mark cancelled**.
2. [Refund the customer](/help/refunds#refund-a-customer). Cancelling doesn't send the money back.
3. [Put the units back in stock](/help/stock#put-stock-back-after-a-cancelled-order), unless it was an unpaid pay-on-delivery order: those go back by themselves.
4. If a courier is booked, contact them to stop the trip. The console doesn't do it.

A cancelled order can't be opened again.

You rarely need to cancel an order that is awaiting payment: it ends by itself after about 30 minutes, or after the hours in [Payments](/settings/payments) for a MoMo or bank transfer. If you do cancel it, its units go back on sale at once. A customer who was already paying may still be charged, so check the order again later and refund any payment.

## What the customer is told

The system prepares a phone notification when an order is paid, out for delivery, delivered or refunded. Don't rely on it alone: call the customer when something goes wrong or takes longer than promised.
`,
  },
  {
    slug: 'refunds',
    title: 'Refunds',
    summary: 'Request, approve and track money going back to a customer.',
    who: 'Support staff and admins',
    body: `
## Before you refund

Check the request against our returns policy on the website. Ask for the order number, and for photos if the toy arrived damaged or faulty.

You can refund an order that is Paid, On hold, Delivery failed, Delivered or Cancelled. If it is being packed, cancel it first. If it is with the courier, wait until it is delivered or fails.

## Refund a customer

1. Open the order from [Orders](/orders) and find **Refunds**.
2. Check the amount. The box starts with everything that can still be refunded, delivery fee included. Type less for a part refund.
3. Write the reason in words a colleague will understand later.
4. Press **Request refund**.

If the customer paid online, the money goes back through Paystack. Never refund from your own Mobile Money.

If they paid by MoMo, bank transfer or on delivery, Paystack can't send it back. Once the refund says **Approved: send the money back**, an admin sends it from the business account, enters the transaction ID and presses **It was refunded**.

## When an admin must approve

Small refunds are sent at once. An admin has to approve when:

- the refunds on that order add up to more than the limit in [Settings](/settings), or
- you are refunding your own order.

Admins see these at the top of [Orders](/orders), under **Refunds waiting for your approval**. Open the order, then press **Approve and send** or **Reject**.

## What each refund status means

- **Waiting for admin approval**: nothing has been sent.
- **Approved, sending**: it goes to Paystack within a minute or so.
- **Sent to Paystack**: Paystack is working on it.
- **Refunded**: done. The bank or network may take a few more days to show it.
- **Rejected**: an admin said no. You can make a new request.
- **Failed (request again)**: it wasn't sent. Request it again, and tell an admin if it fails twice.

## Paystack doesn't answer

If a refund stays on **Sent to Paystack** for more than 30 minutes, admins see two extra buttons.

1. Sign in to the Paystack dashboard and look for the refund.
2. If it is there, copy its ID into the console and press **It was refunded**.
3. If it isn't there, press **It failed**, then request it again.

Always check Paystack first. Guessing can refund a customer twice.

## After the refund

- When all the money has gone back, the order changes to Refunded. After a part refund, the status stays the same and the order can still be sent.
- An order that is being refunded in full can't be packed or sent.
- Stock doesn't change. When the toy is back and fit to sell, add it with **Return**. See [Stock](/help/stock#put-stock-back-after-a-cancelled-order).
`,
  },
  {
    slug: 'settings',
    title: 'Settings and promo codes',
    summary: 'Contacts, refund limit, delivery rates, the Accra zone, discounts, payments and WhatsApp.',
    who: 'Admins',
    body: `
## Change our contact details

1. Open [Settings](/settings).
2. Edit the company name, phone or email under **Contacts** and press **Save**.

The phone number also drives the "Chat on WhatsApp" links, so use a number that has WhatsApp and that someone answers.

## Set the refund limit

Under **Refund approval** in [Settings](/settings), type an amount and press **Save**. When an order's refunds add up to more than this, an admin has to approve. Set 0.00 to approve every refund.

## Set the thank-you code

When an order is delivered, the customer gets a personal code for the next order. It works once.

Under **Thank-you code** in [Settings](/settings), set the percent off and how many months it lasts, then press **Save**. Set 0 to switch it off. Codes already given keep working.

## Change Speedaf and EMS fees

1. Open [Settings](/settings) and find **Speedaf and EMS delivery rates**.
2. Choose the region.
3. Change the fee or the number of days beside the courier and weight, then press **Save** on that line.

New orders use the new fee at once. If a region says there are no rates, customers there can't be offered Speedaf or EMS. New lines can't be added on this screen, so [ask for help](/help/support#get-more-help).

Yango prices come from Yango at checkout. You don't set them.

## Change the Accra zone

Addresses inside the zone get Yango. Everyone else chooses Speedaf or EMS.

1. Open [Accra zone](/settings/zone) and copy the current corners somewhere safe, so you can go back.
2. In Google Maps, right-click a corner and press the numbers at the top of the menu to copy them.
3. Paste one corner per line, going round the edge in order. You need at least 3.
4. Press **Save zone**.
5. Check the drawing. Lines that cross mean the corners are out of order.

Setting **Switched on** to Off sends every order to Speedaf and EMS.

## Make a promo code

1. Open [Promo codes](/settings/promotions) and go to the form at the bottom.
2. Type a code of 3 to 20 letters or numbers, such as XMAS20.
3. Choose **Percent off** or **Amount off (GH₵)** and enter the value: 10 means 10%, and 50.00 means GH₵ 50.00.
4. Set a minimum order, a limit on uses and dates if you want them. Leave them blank for no limit.
5. Press **Add code**.

The discount comes off the toys, not the delivery fee. **Max uses** counts all customers together, not each person.

A new code is on straight away unless you give it a start time or set **Switched on** to Off.

## Stop a promo code

Set **Switched on** to Off and press **Save** beside the code. Codes can't be deleted or renamed. The line under each code says whether it is live, ended or used up.

## Set up online payments

Open [Payments](/settings/payments). Customers pay online through Paystack.

- **Pay online**: choose Off to stop new online payments, for example if Paystack has a problem. Customers who already reached Paystack can still finish, and those orders are marked paid as usual. If no offline way is on either, nobody can check out.
- **Customers can use**: tick Mobile Money, cards or both, then press **Save**. A way must also be switched on in the Paystack dashboard.
- **Check connection**: shows whether the shop takes real payments (live mode), Paystack test payments (test mode) or none (demo mode), and whether Paystack accepts our key.

The Paystack secret key isn't in the console, because it can move money. Ask the technical team to change it.

## Set up offline payments

Open [Payments](/settings/payments). Both ways are off until you switch them on.

- **MoMo or bank transfer**: the customer places the order, sees where to send the money, and you send the toy after an admin confirms it. The stock is held for the hours you set, then goes back on sale.
- **Pay on delivery**: only for addresses in the Accra zone and orders up to the amount you set. The customer pays by MoMo at the door. If they refuse the toy, we still pay the courier.

Enter the **MoMo number** and the exact **Name on the MoMo account**, then press **Save**. Customers send money to these, so ask a second person to check them. A customer can have only one unpaid offline order at a time.

If you change the number while people still owe money, they see the new one.

## Set up WhatsApp order updates

Customers who tick the WhatsApp box at checkout get a message when their order is paid, out for delivery, delivered or refunded. The box only shows while updates are switched on.

You need a Meta business account with WhatsApp first. Use a phone number that isn't already in the WhatsApp app on someone's phone.

1. In Meta's WhatsApp Manager, add a payment method. Meta charges for these messages.
2. Create one template for each update you want, in the **Utility** category. Copy the suggested names and texts from [WhatsApp](/settings/whatsapp). Keep the {{1}}: the order number goes there.
3. Wait until Meta approves the templates.
4. Ask whoever looks after the website to add Meta's access token to the server as **WHATSAPP_ACCESS_TOKEN**. Never type it into this console or send it in a chat.
5. In [WhatsApp](/settings/whatsapp), enter the **Phone number ID** from Meta, choose the language of the templates and press **Save** with updates still off.
6. Under **Send a test**, enter your own number and press **Send test**. Check the message arrives.
7. Set **Order updates** to On and press **Save**.

To stop one update, clear its template name and save. To stop them all, set **Order updates** to Off.

**Last 7 days** shows how many messages WhatsApp accepted and the latest problem. A message that was accepted can still fail to reach a phone that is off or no longer on WhatsApp.

Replies to this number don't reach the console or anyone's phone, so keep your support number for chats.
`,
  },
  {
    slug: 'support',
    title: 'Fix a problem or get help',
    summary: 'Common problems, what the console can\'t do yet and how to report a fault.',
    who: 'Everyone',
    body: `
## Locked out of the console

- **Wrong password**: ask an admin to arrange a reset. The reset on the shop's website doesn't work for staff accounts that use an authenticator app.
- **Lost or new phone**: ask for your authenticator to be reset. The next time you sign in, you scan a new QR code.
- **Signed in but sent back to the sign-in page**: your account has no staff role yet. Ask an admin.
- **A part of the menu is missing**: your role doesn't open it. See [What each role can do](/help/getting-started#what-each-role-can-do).

Before anyone resets a password or an authenticator, they should call the person on a number they already know. Someone pretending to be staff will ask for exactly this.

## A product doesn't show in the shop

Check these in order:

1. Its status is **Published**.
2. At least one variant isn't ticked **Hidden**.
3. If it is missing from a home row, it is in the right collection and the collection is published.
4. Reload the shop page after a few minutes.

If it shows as sold out, [add stock](/help/stock#add-stock).

## An image won't upload

Use JPG, PNG or WebP up to 5 MB. Photos from an iPhone may be HEIC files: export them as JPG first. If the file is fine, check your internet connection and try again.

## A customer says they paid

1. Find the order by its number and look at its status and its payments.
2. If it says Paid or later, the money arrived. Tell the customer what happens next.
3. If it says Awaiting payment, wait a few minutes and reload. For a MoMo or bank transfer, an admin has to [confirm it](/help/orders#confirm-an-offline-payment).
4. If it says Payment failed, ask an admin to look for the payment in the Paystack dashboard, using the reference on the order.

Don't send the goods, and don't ask the customer to pay again, until you know where the money is.

## A customer can't check out

- **No delivery option**: there are no rates for their region, or the box is too heavy or too long. An admin can check [Settings](/settings).
- **The item is sold out**: other customers may be holding the last units. They are let go after about 30 minutes if nobody pays.
- **They already have an unpaid order**: a customer can have one unpaid offline order at a time. Confirm or cancel it first.
- **A promo code is refused**: check in [Promo codes](/settings/promotions) that it is live and that the order reaches the minimum. Thank-you codes work only for the customer who got them.

## Yango won't book

- Check the order says Ready for dispatch.
- Read the message under the button. Wait a minute and try once more.
- Check with Yango that no courier is already on the way before you try again.
- If it still fails, call Yango to arrange the trip, then move the order along by hand.

## What the console can't do yet

A person with access to the database has to do these:

- Add or remove staff, change roles, and reset passwords or authenticators.
- Add a delivery rate for a new region or weight, or switch a courier on or off.
- Correct a waybill number.

## Get more help

Ask your ToyMigo admin first. If they can't fix it, they pass it to the person who looks after the system. Send:

- what you were trying to do, and what happened instead
- the exact words of any message
- the order number or product name
- the time it happened, and a screenshot

Never send a password, a 6-digit code or a customer's card details.

Report these straight away, at any hour: customers can't pay, someone was charged and has no order, or you think someone else got into a staff account.
`,
  },
];

/** The questions staff ask most, each linked to the section that answers it. */
export const COMMON_QUESTIONS = [
  { question: 'How do I mark something out of stock?', href: '/help/stock#mark-an-item-out-of-stock' },
  { question: 'How do I add a product?', href: '/help/products#add-a-product' },
  { question: 'How do I change a price?', href: '/help/products#change-a-price' },
  { question: 'How do I send an order?', href: '/help/orders#send-an-accra-order-with-yango' },
  { question: 'How do I refund a customer?', href: '/help/refunds#refund-a-customer' },
  { question: 'How do I add a banner?', href: '/help/content#add-a-banner' },
  { question: 'How do I make a promo code?', href: '/help/settings#make-a-promo-code' },
  { question: 'A customer says they paid. What now?', href: '/help/support#a-customer-says-they-paid' },
];

export const helpTopic = (slug: string) => HELP_TOPICS.find((t) => t.slug === slug);

export type HelpBlock = ReturnType<typeof markdownToDoc>['content'][number];

/** A topic split at its headings: each has a title, an anchor and the blocks under it. */
export function sectionsOf(topic: HelpTopic) {
  const sections: { id: string; title: string; blocks: HelpBlock[] }[] = [];
  for (const block of markdownToDoc(topic.body).content) {
    if (block.type === 'heading') {
      const title = (block.content ?? []).map((n) => (n.type === 'text' ? n.text : '')).join('');
      sections.push({ id: slugify(title), title, blocks: [] });
    } else sections.at(-1)?.blocks.push(block);
  }
  return sections;
}
